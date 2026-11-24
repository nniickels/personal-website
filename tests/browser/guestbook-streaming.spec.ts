import { test, expect } from "@playwright/test";

// This suite needs the real local Worker binding, not the Node preview fallback.
test.skip(!process.env.GUESTBOOK_WORKER_TEST, "Run with guestbook-streaming.config.ts");

test.beforeAll(async ({ request, baseURL }) => {
  if (baseURL !== "http://127.0.0.1:4191") throw new Error("Fixtures are restricted to the disposable local Worker");
  const stickers = ["daisy", "fern", "mossy-rock", "mushroom", "bloodroot", "lavender", "tulip", "columbine",
    "sweet-peas", "snapdragon", "dahlia", "peony", "pansies", "calla-lily", "pink-orchid", "sunflower"];
  for (const [i, sticker] of stickers.entries()) {
    const response = await request.post("/api/guestbook", { headers: { Origin: baseURL }, data: {
      id: `11111111-1111-4111-8111-${(i + 1).toString(16).padStart(12, "0")}`,
      sticker, name: `Visitor ${i + 1}`, x: .3 + (i % 4) * .03, y: .75 + Math.floor(i / 4) * .025,
    } });
    expect(response.ok(), await response.text()).toBe(true);
  }
});

test("direct guestbook content streams before application JavaScript and hydrates without a duplicate fetch", async ({ page }) => {
  await page.clock.install();
  await page.route("**/gc/**", route => route.fulfill({ body: "" }));
  await page.route("https://webring.ca/**", route => route.fulfill({ body: "" }));
  await page.route("**/api/stats", route => route.fulfill({ json: {} }));
  let release!: () => void;
  const scripts = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/_next/static/**/*.js", async route => { await scripts; await route.continue(); });
  let apiRequests = 0;
  const errors: string[] = [];
  page.on("request", request => { if (request.url().endsWith("/api/guestbook")) apiRequests++; });
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error" && /hydrat|didn't match/i.test(message.text())) errors.push(message.text()); });
  try {
    await page.goto("/side#guestbook", { waitUntil: "commit" });
    const section = page.locator("#guestbook:visible");
    await expect(page.locator("#guestbook")).toHaveCount(1);
    await expect(section.locator(".guestbook-placed").first()).toBeVisible();
    await expect(section.locator(".guestbook-placed")).toHaveCount(16);
    await expect(section.locator(".guestbook-history tbody tr")).toHaveCount(16);
    await expect(section.locator(".guestbook-count")).toHaveText("16 stickers placed");
    await expect(section.getByRole("heading", { name: "Guestbook", exact: true })).toBeInViewport();
    await expect.poll(() => section.locator(".guestbook-placed img").evaluateAll(images =>
      images.every(image => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
    expect(apiRequests).toBe(0);
    await expect(section.locator("time").first()).toContainText("UTC");
    release();
    await expect(section.locator("time").first()).not.toContainText("UTC");
    const time = section.locator("time").first();
    const expected = await time.evaluate(el => new Intl.DateTimeFormat(undefined, {
      month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: true,
    }).format(new Date(el.getAttribute("datetime")!)).replace(",", ""));
    await expect(time).toHaveText(expected);
    expect(apiRequests).toBe(0);
    await page.getByRole("button", { name: "Oxeye daisy", exact: true }).click();
    await expect(page.getByRole("button", { name: "Oxeye daisy", exact: true })).toHaveAttribute("aria-pressed", "true");
    await page.clock.fastForward(20_000);
    await expect.poll(() => apiRequests).toBe(1);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.clock.runFor(100);
    await page.clock.fastForward(60_000);
    expect(apiRequests).toBe(1);
    expect(errors).toEqual([]);
  } finally { release(); }
});

test("the rest of Side streams without waiting for the guestbook read", async ({ baseURL }) => {
  const response = await fetch(baseURL + "/side", { headers: { "User-Agent": "Mozilla/5.0", "Accept-Encoding": "gzip" } });
  expect(response.headers.get("content-encoding")).toBe("gzip");
  const reader = response.body!.getReader();
  let text = "";
  let firstChunkHadEntries: boolean | undefined;
  let shellAt = 0;
  let entriesAt = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    text += new TextDecoder().decode(value);
    if (firstChunkHadEntries === undefined && text.includes("<h1")) {
      firstChunkHadEntries = text.includes('class="guestbook-placed"');
      shellAt = performance.now();
    }
    if (!entriesAt && text.includes('class="guestbook-placed"')) entriesAt = performance.now();
  }
  expect(firstChunkHadEntries).toBe(false);
  expect(entriesAt - shellAt).toBeGreaterThan(400);
  expect(text).toContain('class="guestbook-placed"');
  expect(text).toContain("Visitor 16");
});
