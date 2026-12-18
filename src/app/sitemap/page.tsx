import type { Metadata } from "next";
import { SiteMapButton } from "./site-map-button";
import { SiteHeader } from "../site-header";
import { SiteFooter } from "../site-footer";
import { NightSky } from "../night-sky";
import { sideQuestNavigation } from "../side-quests/data";
import { profileLinks, funLinks } from "../profile-links";

export const metadata: Metadata = {
  title: "Site map — Nicole Jiang",
  description: "An index of Nicole Jiang’s profile, interests, guestbook, and astronomy experiments.",
  alternates: { canonical: "/sitemap" },
  openGraph: {
    type: "website", url: "/sitemap", siteName: "Nicole Jiang",
    title: "Nicole Jiang - Personal Website", description: "Personal website and portfolio.",
    images: [{ url: "/og.png?v=9", width: 1200, height: 630, alt: "Edge-on black hole with a glowing accretion disc" }],
  },
};

const mainSections = [
  ["education", "Education"], ["projects", "Research & Technical Projects"],
  ["talks", "Talks"], ["experience", "Service & Leadership"],
];
const experiments = [
  ["black-hole-growth", "Black-Hole Growth"], ["stellar-evolution", "Stellar Evolution"],
  ["gravitational-lensing", "Gravitational Lensing"], ["orbital-resonance", "Orbital Resonance"],
];
const elsewhereLinks = [...profileLinks, ...funLinks];
const collectionSections = new Set<string>(["#natural-things", "#scrapbook", "#pokemon-cards"]);
const collectionLinks = sideQuestNavigation.filter(item => collectionSections.has(item.href));
const personalLinks = sideQuestNavigation.filter(item => !collectionSections.has(item.href));

export default function SiteMapPage() {
  return <>
    <SiteHeader page="sitemap" />
    <NightSky />
    <main className="container layout site-map-layout">
      <h1 className="site-map-title">
        <span>are you lost?</span>
        <img src="/title-art/are-you-lost.webp" alt="are you lost?" width={516} height={288} />
      </h1>
      <nav className="site-map-groups" aria-label="Site map">
        <div className="site-map-primary">
          <div className="site-map-column">
            <section aria-labelledby="map-academic">
              <h2 id="map-academic">Main site · Academic</h2>
              <ul className="site-map-links">
                <li><a className="text-link" href="/">About me (academic)</a></li>
                {mainSections.map(([id, label]) => <li key={id}><a className="text-link" href={`/#${id}`}>{label}</a></li>)}
                <li><a className="text-link" href="/resume.pdf">Résumé</a></li>
              </ul>
            </section>
            <section aria-labelledby="map-playground">
              <h2 id="map-playground">Main site · Playground</h2>
              <ul className="site-map-links">
                <li><a className="text-link" href="/playground">Playground</a></li>
                {experiments.map(([id, label]) => <li key={id}><a className="text-link" href={`/playground#${id}`}>{label}</a></li>)}
              </ul>
            </section>
          </div>
          <section aria-labelledby="map-personal">
            <h2 id="map-personal">Main site · Personal</h2>
            <ul className="site-map-links">
              <li><a className="text-link" href="/side">About me (personal)</a></li>
              {personalLinks.map(item => <li key={item.href}>
                <a className="text-link" href={`/side${item.href}`}>{item.label}</a>
                {item.href === "#collections" && <ul className="site-map-links">
                  {collectionLinks.map(child => <li key={child.href}><a className="text-link" href={`/side${child.href}`}>{child.label}</a></li>)}
                </ul>}
              </li>)}
            </ul>
          </section>
          <section className="site-map-elsewhere" aria-labelledby="map-elsewhere">
            <h2 id="map-elsewhere">Elsewhere and contact</h2>
            <ul className="site-map-links">
              {elsewhereLinks.map(link => <li key={link.href}><a className="text-link" href={link.href} target={link.href.startsWith("https:") ? "_blank" : undefined} rel={link.href.startsWith("https:") ? "noopener noreferrer" : undefined}>{link.name}</a></li>)}
            </ul>
          </section>
          <details className="site-map-spoilers">
            <summary>Main site Easter eggs <small>(spoilers)</small></summary>
            <ul>
              <li>Dark mode: Background has twinkling stars of different colours and sizes. Occasionally, a shooting star will appear. Catch a shooting star to make a wish.</li>
              <li>On desktop, staying idle for 10 seconds in dark mode triggers a meteor shower. Moving or scrolling ends it.</li>
              <li>Dark-mode special effects are only available on nicolejiang.com; they do not run on the Neocities domain.</li>
              <li>Light mode: Background has grey designs of florals and a butterfly. Experiments in /playground have a telescope viewing monitor overlay and border.</li>
              <li>On mobile and compact layouts: The site adapts to smaller screens and touchscreens, with slightly different styling, feature implementation, and reduced text.</li>
            </ul>
          </details>
        </div>
        <div className="site-map-column site-map-secondary">
          <SiteMapButton />
          <section aria-labelledby="map-neocities">
            <h2 id="map-neocities">Neocities domain <small>(not mobile friendly)</small></h2>
            <ul className="site-map-links">
              <li><a className="text-link" href="https://nickels.neocities.org/">Home</a></li>
              <li><a className="text-link" href="https://nickels.neocities.org/web-finds.html">Web finds</a></li>
              <li><a className="text-link" href="https://nickels.neocities.org/extended-shelf.html">Extended shelf</a></li>
              <li>
                <a className="text-link" href="https://nickels.neocities.org/shrines.html">Shrines</a>
                <ul className="site-map-links">
                  <li><a className="text-link" href="https://nickels.neocities.org/wall.html">Wall</a></li>
                </ul>
              </li>
              <li><a className="text-link" href="https://nickels.neocities.org/not_found.html">Closet</a> <small>(under construction)</small></li>
              <li><a className="text-link" href="https://nickels.neocities.org/not_found.html">Thoughts</a> <small>(under construction)</small></li>
            </ul>
          </section>
          <details className="site-map-spoilers">
            <summary>Neocities Easter eggs <small>(spoilers)</small></summary>
            <ul>
              <li>Cat sounds: Hover over or click the kitten near the title and the kittens under Elsewhere on the homepage. They make different sounds.</li>
              <li>Meteor shower: Hover over the stars near the homepage title, or tab to them and press Enter.</li>
              <li>Record player: Click the vinyl and press Play. The music keeps playing when you follow links between pages with a record in the same tab.</li>
              <li>Guestbook flower: On wide screens, hover over the flower on the left side of the homepage to make it glow. Click it to open the guestbook.</li>
            </ul>
          </details>
        </div>
      </nav>
    </main>
    <SiteFooter hideSitemapLink />
  </>;
}
