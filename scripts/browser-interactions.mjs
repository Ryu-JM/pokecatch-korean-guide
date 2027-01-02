import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = "https://ryu-jm.github.io/pokecatch-korean-guide/";
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1365, height: 900 } });
  const page = await context.newPage();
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
  // 챕터 번호는 게임처럼 지방마다 1번부터 센다.
  assert.deepEqual(await page.evaluate(() => [14, 15, 31, 32, 48, 49, 66, 67, 84, 85, 102].map(no => window.pkChapter(no))), ["관동 챕터 14", "성도 챕터 1", "성도 챕터 17", "호연 챕터 1", "호연 챕터 17", "신오 챕터 1", "신오 챕터 18", "하나 챕터 1", "하나 챕터 18", "칼로스 챕터 1", "칼로스 챕터 18"], "Chapter numbers should restart in every region");
  assert.equal(await page.evaluate(() => window.pkChapterText("Ch.52 Sinnoh · Route 209")), "신오 챕터 4 · Route 209", "Dex chapter text should not repeat the region");
  assert.ok(!/Ch\.\d/.test(await page.locator("#modal-content").innerText()), "Pokémon detail should show regional chapter numbers");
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
  await page.locator("#boss-kind").selectOption("zone");
  await page.waitForTimeout(100);
  const deoxysOptions = await page.locator("#boss-select option").allTextContents();
  for (const label of ["테오키스 - 기본폼", "테오키스 - 어택폼", "테오키스 - 디펜스폼", "테오키스 - 스피드폼"]) {
    assert.ok(deoxysOptions.includes(label), "Boss selector should distinguish " + label);
  }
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
  // 칸에 이미 적힌 이름을 지우지 않고 바로 검색해도 찾는 포켓몬이 나와야 한다.
  const slot5 = page.locator('#team input[data-k="id"]').nth(4);
  await slot5.click();
  await page.keyboard.type("로파파");
  await page.locator('#team-picker [data-id="272"]').click();
  assert.equal(await slot5.inputValue(), "로파파 · #272", "Slot 5 should accept a searched Pokémon");
  assert.equal(await slot5.getAttribute("data-selected-id"), "272");
  await slot5.click();
  await page.keyboard.type("없는포켓몬");
  await page.locator("#team-picker .picker-empty").waitFor();
  await page.locator("h1").click();
  assert.equal(await slot5.inputValue(), "로파파 · #272", "Leaving without a match should keep the previous Pokémon");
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
  // 결과에 이어서 포켓몬마다 쓰는 기술과 잠그면 좋은 기술이 나온다.
  await page.waitForFunction(() => document.querySelectorAll("#move-locks-list .move-lock").length > 0, null, { timeout: 90000 });
  const lockText = await page.locator("#move-locks").innerText();
  assert.equal(await page.locator("#move-locks-list .move-lock").count(), teamCount, "Every party member should list its moves");
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !document.querySelector("#output").hidden, null, { timeout: 20000 });
  assert.equal(await page.locator("#move-locks").innerText(), lockText, "Move lock suggestions should survive a reload");
  assert.equal(await page.locator("#rate").innerText(), rateText, "The last result should survive a reload");
  assert.match(await page.locator("#result-extra").innerText(), /지난 결과 · 일반 보스 · [^·]+ · 일반 ·/);

  // Roadmap resource advisor: a shard balance must be allocated once, not reused by every card.
  await page.addInitScript(() => {
    const mons = [382, 484, 250].map(id => ({ id, level: 100, rank: 0, shiny: false, source: "box", away: false, up: {}, h: "", ban: [] }));
    localStorage.setItem("pokecatch-korean-box-v1", JSON.stringify({ format: "pc-box-1", mons, shinyDex: [], autoSwitch: true }));
    localStorage.setItem("pokecatch-korean-resources-v1", JSON.stringify({ gold: 0, bp: 0, expM: 0, rareCandy: 0, shard0: 0, shard1: 0, shard2: 0, shard3: 1500 }));
  });
  await page.goto(base + "guides/roadmap.html?interaction-smoke=1", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.querySelector("#box-resource-advisor")?.innerText.includes("예산 내 실행 가능한 랭크업"), null, { timeout: 20000 });
  const initialBudget = await page.locator("#box-resource-advisor").innerText();
  assert.match(initialBudget, /예산 내 실행 가능한 랭크업 1건/, "1500 legendary shards should fund only one R0→R1 upgrade");
  assert.match(initialBudget, /재화 부족으로 대기 중인 다음 후보/, "Unfunded upgrades should be shown separately");
  await page.locator('#box-resource-advisor [data-resource="shard3"]').fill("5000");
  await page.locator('#box-resource-advisor [data-resource="shard3"]').dispatchEvent("change");
  await page.waitForFunction(() => document.querySelector("#box-resource-advisor")?.innerText.includes("예산 내 실행 가능한 랭크업 3건"));
  const expandedBudget = await page.locator("#box-resource-advisor").innerText();
  assert.match(expandedBudget, /전설 2,000개/, "The advisor should show the unspent balance after allocating three upgrades");

  // Box import → backup → raid plan → farming.
  await page.goto(base + "tools/box.html?interaction-smoke=1", { waitUntil: "domcontentloaded" });
  const boxIds = [248, 94, 212, 47, 442, 130];
  const boxFixture = {
    format: "pc-box-1",
    mons: boxIds.map(id => ({ id, level: 100, rank: 0, shiny: false, source: "box", away: false, up: {}, h: "", ban: [] })),
    shinyDex: [],
    autoSwitch: true
  };
  page.once("dialog", dialog => dialog.accept());
  await page.locator("#file").setInputFiles({
    name: "interaction-box.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(boxFixture))
  });
  await page.waitForFunction(() => document.querySelector("#status")?.textContent.includes("6마리를 가져왔어요"), null, { timeout: 20000 });
  assert.equal(await page.locator("#how").evaluate(d => d.open), false, "The export guide folds once a Box is imported");
  await page.locator("#how > summary").click();
  await page.locator("#tab-android").click();
  assert.ok(await page.locator("#how-android").isVisible() && !await page.locator("#how-pc").isVisible(), "The guide should switch by device");
  await page.locator("#how .trouble details summary").click();
  await page.locator("#paste").fill(JSON.stringify({ mons: [{ id: 6, level: 50 }], dex: {} }));
  page.once("dialog", dialog => dialog.dismiss());
  await page.locator("#paste-import").click();
  assert.match(await page.locator("#status").innerText(), /6마리/, "A declined paste keeps the current Box");
  const boxBackup = page.waitForEvent("download");
  await page.locator("#export").click();
  assert.equal((await boxBackup).suggestedFilename(), "pokecatch-box-local.json", "Box backup should export");
  // The game only runs its own scripts, so the bookmark has to work without loading anything.
  const gameCsp = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-src 'self'; base-uri 'self'; form-action 'self'";
  const bookmark = await page.locator("#bookmark").getAttribute("href");
  assert.match(bookmark, /^javascript:/, "The bookmark should carry the export code");
  const tapBookmark = async tab => { const cdp = await context.newCDPSession(tab); await cdp.send("Page.navigate", { url: bookmark }).catch(() => {}); await cdp.detach(); };
  // One tap in the game replaces the Box, in the same tab when the popup is blocked.
  await context.route("https://pokecatch-online.app/**", route => route.fulfill({ contentType: "text/html; charset=utf-8", headers: { "content-security-policy": gameCsp }, body: "<!doctype html><p>game" }));
  // The game may not reach a local server, so the published address is answered with the site under test.
  const site = "https://ryu-jm.github.io/pokecatch-korean-guide/";
  if (base !== site) await context.route(site + "**", async route => route.fulfill({ response: await context.request.get(route.request().url().replace(site, base)) }));
  const game = await context.newPage();
  await game.goto("https://pokecatch-online.app/");
  const gameMons = [...boxIds, 6].map(id => ({ id, level: 100, rank: 0, reg: "kanto" }));
  await game.evaluate(save => localStorage.setItem("gachamon-save-v1", save), JSON.stringify({ mons: gameMons, dex: {} }));
  const popup = context.waitForEvent("page");
  await tapBookmark(game);
  const updated = await popup;
  await updated.waitForURL(/roadmap\.html$/, { timeout: 20000 });
  await updated.waitForFunction(() => document.querySelector("#updated")?.innerText.includes("7마리로 바꿨어요"));
  await updated.close();
  // When storage runs short the game saves Pokémon and the dex as short arrays. This one also has the popup blocked.
  await game.evaluate(() => {
    window.open = () => null;
    localStorage.setItem("gachamon-save-v1", JSON.stringify({ fmt: 2, dex: { 6: [1, null, 1, 1] }, mz: { r: ["kanto", "johto"], w: [], dx: 1, m: [["a", 6, 77, 5, 1, null, null, { shiny: true, rank: 2 }], ["b", 25, 10, 0, 0]] } }));
  });
  await tapBookmark(game);
  await game.waitForURL(/roadmap\.html$/, { timeout: 20000 });
  const boxKey = "pokecatch-korean-box-v1";
  const compact = await game.evaluate(key => JSON.parse(localStorage.getItem(key)), boxKey);
  assert.deepEqual(compact.mons.map(m => [m.id, m.level, m.rank, m.shiny, m.region]), [[6, 77, 2, true, "johto"], [25, 10, 0, false, "kanto"]], "A compact save should give the same Box");
  assert.deepEqual(compact.shinyDex, [6]);
  // The rest of the run uses the Box from before; on a local server it is stored apart from the published site's.
  const previous = await game.evaluate(key => localStorage.getItem(key + "-prev"), boxKey);
  await page.evaluate(([key, box]) => localStorage.setItem(key, box), [boxKey, previous]);
  await game.close();
  // Raid goal: the plan is simulated from the imported Box and follows the chosen difficulty.
  await page.goto(base + "roadmap.html?raid=zone-150-1&interaction-smoke=1", { waitUntil: "domcontentloaded" });
  const calculate = () => page.locator("#calc [data-calc]").click();
  await page.waitForSelector("#calc [data-calc]", { timeout: 20000 });
  await page.waitForTimeout(1500);
  assert.equal(await page.locator(".calc, #plan .source").count(), 0, "Nothing should be calculated before the button is pressed");
  await calculate();
  await page.waitForSelector("#plan .source", { timeout: 90000 });
  assert.equal(await page.locator("#raid-stage").inputValue(), "1");
  assert.match(await page.locator("#plan .route").innerText(), /끝내면\s*\d+%/, "Each step should show the win rate after it");
  // A reload shows the stored result at once and does not start a new run.
  const planText = await page.locator("#plan").innerText();
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector("#plan .source", { timeout: 20000 });
  assert.equal(await page.locator("#plan").innerText(), planText, "The stored plan should survive a reload");
  assert.match(await page.locator("#calc").innerText(), /에 계산한 결과예요\.\s+다시 계산하기/);
  // A changed Box hides the old plan, which could ask for work that is already done, and recalculates by itself.
  await page.evaluate(() => {
    const key = "pokecatch-korean-box-v1", box = JSON.parse(localStorage.getItem(key));
    box.mons.pop();
    localStorage.setItem(key, JSON.stringify(box));
    window.sawOld = null;
    new MutationObserver(() => { if (window.sawOld === null && document.querySelector(".calc")) window.sawOld = !!document.querySelector("#plan .source"); }).observe(document.body, { childList: true, subtree: true });
    dispatchEvent(new StorageEvent("storage", { key }));
  });
  await page.waitForFunction(() => window.sawOld !== null && document.querySelector("#plan .source") && document.querySelector("#calc [data-calc]"), null, { timeout: 90000 });
  assert.equal(await page.evaluate(() => window.sawOld), false, "The outdated plan should be hidden while the new Box is calculated");
  assert.match(await page.locator("#calc").innerText(), /에 계산한 결과예요\.\s+다시 계산하기/);
  await page.locator("#raid-stage").selectOption("normal");
  await page.waitForFunction(() => document.querySelector("#hero h1")?.innerText.includes("일반") && !document.querySelector("#plan .source"));
  await calculate();
  await page.waitForFunction(() => document.querySelector("#hero h1")?.innerText.includes("일반") && document.querySelector("#plan .source"), null, { timeout: 90000 });
  // Every raid family that has a shiny battle offers it.
  await page.goto(base + "roadmap.html?raid=mega-71501-shiny&interaction-smoke=1", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.querySelector("#raid-stage")?.value === "shiny", null, { timeout: 20000 });
  await page.goto(base + "roadmap.html?raid=chapter-70181-shiny&interaction-smoke=1", { waitUntil: "domcontentloaded" });
  await calculate();
  await page.waitForSelector("#plan .source", { timeout: 90000 });
  assert.equal(await page.locator("#raid-stage").inputValue(), "shiny");
  await page.goto(base + "strategies.html?interaction-smoke=1", { waitUntil: "domcontentloaded" });
  await page.locator("#boss-kind").selectOption("mega");
  await page.locator("#boss-tier").selectOption("shiny");
  assert.equal(await page.locator('#boss-detail a[href*="-shiny"]').count(), 1);
  // Farming: the Box is simulated in a worker.
  await page.goto(base + "farming.html?interaction-smoke=1", { waitUntil: "domcontentloaded" });
  await calculate();
  await page.waitForFunction(() => document.querySelector("#plan .source")?.innerText.includes("내 Box를"), null, { timeout: 90000 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.querySelector("#plan .source")?.innerText.includes("내 Box를"), null, { timeout: 20000 });

  // Borrowed Pokémon: one already in this team is only in the save, one parked in another team is still free, one lent today is not.
  await page.goto(base + "underground.html?interaction-smoke=0", { waitUntil: "domcontentloaded" });
  const lent = await page.evaluate(async url => {
    const { parseLend, parisDay } = await import(url);
    const cell = (uid, id, title, mark) => `<div class="pc-cell${mark ? " evt-lock" : ""}" data-uid="${uid}" title="${title}"><span class="rk-n">V</span><div class="sprbox"><img src="assets/pokemon/shiny/${id}.png" data-id="${id}"></div>${mark ? `<span class="lvl evt-cd">${mark}</span>` : ""}</div>`;
    const html = '<div class="evt-lend-lv"><em>+6%</em></div><div class="evt-lend-grid">' + cell("f:a:1", 445, "한카리아스 Lv.100 · 지우#1234의 대여") + cell("f:b:1", 248, "마기라스 Lv.100 · 팀 2", "팀 2") + cell("f:a:2", 94, "팬텀 Lv.100 · 오늘 이미 빌렸어: 5시간 10분 후에 돌아와", "5시간") + cell("f:b:2", 700, "님피아 Lv.100 · 아직 끝내지 않은 지방", "칼로스") + "</div>";
    const { mons, hidden } = parseLend(html, { day: parisDay(), used: { "f:a:2": 1 }, copies: { "f:a:3": { id: 448, level: 100, rank: 5, lent: { from: "a", name: "지우#1234" } }, "f:b:1": { id: 248, level: 100, rank: 5, shiny: true, lent: { from: "b", name: "이슬#1" } } } }, "4");
    return [hidden, ...mons.map(m => [m.id, m.name, m.loot, m.off].join())];
  }, base + "friend-mons.mjs");
  assert.deepEqual(lent, [3, "445,지우,0.06,false", "248,이슬,0.06,false", "94,지우,0.06,true", "448,지우,0.06,false"]);

  // Pokémon the game already sent today are marked by the bookmark, by their place in the stored Box.
  const day = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
  const mon = (uid, id, lent) => ({ uid, id, level: 100, rank: 1, reg: "kanto", lent });
  const played = { mons: [mon("x", 25, true), mon("a", 6), mon("b", 94)], dex: {}, under: { day, sent: 2, used: { b: 1, d: 1, "f:c:1": 1 }, extra: 0, slots: [{ mons: [mon("d", 9)] }] } };
  const importing = await browser.newContext(), fresh = await importing.newPage();
  await fresh.goto(base + "tools/box.html?interaction-smoke=2#box=j." + Buffer.from(JSON.stringify(played)).toString("base64"), { waitUntil: "domcontentloaded", referer: "https://pokecatch-online.app/" });
  await fresh.waitForURL(/roadmap/, { timeout: 20000 });
  await fresh.goto(base + "underground.html?interaction-smoke=3", { waitUntil: "domcontentloaded" });
  await fresh.waitForFunction(() => document.querySelector("#used-count").textContent === "2마리 · 2번", null, { timeout: 20000 });
  assert.deepEqual(await fresh.locator('[data-used][aria-pressed="true"]').evaluateAll(x => x.map(b => b.dataset.used)), ["1", "2"]);
  await importing.close();

  // Underground: every start floor is simulated and the goal re-ranks them without a new run.
  await page.addInitScript(() => {
    const owned = [6, 9, 130, 149, 94, 65, 248, 212, 445, 448, 462, 467, 464, 473, 609, 637].map(id => ({ id, level: 100, rank: 2, shiny: false, source: "box", away: false, up: {}, h: "", ban: [] }));
    localStorage.setItem("pokecatch-korean-box-v1", JSON.stringify({ format: "pc-box-1", shinyDex: [], autoSwitch: true, mons: owned, underground: { extra: 0, slots: 1, best: 60 } }));
  });
  await page.goto(base + "underground.html?interaction-smoke=1", { waitUntil: "domcontentloaded" });
  await page.locator('[data-cave="flooded"]').click();
  // A borrowed Pokémon added by hand joins the plan and is listed with its cave.
  await page.locator("#friend-field summary").click();
  await page.locator("#friend-mon").fill("한카리아스");
  await page.locator("#friend-mon").press("Enter");
  await page.locator("#friend-add button").click();
  assert.equal(await page.locator("[data-friend]").count(), 1);
  await calculate();
  await page.waitForFunction(() => /^[1-9]\d?%$/.test(document.querySelector("#hero .calc strong")?.textContent ?? ""), null, { polling: 20, timeout: 30000 });
  await page.waitForSelector("#plan .source", { timeout: 90000 });
  assert.equal(await page.locator("[data-start]").count(), 3, "Only unlocked start floors should be compared");
  assert.equal(await page.locator("#plan .borrow li").count(), await page.locator("#plan .trip .lent").count());
  assert.match(await page.locator("#plan").innerText(), /친구창에서 데려갈 포켓몬/, "The plan should say which friends to borrow");
  await page.locator("#goal").selectOption("g2");
  await page.locator("#by").selectOption("day");
  assert.match(await page.locator("#hero").innerText(), /층부터[\s\S]*드문 주얼/, "The recommendation should name the floor and the resource");
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector("#plan .source", { timeout: 20000 });
  assert.equal(await page.locator("[data-start]").count(), 3, "The stored floors should survive a reload");
  // The next caves are random, so only the teams for the caves on screen are shown, and sent teams are remembered.
  assert.equal(await page.locator("#plan .trip").count(), 1, "Only the visible cave should get a team now");
  await page.locator("[data-send]").click();
  assert.match(await page.locator("#sent").innerText(), /1번 보냈어요/);
  assert.equal(await page.locator('[data-cave][aria-pressed="true"]').count(), 0, "Sending teams should clear the caves");
  // Pokémon sent outside the site can be marked by hand; they leave the plan and survive a reload.
  assert.match(await page.locator("#used-count").innerText(), /마리 · 1번/, "Sending teams should mark their Pokémon");
  await page.locator("#sent button").click();
  await page.locator("#used-field summary").click();
  for (const name of ["리자몽", "거북왕", "망나뇽", "팬텀"]) {
    await page.locator("#used-q").fill(name);
    await page.locator("[data-used]").first().click();
    assert.equal(await page.locator("[data-used]").first().getAttribute("aria-pressed"), "true");
  }
  assert.equal(await page.locator("#used-count").innerText(), "4마리 · 2번");
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.querySelector("#used-count").textContent === "4마리 · 2번", null, { timeout: 20000 });
  await page.locator('[data-cave="lush"]').click();
  await calculate();
  await page.waitForSelector("#plan .source", { timeout: 90000 });
  assert.equal(await page.locator("[data-start]").count(), 3, "Every start floor should still be compared after sending");
  assert.doesNotMatch(await page.locator("#plan .trips").innerText(), /리자몽|거북왕|망나뇽|팬텀/, "Marked Pokémon should not be sent again");
  await page.locator("#sent button").click();
  assert.equal(await page.locator("#sent").innerText(), "");
  // Daily teams: the candy factory and the bloc boss fill in after the page is shown.
  await page.addInitScript(() => localStorage.setItem("pokecatch-roadmap-v1", JSON.stringify({ cleared: 102 })));
  await page.goto(base + "roadmap.html?interaction-smoke=2", { waitUntil: "domcontentloaded" });
  await calculate();
  await page.waitForSelector("#bloc .result", { timeout: 90000 });
  assert.equal(await page.locator("#bloc-boss option").count(), 16, "Every bloc boss should have a line-up");
  assert.equal(await page.locator("#bloc-team .slot").count(), 10);
  await page.waitForSelector("#candy .result", { timeout: 120000 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector("#candy .result", { timeout: 20000 });
  assert.equal(await page.locator("#bloc .result, #elite .slot").count() > 1, true, "Every stored result should survive a reload");
  assert.deepEqual(errors, [], "No uncaught browser errors: " + JSON.stringify(errors));
  console.log("Browser interaction smoke passed: Pokédex search/detail/reset and simulator party/duel controls.");
} finally {
  await browser.close();
}
