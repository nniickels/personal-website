import { readFile, writeFile, rename, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";

const configFile = new URL("../src/guestbook-moderation.json", import.meta.url);
const help = `Guestbook moderation (run from the repository root)

  npm run guestbook -- list [search]       Review live entries, including their IDs
  npm run guestbook -- hide "Exact Name"   Hide one visitor's entry
  npm run guestbook -- hide <entry-id>     Hide a specific entry when names repeat
  npm run guestbook -- hidden             Show the local hide list
  npm run guestbook -- restore <entry-id>  Undo a hide

Hide and restore edit src/guestbook-moderation.json locally.
Commit and push that file, then wait for the normal site deployment.
Both the sticker and history row are hidden; the stored record is preserved.
No Cloudflare login or moderation password is needed for these commands.`;

function validateConfig(config) {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!config || !Array.isArray(config.hiddenEntries) || config.hiddenEntries.some(entry =>
    !entry || typeof entry.id !== "string" || !uuid.test(entry.id) || typeof entry.name !== "string")) {
    throw new Error('Expected "hiddenEntries" to contain objects with a UUID "id" and a "name".');
  }
}

function select(entries, selector) {
  const folded = selector.normalize("NFC").toLowerCase();
  const matches = entries.filter(entry => entry.id === selector || entry.name.normalize("NFC").toLowerCase() === folded);
  if (matches.length !== 1) throw new Error(matches.length
    ? "Several entries have that name. Run list and use the exact entry ID. Nothing changed."
    : "No matching entry. Run list (or hidden for restores) and check the name or ID. Nothing changed.");
  return matches[0];
}

export async function moderateGuestbook(args, { file = configFile, fetchEntries = async () => {
  const response = await fetch("https://nicolejiang.com/api/guestbook", { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`Guestbook request failed (${response.status}). Nothing changed.`);
  const body = await response.json();
  if (!Array.isArray(body.entries)) throw new Error("Invalid guestbook response. Nothing changed.");
  return body.entries;
}, log = console.log } = {}) {
  const [command, ...rest] = args;
  if (!command || ["help", "--help", "-h"].includes(command)) { log(help); return; }
  if (!["list", "hide", "hidden", "restore"].includes(command)) throw new Error("Unknown command. Use npm run guestbook -- help.");
  const selector = rest.join(" ").trim();
  if (["hide", "restore"].includes(command) && !selector) throw new Error("Provide an exact visitor name or entry ID. Nothing changed.");
  if (command === "hidden" && rest.length) throw new Error("hidden takes no arguments.");
  const original = await readFile(file, "utf8");
  const config = JSON.parse(original);
  validateConfig(config);
  if (command === "hidden") { log(JSON.stringify(config.hiddenEntries, null, 2)); return; }
  if (command === "list") {
    const entries = await fetchEntries();
    const needle = selector.toLowerCase();
    const matches = entries.filter(entry => JSON.stringify(entry).toLowerCase().includes(needle));
    log(JSON.stringify(matches, null, 2));
    log(`${matches.length} matching live entries. Local hides take effect after deployment.`);
    return;
  }
  let selected;
  if (command === "hide") {
    selected = select(await fetchEntries(), selector);
    if (config.hiddenEntries.some(entry => entry.id === selected.id)) { log("Already on the hide list. Deploy the latest file if it is still visible."); return; }
    config.hiddenEntries.push({ id: selected.id, name: selected.name });
  } else {
    selected = select(config.hiddenEntries, selector);
    config.hiddenEntries = config.hiddenEntries.filter(entry => entry.id !== selected.id);
  }
  validateConfig(config);
  // Stage beside the destination so an interrupted write cannot truncate the list.
  const temporary = file instanceof URL ? new URL(file) : pathToFileURL(file);
  temporary.pathname += `.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, JSON.stringify(config, null, 2) + "\n", { flag: "wx" });
    if (await readFile(file, "utf8") !== original) throw new Error("Moderation file changed during this command. Retry; nothing was overwritten.");
    await rename(temporary, file);
  } finally { await unlink(temporary).catch(error => { if (error.code !== "ENOENT") throw error; }); }
  log(`${command === "hide" ? "Added to hide list" : "Removed from hide list"}: ${JSON.stringify(selected.name)} (${selected.id}).`);
  log("Commit and push src/guestbook-moderation.json, then wait for the normal site deployment. No stored entries were deleted.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { await moderateGuestbook(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
