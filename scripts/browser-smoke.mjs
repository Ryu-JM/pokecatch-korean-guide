import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = "https://ryu-jm.github.io/pokecatch-korean-guide/";
const pages = [
  "", "roadmap.html", "farming.html", "dex.html", "shiny.html", "strategies.html", "simulator.html",
  "guides/index.html", "guides/core-growth.html", "guides/growth-route.html",
  "guides/regional-progression.html", "guides/core-pokemon-pools.html",
  "guides/rank-priority.html", "guides/rank-up-priority.html",
  "guides/taste-priority.html", "guides/flavor-priority.html",
  "guides/shiny-priority.html", "guides/shiny-rank-priority.html",
  "guides/type-tier-list.html", "guides/shiny-trade.html",
  "guides/legendary-challenges.html", "guides/legendary-route.html",
  "guides/bloc-boss.html", "guides/candy-factory.html", "guides/chapter-raids.html",
  "guides/underground.html", "guides/underground-box.html",
  "guides/world-boss.html", "guides/idle-farming.html", "guides/daily-raids.html",
  "tools/box.html", "tools/win-rate.html",
  "reference/legendary-obtaining.html", "reference/mega.html",
  "reference/boss-aura.html", "reference/friend-safari.html",
  "reference/honey-tree.html", "reference/casino.html",
  "reference/evolutions.html", "reference/secrets.html",
  "reference/trade-market.html", "reference/pokedex.html"
];

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
const failures = [];
let current = "";
page.on("pageerror", error => failures.push({ page: current, kind: "pageerror", message: error.message }));
page.on("response", response => {
  const url = response.url();
  if (current !== "404" && url.startsWith(base) && response.status() >= 400) {
    failures.push({ page: current, kind: "http", status: response.status(), url });
  }
});
page.on("requestfailed", request => {
  if (request.url().startsWith(base)) {
    failures.push({ page: current, kind: "requestfailed", url: request.url(), error: request.failure()?.errorText });
  }
});

for (const path of pages) {
  current = path || "/";
  const response = await page.goto(base + path + "?browser-smoke=1", { waitUntil: "domcontentloaded", timeout: 45000 });
  assert.ok(response && response.status() < 400, current + " should load (HTTP " + response?.status() + ")");
  await page.waitForTimeout(700);
  // Leaving while images still download would report them as aborted.
  await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  const title = await page.title();
  assert.ok(title.trim().length > 0, current + " should have a document title");
  const bodyText = await page.locator("body").innerText().catch(() => "");
  assert.ok(bodyText.trim().length > 0, current + " should render visible body content");
}

current = "404";
const missing = await page.goto(base + "this-page-should-not-exist.html?browser-smoke=1", { waitUntil: "domcontentloaded", timeout: 45000 });
assert.ok(missing && missing.status() === 404, "missing route should return HTTP 404");
assert.ok(await page.getByText("페이지를 찾을 수 없어요.").count(), "404 page should render Korean not-found message");
const homeLink = page.locator('a[href="/pokecatch-korean-guide/"]').last();
assert.equal(await homeLink.count(), 1, "404 home link should stay within project path");
const css = await page.locator('link[rel="stylesheet"][href$="/style.css"]').getAttribute("href");
assert.ok(css?.startsWith("/pokecatch-korean-guide/"), "404 stylesheet should use project path");

await browser.close();
assert.deepEqual(failures, [], "no local resource failures or uncaught page errors: " + JSON.stringify(failures, null, 2));
console.log("Browser smoke passed: " + pages.length + " pages, 404 behavior, local resources and uncaught JavaScript errors.");
