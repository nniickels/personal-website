"use client";
import type { SyntheticEvent } from "react";
import { ThemeToggle } from "./theme-toggle";
import { ResponsiveImage } from "./responsive-image";
import icons from "../generated/media/icons.json";
export type SitePage = "serious" | "fun" | "playground" | "sitemap";
const prefetched = new Set<string>();

function prefetchDestination(event: SyntheticEvent<HTMLElement>) {
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (!link || connection?.saveData || link.origin !== location.origin || link.pathname === location.pathname || prefetched.has(link.href)) return;
  prefetched.add(link.href);
  const hint = document.createElement("link");
  hint.rel = "prefetch";
  hint.as = "document";
  hint.href = link.href;
  document.head.append(hint);
}

export function SiteHeader({ page }: { page: SitePage }) {
  const playLink = (
    <a className="text-btn mode-switch" href="/playground">
      <span className="desktop-only">play</span>
      <span className="mobile-only">play</span>
    </a>
  );
  return (
    <header className="bar topbar" onPointerOver={prefetchDestination} onFocus={prefetchDestination} onTouchStart={prefetchDestination}>
      <div className="container topbar-content">
        <a className="text-btn home-link" href="/" aria-label="Nicole Jiang home">
          <ResponsiveImage asset={icons["/tong-calligraphy.png"]} sizes="22px" alt="" aria-hidden="true" />
          <ResponsiveImage asset={icons["/tong-calligraphy.png"]} sizes="22px" alt="" aria-hidden="true" />
        </a>
        <div className="topbar-actions">
          <nav className="page-links" aria-label="Primary navigation">
            {page !== "playground" && page !== "sitemap" && playLink}
            {page === "playground" || page === "sitemap" ? (
              <>
                <a className="text-btn mode-switch" href="/">
                  <span className="desktop-only">main</span>
                  <span className="mobile-only">main</span>
                </a>
                {page === "sitemap" && playLink}
                <a className="text-btn mode-switch" href="/side">
                  <span className="desktop-only">side</span>
                  <span className="mobile-only">side</span>
                </a>
              </>
            ) : (
              <a
                className="text-btn mode-switch"
                href={page === "serious" ? "/side" : "/"}
                aria-label={`Switch to ${page === "serious" ? "Side" : "Main"}`}
              >
                <span className="desktop-only">{page === "serious" ? "side" : "main"}</span>
                <span className="mobile-only">{page === "serious" ? "side" : "main"}</span>
              </a>
            )}
          </nav>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
