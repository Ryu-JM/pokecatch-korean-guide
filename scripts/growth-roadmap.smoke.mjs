import assert from 'node:assert/strict';
import {simulate} from '../engine/utils/winRate.mjs';
import {readFile} from 'node:fs/promises';
import * as g from '../engine/utils/growthRoadmap.mjs';
import * as r from '../engine/utils/raidSchedule.mjs';
const load=async f=>JSON.parse(await readFile(new URL('../data/'+f+'.json',import.meta.url)));
const files={kanto:['progression-kanto'],johto:['progression-johto'],hoenn:['progression-hoenn'],sinnoh:['progression-sinnoh'],unova:['progression-unova'],kalos:['progression-kalos-a','progression-kalos-b']};
const [pokedex,setup,story,rank,taste,shiny,snowball,legend,chapterRaids,megaRaids]=await Promise.all(['pokedex','progression-setup','story-chapters','rank-priority','taste-priority','shiny-priority','snowball','legend-challenges-v2-lite','chapter-raids','mega-raid-challenges-lite'].map(load));
const dex=g.createDex(pokedex.list),mon=(id,level=100,x={})=>({id,level,rank:0,shiny:false,source:'box',away:false,up:{},h:'',ban:[],...x}),box=(...mons)=>({format:'pc-box-1',mons,shinyDex:[],linkTo:null});

// 모든 챕터에서 Box가 비어 있어도 파티와 할 일이 나온다.
assert.equal(story.chapters.length,g.LAST_CHAPTER);
for(const region of g.REGIONS){
  const chapters=(await Promise.all(files[region.key].map(load))).flatMap(d=>d.chapters),starters=setup.regionMeta[region.key].starters.map(s=>s.id);
  assert.deepEqual(chapters.map(c=>c.chapterNo),Array.from({length:region.last-region.first+1},(_,i)=>region.first+i));
  for(const chapter of chapters)for(const starter of [null,...starters]){
    const p=g.storyPlan({chapter,refs:setup.branchRef[chapter.chapterNo],starter,starters,box:box(),dex});
    assert.equal(p.todo.length,p.members.length,'empty Box: every member is still to do');
    assert.ok(p.todo.every(m=>m.state==='catch'));
    for(const m of p.todo)if(m.where)assert.ok(m.where.spots.every(s=>s.chapter<=chapter.chapterNo&&s.chapter>=region.first),'never send the player past the current chapter');
  }
  if(region.key==='kanto'){
    const ch1=chapters[0],refs=setup.branchRef[1],plan=b=>g.storyPlan({chapter:ch1,refs,starters,box:b,dex});
    const target=plan(box()),full=plan(box(...target.members.map(m=>mon(m.id,m.level))));
    assert.equal(full.todo.length,0,'a complete team leaves nothing to do');
    assert.equal(plan(box(mon(8,18))).starter,7,'starter is detected from an evolved form');
    const low=plan(box(...target.members.map(m=>mon(m.id,Math.max(1,m.level-3)))));
    assert.ok(low.todo.length&&low.todo.every(m=>m.state==='train'));
    const other=plan(box(...target.members.map(m=>mon(m.id,100,{region:'johto'}))));
    assert.equal(other.ready,0,'Pokemon from another region do not count before the League');
  }
}
assert.equal(g.memberPlan(3,20,g.indexBox([mon(1,20)]),dex).state,'evolve');
assert.equal(g.indexBox([mon(1,100),mon(1,5,{rank:2})]).get(1).rank,2,'highest rank wins');

