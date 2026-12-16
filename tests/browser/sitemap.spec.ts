import { test, expect } from "@playwright/test";

test("footer site map opens a directory with working section links", async ({ page }) => {
  await page.goto("/");
  const footer = page.locator("footer");
  await expect(footer).not.toContainText("©");
  await footer.getByRole("link", { name: "site map", exact: true }).click();
  await expect(page).toHaveURL(/\/sitemap$/);
  await expect(page.getByRole("heading", { name: "are you lost?", exact: true })).toBeVisible();
  await expect(page.getByRole("img", { name: "are you lost?", exact: true })).toBeVisible();
  const directory = page.getByRole("navigation", { name: "Site map", exact: true });
  const desktop = await page.evaluate(() => matchMedia("(min-width: 1024px)").matches);
  const academic = directory.getByRole("region", { name: "Main site · Academic", exact: true });
  const personal = directory.getByRole("region", { name: "Main site · Personal", exact: true });
  const elsewhere = directory.getByRole("region", { name: "Elsewhere and contact", exact: true });
  const [academicBounds, personalBounds, elsewhereBounds] = await Promise.all([
    academic.boundingBox(), personal.boundingBox(), elsewhere.boundingBox(),
  ]);
  if (desktop) {
    expect(personalBounds!.x).toBeGreaterThan(academicBounds!.x);
    expect(elsewhereBounds!.x).toBeCloseTo(academicBounds!.x, 0);
    expect(elsewhereBounds!.y).toBeGreaterThan(personalBounds!.y);
  } else if (page.viewportSize()!.width <= 700) {
    expect(personalBounds!.x).toBeCloseTo(academicBounds!.x, 0);
    expect(personalBounds!.y).toBeGreaterThan(academicBounds!.y);
  }
  const linkStyles = await directory.locator(".site-map-links a").evaluateAll(links => links.map(link => {
    const style = getComputedStyle(link);
    return [style.fontFamily, style.fontSize, style.fontWeight, style.fontVariant, style.letterSpacing].join("|");
  }));
  expect(new Set(linkStyles).size).toBe(1);
  const headingStyle = await directory.locator("h2").first().evaluate(el => ({ size: parseFloat(getComputedStyle(el).fontSize), weight: getComputedStyle(el).fontWeight }));
  expect(headingStyle.weight).toBe("600");
  expect(headingStyle.size).toBeCloseTo(13.05);
  expect(await directory.locator(".site-map-links .site-map-links").first().evaluate(el => getComputedStyle(el).borderInlineStartStyle)).toBe("dotted");
  expect(headingStyle.size).toBeGreaterThan(await directory.locator(".site-map-links a").first().evaluate(el => parseFloat(getComputedStyle(el).fontSize)));
  const spoilers = directory.locator(".site-map-spoilers").filter({ has: page.locator("summary").filter({ hasText: "Main site Easter eggs" }) });
  await expect(spoilers).not.toHaveAttribute("open");
  await spoilers.getByText("Main site Easter eggs (spoilers)", { exact: true }).click();
  await expect(spoilers).toHaveAttribute("open", "");
  await expect(spoilers).toContainText("meteor shower");
  const collections = (await directory.getByRole("link", { name: "Collections", exact: true }).boundingBox())!;
  const naturalThings = (await directory.getByRole("link", { name: "Natural Things", exact: true }).boundingBox())!;
  expect(naturalThings.x).toBeGreaterThan(collections.x);
  const headerBounds = (await page.locator(".topbar-content").boundingBox())!;
  const footerBounds = (await page.locator(".footer-content").boundingBox())!;
  expect(footerBounds.x).toBeCloseTo(headerBounds.x, 0);
  expect(footerBounds.width).toBeCloseTo(headerBounds.width, 0);
  await expect(directory.getByRole("link", { name: "Guestbook", exact: true })).toHaveAttribute("href", "/side#guestbook");
  for (const name of ["GitHub", "LinkedIn", "Email", "Pinterest", "stats.fm", "Google Maps", "AniList", "Instagram", "Neocities"]) {
    await expect(directory.getByRole("link", { name, exact: true })).toHaveAttribute("href", /^(https:|mailto:)/);
  }
  await expect(directory.getByRole("link", { name: "Neocities", exact: true })).toHaveAttribute("href", "https://neocities.org/site/nickels");
  await directory.getByRole("link", { name: "Education", exact: true }).click();
  await expect(page).toHaveURL(/\/#education$/);
  await expect(page.locator("#education h2")).toBeVisible();
  expect((await page.locator("#education").boundingBox())!.y).toBeGreaterThanOrEqual(48);
  await page.locator("footer").getByRole("link", { name: "site map", exact: true }).click();
  await directory.getByRole("link", { name: "Photo Gallery", exact: true }).click();
  await expect(page).toHaveURL(/\/side#photo-gallery$/);
  await expect(page.locator("#photo-gallery .photo-gallery-grid")).toBeVisible();
  await page.locator("footer").getByRole("link", { name: "site map", exact: true }).click();
  await page.getByRole("navigation", { name: "Site map", exact: true }).getByRole("link", { name: "Stellar Evolution", exact: true }).click();
  await expect(page).toHaveURL(/\/playground#stellar-evolution$/);
  await expect(page.locator(".stellar-canvas")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("expanding site-map easter eggs keeps the desktop groups in place", async ({ page }) => {
  await page.goto("/sitemap");
  test.skip(!await page.evaluate(() => matchMedia("(min-width: 1024px)").matches), "The desktop directory uses independent columns.");
  const groups = page.getByRole("navigation", { name: "Site map", exact: true }).getByRole("region");
  const positions = () => groups.evaluateAll(sections => sections.map(section => {
    const bounds = section.getBoundingClientRect();
    return { x: bounds.x + scrollX, y: bounds.y + scrollY, width: bounds.width };
  }));
  await expect(groups).toHaveCount(5);
  const before = await positions();
  const spoilers = page.locator(".site-map-spoilers");
  await expect(spoilers).toHaveCount(2);
  for (const disclosure of await spoilers.all()) {
    await disclosure.locator("summary").click();
    await expect(disclosure).toHaveAttribute("open", "");
    expect(await positions()).toEqual(before);
    await disclosure.locator("summary").click();
    await expect(disclosure).not.toHaveAttribute("open");
    expect(await positions()).toEqual(before);
  }
});
