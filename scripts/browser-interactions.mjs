import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = "https://ryu-jm.github.io/pokecatch-korean-guide/";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
const errors = [];
page.on("pageerror", e => errors.push(e.message));

try {
  // Pokédex: data load, text search, filter reset and detail modal.
  await page.goto(base + "dex.html?interaction-smoke=1", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.querySelectorAll("#dex-grid .dex-card").length > 0, null, { timeout: 20000 });
  const initial = await page.locator("#shown-count").innerText();
  assert.ok(initial.trim().length, "Pokédex count should be populated");
  await page.locator("#dex-search").fill("피카츄");
  await page.waitForTimeout(250);
  assert.ok(await page.locator("#dex-grid .dex-card").count() > 0, "Korean name search should return cards");
  await page.locator("#dex-grid .dex-card").first().click();
  await page.waitForFunction(() => document.querySelector("#pokemon-modal")?.getAttribute("aria-hidden") === "false");
  assert.ok((await page.locator("#modal-content").innerText()).trim().length > 0, "Pokémon detail should render");
  await page.locator("#pokemon-modal .modal-close").click();
  await page.locator("#dex-search").fill("큐레무");
  await page.waitForTimeout(200);
  const kyuremCard = page.locator("#dex-grid .dex-card").filter({ hasText: "큐레무" }).first();
  if (await kyuremCard.count()) {
    await kyuremCard.locator("details").first().locator("summary").click();
    const acquisition = await kyuremCard.locator(".dex-acquisition").innerText();
    assert.ok(acquisition.length > 0, "Legendary acquisition information should render");
    assert.doesNotMatch(acquisition, /[A-Za-z]{3,}/, "Legendary acquisition text should be Korean-localized");
  }
  await page.locator("#pokemon-modal .modal-close").click();
  await page.locator("#reset-filters").click();
  await page.waitForTimeout(150);
  assert.ok(await page.locator("#dex-grid .dex-card").count() > 0, "Reset should restore results");

  // Strategies: boss records use foeId (not id); verify selectors and detail never render No.undefined.
  await page.goto(base + "strategies.html?interaction-smoke=1", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.querySelectorAll("#boss-select option").length > 0 && document.querySelector("#boss-detail h3"), null, { timeout: 20000 });
  assert.ok(await page.locator("#boss-select option").count() > 1, "Boss selector should populate from boss dataset");
  assert.ok(!(await page.locator("#boss-select").innerText()).includes("No.undefined"), "Boss options should have valid names");
  assert.ok(!(await page.locator("#boss-detail").innerText()).includes("No.undefined"), "Boss detail should have valid name");
  await page.locator("#boss-select").selectOption({ index: 1 });
  await page.waitForTimeout(100);
  assert.ok(!(await page.locator("#boss-detail").innerText()).includes("No.undefined"), "Changing boss should keep a valid name");
  await page.locator("#boss-tier").selectOption({ index: 1 });
  await page.waitForTimeout(100);
  assert.ok(!(await page.locator("#boss-detail").innerText()).includes("No.undefined"), "Changing boss tier should keep a valid name");
  await page.locator("#boss-kind").selectOption("zone");
  const kyuremOption = page.locator('#boss-select option[value="646"]');
  if (await kyuremOption.count()) {
    await page.locator("#boss-select").selectOption("646");
    await page.waitForTimeout(100);
    const forms = await page.locator("#boss-detail .boss-forms").innerText();
    assert.match(forms, /다른 폼 2종/, "Kyurem alternate forms should be listed");
    assert.match(forms, /블랙큐레무|블랙큐레무/, "Black Kyurem should be localized");
  }

  // Simulator: verify dynamic party and duel-specific enemy controls.
  await page.goto(base + "simulator.html?interaction-smoke=1", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.querySelectorAll("#team .member").length > 0, null, { timeout: 20000 });
  const teamCount = await page.locator("#team .member").count();
  assert.ok(teamCount >= 1, "Simulator should render a default party");
  await page.locator("#mode").selectOption("duel");
  await page.waitForFunction(() => !document.querySelector("#enemy-panel").hidden);
  assert.ok(await page.locator("#enemy-team .member").count() > 0, "Duel mode should render enemy party");
  await page.locator("#enemy-count").selectOption("2");
  assert.equal(await page.locator("#enemy-team .member").count(), 2, "Enemy count selector should resize party");
  await page.locator("#mode").selectOption("elite");
  await page.waitForFunction(() => document.querySelector("#enemy-panel").hidden);

  await page.locator("#mode").selectOption("zone");
  await page.locator("#runs").selectOption("100");
  await page.locator("#start").click();
  await page.waitForFunction(() => !document.querySelector("#output").hidden && document.querySelector("#rate")?.textContent !== "—", null, { timeout: 60000 });
  const rateText = await page.locator("#rate").innerText();
  assert.match(rateText, /^\d+(?:\.\d+)?%$/, "Simulator should return a formatted win rate");
  assert.ok((await page.locator("#damage").innerText()).trim().length > 0, "Simulator should calculate average damage");

  assert.deepEqual(errors, [], "No uncaught browser errors: " + JSON.stringify(errors));
  console.log("Browser interaction smoke passed: Pokédex search/detail/reset and simulator party/duel controls.");
} finally {
  await browser.close();
}
