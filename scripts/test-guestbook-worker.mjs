// Production Workers-runtime fixture. All data lives in a disposable local store.
import { readFile, writeFile, rm } from "node:fs/promises";
import { spawn } from "node:child_process";

const port = process.argv[2] || "4191";
if (!/^\d+$/.test(port)) throw new Error("Expected a local test port");
const configPath = "dist/server/guestbook-streaming-test.json";
const config = JSON.parse(await readFile("dist/server/wrangler.json", "utf8"));
config.main = "guestbook-streaming-test.mjs";
config.name += "-streaming-test";
await writeFile("dist/server/guestbook-streaming-test.mjs", `
export { default } from "./index.js";
import { Guestbook as OriginalGuestbook } from "./index.js";
export class Guestbook extends OriginalGuestbook {
  async fetch(request) {
    if (request.method === "GET") await new Promise(resolve => setTimeout(resolve, 650));
    return super.fetch(request);
  }
}
`);
await writeFile(configPath, JSON.stringify(config));
const storage = ".wrangler/state/guestbook-streaming-test";
await rm(storage, { recursive: true, force: true });
const child = spawn(process.execPath, ["node_modules/wrangler/bin/wrangler.js", "dev",
  "--config", configPath, "--local", "--ip", "127.0.0.1", "--port", port,
  "--inspector-port", "0", "--persist-to", storage, "--log-level", "error"], { stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
child.on("exit", code => { process.exitCode = code ?? 1; });
