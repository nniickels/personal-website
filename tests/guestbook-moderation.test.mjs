import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ts from "typescript";
import { moderateGuestbook } from "../scripts/moderate-guestbook.mjs";

const hiddenId = "11111111-1111-4111-8111-111111111111";
const otherId = "22222222-2222-4222-8222-222222222222";
const hiddenEntry = { id: hiddenId, name: "Hidden visitor", sticker: "daisy", x: .35, y: .72, placedAt: "2026-11-29T12:00:00Z", message: "A note", website: "https://example.com/" };
const otherEntry = { ...hiddenEntry, id: otherId, name: "Other visitor", x: .45 };

// Load the actual TypeScript store with a nonempty moderation fixture, without
// changing the repository's list or touching a local/production Durable Object.
async function storeWithModeration(hiddenEntries) {
  const cache = new Map();
  async function load(file) {
    if (cache.has(file.href)) return cache.get(file.href);
    let source;
    if (file.pathname.endsWith(".json")) {
      source = "export default " + (file.pathname.endsWith("guestbook-moderation.json")
        ? JSON.stringify({ hiddenEntries }) : await readFile(file, "utf8"));
    } else {
      source = ts.transpileModule(await readFile(file, "utf8"), { compilerOptions: {
        target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
      } }).outputText;
      for (const match of [...source.matchAll(/from "(\.\/[^"\n]+)"/g)]) {
        const path = match[1] + (match[1].endsWith(".json") ? "" : ".ts");
        source = source.replace(match[0], `from "${await load(new URL(path, file))}"`);
      }
    }
    const url = `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
    cache.set(file.href, url);
    return url;
  }
  return import(await load(new URL("../src/guestbook-store.ts", import.meta.url)));
}

test("hiding removes only the selected entry from API and server snapshot reads, without changing storage", async () => {
  const { Guestbook, serveGuestbook } = await storeWithModeration([{ id: hiddenId, name: hiddenEntry.name }]);
  const records = new Map([["entry:" + hiddenId, hiddenEntry], ["entry:" + otherId, otherEntry]]);
  let writes = 0;
  const storage = { list: async () => structuredClone(records), get: async key => records.get(key),
    put: async () => { writes++; }, transaction: async fn => fn(storage) };
  const object = new Guestbook({ storage });
  const namespace = { idFromName: name => { assert.equal(name, "side-landscape-v1"); return name; }, get: () => object };
  for (const response of [await serveGuestbook(new Request("https://example.test/api/guestbook"), namespace),
    await object.fetch(new Request("https://guestbook.internal/"))]) {
    assert.deepEqual((await response.json()).entries, [otherEntry]);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
  }
  const retry = await object.fetch(new Request("https://example.test/api/guestbook", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(hiddenEntry),
  }));
  assert.equal(retry.status, 403);
  assert.equal(writes, 0);
  assert.deepEqual([...records.values()], [hiddenEntry, otherEntry]);
  const { Guestbook: RestoredGuestbook } = await storeWithModeration([]);
  const restored = await new RestoredGuestbook({ storage }).fetch(new Request("https://guestbook.internal/"));
  assert.deepEqual((await restored.json()).entries, [hiddenEntry, otherEntry]);
});

test("hidden stickers free their position and do not consume the public entry limit", async () => {
  const hiddenEntries = Array.from({ length: 1200 }, (_, index) => ({ ...hiddenEntry,
    id: `${index.toString(16).padStart(8, "0")}-1111-4111-8111-111111111111` }));
  const { Guestbook } = await storeWithModeration(hiddenEntries.map(({ id, name }) => ({ id, name })));
  const records = new Map(hiddenEntries.map(entry => ["entry:" + entry.id, entry]));
  const storage = { list: async () => records, get: async key => records.get(key),
    put: async (key, value) => records.set(key, value), transaction: async fn => fn(storage) };
  const object = new Guestbook({ storage });
  const response = await object.fetch(new Request("https://example.test/api/guestbook", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...otherEntry, x: hiddenEntry.x }),
  }));
  assert.equal(response.status, 201);
  assert.equal(records.size, 1201);
});

test("CLI hides and restores one exact entry while preserving other moderation settings", async t => {
  const directory = await mkdtemp(join(tmpdir(), "guestbook-moderation-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const file = join(directory, "moderation.json");
  const initial = { hiddenEntries: [{ id: otherId, name: otherEntry.name }], note: "Keep this setting" };
  await writeFile(file, JSON.stringify(initial));
  const output = [];
  const options = { file, fetchEntries: async () => [hiddenEntry, otherEntry], log: message => output.push(message) };
  await moderateGuestbook(["hide", "Hidden visitor"], options);
  assert.deepEqual(JSON.parse(await readFile(file, "utf8")), {
    ...initial, hiddenEntries: [...initial.hiddenEntries, { id: hiddenId, name: hiddenEntry.name }],
  });
  await moderateGuestbook(["restore", hiddenId], options);
  assert.deepEqual(JSON.parse(await readFile(file, "utf8")), initial);
  assert.match(output.join("\n"), /deployment/);
  await moderateGuestbook(["list", "hidden"], options);
  assert.match(output.at(-2), /Hidden visitor/);
  assert.doesNotMatch(output.at(-2), /Other visitor/);
});

test("CLI refuses missing or ambiguous names, malformed config, and failed reads without editing the list", async t => {
  const directory = await mkdtemp(join(tmpdir(), "guestbook-moderation-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const file = join(directory, "moderation.json");
  const original = '{"hiddenEntries":[]}\n';
  await writeFile(file, original);
  const options = { file, fetchEntries: async () => [hiddenEntry, { ...otherEntry, name: hiddenEntry.name }], log() {} };
  await assert.rejects(moderateGuestbook(["hide", "Hidden visitor"], options), /Several entries/);
  await assert.rejects(moderateGuestbook(["hide", "Nobody"], options), /No matching entry/);
  await assert.rejects(moderateGuestbook(["hide"], options), /Provide an exact/);
  await assert.rejects(moderateGuestbook(["restore", hiddenId], options), /No matching entry/);
  await assert.rejects(moderateGuestbook(["hide", hiddenId], { ...options, fetchEntries: async () => { throw Error("Offline"); } }), /Offline/);
  assert.equal(await readFile(file, "utf8"), original);
  await writeFile(file, '{"hiddenEntries":[{"name":"Missing ID"}]}');
  await assert.rejects(moderateGuestbook(["hidden"], options), /Expected/);
});
