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
  await page.goto(base + "guides/underground-box.html?worker-smoke=1", { waitUntil: "domcontentloaded" });
  await page.locator("#box-file").waitFor({ state: "visible" });

  // Reject malformed imports before running the actual Worker.
  await page.locator("#box-file").setInputFiles({
    name: "invalid-box.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ format: "wrong", mons: [] }))
  });
  await page.waitForFunction(() => document.querySelector("#status")?.textContent.includes("파일 오류"));
  assert.match(await page.locator("#status").innerText(), /지원하지 않는 Box JSON 형식/);

  await page.locator("#box-file").setInputFiles({
    name: "synthetic-box.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(fixture))
  });
  await page.waitForFunction(() => document.querySelector("#file-info")?.textContent.includes("6마리 불러옴"));
  await page.locator("#themes input").first().check();
  await page.locator("#run").click();

  await page.waitForFunction(() => {
    const status = document.querySelector("#status")?.textContent || "";
    return !document.querySelector("#run")?.disabled ||
      status.includes("계산 실패") || status.includes("파일 오류");
  }, null, { timeout: 180000 });

  const status = await page.locator("#status").innerText();
  const resultVisible = await page.locator("#result").isVisible();
  assert.ok(resultVisible, "Worker should return a plan and render the result. Status: " + status);
  assert.ok(await page.locator("#trip-list .trip").count() > 0, "At least one expedition should be rendered");
  assert.ok((await page.locator("#summary").innerText()).includes("예상"), "Summary metrics should render");
  assert.deepEqual(errors, [], "No uncaught browser errors: " + JSON.stringify(errors));
  console.log("Box Worker browser smoke passed: invalid import rejection, synthetic Box import, Worker computation and rendered expedition plan.");
} finally {
  await browser.close();
}
