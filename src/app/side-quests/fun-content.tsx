"use client";
import type { MouseEvent as ReactMouseEvent, ReactNode } from "react";
import { Fragment, useEffect, useState } from "react";
import type { PublicStatsResponse } from "../../api-stats";
import { ExternalLinkIcon } from "../icons";
import ListeningCoverWheel from "./music-shelf";
import PokemonCardWheel from "./pokemon-shelf";
import ImageGallery from "./image-gallery";
import PlacePostcards from "./place-postcards";
import SiteButtons from "./site-buttons";
import { listeningRankings, galleryPhotos, naturalThingsPhotos, scrapbookPhotos, sideQuestNavigation } from "./data";

const desktopIndexQuery = "(min-width: 701px) and (min-height: 521px), (min-width: 701px) and (pointer: fine)";

function openSideQuestDropdown(target: HTMLElement) {
  if (target.dataset.expandOnNavigate === "all") {
    const dropdowns = target.querySelectorAll<HTMLDetailsElement>("details");
    dropdowns.forEach(dropdown => { dropdown.open = true; });
    return dropdowns[0] ?? null;
  }
  const dropdown = target instanceof HTMLDetailsElement ? target
    : target.dataset.expandOnNavigate === "true" ? target.querySelector<HTMLDetailsElement>(":scope > details") : null;
  if (dropdown) dropdown.open = true;
  return dropdown;
}

function navigateToSideQuestDestination(
  event: ReactMouseEvent<HTMLAnchorElement>,
  href: string,
  onNavigate: (href: string) => void,
) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  const target = document.querySelector(href);
  if (!(target instanceof HTMLElement)) return;
  event.preventDefault();

  openSideQuestDropdown(target);

  window.history.replaceState(null, "", href);
  target.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
  });
  if (matchMedia(desktopIndexQuery).matches) onNavigate(href);
}

function SideQuestIndex() {
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    const desktop = matchMedia(desktopIndexQuery);
    const targets = sideQuestNavigation.flatMap(({ href }) => {
      const section = document.getElementById(href.slice(1));
      return section ? [{ href, section }] : [];
    });
    const first = targets[0];
    if (!first) return;

    const fromBottom = [...targets].reverse();
    let frame = 0;
    const update = () => {
      frame = 0;
      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const line = atBottom ? window.innerHeight : parseFloat(getComputedStyle(first.section).scrollMarginTop) + 4;
      // A jump near the footer may reach the scroll limit before its heading
      // reaches the reading line. Honor the destination while it is in view.
      const anchored = atBottom && targets.find(({ href, section }) => {
        if (href !== location.hash) return false;
        const top = section.getBoundingClientRect().top;
        return top >= 0 && top <= line;
      });
      const visible = fromBottom.find(({ section }) => section.getBoundingClientRect().top <= line);
      setCurrent((anchored || visible || first).href);
    };
    const schedule = () => {
      if (desktop.matches && !frame) frame = requestAnimationFrame(update);
    };
    const changeLayout = () => {
      if (desktop.matches) schedule();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
        setCurrent(null);
      }
    };
    const resize = new ResizeObserver(schedule);
    if (first.section.parentElement) resize.observe(first.section.parentElement);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    desktop.addEventListener("change", changeLayout);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      desktop.removeEventListener("change", changeLayout);
    };
  }, []);

  return (
    <nav className="side-quest-index" aria-label="Side sections">
      <h2 className="side-quest-index-title">About me</h2>
      {sideQuestNavigation.map((item) => (
        <Fragment key={item.href}>
          {item.href === "#buttons" && <h2 className="side-quest-index-title side-quest-index-visitors">For visitors</h2>}
        <a
          className="side-quest-index-link"
          href={item.href}
          aria-current={current === item.href ? "location" : undefined}
          onClick={(event) => navigateToSideQuestDestination(event, item.href, setCurrent)}
        >
          {item.label}
        </a>
        </Fragment>
      ))}
    </nav>
  );
}

