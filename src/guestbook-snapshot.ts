import type { GuestbookEntry } from "./guestbook-model";
import type { GuestbookNamespace } from "./guestbook-store";

export const guestbookObjectName = "side-landscape-v1";
export type GuestbookSnapshot = { entries: GuestbookEntry[]; loadedAt: number };

export async function readGuestbookSnapshot(namespace?: GuestbookNamespace, timeoutMs = 1500): Promise<GuestbookSnapshot | undefined> {
  if (!namespace) return;
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      (async () => {
        const response = await namespace.get(namespace.idFromName(guestbookObjectName))
          .fetch(new Request("https://guestbook.internal/", { signal: controller.signal }));
        if (!response.ok) throw new Error("Guestbook snapshot unavailable");
        const data = await response.json() as { entries: GuestbookEntry[] };
        if (!Array.isArray(data.entries)) throw new Error("Invalid guestbook snapshot");
        return { entries: data.entries, loadedAt: Date.now() };
      })(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Guestbook snapshot timed out")), timeoutMs);
      }),
    ]);
  } catch {
    // An unavailable snapshot falls back to the existing browser fetch.
    return;
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}
