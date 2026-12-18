"use client";

import { useRef, useState } from "react";
import { embedCode, ownButton } from "../site-button";

export function SiteMapButton() {
  const code = useRef<HTMLElement>(null);
  const [status, setStatus] = useState("");
  return (
    <div className="site-map-button">
      <p>My Buttons <a className="text-link" href="https://nickels.neocities.org/my-buttons.html?from=sitemap" target="_blank" rel="noopener noreferrer" aria-label="See more button designs">see more</a></p>
      <div className="site-map-button-row">
        <a href={ownButton.href} download aria-label="Download the Nickels site button">
          <img src={ownButton.href} width={88} height={31} alt="Nickels" />
        </a>
        <div className="site-link-embed">
          <pre tabIndex={0} aria-label="HTML embed code"><code ref={code}>{embedCode}</code></pre>
          <button className="site-link-copy" type="button" aria-label="Copy embed code" title={status || "Copy embed code"} onClick={async () => {
            try {
              await navigator.clipboard.writeText(embedCode);
              setStatus("Embed code copied.");
            } catch {
              const range = document.createRange();
              if (code.current) {
                range.selectNodeContents(code.current);
                const selection = window.getSelection();
                selection?.removeAllRanges();
                selection?.addRange(range);
              }
              setStatus("Code selected. Use your copy shortcut.");
            }
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              {status === "Embed code copied." ? <path d="m5 12 4 4L19 6" /> : <><rect x="8" y="8" width="12" height="13" rx="1" /><path d="M16 8V3H4v13h4" /></>}
            </svg>
          </button>
          <span className="visually-hidden" role="status">{status}</span>
        </div>
      </div>
    </div>
  );
}
