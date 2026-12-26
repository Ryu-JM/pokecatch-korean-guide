import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = "https://ryu-jm.github.io/pokecatch-korean-guide/";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
const errors = [];
page.on("pageerror", e => errors.push(e.message));

const fixture = {
  format: "pc-box-1",
  autoSwitch: false,
  shinyDex: [],
  linkTo: "legacy-region-token",
  underground: { extra: 0, slots: 1, best: 1 },
  mons: [6, 25, 94, 130, 149, 248].map(id => ({
    id, level: 100, rank: 0, shiny: false, source: "box",
    away: true, up: {}, h: "", ban: []
  }))
};

try {
  // Reject malformed imports, then import a real one through the Box page.
  await page.goto(base + "tools/box.html?worker-smoke=1", { waitUntil: "domcontentloaded" });
  const pick = (name, data) => page.locator("#file").setInputFiles({ name, mimeType: "application/json", buffer: Buffer.from(JSON.stringify(data)) });
  await pick("invalid-box.json", { format: "wrong", mons: [] });
  await page.waitForFunction(() => document.querySelector("#status")?.textContent.includes("가져오기 실패"));
  page.once("dialog", dialog => dialog.accept());
  await pick("synthetic-box.json", fixture);
  await page.waitForFunction(() => document.querySelector("#status")?.textContent.includes("6마리를 가져왔어요"));

  await page.goto(base + "underground.html?worker-smoke=1", { waitUntil: "domcontentloaded" });
  await page.locator("[data-cave]").first().click();
  await page.locator("#calc [data-calc]").click();
  await page.waitForSelector("#plan .source", { timeout: 180000 });
  assert.ok(await page.locator("#plan .trip").count() > 0, "At least one expedition should be rendered");
  assert.equal(await page.locator("[data-start]").count(), 1, "Only the unlocked start floor should be offered");
  assert.deepEqual(errors, [], "No uncaught browser errors: " + JSON.stringify(errors));
  console.log("Box Worker browser smoke passed: invalid import rejection, synthetic Box import, Worker computation and rendered expedition plan.");
} finally {
  await browser.close();
}