// 스토리 이후: 선행 포켓몬이 없으면 막힌 목표로 분류하고, 잡으면 다음 목표로 넘어간다.
const L=(...m)=>g.legendPlan({snowball,bosses:legend.bosses,owned:g.indexBox(m),dex});
const start=L();
assert.equal(start.done,0);assert.ok(start.next.every(s=>s.blockedBy.length===0));assert.ok(start.blocked.some(s=>s.foeId===484));
const lakes=L(mon(480),mon(481),mon(482));
assert.equal(lakes.done,3);assert.ok(lakes.next.some(s=>s.foeId===484));
assert.equal(L(...snowball.mainSteps.map(s=>mon(s.foeId))).next.length,0);
const ranks=g.rankPlan(rank,g.indexBox([mon(589),mon(248,100,{rank:5})]));
assert.deepEqual([ranks.next[0].id,ranks.next[0].target,ranks.next[0].gems,ranks.next[0].shards],[589,2,3,510]);
assert.ok(!ranks.next.some(i=>i.id===248),'a finished rank is not recommended again');
assert.equal(g.tastePlan(taste,g.indexBox([mon(589,100,{up:{atk:16}})])).length,0);
assert.equal(g.tastePlan(taste,g.indexBox([mon(589)]))[0].stat,'atk');
const sh=g.shinyPlan(shiny,box(mon(588,20,{shiny:true})),dex).next[0];
assert.deepEqual([sh.id,sh.base,sh.near],[589,588,588]);
assert.ok(g.rankPlan(rank,g.indexBox([mon(72481,100,{rank:5})]),dex).next.every(i=>i.id!==248),'a ranked Mega counts for its species');
assert.equal(g.memberPlan(72481,100,g.indexBox([mon(248)]),dex).state,'evolve','a Mega is reached from its species');
const elite=g.elitePlan(snowball,legend.bosses,g.indexBox([mon(48701)]),dex);
assert.equal(elite.done,1);assert.equal(elite.total,8);
assert.equal(new Set(elite.next.map(e=>e.id)).size,elite.next.length,'one tier per boss');
const strong=g.elitePlan(snowball,legend.bosses,g.indexBox([487,...legend.bosses.find(b=>b.foeId===487).elites[1].top5[0].ids].map(id=>mon(id,100,{rank:1,up:{atk:16}}))),dex);
assert.deepEqual([strong.next[0].id,strong.next[0].work],[487,0],'the elite the Box is ready for comes first');
assert.ok(simulate({mode:'elite',target:487,tier:1,night:false,runs:1000,seed:1,team:strong.next[0].options[0].members.map(m=>g.simMember(m))}).rate>.8,'the goal state wins on the current engine');
assert.deepEqual([{shiny:true,shinyBonus:14},{}].map(x=>g.simMember(g.eliteMember(248,g.indexBox([mon(248,100,x)]),dex)).shinyBonus),[14,0],'the Box shiny bonus reaches the battle engine');
// 엘리트와 이로치 레이드는 전설을 한 마리만, 일반 전설은 여러 마리 넣을 수 있다.
{
  const {partyIssue}=await import('../engine/utils/boxTeam/party.mjs'),{raidPlan}=await import('../engine/utils/raidPlan.mjs');
  const team=[382,644,378].map(id=>({id,shiny:false}));
  for(const mode of ['elite','chroma','mega','raid'])assert.equal(partyIssue(mode,team),'LEGEND_LIMIT');
  assert.equal(partyIssue('roam',team),null);
  const roster=[382,644,378,462,181,569,373,248].map(id=>({id,level:100,rank:0,shiny:false,shinyBonus:0,taste:'',tastePct:20,penalty:'spa',penaltyPct:20,best:'atk',legend:[382,644,378].includes(id),have:'box',start:0}));
  const job=raidPlan({quest:{mode:'elite',target:245,tier:1},roster});let step;do step=job.next();while(!step.done);
  for(const t of [step.value.team,step.value.plan?.team??[]])assert.ok(t.filter(m=>[382,644,378].includes(m.id)).length<=1);
}

