import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = "https://ryu-jm.github.io/pokecatch-korean-guide/";
const browser = await chromium.launch({headless:true});
const page = await browser.newPage({viewport:{width:1365,height:900}});
const errors=[];
page.on("pageerror",e=>errors.push(e.message));
try {
  await page.goto(base+"guides/legendary-challenges.html?regression=1",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.querySelectorAll("#boss-list [data-id]").length>0,{},{timeout:30000});
  assert.ok((await page.locator("#boss-count").innerText()).includes("/"));
  await page.locator("#teams .replacement-box").first().waitFor({state:"attached",timeout:15000});
  await page.locator("#teams .replacement-box summary").first().click();
  assert.ok(await page.locator("#teams .replacement-row").count()>0,"party replacement candidates should be available");

  await page.goto(base+"guides/world-boss.html?regression=1",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.querySelectorAll("#pool option").length>0 && document.querySelectorAll("#tier option").length>0,{},{timeout:30000});
  assert.ok((await page.locator("#capture").innerText()).includes("포획 확률"),"World boss data should render");

  await page.goto(base+"guides/bloc-boss.html?regression=1",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.querySelectorAll("#boss option").length>0,{},{timeout:30000});
  assert.ok((await page.locator("#detail").innerText()).includes("추천 파티"),"Block boss detail should render");

  await page.goto(base+"guides/roadmap.html?regression=1",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.querySelectorAll("#region-list .region-panel").length===6 && document.querySelectorAll("#region-list .region-panel:first-child .chapter").length===14,{},{timeout:30000});
  assert.equal(await page.locator("#region-list .region-panel").count(),6,"roadmap should contain six in-page region accordions");
  assert.equal(await page.locator("#region-list .region-panel:first-child .chapter").count(),14,"Kanto should render all 14 chapters");
  const firstChapter=page.locator("#region-list .region-panel:first-child .chapter").first();
  await firstChapter.locator("summary").click();
  await firstChapter.locator(".branch-content .party").first().waitFor({state:"attached",timeout:15000});
  assert.ok(await firstChapter.locator(".enemy-row .mon-card").count()>0,"chapter opponent party should render");
  assert.ok(await firstChapter.locator(".party .mon-card").count()>=6,"recommended party should render six Pokémon");
  assert.ok(await firstChapter.locator(".pokemon-list .pokemon-pill").count()>0,"chapter obtainable Pokémon should render when habitat data exists");
  await page.locator("#chapter-search").fill("웅");
  assert.ok(await page.locator("#region-list .chapter:visible").count()>0,"chapter search should filter the in-page roadmap");
  await page.locator("#chapter-search").fill("성도");
  await page.waitForFunction(()=>document.querySelectorAll("#region-list .region-panel:nth-child(2) .chapter").length===17,{},{timeout:30000});
  await page.locator("#region-list .region-panel:nth-child(2) > summary").click();
  assert.equal(await page.locator("#region-list .region-panel:nth-child(2) .chapter:visible").count(),17,"search should load and reveal all Johto chapters");
  assert.equal(await page.locator('main a[href*="regional-progression"],main a[href*="underground.html"],main a[href*="bloc-boss.html"],main a[href*="candy-factory.html"]').count(),0,"roadmap content should not navigate to separate guide pages");
  assert.equal(await page.locator("#growth .rm-stage").count(),4,"growth content should be contained in collapsible roadmap panels");

  await page.goto(base+"shiny.html?regression=1",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.querySelectorAll("#shiny-list .shiny-row").length>0,{},{timeout:30000});
  assert.equal(await page.locator("#shiny-rarity").count(),0,"rarity sort/filter control should be removed");
  assert.equal(await page.locator("#shiny-list .unscored").count(),0,"unscored Pokémon should not appear");
  assert.ok((await page.locator("#shiny-total").innerText()).trim().length>0);
  assert.deepEqual(errors,[],"uncaught errors: "+JSON.stringify(errors));
  console.log("Guide regression smoke passed: boss data, party replacements, scored shiny-only list.");
} finally { await browser.close(); }
