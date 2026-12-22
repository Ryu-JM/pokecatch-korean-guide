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

  await page.goto(base+"guides/growth-route.html?regression=1",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.querySelectorAll("#growth-cave option").length===6 && document.querySelectorAll("#growth-ladder-summary .rank-card").length===6,{},{timeout:30000});
  assert.ok((await page.locator("#growth-ladder-summary").innerText()).includes("안정 목표"),"cave-specific rank milestones should render");
  assert.equal(await page.locator("#growth-ladder-summary .party-card").count(),12,"each of six ranks should show two underground parties");
  assert.equal(await page.locator("#stages details.stage").count(),7,"each growth phase should be collapsible");
  assert.ok(await page.locator("#stages details.stage[open]").count()>=1,"first growth phase should be expanded by default");
  assert.ok(await page.locator("details.roadmap-panel").count()>=8,"roadmap sections should be collapsible");
  assert.equal(await page.locator('a[href="underground.html#floor-progression"]').count(),0,"roadmap should not send users to a separate underground guide");

  await page.goto(base+"shiny.html?regression=1",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.querySelectorAll("#shiny-list .shiny-row").length>0,{},{timeout:30000});
  assert.equal(await page.locator("#shiny-rarity").count(),0,"rarity sort/filter control should be removed");
  assert.equal(await page.locator("#shiny-list .unscored").count(),0,"unscored Pokémon should not appear");
  assert.ok((await page.locator("#shiny-total").innerText()).trim().length>0);
  assert.deepEqual(errors,[],"uncaught errors: "+JSON.stringify(errors));
  console.log("Guide regression smoke passed: boss data, party replacements, scored shiny-only list.");
} finally { await browser.close(); }