// 이로치 레이드: 내 포켓몬 2마리와 함께하는 4마리. 보스 체력은 내 포켓몬의 랭크로만 늘고 이로치는 세지 않는다.
{
  const {raidAllies}=await import('../engine/utils/raidAllies.mjs'),{battlePlan}=await import('../engine/utils/winModes.mjs'),{raidPlan}=await import('../engine/utils/raidPlan.mjs');
  for(const allies of raidAllies(445)){assert.equal(allies.length,4);for(const m of allies)assert.ok(m.level>=97&&m.level<=100&&m.rank>=1&&m.rank<=3&&m.id<=493);}
  const own=x=>[6,248].map(id=>({id,level:100,rank:0,shiny:false,taste:'',tastePct:20,penalty:'spa',penaltyPct:20,...x})),hp=x=>battlePlan({mode:'raid',target:445,tier:0,night:false,runs:100,seed:1,team:[...own(x),...raidAllies(445)[0]]}).groups[0].team[0].hpPower;
  assert.ok(hp({rank:5})>hp({}));assert.equal(hp({rank:5,shiny:true}),hp({}));
  const roster=[6,248,445,382,644].map(id=>({id,level:100,rank:0,shiny:false,shinyBonus:0,taste:'',tastePct:20,penalty:'spa',penaltyPct:20,best:'atk',legend:id===382||id===644,have:'box',start:0}));
  const job=raidPlan({quest:{mode:'raid',target:445},roster});let step;do step=job.next();while(!step.done);
  assert.equal(step.value.team.length,2);assert.ok(step.value.team.filter(m=>m.legend).length<=1);
}

// 교환으로 영입할 이로치: 한도를 지키고, 가진 이로치와 교환할 수 없는 포켓몬은 뺀다.
{
  const load=name=>readFile(new URL('../data/'+name+'.json',import.meta.url),'utf8').then(JSON.parse);
  const [market,grid]=await Promise.all([load('trade-market'),load('pokedex-grid')]);
  const plan=mons=>g.tradePlan({shiny,market,grid,box:{mons},dex}),base=plan([]);
  assert.deepEqual(base.map(t=>[t.rarity,t.picks.length]),[['common',5],['uncommon',2],['rare',1]]);
  for(const t of base)for(const p of t.picks){assert.equal(dex.byId.get(p.id).rarity,t.rarity);assert.ok(![...market.noShiny,...market.quest].includes(p.id));}
  const first=base[0].picks[0],again=plan([{id:first.goal,shiny:true,level:100,rank:0}]).flatMap(t=>t.picks);
  assert.ok(!again.some(p=>p.goal===first.goal),'an owned shiny is not recommended again');
  // 가디안처럼 진화한 이로치가 하나라도 있으면, 엘레이드 같은 다른 갈래나 진화 전 모습도 권하지 않는다.
  const root=id=>dex.earlier(id).at(-1)??id,members=new Map();for(const p of dex.byId.values())if(p.category==='regular'){const r=root(p.id);members.set(r,[...(members.get(r)||[]),p.id]);}
  assert.equal(root(282),280);assert.equal(root(475),280);
  const wanted=id=>g.shinyPlan(shiny,{mons:[{id,shiny:true}]},dex).next.some(i=>i.id===475);
  assert.ok(!wanted(282)&&wanted(281),'only a branch that is still one evolution away stays on the shiny list');
  for(const ids of members.values())if(ids.length>1)for(const id of ids.slice(1)){
    const picks=plan([{id,shiny:true,level:100,rank:0}]).flatMap(t=>t.picks);
    assert.equal(picks.length,8);assert.ok(!picks.some(p=>ids.includes(p.id)),id+' is owned, so its family should not be recommended');
  }
}