export function FunContent({ guestbook }: { guestbook: ReactNode }) {
  useEffect(() => {
    let frame = 0;
    function followHash() {
      let id: string;
      try { id = decodeURIComponent(window.location.hash.slice(1)); }
      catch { return; }
      const target = document.getElementById(id);
      if (!target || !openSideQuestDropdown(target)) return;
      // Hydration and opening the dropdown can change the anchor's layout.
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => target.scrollIntoView({ behavior: "instant" }));
    }
    followHash();
    window.addEventListener("hashchange", followHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", followHash);
    };
  }, []);

  return (
    <div className="side-workspace">
      <SideQuestIndex />
      <SideSections guestbook={guestbook} />
    </div>
  );
}

function SideSections({ guestbook }: { guestbook: ReactNode }) {
  const [stats, setStats] = useState<PublicStatsResponse | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadStats() {
      try {
        const response = await fetch("/api/stats", { signal: controller.signal });
        if (!response.ok) throw new Error(`Stats endpoint returned ${response.status}`);
        setStats((await response.json()) as PublicStatsResponse);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        console.error("Unable to load portfolio stats.");
      }
    }

    void loadStats();
    return () => controller.abort();
  }, []);

  const spotify = stats?.spotify;
  const clashRoyale = stats?.clashRoyale;
  const steam = stats?.steam;

  const formatListeningTime = (playedMs: number) => {
    const hours = playedMs / 3_600_000;
    return hours >= 100 ? Math.round(hours).toLocaleString() : hours.toFixed(1);
  };

  const rankingData = spotify?.status === "ok"
    ? [
        {
          kind: "genres",
          title: "Top 5 Genres",
          count: 5,
          items: spotify.data.genres.map((genre) => ({
            name: genre.name,
            href: null,
            playedMs: genre.playedMs,
          })),
        },
        { kind: "artists", title: "Top 10 Artists", count: 10, items: spotify.data.artists },
        {
          kind: "tracks",
          title: "Top 10 Tracks",
          count: 10,
          items: spotify.data.tracks.map((track) => ({
            name: `${track.name} — ${track.artists.join(", ")}`,
            href: track.href,
            playedMs: track.playedMs,
          })),
        },
      ]
    : listeningRankings.map(({ kind, title, count }) => ({ kind, title, count, items: [] }));

  return (
    <div
      className="mode-content fun-content"
      aria-label="Side content"
    >
      <section className="section" id="photo-gallery" data-expand-on-navigate="true">
        <details className="dropdown-entry photo-gallery-dropdown">
          <summary>
            <h2>Photo Gallery</h2>
            </summary>
          <div className="dropdown-content">
            <p className="placeholder-copy">
              Find me on{" "}
              <a
                className="text-link photo-pinterest-link"
                href="https://www.pinterest.com/nnickelsj/_created/"
                target="_blank"
                rel="noreferrer"
              >
                <strong>Pinterest</strong>
                <ExternalLinkIcon />
              </a>

            </p>
            <ImageGallery photos={galleryPhotos} ariaLabel="PhotoGallery" />
          </div>
        </details>
      </section>

      <section className="section" id="listening">
        <h2>Listening</h2>
        <p className="placeholder-copy listening-text-placeholder">
          Here is some music that I enjoy listening to right now!
        </p>
        <ListeningCoverWheel />
        <p className="data-note">
          {spotify?.status === "ok"
            ? "And here are my lifetime listening statistics by time (in hours) via stats.fm! They rarely budge..."
            : spotify?.message ?? "Loading live data…"}
        </p>
        <div className="listening-rankings">
          {rankingData.map(({ kind, title, count, items }) => {
            const rankingList = (
              <ol>
                {Array.from({ length: count }, (_, index) => index).map((index) => (
                  <li key={index}>
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    {items[index]?.href ? (
                      <a
                        className="text-link"
                        href={items[index].href ?? undefined}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <span className="ranking-link-label">{items[index].name}</span>
                      </a>
                    ) : (
                      <span>{items[index]?.name ?? "—"}</span>
                    )}
                    {items[index] ? (
                      <span className="ranking-time">
                        {formatListeningTime(items[index].playedMs)}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ol>
            );

            return (
              <article className={`ranking-card ranking-card--${kind}`} key={title}>
                {kind === "tracks" ? (
                  <>
                    <h3>{title}</h3>
                    {rankingList}
                  </>
                ) : (
                  <>
                    <div className="desktop-only">
                      <h3>{title}</h3>
                      {rankingList}
                    </div>
                    <details className="dropdown-entry mobile-only">
                      <summary><h3>{title}</h3></summary>
                      {rankingList}
                    </details>
                  </>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section className="section" id="collections" data-expand-on-navigate="all">
        <h2>Collections</h2>
        <div className="dropdown-list">
          <details className="dropdown-entry" id="natural-things">
            <summary>Natural Things</summary>
            <div className="dropdown-content">
              <p className="placeholder-copy">
                I like gardening and plant-keeping, so I collect dried flowers and press them sometimes also. I also like collecting rocks and fossils. Catch me at the beach with a hammer just throwing shale around.
              </p>
              <ImageGallery photos={naturalThingsPhotos} ariaLabel="NaturalThingsGallery" desktopColumns={6} />
            </div>
          </details>
          <details className="dropdown-entry" id="scrapbook">
            <summary>Scrapbook</summary>
            <div className="dropdown-content">
              <p className="placeholder-copy">
                I hoard (and organize) a bunch of junk and like making scrapbooks with it. Everything has sentimental value! Here are some pages I like in particular.
              </p>
              <ImageGallery photos={scrapbookPhotos} ariaLabel="ScrapbookGallery" desktopColumns={3} />
            </div>
          </details>
          <div className="collection-static-entry" id="pokemon-cards">
            <h3>Pokémon Cards</h3>
            <div className="dropdown-content">
              <p className="placeholder-copy">
                Here are some of my favourite Pokémon cards from my collection! You're just going to have to trust that I actually have them.
              </p>
              <PokemonCardWheel />
            </div>
          </div>
        </div>
      </section>

      <PlacePostcards />

      <section className="section" id="gaming">
        <h2>Gaming</h2>
        <ul className="mobile-only interest-list placeholder-copy">
          <li><a className="text-link" href="https://store.steampowered.com/app/208650/Batman_Arkham_Knight/" target="_blank" rel="noreferrer"><strong><cite>Batman: Arkham Knight</cite></strong></a></li>
          <li><a className="text-link" href="https://store.steampowered.com/app/2240620/UNBEATABLE/" target="_blank" rel="noreferrer"><strong><cite>UNBEATABLE</cite></strong></a></li>
          <li><strong><cite>Minecraft</cite></strong></li>
          <li><strong><cite>League of Legends</cite></strong></li>
        </ul>
        <p className="placeholder-copy desktop-only">
          My favourite games include{" "}
          <a
            className="text-link"
            href="https://store.steampowered.com/app/208650/Batman_Arkham_Knight/"
            target="_blank"
            rel="noreferrer"
          >
            <strong><cite>Batman: Arkham Knight</cite></strong>
          </a>{" "}
          and{" "}
          <a
            className="text-link"
            href="https://store.steampowered.com/app/2240620/UNBEATABLE/"
            target="_blank"
            rel="noreferrer"
          >
            <strong><cite>UNBEATABLE</cite></strong>
          </a>. I also enjoy the occasional two-week{" "}
          <strong><cite>Minecraft</cite></strong> phase, and unfortunately have been finding myself
          going back to <strong><cite>League of Legends</cite></strong> more often than I would like
          to admit (though mostly Aram)...
        </p>
        <div className="gaming-widgets">
          <article className="gaming-widget">
            <h3>Clash Royale</h3>
            <p className="gaming-widget-label">Trophies</p>
            <p className="gaming-widget-value" aria-label="Clash Royale trophies">
              {clashRoyale?.status === "ok" ? clashRoyale.data.trophies.toLocaleString() : "—"}
            </p>
            <p className="data-note">
              {clashRoyale?.status === "ok"
                ? <>
                    <span className="clash-player-name">nickel</span>{" "}
                    <span className="clash-player-tag">#PP0U9GRVL</span>
                  </>
                : clashRoyale?.message ?? "Loading live data…"}
            </p>
            <p className="data-note gaming-source">via RoyaleAPI</p>
          </article>
          <article className="gaming-widget">
            <h3>Steam</h3>
            <p className="gaming-widget-label">Recently Played</p>
            {steam?.status === "ok" && steam.data.recentlyPlayed.length === 0 ? (
              <p className="steam-empty-state">
                No games played in the last {steam.data.windowDays} days.
              </p>
            ) : (
              <>
                <ol className="recently-played-placeholder" aria-label="Steam recently played">
                  {steam?.status === "ok"
                    ? steam.data.recentlyPlayed.map((game) => (
                      <li key={game.storeHref}>
                        <a
                          className="text-link"
                          href={game.storeHref}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {game.name}
                        </a>
                      </li>
                    ))
                    : Array.from({ length: 3 }, (_, index) => <li key={index}>—</li>)}
                </ol>
                {steam?.status === "ok" && steam.data.recentlyPlayed.length < 3 && (
                  <p className="steam-empty-state">
                    No other games played in the past {steam.data.windowDays} days.
                  </p>
                )}
              </>
            )}
            <p className="data-note">
              {steam?.status === "ok"
                ? ""
                : steam?.message ?? "Loading live data…"}
            </p>
            <p className="data-note gaming-source">via Steam API</p>
          </article>
        </div>
      </section>

      <section className="section" id="reading">
        <h2>Reading</h2>
        <ul className="mobile-only interest-list placeholder-copy">
          <li><strong><cite>The Book of Laughter and Forgetting</cite></strong> — Milan Kundera (Michael Henry Heim translation)</li>
          <li><strong><cite>Personal Identity</cite></strong> — Derek Parfit (1971)</li>
          <li><a className="text-link" href="https://falseknees.com/about.html" target="_blank" rel="noreferrer"><strong>Joshua Barkman’s works</strong></a></li>
        </ul>
        <p className="placeholder-copy desktop-only">
          My current favourite book is{" "}
          <strong><cite>The Book of Laughter and Forgetting</cite></strong> by Milan Kundera (Michael Henry Heim translation).
          I like his essayistic prose and enjoy reading other books within the realm of literary fiction, philosophical fiction,
          and surrealism. As for papers, I recently read Derek Parfit's 1971 paper on personal identity and took a liking to his theory.
          More casually, I like to read comics and manga also. Some favourites include the{" "}
          <strong><cite>House of Slaughter Vol. 2</cite></strong> and the <strong><cite>Heaven's Design Team</cite></strong> series. I'm also a big fan of all of{""} <strong><cite><a className="text-link" href="https://falseknees.com/about.html" target="_blank" rel="noreferrer">
                Joshua Barkman
              </a></cite></strong>{""}'s works!
        </p>
        </section>

      <section className="section" id="watching">
        <h2 className="desktop-only">Watching</h2>
        <h2 className="mobile-only"><a className="text-link watching-anilist-link" href="https://anilist.co/user/niickels/" target="_blank" rel="noreferrer">Watching<ExternalLinkIcon /></a></h2>
        <ul className="mobile-only interest-list placeholder-copy">
          <li><a className="text-link" href="https://www.youtube.com/@JacobGeller" target="_blank" rel="noreferrer"><strong>Jacob Geller</strong></a></li>
          <li><a className="text-link" href="https://www.youtube.com/@DarylTalksGames" target="_blank" rel="noreferrer"><strong>Daryl Talks Games</strong></a></li>
          <li><strong><cite>Mononoke</cite></strong> (2007)</li>
          <li><strong><cite>BoJack Horseman</cite></strong></li>
        </ul>
        <p className="placeholder-copy desktop-only">
          My favourite YouTube channels are{" "}
          <strong>
            <cite>
              <a className="text-link" href="https://www.youtube.com/@JacobGeller" target="_blank" rel="noreferrer">
                Jacob Geller
              </a>
            </cite>
          </strong>{" "}
          and{" "}
          <strong>
            <cite>
              <a className="text-link" href="https://www.youtube.com/@DarylTalksGames" target="_blank" rel="noreferrer">
                Daryl Talks Games
              </a>
            </cite>
          </strong>.{" "}
          If you like video essays about video games and/or philosophy and psychology, I highly recommend! I also really like{" "}
          <strong><cite>BoJack Horseman</cite></strong> and the 2007 anime <strong><cite>Mononoke</cite></strong>.{" "}
          Find me on{" "}
          <a className="text-link watching-anilist-link" href="https://anilist.co/user/niickels/" target="_blank" rel="noreferrer"><strong>AniList</strong><ExternalLinkIcon /></a>
        </p>
      </section>

      <SiteButtons />
      {guestbook}
    </div>
  );
}
