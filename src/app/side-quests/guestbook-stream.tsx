import { Suspense } from "react";
import Guestbook from "./guestbook";
import { readGuestbookSnapshot } from "../../guestbook-snapshot";

async function InitialGuestbook() {
  try {
    // Workers exposes bindings directly. Node's production preview falls back
    // to the existing browser fetch when this native module is unavailable.
    const { env } = await import("cloudflare:workers");
    const snapshot = await readGuestbookSnapshot(env.GUESTBOOK);
    if (snapshot) return <Guestbook initialEntries={snapshot.entries} initialLoadedAt={snapshot.loadedAt} />;
  } catch {
    // Release the boundary and let the browser retry rather than hold the UI.
  }
  return <Guestbook />;
}

export default function GuestbookStream() {
  return (
    <div id="guestbook" className="guestbook-anchor">
      <Suspense fallback={<Guestbook snapshotPending />}><InitialGuestbook /></Suspense>
    </div>
  );
}