// 교환에 내놓을 이로치: 막대 칸 수는 게임과 같은 기준이고, 칼로스 덤은 날짜가 지나면 줄어든다.
{
  const load=name=>readFile(new URL('../data/'+name+'.json',import.meta.url),'utf8').then(JSON.parse);
  const [market,grid,data]=await Promise.all(['trade-market','pokedex-grid','shiny-demand'].map(load)),day=d=>Date.parse(d+'T08:00:00Z');
  const now=g.createDemand(data,day('2026-12-29')),later=g.createDemand(data,day('2027-01-03'));
  assert.equal(data.gameVersion,'0.6.354');
  assert.deepEqual([now.level(693,212),later.level(693,212),now.level(229,212),later.level(229,212)],[3,2,3,3],'the Kalos bonus fades, other demand stays');
  assert.equal(new Date(now.until(693,212)).toISOString(),'2027-01-02T00:00:00.000Z');assert.equal(now.until(229,212),null);
  const offers=mons=>{const box={mons},plan=g.tradePlan({shiny,market,grid,box,dex});return g.tradeOffers({plan,demand:now,market,grid,shiny,box,dex});};
  const s=(id,extra)=>({id,shiny:true,level:100,rank:0,up:{},...extra}),none=offers([]),some=offers([s(228),s(709),s(615),s(149,{rank:3}),s(130,{up:{atk:5}}),{id:92,level:100,rank:0}]);
  assert.ok(none.every(t=>t.picks.every(p=>!p.mine.length)));
  const mine=some.flatMap(t=>t.picks.flatMap(p=>p.mine.map(m=>[t.rarity,m.id])));
  assert.ok(mine.length&&mine.every(([r,id])=>[228,709,615].includes(id)&&dex.byId.get(id).rarity===r),'only spare shinies of the same rarity are offered');
  const egg=some[0].prepare.find(x=>x.id===708);assert.equal(egg?.parent,709,'a shiny parent makes its family easy to prepare');
  for(const t of [...none,...some])for(const x of t.prepare){assert.equal(dex.byId.get(x.id).rarity,t.rarity);assert.ok(x.covers>0&&![...market.noShiny,...market.quest].includes(x.id));}
}

// 성장 계획 설정: 첫 전설 파티, 지하통로 팀, 랭크 추천 규칙.
const [conf,caves]=await Promise.all(['growth-plan','underground-growth-sim'].map(load)),first=conf.firstLegendTeam;
for(const [foe,rate] of Object.entries(first.winRate)){
  const kind=snowball.mainSteps.find(s=>s.foeId===Number(foe)).kind,now=simulate({mode:kind==='roam'?'roam':'zone',target:Number(foe),tier:0,night:false,runs:1000,seed:9,team:first.ids.map(id=>g.simMember(g.memberPlan(id,100,g.indexBox([mon(id)]),dex)))}).rate*100;
  assert.ok(Math.abs(now-rate)<6,'first legendary team vs '+foe+': '+now);
}
const withFirst=m=>g.legendPlan({snowball,bosses:legend.bosses,owned:g.indexBox(m),dex,firstTeam:first}).next.find(s=>s.foeId===481);
assert.deepEqual(withFirst([]).team.ids,first.ids);
assert.ok(withFirst([589,625,376].map(id=>mon(id))).team.ids.includes(589),'a Box that already has the older team keeps it');
// 추천 팀은 자료를 다시 계산할 때마다 바뀌므로, 지금 자료의 한 팀을 가지고 있다고 놓고 확인한다.
const caveTeam=caves.themes.find(t=>t.key==='galleries').stages.find(s=>s.rank===4).teamIds,cave=g.cavePlan(caves,g.indexBox(caveTeam.map((id,i)=>mon(id,100,{rank:i?2:4}))),dex);
assert.deepEqual([cave.members.map(m=>m.id),cave.done,cave.total],[caveTeam,1,caveTeam.length]);
{
  // v0.6.354에서도 랭크를 올린 포켓몬은 메가진화할 수 있고 랭크를 물려받는다. 보통 진화 재료의 랭크는 세지 않는다.
  const mega=g.eliteMember(72481,g.indexBox([mon(248,100,{rank:3})]),dex),plain=g.eliteMember(248,g.indexBox([mon(247,100,{rank:3})]),dex);
  assert.deepEqual([mega.state,g.simMember(mega).rank,mega.need.level,mega.need.rank],['evolve',3,false,false],'a ranked species keeps its rank when it Mega Evolves');
  assert.deepEqual([plain.state,g.simMember(plain).rank,plain.need.rank],['evolve',0,true]);
}
const pick=(m,o)=>g.rankPlan(rank,g.indexBox(m),dex,{...conf.rank,...o}).next;
assert.equal(pick([mon(250),mon(64602)])[0].id,64602);
assert.equal(pick([mon(248)],{skip:new Set([248])}).length,0);
assert.equal(pick([mon(589,100,{rank:2})]).length,0,'no rank 3 for a non-shiny');
assert.equal(pick([mon(589,100,{rank:2,shiny:true})])[0].target,3);
const row={id:1,elite:1,hasBoss:true};
assert.equal(g.pickElite([{...row,options:[{work:1,now:10,goal:99}]},{...row,id:2,options:[{work:9,now:90,goal:99}]}]).id,2,'a fight won today beats a cheaper plan');
assert.equal(g.pickElite([{...row,options:[{work:1,now:10,goal:40}]},{...row,id:2,options:[{work:5,now:null,goal:95}]}]).id,2);

