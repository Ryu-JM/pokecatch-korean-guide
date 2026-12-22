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
  const growthStages=page.locator("#growth .rm-stage");
  await growthStages.nth(0).locator("summary").click();
  await page.waitForFunction(()=>document.querySelectorAll("#rm-cave option").length===6 && document.querySelectorAll("#rm-rank option").length===6,{},{timeout:30000});
  assert.equal(await page.locator("#rm-cave-teams .party").count(),2,"underground should show a primary and alternate party");
  await page.locator("#rm-rank").selectOption("r5");
  await page.locator("#rm-start-floor").selectOption("100");
  assert.ok((await page.locator("#rm-cave-teams").innerText()).includes("100F"),"underground result should update for selected starting floor");
  await growthStages.nth(1).locator("summary").click();
  await page.waitForFunction(()=>document.querySelectorAll("#rm-bloc-boss option").length===16,{},{timeout:30000});
  await page.locator("#rm-bloc-rank").selectOption("r5");
  assert.equal(await page.locator("#rm-bloc-result .mon-card").count(),10,"bloc boss should render ten recommended Pokémon");
  await growthStages.nth(2).locator("summary").click();
  await page.waitForFunction(()=>document.querySelectorAll("#rm-candy-type option").length===18,{},{timeout:30000});
  await page.locator("#rm-candy-tier").selectOption("r5");
  assert.equal(await page.locator("#rm-candy-result .mon-card").count(),6,"candy factory should render six Pokémon for the selected tier");
  await growthStages.nth(3).locator("summary").click();
  await page.waitForFunction(()=>document.querySelectorAll("#core-roadmap .rm-tile").length>=11,{},{timeout:30000});
  assert.ok((await page.locator("#core-roadmap").innerText()).includes("1/8"),"core growth should show the correct shiny egg rate");
  assert.deepEqual(errors,[],"uncaught errors: "+JSON.stringify(errors));

  await page.goto(base+"shiny.html?regression=1",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.querySelectorAll("#shiny-list .shiny-row").length>0,{},{timeout:30000});
  assert.equal(await page.locator("#shiny-rarity").count(),0,"rarity sort/filter control should be removed");
  assert.equal(await page.locator("#shiny-list .unscored").count(),0,"unscored Pokémon should not appear");
  assert.ok((await page.locator("#shiny-total").innerText()).trim().length>0);
  assert.deepEqual(errors,[],"uncaught errors: "+JSON.stringify(errors));
  console.log("Guide regression smoke passed: story regions, chapter parties, underground, bloc boss, candy factory, growth systems, and shiny guide.");
} finally { await browser.close(); }
