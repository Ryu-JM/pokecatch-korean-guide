import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = "https://ryu-jm.github.io/pokecatch-korean-guide/";
const browser = await chromium.launch({headless:true});
const page = await browser.newPage({viewport:{width:1365,height:900}});
const errors=[];
const ensureOpen=async locator=>{if(!(await locator.evaluate(el=>el.open)))await locator.locator(":scope > summary").click();};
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
  await page.waitForFunction(()=>document.querySelectorAll("#region-list .region-panel").length===6 && document.querySelectorAll("#region-list .region-panel:first-of-type .chapter").length===14,{},{timeout:30000});
  assert.equal(await page.locator("#region-list .region-panel").count(),6,"roadmap should contain six in-page region accordions");
  assert.equal(await page.locator("#region-list .region-panel:first-of-type .chapter").count(),14,"Kanto should render all 14 chapters");
  const progressionAudit=await page.evaluate(async()=>{
    const setup=await fetch("../data/progression-setup.json").then(r=>r.json());
    const pokedex=await fetch("../data-v2/pokedex.json").then(r=>r.json());
    const groudon=pokedex.list.find(x=>x.id===383);
    if(!groudon?.legendInfo?.condEn?.includes("Ground / Fire")||!groudon?.legendInfo?.placeEn?.includes("Terra Cave"))throw new Error("Groudon legendary-zone source data is incomplete");
    const files={kanto:["progression-kanto.json"],johto:["progression-johto.json"],hoenn:["progression-hoenn.json"],sinnoh:["progression-sinnoh.json"],unova:["progression-unova.json"],kalos:["progression-kalos-a.json","progression-kalos-b.json"]};
    let chapters=0;const missing=[];
    for(const [region,parts] of Object.entries(files)){
      const docs=await Promise.all(parts.map(file=>fetch("../data/"+file).then(r=>r.json())));
      const list=docs.flatMap(x=>x.chapters),meta=setup.regionMeta[region];
      chapters+=list.length;
      for(const ch of list){
        const refs=setup.branchRef[String(ch.chapterNo)]||{};
        for(const [key,index] of Object.entries(refs)){
          if(!Number.isInteger(index)||!ch.branches?.[index])missing.push({chapter:ch.chapterNo,key,index});
        }
        const defaultKey="easy:"+meta.starters[0].id+":"+(meta.fossil?.choices?.[0]?.item||"none")+(meta.secondStarter?":"+meta.secondStarter.choices[0].id:"");
        const defaultIndex=refs[defaultKey];
        if(!Number.isInteger(defaultIndex)||!ch.branches?.[defaultIndex])missing.push({chapter:ch.chapterNo,key:defaultKey,index:defaultIndex});
      }
    }
    return {schema:setup.schema,gameVersion:setup.gameVersion,chapters,missing};
  });
  assert.equal(progressionAudit.schema,"pokecatch-progression-setup-v1");
  assert.equal(progressionAudit.chapters,102,"all 102 regional chapters should have current official setup mappings");
  assert.deepEqual(progressionAudit.missing,[],"every official starter/fossil branch mapping should resolve to a local branch");
  const recommendationAudit=await page.evaluate(async()=>{
    const files=["progression-kanto.json","progression-johto.json","progression-hoenn.json","progression-sinnoh.json","progression-unova.json","progression-kalos-a.json","progression-kalos-b.json"];
    const chapters=(await Promise.all(files.map(file=>fetch("../data/"+file).then(r=>r.json())))).flatMap(x=>x.chapters);
    const branches=chapters.flatMap(ch=>ch.branches.map(branch=>({chapter:ch.chapterNo,branch})));
    const withoutQualified=branches.filter(x=>!x.branch.teams?.some(team=>Number(team.winRate)>=80));
    const target=chapters.find(ch=>ch.chapterNo===38).branches[6];
    const root=document.createElement("div");root.innerHTML=renderBranch(target,38);
    const shown=[...root.querySelectorAll(".party > div.metrics")].map(el=>Number(el.textContent.match(/승률\s+([\d.]+)/)?.[1]));
    return {branchCount:branches.length,withoutQualified:withoutQualified.length,shown,note:root.textContent.includes("승률 80% 미만 후보")};
  });
  assert.equal(recommendationAudit.branchCount,1173,"all story branches should be audited for the 80% win-rate threshold");
  assert.equal(recommendationAudit.withoutQualified,0,"every story branch should retain at least one party meeting the 80% win-rate threshold");
  assert.ok(recommendationAudit.shown.length>0 && recommendationAudit.shown.every(rate=>rate>=80),"visible story recommendations must all meet the 80% win-rate threshold");
  assert.ok(recommendationAudit.note,"sub-80% alternatives should be disclosed as excluded rather than recommended");
  const firstRegion=page.locator("#region-list .region-panel").first();
  await ensureOpen(firstRegion);
  const firstChapter=firstRegion.locator(".chapter").first();
  await ensureOpen(firstChapter);
  await firstChapter.locator(".branch-content .party").first().waitFor({state:"attached",timeout:15000});
  assert.equal(await firstRegion.locator(".setup-starter").inputValue(),"1","Kanto default setup should select Bulbasaur");
  assert.equal(await firstRegion.locator(".setup-fossil").inputValue(),"dome-fossil","Kanto default setup should select Dome Fossil");
  assert.equal(await firstChapter.locator(".branch-content").getAttribute("data-branch-index"),"6","default Bulbasaur + Dome Fossil + easy pool must map to official branch 6");
  const extraTeams=firstChapter.locator(".rm-extra-teams");
  await ensureOpen(extraTeams);
  const extraSelect=extraTeams.locator(".extra-team-select");
  assert.equal(await extraSelect.locator("option").count(),8,"the seven remaining original team candidates should be selectable");
  await extraSelect.selectOption("3");
  assert.equal(await extraTeams.locator(".extra-team-result .mon-card").count(),6,"selecting an additional team should render all six Pokémon");
  await extraSelect.selectOption("");
  assert.equal(await extraTeams.locator(".extra-team-result .party").count(),0,"clearing the extra team selection should clear its card");
  await firstRegion.locator(".setup-starter").selectOption("4");
  assert.equal(await firstChapter.locator(".branch-content").getAttribute("data-branch-index"),"8","switching to Charmander must update the official branch mapping");
  await firstRegion.locator(".setup-starter").selectOption("1");
  await firstRegion.locator(".setup-hard-pool").check();
  assert.equal(await firstChapter.locator(".branch-content").getAttribute("data-branch-index"),"3","enabling high-barrier pool must select the full-pool official branch");
  await firstRegion.locator(".setup-hard-pool").uncheck();
  assert.ok(await firstChapter.locator(".branch-select").count()===0,"setup variants must not be exposed as arbitrary per-chapter branch choices");
  assert.ok(await firstChapter.locator(".enemy-row .mon-card").count()>0,"chapter opponent party should render");
  assert.ok(await firstChapter.locator(".party .mon-card").count()>=6,"recommended party should render six Pokémon");
  const recommendedMonCount=await firstChapter.locator(".party .mon-card").count();
  assert.equal(await firstChapter.locator(".party .mon-acquisition").count(),recommendedMonCount,"each displayed recommended Pokémon should expose its acquisition details");
  assert.equal(await firstRegion.locator(".rm-route-stop").count(),14,"Kanto route overview should link all 14 chapters");
  assert.ok(await firstChapter.locator(".copy-team").count()>=3,"each visible recommended party should have a copy action");
  assert.ok((await page.locator(".groudon-goal").innerText()).includes("대지의 동굴"),"roadmap should show Primal Groudon unlock requirements");
  assert.ok(await firstChapter.locator(".pokemon-list .pokemon-pill").count()>0,"chapter obtainable Pokémon should render when habitat data exists");
  assert.ok((await firstChapter.innerText()).includes("진입 조건") && (await firstChapter.innerText()).includes("다음 진행 기준"),"each chapter should show entry and next-stage gates");
  assert.ok((await firstChapter.innerText()).includes("공략 요점"),"each chapter branch should include an actionable clear strategy");
  await page.locator("#chapter-search").fill("신오");
  const sinnoh=page.locator("#region-list .region-panel").nth(3);
  await ensureOpen(sinnoh);
  const sinnohChampion=sinnoh.locator('.chapter[data-search*="65"]');
  await sinnohChampion.waitFor({state:"attached"});
  await ensureOpen(sinnohChampion);
  assert.ok((await sinnohChampion.innerText()).includes("월드 보스 해금"),"Sinnoh League clear at chapter 65 should unlock the World Boss");
  const sinnohPost=sinnoh.locator('.chapter[data-search*="66"]');
  await ensureOpen(sinnohPost);
  assert.ok(!(await sinnohPost.innerText()).includes("월드 보스 해금"),"Stark Mountain chapter 66 must not be labeled as the World Boss unlock");
  await page.locator("#chapter-search").fill("하나");
  const unovaPanel=page.locator("#region-list .region-panel").nth(4);
  await ensureOpen(unovaPanel);
  const unovaGhetsis=unovaPanel.locator('.chapter[data-search*="83"]');
  await unovaGhetsis.waitFor({state:"attached"});
  await ensureOpen(unovaGhetsis);
  assert.ok((await unovaGhetsis.innerText()).includes("포록 보스 해금"),"Unova League clear should unlock Pokéblock Boss");
  await page.locator("#chapter-search").fill("칼로스");
  const kalos=page.locator("#region-list .region-panel").nth(5);
  await ensureOpen(kalos);
  const kalosChampion=kalos.locator('.chapter[data-search*="101"]');
  await kalosChampion.waitFor({state:"attached"});
  await ensureOpen(kalosChampion);
  assert.ok((await kalosChampion.innerText()).includes("사탕 공장 2회/일") && (await kalosChampion.innerText()).includes("챕터 메가 레이드"),"Kalos League clear at chapter 101 should unlock the second Candy Factory run and Chapter Mega Raids");
  const kalosPost=kalos.locator('.chapter[data-search*="102"]');
  await ensureOpen(kalosPost);
  assert.ok(!(await kalosPost.innerText()).includes("챕터 메가 레이드"),"post-League chapter 102 must not be labeled as the Chapter Mega Raid unlock");
  await page.locator("#chapter-search").fill("웅");
  assert.ok(await page.locator("#region-list .chapter:visible").count()>0,"chapter search should filter the in-page roadmap");
  await page.locator("#chapter-search").fill("성도");
  await page.waitForFunction(()=>document.querySelectorAll("#region-list .region-panel:nth-of-type(2) .chapter").length===17,{},{timeout:30000});
  await ensureOpen(page.locator("#region-list .region-panel:nth-of-type(2)"));
  assert.equal(await page.locator("#region-list .region-panel:nth-of-type(2) .chapter:visible").count(),17,"search should load and reveal all Johto chapters");
  await page.locator("#chapter-search").fill("");
  const expectedRegionChapters=[14,17,17,18,18,18];
  for(let i=0;i<expectedRegionChapters.length;i++){
    const region=page.locator("#region-list .region-panel").nth(i);
    await ensureOpen(region);
    await page.waitForFunction(({index,count})=>document.querySelectorAll("#region-list .region-panel")[index]?.querySelectorAll(".chapter").length===count,{index:i,count:expectedRegionChapters[i]},{timeout:30000});
  }
  assert.equal(await page.locator("#region-list .chapter .stage-gate").count(),102,"all 102 chapters across six regions should expose entry and clear gates");
  assert.equal(await page.locator('main a[href*="regional-progression"],main a[href*="underground.html"],main a[href*="bloc-boss.html"],main a[href*="candy-factory.html"]').count(),0,"roadmap content should not navigate to separate guide pages");
  assert.equal(await page.locator("#growth .rm-stage").count(),4,"growth content should be contained in collapsible roadmap panels");
  const growthStages=page.locator("#growth .rm-stage");
  await ensureOpen(growthStages.nth(0));
  await page.waitForFunction(()=>document.querySelectorAll("#rm-cave option").length===6 && document.querySelectorAll("#rm-rank option").length===6,{},{timeout:30000});
  const undergroundSim=await page.evaluate(()=>fetch("../data/underground-conquest-parties.json").then(r=>r.json()));
  assert.equal(undergroundSim.schema,"pokecatch-underground-conquest-v4","underground should use the current zero-overlap simulation schema");
  assert.equal(undergroundSim.themes.length,6,"all six caves should have simulated parties");
  for(const theme of undergroundSim.themes){
    assert.equal(theme.stages.length,6,theme.key+" should have R0-R5 data");
    for(const stage of theme.stages){
      assert.equal(stage.parties.length,2,theme.key+" R"+stage.rank+" should have two parties");
      const [first,second]=stage.parties;
      assert.equal(first.teamIds.length,3,theme.key+" R"+stage.rank+" primary party should have three Pokémon");
      assert.equal(new Set(first.teamIds).size,3,theme.key+" R"+stage.rank+" primary party should contain distinct Pokémon");
      assert.equal(second.teamIds.length,3,theme.key+" R"+stage.rank+" alternate party should have three Pokémon");
      assert.equal(new Set(second.teamIds).size,3,theme.key+" R"+stage.rank+" alternate party should contain distinct Pokémon");
      assert.equal(second.teamIds.filter(id=>first.teamIds.includes(id)).length,0,theme.key+" R"+stage.rank+" same-day parties must be disjoint");
      assert.ok([...first.floors,...second.floors].every(x=>x.samples===1000),theme.key+" R"+stage.rank+" should have 1,000-run floor re-simulations");
    }
  }
  assert.equal(await page.locator("#rm-cave-teams .party").count(),2,"underground should show a primary and alternate party");
  const caveKeys=await page.locator("#rm-cave option").evaluateAll(options=>options.map(x=>x.value));
  for(const cave of caveKeys){
    await page.locator("#rm-cave").selectOption(cave);
    for(const rank of ["r0","r1","r2","r3","r4","r5"]){
      await page.locator("#rm-rank").selectOption(rank);
      assert.equal(await page.locator("#rm-cave-teams .party").count(),2, cave+" "+rank+" should have two parties");
      assert.equal(await page.locator("#rm-cave-teams .party .mon-card").count(),6, cave+" "+rank+" should render two distinct three-Pokémon parties");
      assert.ok((await page.locator("#rm-cave-teams").innerText()).includes("1000회 재검증"), cave+" "+rank+" should use the 1,000-run re-simulation");
      assert.ok((await page.locator("#rm-cave-teams").innerText()).includes("중복 0마리"), cave+" "+rank+" same-day parties must not reuse any Pokémon ID");
    }
  }
  await page.locator("#rm-rank").selectOption("r5");
  await page.locator("#rm-start-floor").selectOption("100");
  assert.ok((await page.locator("#rm-cave-teams").innerText()).includes("100F"),"underground result should update for selected starting floor");
  assert.ok((await page.locator("#underground-roadmap").innerText()).includes("페어리"),"current Ancient Cavern Fairy type update should be disclosed");
  assert.ok((await page.locator("#underground-roadmap").innerText()).includes("수정 3팀"),"current official high-yield dispatch distribution should be disclosed");
  await ensureOpen(growthStages.nth(1));
  await page.waitForFunction(()=>document.querySelectorAll("#rm-candy-type option").length===18,{},{timeout:30000});
  await page.locator("#rm-candy-tier").selectOption("r5");
  assert.equal(await page.locator("#rm-candy-result .mon-card").count(),6,"candy factory should render six Pokémon for the selected tier");
  await ensureOpen(growthStages.nth(2));
  await page.waitForFunction(()=>document.querySelectorAll("#rm-bloc-boss option").length===16,{},{timeout:30000});
  await page.locator("#rm-bloc-rank").selectOption("r5");
  assert.equal(await page.locator("#rm-bloc-result .mon-card").count(),10,"bloc boss should render ten recommended Pokémon");
  await ensureOpen(growthStages.nth(3));
  await page.waitForFunction(()=>document.querySelectorAll("#core-roadmap .rm-tile").length>=11,{},{timeout:30000});
  assert.ok((await page.locator("#core-roadmap").innerText()).includes("1/8"),"core growth should show the correct shiny egg rate");
  const endgameStages=page.locator("#endgame .rm-stage");
  assert.equal(await endgameStages.count(),6,"endgame should contain six data-driven sections");
  await ensureOpen(endgameStages.nth(0));
  await page.waitForFunction(()=>document.querySelectorAll("#rm-elite-boss option").length>=60,{},{timeout:30000});
  const eliteData=await page.evaluate(()=>fetch("../data/legend-challenges-v2-lite.json").then(r=>r.json()));
  assert.equal(eliteData.totalBosses,67,"legendary boss list should retain all 67 bosses");
  assert.equal(eliteData.updatedEliteBossCount,63,"elite-v1 data should update 63 bosses");
  assert.equal(eliteData.legacyEliteBossCount,4,"four Genesect forms should remain explicitly on legacy fallback data");
  assert.ok((await page.locator("#elite-roadmap").innerText()).includes("최신 63종 · 구버전 보완 4종"),"elite panel should disclose mixed source versions");
  await page.locator("#rm-elite-tier").selectOption("1");
  assert.ok(await page.locator("#rm-elite-result .party .mon-card").count()>=6,"elite challenge should render recommended teams");
  assert.ok((await page.locator("#elite-roadmap").innerText()).includes("정예 I·II·IV·V 첫 승리"),"elite rewards should follow the current four-gem and V-frame rules");
  assert.ok((await page.locator("#elite-roadmap").innerText()).includes("정예 V 첫 승리"),"shiny legendary challenge should require Elite V across all legendary areas");
  await page.locator("#rm-elite-region").selectOption("unova");
  for (const id of ["64901","64902","64903","64904"]) {
    await page.locator("#rm-elite-boss").selectOption(id);
    await page.locator("#rm-elite-tier").selectOption("1");
    assert.ok((await page.locator("#rm-elite-result").innerText()).includes("기본 게노세크트의 정예 모드를 먼저 클리어"),
      "Genesect cassette form "+id+" should explain that it has no independent Elite mode");
  }
  await page.locator("#rm-elite-tier").selectOption("normal");
  assert.ok((await page.locator("#rm-elite-result").innerText()).includes("추천 파티"),"Genesect cassette form should retain its normal capture recommendation");
  await page.waitForFunction(()=>document.querySelectorAll("#rm-league-region option").length===6 && document.querySelectorAll("#rm-mega-raid-boss option").length===8,{},{timeout:30000});
  await ensureOpen(page.locator("#rm-league-elite-panel"));
  await page.locator("#rm-league-region").selectOption("kanto");
  await page.locator("#rm-league-tier").selectOption("1");
  assert.equal(await page.locator("#rm-league-result .party .mon-card").count(),18,"regional league elite should render three six-Pokémon teams");
  await ensureOpen(page.locator("#rm-mega-raid-panel"));
  assert.ok((await page.locator("#rm-mega-raid-panel").innerText()).includes("매주 화요일"),"legendary Mega Raids should show their weekly Tuesday rotation");
  assert.ok((await page.locator("#rm-mega-raid-panel").innerText()).includes("보스 오라가 적용되지 않습니다"),"Tuesday Legendary Mega Raids should disclose no Boss Aura");
  await ensureOpen(page.locator("#rm-boss-aura-panel"));
  assert.ok((await page.locator("#rm-boss-aura-panel").innerText()).includes("보스 HP 배율 A"),"Boss Aura reference should include its HP formula");
  assert.ok((await page.locator("#rm-boss-aura-panel").innerText()).includes("월드 보스 실드 단계"),"Boss Aura reference should distinguish shield and capture phases");
  await page.locator("#rm-mega-raid-boss").selectOption("71501");
  await page.locator("#rm-mega-raid-tier").selectOption("capture");
  assert.equal(await page.locator("#rm-mega-raid-result .party .mon-card").count(),18,"legendary mega raid should render capture teams");
  await page.locator("#rm-mega-raid-tier").selectOption("3");
  assert.ok((await page.locator("#rm-mega-raid-result").innerText()).includes("테두리"),"Legendary Mega Elite III should award a border");
  await page.locator("#rm-mega-raid-tier").selectOption("5");
  assert.ok((await page.locator("#rm-mega-raid-result").innerText()).includes("이로치 포획 단계"),"Legendary Mega Elite V should unlock shiny capture");
  await ensureOpen(endgameStages.nth(1));
  await page.waitForFunction(()=>document.querySelectorAll("#rm-legend-wave option").length>=10,{},{timeout:30000});
  assert.ok(await page.locator("#rm-legend-wave-result .rm-tile").count()>0,"legendary route should render wave steps");
  assert.ok((await page.locator("#rm-legend-wave-result").innerText()).includes("해금"),"legendary route should show per-Pokémon unlock conditions");
  const waveCoverage=await page.evaluate(async()=>{
    const data=await fetch("../data/snowball.json").then(r=>r.json());
    return {steps:data.mainSteps.length,waves:[...new Set(data.mainSteps.map(x=>x.wave))].length,elitePrereqs:data.elitePrereqs.length,specialSteps:data.specialSteps.length};
  });
  assert.equal(waveCoverage?.steps,58,"legendary snowball route should retain all 58 main steps");
  assert.equal(waveCoverage?.waves,14,"legendary snowball route should expose all 14 waves");
  assert.equal(waveCoverage?.elitePrereqs,9,"legendary route should retain all nine Elite unlock gates");
  assert.equal(waveCoverage?.specialSteps,9,"legendary route should retain all nine form-change and special follow-up steps");
  await ensureOpen(endgameStages.nth(2));
  await page.waitForFunction(()=>document.querySelectorAll("#rm-legend-list .rm-tile").length===56,{},{timeout:30000});
  await page.waitForFunction(()=>document.querySelectorAll("#rm-chapter-mega-boss option").length===10,{},{timeout:30000});
  await ensureOpen(page.locator("#rm-chapter-mega-panel"));
  await page.locator("#rm-chapter-mega-boss").selectOption("74481");
  assert.ok((await page.locator("#rm-chapter-mega-result").innerText()).includes("이로치 조우 전용"),"chapter Mega Lucario should show its shiny-only condition");
  assert.ok((await page.locator("#rm-chapter-mega-panel").innerText()).includes("보스 오라가 적용됩니다"),"chapter Mega Raids should disclose Boss Aura application");
  assert.ok(await page.locator("#rm-chapter-mega-result .party .mon-card").count()>=6,"chapter mega raid should render its recommended party");
  await ensureOpen(endgameStages.nth(3));
  await page.waitForFunction(()=>document.querySelectorAll("#rm-world-pool option").length===3,{},{timeout:30000});
  assert.equal(await page.locator("#rm-world-result .mon-card").count(),18,"world boss should render three six-Pokémon teams");
  await ensureOpen(endgameStages.nth(4));
  const towerText=await page.locator("#tower-roadmap").innerText();
  assert.ok(towerText.includes("40층 상점") && towerText.includes("1,000 BP"),"tower should show the Deoxys Aurora Ticket gate");
  assert.ok(towerText.includes("80·150·200층"),"tower should show weekly shiny egg milestone floors");
  assert.ok(towerText.includes("회복은 없습니다"),"tower should disclose no-heal floor progression");
  assert.ok(!towerText.includes("성장 계획"),"conquest roadmap must not embed the separate growth route plan");
  await ensureOpen(endgameStages.nth(5));
  await page.waitForFunction(()=>document.querySelectorAll("#shiny-endgame-roadmap .rm-tile").length===12,{},{timeout:30000});
  assert.ok((await page.locator("#shiny-endgame-roadmap").innerText()).includes("각 보스의 정예 V"),"shiny capture should require the final stage of every Legendary Mega Raid");
  assert.deepEqual(errors,[],"uncaught errors: "+JSON.stringify(errors));

  assert.equal(await page.locator('#growth a[href="./underground-box.html"]').count(),1,"roadmap should link to the daily underground dispatch planner");
  await page.evaluate(()=>{
    localStorage.setItem("pokecatch-korean-box-v1",JSON.stringify({
      format:"pc-box-1",shinyDex:[],autoSwitch:true,mons:[
        {id:1,level:100,rank:0,shiny:false,source:"box",away:false,up:{},h:"",ban:[]}
      ],underground:{extra:3,slots:4,best:150}
    }));
  });
  await page.goto(base+"guides/underground-box.html?regression=1",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.querySelector("#file-info")?.innerText.includes("자동 불러오기 완료"),{},{timeout:30000});
  assert.ok((await page.locator("#file-info").innerText()).includes("동굴 슬롯 4개"),"underground planner should load saved Box slot capacity");
  assert.equal(await page.locator("#themes input[type=checkbox]").count(),6,"all six cave themes should be selectable");
  for(const theme of await page.locator("#themes input[type=checkbox]").all()) {
    if(await page.locator("#themes input:checked").count()===4)break;
    await theme.check();
  }
  assert.equal(await page.locator("#themes input:checked").count(),4,"four unlocked caves should be selectable");
  assert.equal((await page.locator("#theme-count").innerText()).trim(),"4/4","cave selector should enforce the four-slot capacity");
  assert.ok((await page.locator("main").innerText()).includes("하루 최대 10회"),"daily planner should disclose the ten-trip limit");
  assert.deepEqual(errors,[],"uncaught errors in underground planner: "+JSON.stringify(errors));

  await page.goto(base+"guides/underground.html?regression=alternatives",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.querySelectorAll("#cave-picker [data-cave]").length===6,{},{timeout:30000});
  await page.evaluate(()=>{localStorage.removeItem("pc-kr-underground-daily:4:5c4243f096");localStorage.removeItem("pc-kr-underground-daily:4:c3fc96bd86");});
  await page.reload({waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.querySelectorAll("#cave-picker [data-cave]").length===6);
  const caveButtons=await page.locator("#cave-picker [data-cave]").all();
  for(const cave of caveButtons.slice(0,4)) await cave.click();
  await page.locator('#profile-picker [data-profile="allRobust"]').click();
  await page.locator("#start-plan").click();
  await page.waitForFunction(()=>document.querySelectorAll("#current-wave .alt-member").length>=3,{},{timeout:30000});
  assert.ok(await page.locator("#current-wave [data-alt-open]").count()>0,"daily dispatch should expose per-slot alternative controls");
  await page.locator("#current-wave [data-alt-open]").first().click();
  const alternativeSelect=page.locator("#current-wave [data-alt-choice]").first();
  await page.waitForFunction(()=>document.querySelector("#current-wave [data-alt-choice]")?.options.length>1);
  const chosenToken=await alternativeSelect.locator("option").nth(1).getAttribute("value");
  assert.ok(chosenToken,"replacement option should carry a stable party token");
  await alternativeSelect.selectOption(chosenToken);
  assert.ok(await page.locator("#current-wave [data-alt-reset]").count()>0,"selected alternative should be saved and visibly marked as changed");
  const alternativeText=await page.locator("#current-wave").innerText();
  assert.doesNotMatch(alternativeText,/[\u3400-\u9fff]/,"alternative party controls should be fully localized");
  await page.reload({waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.querySelectorAll("#current-wave [data-alt-reset]").length>0,{},{timeout:30000});
  await page.locator("#current-wave [data-alt-reset]").first().click();
  assert.equal(await page.locator("#current-wave [data-alt-reset]").count(),0,"reset should restore the original daily party");
  assert.deepEqual(errors,[],"uncaught errors in underground alternative planner: "+JSON.stringify(errors));

  await page.locator("#reserve-mode").selectOption("one");
  assert.equal(await page.locator("#reserve-slot option").count(),22,"reserve planner should expose all 22 single-slot substitutions");
  assert.ok(await page.locator("#reserve-result [data-reserve-choice]").count()>1,"single-slot reserve mode should compare replacement candidates");
  await page.locator("#reserve-result [data-reserve-choice]").nth(1).click();
  assert.equal(await page.locator('#reserve-result [data-reserve-choice][aria-pressed="true"]').count(),1,"single-slot replacement should have one active candidate");
  await page.locator("#reserve-mode").selectOption("many");
  await page.locator("#reserve-group").selectOption("3");
  assert.equal(await page.locator("#reserve-result .reserve-plan-team").count(),10,"full reserve mode should render all ten substitute teams");
  assert.equal(await page.locator("#reserve-result .reserve-member").count(),30,"full reserve mode should render thirty members");
  assert.doesNotMatch(await page.locator("#reserve-planner").innerText(),/[\u3400-\u9fff]/,"reserve party reference should be fully localized");
  assert.deepEqual(errors,[],"uncaught errors in reserve party planner: "+JSON.stringify(errors));
  await page.locator("#reserve-mode").selectOption("one");
  await page.locator('#reserve-result [data-reserve-sim="single"]').click();
  await page.waitForURL(url=>url.pathname.endsWith("/tools/win-rate.html"),{timeout:20000});
  await page.waitForFunction(()=>document.querySelector("#mode")?.value==="underground"&&document.querySelectorAll("#team .member").length===3,{},{timeout:20000});
  assert.equal(await page.locator("#from-floor").inputValue(),"150","underground simulator handoff should preserve the start floor");
  assert.equal(await page.locator("#runs").inputValue(),"1000","underground simulator handoff should preserve the sample count");
  assert.equal(await page.locator("#seed").inputValue(),"23001","underground simulator handoff should preserve the deterministic seed");
  assert.match(await page.locator("#status").innerText(),/원정 파티를 가져왔습니다/,"underground simulator should acknowledge the transferred party");
  assert.equal(await page.locator('#team .member input[data-k="id"]').count(),3,"underground simulator should load exactly three party members");
  assert.deepEqual(errors,[],"uncaught errors in underground simulator handoff: "+JSON.stringify(errors));

  await page.evaluate(()=>{
    localStorage.setItem("pokecatch-korean-box-v1",JSON.stringify({
      format:"pc-box-1",mons:[{id:598,level:74,rank:1,shiny:false,source:"box",up:{atk:0.2},h:"spa"}]
    }));
  });
  await page.goto(base+"guides/roadmap.html?regression=box-advisor",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.querySelector("#box-advisor-kind")?.options.length===5,{},{timeout:30000});
  for(const kind of ["underground","candy","bloc","elite","world"]){
    await page.locator("#box-advisor-kind").selectOption(kind);
    await page.waitForFunction(()=>document.querySelectorAll("#box-advisor-sub option").length>0);
    assert.ok(await page.locator("#box-advisor-result .rm-tile").count()>0,kind+" Box advisor should render its reference party data");
    const visibleChinese=await page.locator("#box-growth-advisor").innerText();
    assert.doesNotMatch(visibleChinese,/[\u3400-\u9fff]/,kind+" Box advisor should not expose Chinese text: "+visibleChinese.match(/[\u3400-\u9fff]{1,20}/)?.[0]);
  }
  assert.ok((await page.locator("#box-growth-advisor").innerText()).includes("Box 1마리"),"Box advisor should load the locally stored Box");
  const legendaryAdvisor=page.locator("#box-growth-advisor").locator(".rm-tile").filter({hasText:"내 Box 기반 전설 도전 추천"}).first();
  assert.ok(await legendaryAdvisor.count(),"Box advisor should expose legendary challenge recommendations");
  assert.ok(await legendaryAdvisor.locator("[data-open-elite]").count()>0,"legendary recommendations should link to detailed boss teams");
  assert.doesNotMatch(await legendaryAdvisor.innerText(),/[\u3400-\u9fff]/,"legendary recommendation cards should be fully localized");
  const firstLegendButton=legendaryAdvisor.locator("[data-open-elite]").first();
  const targetBoss=await firstLegendButton.getAttribute("data-open-elite");
  const targetTier=await firstLegendButton.getAttribute("data-tier");
  await firstLegendButton.click();
  assert.equal(await page.locator("#box-advisor-kind").inputValue(),"elite","legendary detail action should switch the Box advisor to elite challenges");
  assert.equal(await page.locator("#box-advisor-sub").inputValue(),targetBoss,"legendary detail action should select the recommended boss");
  assert.equal(await page.locator("#box-advisor-rank").inputValue(),targetTier,"legendary detail action should select the recommended difficulty");
  await page.evaluate(()=>{
    localStorage.setItem("pokecatch-korean-box-v1",JSON.stringify({
      format:"pc-box-1",mons:[
        {id:483,level:100,rank:1,shiny:false,source:"box",up:{spa:0.25},h:"atk"},
        {id:589,level:100,rank:2,shiny:false,source:"box",up:{},h:""},
        {id:282,level:99,rank:0,shiny:false,source:"box",up:{},h:""},
        {id:625,level:95,rank:0,shiny:false,source:"box",up:{},h:""},
        {id:248,level:100,rank:2,shiny:true,source:"box",up:{},h:""},
        {id:212,level:100,rank:0,shiny:false,source:"box",up:{},h:""},
        {id:136,level:11,rank:0,shiny:false,source:"box",up:{},h:""}
      ]
    }));
  });
  await page.reload({waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.querySelector("#box-growth-advisor")?.innerText.includes("즉시 도전 후보"),{},{timeout:30000});
  const levelAwareText=await page.locator("#box-growth-advisor").innerText();
  assert.ok(levelAwareText.includes("Lv.90 이상 6/6"),"legendary recommendations should evaluate actual levels of all six party members");
  assert.ok(levelAwareText.includes("평균 Lv."),"legendary recommendations should display average party level");
  assert.ok(levelAwareText.includes("최저 Lv."),"legendary recommendations should display minimum party level");
  assert.ok(/Lv.100 R1|Lv.100 R2/.test(levelAwareText),"legendary recommendations should display each owned member rank");


  assert.ok(await page.locator("#box-resource-advisor [data-resource='shard3']").count(),"resource advisor should expose legendary shard balance");
  await page.locator("#box-resource-advisor [data-resource='shard3']").fill("1000");
  await page.locator("#box-resource-advisor [data-resource='shard3']").dispatchEvent("change");
  assert.match(await page.locator("#box-resource-advisor").innerText(),/예산 내 실행 가능한 랭크업 0건/,"1000 legendary shards must not fund a rank-up that costs 2000");
  await page.locator('#box-resource-advisor [data-resource="shard1"]').fill("680");
  await page.locator('#box-resource-advisor [data-resource="shard1"]').dispatchEvent("change");
  await page.locator('#box-resource-advisor [data-resource="shard2"]').fill("680");
  await page.locator('#box-resource-advisor [data-resource="shard2"]').dispatchEvent("change");
  assert.match(await page.locator("#box-resource-advisor").innerText(),/예산 내 실행 가능한 랭크업 4건/,"resource advisor should allocate each shard tier once across affordable upgrades");
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("pokecatch-korean-resources-v1")).shard3),1000,"resource balances should persist locally");
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("pokecatch-korean-resources-v1")).shard1),680,"all resource balances should persist locally");
  assert.deepEqual(errors,[],"uncaught errors after Box advisor checks: "+JSON.stringify(errors));

  await page.goto(base+"guides/idle-farming.html?regression=experience-bus",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.querySelectorAll("#rows tr").length>0,{},{timeout:30000});
  await page.locator("#kind").selectOption("exp");
  await page.locator("#region").selectOption("kanto");
  await page.locator("#speed").selectOption("standard");
  await page.locator("#sort").selectOption("yield");
  const farmingRankText=await page.locator("#rows").innerText();
  assert.ok(farmingRankText.includes("R5 · 맛 보정 최대") && farmingRankText.includes("R0"),"experience farming table should disclose both maxed R5 and R0 investment tiers");
  const whiteKyuremBus=await page.evaluate(async()=>{
    const data=await fetch("../data/farming-0.6.29.json").then(r=>r.json());
    const rows=data.routes.filter(x=>x.kind==="exp"&&x.ids?.length===1&&x.ids[0]===64602&&x.level===100&&x.tier==="full"&&x.trainees?.length===5);
    const r0Solo=data.routes.filter(x=>x.kind==="exp"&&x.ids?.length===1&&x.ids[0]===64602&&x.tier==="r0"&&x.trainees?.length===5);
    return {rows:rows.length,r0Solo:r0Solo.length,winRate:rows[0]?.standard?.winRate};
  });
  assert.ok(whiteKyuremBus.rows>0 && whiteKyuremBus.r0Solo===0 && whiteKyuremBus.winRate>=0.99,"White Kyurem solo 1+5 experience bus should be backed by the Lv.100 R5 simulation, not R0 data");

  await page.goto(base+"guides/shiny-priority.html?regression=1",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.querySelectorAll("#items .priority-card").length>0,{},{timeout:30000});
  assert.equal(await page.locator("#pool").inputValue(),"regular","shiny priority should default to non-legendary Pokémon");
  assert.equal(await page.locator("#pool option").count(),1,"shiny priority should not offer legendary Pokémon");
  const shinyIds=await page.locator("#items .priority-card").evaluateAll(cards=>cards.map(x=>Number(x.dataset.pokemonId)));
  const shinyDex=await page.evaluate(()=>fetch("../data/priority-2d.json").then(r=>r.json()));
  assert.ok(shinyIds.every(id=>shinyDex.systems.shiny.items.find(x=>x.id===id)?.isLegend===false),"shiny priority should exclude legendary and mythical Pokémon");
  await page.locator("#items .priority-card details summary").first().click();
  assert.ok((await page.locator("#items .priority-card").first().innerText()).includes("종합 점수 산식"),"shiny priority should explain score weights and criteria");
  assert.deepEqual(errors,[],"uncaught errors: "+JSON.stringify(errors));
  const koreanAudit=[];
  for(const route of [
    "guides/core-growth.html","guides/growth-route.html","guides/rank-priority.html",
    "guides/shiny-priority.html","guides/taste-priority.html","guides/candy-factory.html",
    "guides/bloc-boss.html","guides/legendary-challenges.html","guides/world-boss.html",
    "guides/roadmap.html","guides/idle-farming.html","guides/underground-box.html"
  ]){
    await page.goto(base+route+"?korean-audit=1",{waitUntil:"domcontentloaded"});
    await page.waitForTimeout(900);
    const visible=await page.locator("body").innerText();
    const hits=[...new Set(visible.match(/[\u3400-\u9fff]{1,16}/g)||[])];
    if(hits.length)koreanAudit.push({route,hits:hits.slice(0,12)});
  }
  assert.deepEqual(koreanAudit,[],"visible Chinese remains on Korean guide pages: "+JSON.stringify(koreanAudit));

  console.log("Guide regression smoke passed: 102 story gates, zero-overlap cave parties, four-slot daily underground planner with measured party alternatives, five-category Box advisor, regional leagues, legendary and Mega raids, world boss, tower, and shiny roadmaps.");
} finally { await browser.close(); }