// 레이드 일정: 파리 자정과 서머타임, 화요일 창, 잘못된 자료 거부.
const at=s=>Date.parse(s);
assert.equal(r.parisMidnight('2026-12-29'),at('2026-12-28T23:00:00Z'));assert.equal(r.parisMidnight('2026-07-07'),at('2026-07-06T22:00:00Z'));
const fri=r.legendaryWindow(at('2026-12-25T12:00:00Z')),tue=r.legendaryWindow(at('2026-12-29T12:00:00Z'));
assert.deepEqual([fri.week,fri.active,tue.week,tue.active],['2026-12-29',false,'2026-12-29',true]);
const ids=megaRaids.bosses.map(b=>b.foeId),file={v:1,day:'2026-12-25',megaNext:{week:'2026-12-29',boss:String(ids[0])}};
assert.equal(r.legendaryBoss(file,fri,ids),ids[0]);
assert.equal(r.legendaryBoss({...file,day:'2026-12-24'},fri,ids),null);assert.equal(r.legendaryBoss({...file,megaNext:{week:'2026-12-22',boss:ids[0]}},fri,ids),null);
assert.equal(r.legendaryBoss({...file,megaNext:{week:'2026-12-29',boss:25}},fri,ids),null);assert.equal(r.legendaryBoss(null,fri,ids),null);
// 하루 일정은 지난 시간까지 포함해 한국 시간 0시부터 24시까지 모두 보여준다.
{
  const now=at('2026-12-25T12:30:00Z'),day=r.kstDay(now),rows=r.chapterRaidsOn(chapterRaids,day,now),start=at('2026-12-24T15:00:00Z'),hours=new Set(rows.map(x=>x.time));
  for(let h=0;h<24;h++){const t=start+h*3600000;assert.equal(hours.has(t),chapterRaids.raids.some(x=>r.isRaidOpen(x,t/3600000,chapterRaids)));}
  assert.ok(rows.every(x=>x.time>=start&&x.time<start+86400000&&x.state===(x.time+3600000<=now?'past':x.time<=now?'active':'later')));
  assert.ok(r.chapterRaidsOn(chapterRaids,day+1,now).every(x=>x.state==='later'&&x.time>=start+86400000));
}
// 비 레이드는 평소 날씨로 비가 올 때도 열린다. 2026-12-26 10시(한국)에 게임에서 메가 야도란이 확인됐다.
{
  const raid=key=>chapterRaids.raids.find(x=>x.key===key),slot=at('2026-12-26T01:00:00Z')/3600000;
  assert.ok(r.isRaidOpen(raid('slowbronite'),slot,chapterRaids));
  assert.ok(!r.isRaidOpen({...raid('slowbronite'),ambient:undefined},slot,chapterRaids));
  assert.deepEqual(chapterRaids.raids.filter(x=>x.ambient).map(x=>x.key).sort(),['glalitite','sharpedonite','slowbronite']);
  for(let s=slot;s<slot+500;s++)assert.notEqual(r.chapterWeather(raid('sharpedonite').ambient,s,chapterRaids.weatherChance,true),'sun');
}
// 목표 레이드: 지금 이길 수 있으면 계획이 없고, 아니면 승률이 오르는 순서를 돌려준다.
{
  const {raidPlan,matchup}=await import('../engine/utils/raidPlan.mjs'),run=input=>{const it=raidPlan(input);let s;while(!(s=it.next()).done);return s.value;};
  const list=(await load('pokedex')).list,d=g.createDex(list),boss=(await load('legend-challenges-lite')).bosses.find(b=>b.foeId===150);
  const mk=(id,have='box',level=100,rank=0)=>{const s=d.byId.get(id).stats;return {id,level,rank,shiny:false,shinyBonus:0,taste:'',tastePct:20,penalty:'spa',penaltyPct:20,best:s.atk>=s.spa?'atk':'spa',legend:d.byId.get(id).rarity==='legendary',have,start:rank};};
  const strong=run({quest:{mode:'zone',target:150},roster:[382,589,442,435,103,248,376].map(id=>mk(id)),teams:[]});
  assert.ok(strong.now>=80&&strong.plan===null&&strong.team.length===6);
  const teams=boss.elites[1].top5.slice(0,1).map(t=>t.ids),empty=run({quest:{mode:'elite',target:150,tier:1},roster:[],extra:teams[0].map(id=>mk(id,'catch')),teams});
  assert.ok(empty.plan.rate>=80&&empty.plan.steps.every(s=>s.join)&&empty.plan.steps.at(-1).rate===empty.plan.rate,'an empty Box starts by catching the known party');
  const weak=run({quest:{mode:'elite',target:150,tier:1},roster:[...teams[0].map(id=>mk(id,'box',60)),mk(143),mk(130)],teams});
  assert.ok(weak.now<80&&weak.plan.rate>=80&&weak.plan.steps.length>0&&weak.plan.steps.length<=6);
  assert.ok(weak.plan.steps.every(s=>s.to.level===100));
  assert.equal(matchup(382,250).eff,2);
}
// 전설 이로치 난이도: 적어 둔 파티가 규칙에 맞고 적힌 승률이 실제로 나와야 하며, 가장 어려운 보스도 목표 승률에 닿아야 한다.
{
  const {rateOf,raidPlan}=await import('../engine/utils/raidPlan.mjs'),{goalOf}=await import('../engine/utils/raidGoal.mjs'),{partyIssue}=await import('../engine/utils/boxTeam/party.mjs');
  const d=g.createDex((await load('pokedex')).list),{raids}=await load('shiny-raid-parties');
  assert.deepEqual([null,100,90,89,50,8].map(goalOf),[80,80,80,70,35,5]);
  const member=(id,taste,rank)=>{const s=d.byId.get(id).stats,best=s.atk>=s.spa?'atk':'spa',low=best==='atk'?'spa':'atk';return {id,level:100,rank,shiny:false,shinyBonus:0,taste:rank?taste:'',tastePct:20,penalty:taste==='spa'?'atk':taste==='atk'?'spa':low,penaltyPct:20,best:taste,low,legend:d.byId.get(id).rarity==='legendary',have:'catch',start:0};};
  for(const [id,{max,teams}] of Object.entries(raids))for(const t of teams){
    const team=t.ids.map((x,i)=>member(x,t.taste[i],5));
    assert.equal(partyIssue('chroma',team),null);assert.equal(team.length,6);
    const rate=rateOf({mode:'chroma',target:Number(id)},team,1000).rate*100;assert.ok(Math.abs(rate-max)<=6,id+' '+rate+' '+max);
  }
  const [id,{max,teams:[t]}]=Object.entries(raids).sort((a,b)=>a[1].max-b[1].max)[0],goal=goalOf(max);
  const job=raidPlan({quest:{mode:'chroma',target:Number(id)},roster:[],extra:t.ids.map((x,i)=>member(x,t.taste[i],0)),teams:[t.ids],goal});let step;do step=job.next();while(!step.done);
  assert.ok(step.value.plan.rate>=goal,'the hardest shiny raid still has a reachable goal');
}
// 목표 레이드의 월드 보스: 세 가지 타입의 모든 조합에 파티가 있고, 타입을 몰라도 계산되며, 아르세우스는 파티에서 빠진다.
{
  const {rateOf,raidPlan,WORLD_WEEKS}=await import('../engine/utils/raidPlan.mjs'),{available,arceusForms,worldKey}=await import('../engine/utils/winModes.mjs'),{partyIssue}=await import('../engine/utils/boxTeam/party.mjs');
  const d=g.createDex((await load('pokedex')).list),{weeks}=await load('world-raid-parties'),keys=Object.keys(weeks).filter(k=>k.includes(',')),types=Object.keys(arceusForms);
  assert.equal(keys.length,816);assert.ok(keys.every(k=>worldKey(k.split(',').reverse())===k));assert.deepEqual(WORLD_WEEKS.flat().sort(),[...types].sort());
  const member=(id,taste,rank=5)=>{const s=d.byId.get(id).stats,best=s.atk>=s.spa?'atk':'spa',low=best==='atk'?'spa':'atk';return {id,level:100,rank,shiny:false,shinyBonus:0,taste:rank?taste:'',tastePct:20,penalty:taste==='spa'?'atk':taste==='atk'?'spa':low,penaltyPct:20,best:taste,low,legend:d.byId.get(id).rarity==='legendary',have:'box',start:rank};};
  for(const [k,w] of Object.entries(weeks))assert.equal(partyIssue(k==='capture'?'worldCatch':'worldElite',w.ids.map((id,i)=>member(id,w.taste[i]))),null,k);
  for(const k of ['any','capture',keys[0],keys[400]]){
    const w=weeks[k],quest=k==='capture'?{mode:'worldCatch',target:available.worldCatch[0].id}:{mode:'worldElite',target:493,tier:6,...(k==='any'?{}:{worldTypes:k.split(',')})},rate=rateOf(quest,w.ids.map((id,i)=>member(id,w.taste[i])),1000).rate*100;
    assert.ok(Math.abs(rate-w.max.at(-1))<=6,k+' '+rate+' '+w.max);
  }
  const roster=[...weeks.any.ids.map((id,i)=>member(id,weeks.any.taste[i],0)),member(493,'atk'),member(143,'atk')],job=raidPlan({quest:{mode:'worldElite',target:493,tier:3},roster,teams:[weeks.any.ids]});let step;do step=job.next();while(!step.done);
  const {team,plan}=step.value;assert.ok([...team,...(plan?.team||[])].every(m=>m.id!==493));assert.ok(step.value.now>=80||plan.rate>=80,'Arceus Elite without known types still has a plan');
}
// 방치 시뮬레이션이 원본 자료의 수치를 재현해야 한다.
{
  const {estimate}=await import('../engine/utils/farmSim.mjs'),d=g.createDex((await load('pokedex')).list),{routes}=await load('farming-0.6.29'),calibration=await load('farming-calibration');
  const m=(id,level,rank=0,taste='')=>({id,level,rank,shiny:false,shinyBonus:0,taste,tastePct:20,penalty:'atk',penaltyPct:20});
  const r=routes.find(r=>r.kind==='exp'&&r.chapter===10&&r.tier==='full'&&r.ids.join()==='64602');
  for(const mode of ['fast','standard','offline']){
    const e=estimate({kind:'exp',mode,spot:{chapter:10,end:14},team:[m(64602,100,5,'spa'),...r.trainees.map(id=>m(id,51))],trainees:5,laps:96,baseExp:id=>d.byId.get(id).baseExp,calibration});
    assert.ok(Math.abs(e.value/r[mode].partyXp.mean-1)<.08,mode+' '+e.value/r[mode].partyXp.mean);
  }
  assert.ok(calibration.error.exp.mean<.05&&calibration.error.gold.mean<.08);
}
// 방치 효율: 깬 챕터와 내 Box에 따라 추천이 달라져야 한다.
{
  const {farmPlan,canFarm,farmTrainees}=await import('../engine/utils/farmPlan.mjs');
  const d=g.createDex((await load('pokedex')).list),{routes}=await load('farming-0.6.29'),mon=(id,o={})=>({id,rank:0,level:100,shiny:false,up:{},...o});
  const plan=(mons,cleared=102,kind='exp',mode='fast')=>farmPlan({routes,kind,mode,cleared,owned:g.indexBox(mons),dex:d}),top=routes.filter(r=>r.kind==='exp').sort((a,b)=>b.fast.partyXp.mean-a.fast.partyXp.mean)[0];
  assert.equal(plan([]).main.route.id,top.id,'without a Box the best route leads');
  const r0=plan([mon(150)]);
  assert.ok(r0.main.ready&&r0.main.route.tier==='r0'&&r0.main.route.ids.join()==='150','a rank 0 Mewtwo runs its own route');
  assert.equal(r0.goal.route.id,top.id);assert.ok(r0.goal.value>r0.main.value);
  const full=plan([mon(64602,{rank:5,up:{spa:25}})]);assert.ok(full.main.ready&&full.main.route.id===top.id&&full.goal===null);
  assert.ok(!plan([mon(64602,{rank:4,up:{spa:25}})]).main.ready||plan([mon(64602,{rank:4,up:{spa:25}})]).main.route.tier==='r0','rank 4 does not count as fully trained');
  assert.equal(plan([],0).main,null);assert.ok(plan([],20).places.every(p=>p.route.region==='kanto'));
  assert.ok(routes.filter(r=>canFarm(r,9)).every(r=>r.preClear&&r.region==='kanto'&&r.end<=9));assert.equal(plan([],48,'soul').main,null);
  for(const kind of ['exp','gold','soul'])for(const mode of ['fast','standard','offline'])assert.ok(plan([],102,kind,mode).main,kind+mode);
  const mons=[mon(1,{level:51,rank:1}),mon(4,{level:60}),mon(7)];
  assert.deepEqual(farmTrainees({wanted:[7,4],owned:g.indexBox(mons),mons,carry:[150],slots:5}).map(m=>m.id),[4,1]);
}
// 매일 도는 콘텐츠의 팀: 키우면 지금보다 나빠지지 않고, 다른 콘텐츠와 겹치는 포켓몬을 먼저 본다.
{
  const {blocPlan,candyPlan}=await import('../engine/utils/teamPlan.mjs');
  const finish=job=>{let step;while(!(step=job.next()).done);return step.value;};
  const roster=[130,149,248,445,376,373,462,464,609,534,94,65].map(id=>({key:String(id),id,level:100,rank:0,shiny:false,shinyBonus:0,taste:'',tastePct:20,penalty:'spa',penaltyPct:20,best:[462,609,94,65].includes(id)?'spa':'atk',legend:false}));
  const bloc=finish(blocPlan({roster}));
  assert.equal(bloc.now.of,16);
  assert.ok(bloc.steps.length>0&&bloc.steps.length<=6&&bloc.after.blocks>bloc.now.blocks);
  assert.ok(bloc.rows.every(r=>r.team.length===10&&new Set(r.team).size===10));
  const candy=finish(candyPlan({roster:roster.slice(0,7),steps:1}));
  assert.equal(candy.first.length,6);
  assert.ok(candy.goal&&candy.steps.length===1&&candy.after.mean>=candy.now.mean);
  assert.equal(finish(candyPlan({roster:roster.slice(0,5)})),null);
}
console.log('growth roadmap smoke passed: story and post-story plans, raid schedule, raid plans, farming.');
