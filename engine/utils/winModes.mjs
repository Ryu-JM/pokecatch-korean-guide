import raidParty from '../data/raid-allies.json' with {type:'json'};
import {floorLimit,floorPlan} from './winFloors.mjs';
import {isGenesectDrive} from './challengeForms.mjs';
import rules from '../data/win-rules.json' with {type:'json'};
import data from '../data/win-targets.json' with {type:'json'};
import dex from '../data/pokemon-index.json' with {type:'json'};
import ref from '../data/win-reference.json' with {type:'json'};

export const tastePenalty={atk:'spa',spa:'atk',def:'spa',spd:'atk',spe:'atk'};
export const modes=['zone','elite','chroma','mega','chapterRaid','roam','league','gym','chapter','tower','candy','underground','bloc','worldboss','worldCatch','worldElite','event','raid','duel'];
export const climbing=['tower','candy','underground'];
const zones=[...data.zones,...data.extraZones];
// Stage calculators share all eligible bosses, but the two pickers must not overlap.
export const challengeRosters={
  elite:zones.filter(z=>!z.mega),
  mega:zones.filter(z=>z.mega)
};
// The selector keeps one roster. Translate the selected stage only when requesting a battle.
export function challengeStage(boss, stage) {
  if (!boss || !Number.isInteger(stage) || stage<0 || stage>6) return null;
  if (stage===0) return { mode:boss.mega?'mega':boss.roam?'roam':'zone',tier:0 };
  if (stage===6) return data.shinyTargets.includes(boss.id) ? {mode:'chroma',tier:0} : null;
  // Some eligible forms use the default elite multipliers instead of a per-tier adjustment.
  return boss.tiers ? {mode:'elite',tier:stage} : null;
}
// 아르세우스는 그 주의 세 가지 타입을 오간다. 노말은 기본 폼이고 나머지는 플레이트 폼이다.
export const arceusForms=Object.fromEntries(data.types.map(type=>[type,Number(Object.keys(rules.stats).find(id=>(id==='493'||/^493\d\d$/.test(id))&&rules.stats[id].types[0]===type))]));
// 고른 순서와 상관없이 같은 세 가지 타입이면 같은 이름이 되게 한다.
export const worldKey=types=>[...types].sort((a,b)=>data.types.indexOf(a)-data.types.indexOf(b)).join(',');
export const sameBuild=ref.version===data.version && ref.build===data.build;
export const gyms=data.gyms.filter(g=>sameBuild && ref.hp[g.id]?.length===g.team.length);
export const available={
  zone:data.zones,elite:zones.filter(z=>challengeStage(z,1)),chroma:zones.filter(z=>data.shinyTargets.includes(z.id)),
  mega:challengeRosters.mega,chapterRaid:data.chapterRaids,roam:data.extraZones.filter(z=>z.roam),
  league:data.leagues.map(x=>({...x,id:x.region})),gym:gyms,chapter:data.chapters,event:data.events,
  bloc:data.bloc.bosses.map(id=>({id})),worldboss:[{id:data.world.id}],worldCatch:[data.world],worldElite:[data.world],
  raid:data.raid.bosses,
  duel:Object.values(dex).map(p=>({id:p.id})),
  tower:[{id:'normal'}],candy:data.types.map(id=>({id})),underground:data.underground.themes.map(t=>({...t,id:t.key}))
};
export function modeLimit(mode){return ({bloc:data.bloc.size,raid:raidParty.own+raidParty.allies,underground:data.underground.size,tower:data.tower.teamSize})[mode]??6;}
const int=(x,lo,hi)=>Number.isInteger(x)&&x>=lo&&x<=hi;
const pct=(x,hi)=>Number.isFinite(x)&&x>=0&&x<=hi;
export function validMember(m){
  return !!m && int(m.id,1,999999) && !!dex[m.id] && int(m.level,1,100) && int(m.rank,0,5) && typeof m.shiny==='boolean' &&
    (!m.shiny || (pct(m.shinyBonus??0,data.dexMax) && (m.shinyBonus??0)%(data.dexMax/data.dexSteps)===0)) && pct(m.tastePct??20,data.tasteCap) && pct(m.penaltyPct??20,20) &&
    (m.taste==='' || (Object.hasOwn(tastePenalty,m.taste) && (!m.penalty || (m.penalty!==m.taste && Object.hasOwn(tastePenalty,m.penalty)))));
}
export function defaultMember(id,level=100){return {id,level,rank:0,shiny:false,shinyBonus:0,taste:'',tastePct:20,penalty:'spa',penaltyPct:20};}
function check(ok){if(!ok)throw new RangeError('Invalid encounter');}

// Deoxys changes form every week. The exported zone has a single opponent, so
// each form keeps its own HP and damage multipliers (scripts/update-win-data.mjs).
const deoxys=new Map(Object.entries(data.deoxys).map(([id,x])=>[Number(id),x]));

export function battlePlan(q,variant=0){
  const {target,team}=q;
  let {mode}=q;
  // The Box request and its statistics stay under elite. Combat needs the
  // actual mode for the entry draws, stage transitions and capture rules.
  if(mode==='elite'&&q.encounter!==undefined){
    mode=q.encounter;
    check(['zone','roam','mega','chroma','league','chapterRaid'].includes(mode));
    check(mode==='league'||q.tier===0);
    if(q.shinyFoe!==undefined)check(mode==='chapterRaid'&&typeof q.shinyFoe==='boolean');
  }
  const forme=q.mode==='elite'?q.forme:undefined;
  if(forme!==undefined)check(target===386&&deoxys.has(forme));
  check(modes.includes(mode));
  // Drive forms have their own zones but inherit the base Genesect shiny
  // multipliers (chromaOf). Do not add them to the standalone selector.
  const drive=q.mode==='elite'&&mode==='chroma'&&isGenesectDrive(target);
  const row=available[drive?'zone':mode].find(x=>x.id===target);
  check(row&&(q.dex==null||q.dex===0));
  let tier=q.tier??0;
  if(mode==='chroma')tier=5;
  if(mode==='mega')tier=1;
  const ranked=['elite','league','mega','chroma','worldElite'].includes(mode);
  // 아르세우스 엘리트의 6단계는 이로치 포획전이고, 5단계와 같은 랭크로 싸운다.
  const worldShiny=mode==='worldElite'&&tier===6;
  if(worldShiny)tier=5;
  check(int(tier,ranked?1:0,ranked||mode==='zone'&&row.tiers?5:0));
  // Legendary zones, raids and events ignore the clock. Only moon-phase zones are always at night.
  const night=['zone','elite','mega','chroma','chapterRaid','raid','event','worldElite'].includes(mode)?!!row.night:q.night;
  const plan={mode,tier,night,weather:row.weather||'clear',groups:[],catchRate:0,condition:q};
  if(['zone','elite','mega','chroma','roam','chapterRaid','event','worldCatch','worldElite','raid'].includes(mode)){
    const wild=['chapterRaid','roam'].includes(mode);
    const zone=!wild&&!['event','raid'].includes(mode);
    let {hp,power}=row;
    let forms;
    if(mode==='worldElite'){
      const types=q.worldTypes;
      check(Array.isArray(types)&&types.length===3&&new Set(types).size===3&&types.every(t=>Object.hasOwn(arceusForms,t)));
      forms=types.map(t=>arceusForms[t]);
      ({hp,power}=worldShiny?row.chroma:row.tiers[tier-1]);
    }else if(drive)({hp,power}=available.chroma.find(x=>x.id===649).chroma);
    else if(tier)({hp,power}=mode==='chroma'?row.chroma:row.tiers[tier-1]);
    if(forme!==undefined)[hp,power]=mode==='elite'?deoxys.get(forme).elite[tier-1]:deoxys.get(forme)[mode];
    const shiny=mode==='chroma'||worldShiny||mode==='raid'||(mode==='chapterRaid'&&!!(row.shinyOnly||q.shinyFoe));
    if(!tier&&['worldCatch','chapterRaid','zone'].includes(mode)){
      const aura=(team.reduce((sum,m)=>sum+(m.shiny?1:Math.max(1,m.level/rules.cap*rules.rank**m.rank)),0)/team.length)**rules.aura;
      hp*=aura;power*=aura**2;
    }
    // 이로치 레이드는 v0.6.311부터 내 포켓몬의 랭크만큼 보스 체력이 는다. 함께하는 포켓몬(3번째부터)은 1로 센다.
    if(mode==='raid')hp*=(team.reduce((sum,m,i)=>sum+(m.shiny||m.ally||i>=raidParty.own?1:Math.max(1,m.level/rules.cap*rules.rank**m.rank)),0)/team.length);
    if(!tier&&mode==='zone')plan.catchRate=data.normalCatch;
    if(mode==='chroma'||mode==='mega'||worldShiny)plan.catchRate=data.catchRate;
    if(row.mega&&(mode==='chroma'||mode==='mega'))plan.pity=data.pity;
    if(mode==='roam')plan.catchRate=q.masterBall?1:data.roamCatch;
    if(mode==='raid')plan.catchRate=data.raid.catch;
    if(mode==='worldCatch')plan.catchRate=data.world.catch;
    Object.assign(plan,{zone,boss:true,weatherDamage:row.damage,counter:row.counter,burst:row.burst});
    plan.groups.push({kind:wild?'wild':'static',power,team:[{
      id:forms?.[0]??forme??(tier?row.eliteId:row.id),rank:tier,level:row.level||100,shiny,hpPower:hp??power,
      // Shiny Legendaries have their own stat bonus; every other shiny opponent uses rules.shinyFoe.
      ...(mode==='chroma'||worldShiny?{shinyBonus:data.chromaBonus}:{}),...(forms?{forms}:{})
    }]});
  }else if(mode==='gym'||mode==='league'){
    const bosses=mode==='gym'?[row]:row.chapters.map(id=>data.gyms.find(g=>g.id===id));
    // STORY chapter 82, N's atNight team. Box uses the requested time
    // without changing the standalone simulator's exported daytime roster.
    const nightN=q.mode==='elite'&&mode==='league'&&target==='unova'&&q.night;
    for(const g of bosses)plan.groups.push({
      kind:'gym',gymId:g.id,slots:g.double?2:1,power:g.power,heal:mode==='league',
      team:g.team.map(([id,level],i)=>({
        id:nightN&&g.id===82&&id===643?644:id,
        level:tier?100:level,rank:tier,hp:tier?undefined:ref.hp[g.id][i]
      }))
    });
  }else if(mode==='chapter'){
    const routes=rules.chapterRoutes[target];
    plan.variants=routes.length;
    for(const [kind,heal,power,opponents] of routes[variant]){
      plan.groups.push({kind,heal,power,region:row.region,slots:kind==='gym'&&data.gyms.find(g=>g.id===target)?.double?2:undefined,team:opponents.map(([id,level,hp,shiny])=>({id,level,hp,shiny:!!shiny}))});
    }
  }else if(climbing.includes(mode)){
    const {fromFloor,toFloor}=q;
    const limit=floorLimit(mode);
    check(int(fromFloor,1,limit)&&(toFloor===undefined||int(toFloor,fromFloor,limit)));
    if(q.date!=null)check(/^\d{4}-\d\d-\d\d$/.test(q.date)&&Number.isFinite(Date.parse(q.date)));
    if(mode==='underground')plan.variants=q.runs;
    plan.floors=i=>floorPlan(q,row,i);
  }else if(mode==='bloc'){
    check(q.flavor==='all'||Object.hasOwn(tastePenalty,q.flavor));
    plan.steps=q.flavor==='all'?data.bloc.weekend:data.bloc.steps;
    // Older offline calibration inputs include a threshold. The UI always runs to the end.
    if(q.targetStep!==undefined)check(int(q.targetStep,1,plan.steps.length-1));
    plan.timed=true;
  }else if(mode==='worldboss'){
    check(int(q.targetDmg,1,1e9)&&[1,1.5,2].includes(q.boost));
    plan.timed=true;
  }else if(mode==='duel'){
    check(Array.isArray(q.enemies)&&int(q.enemies.length,1,6)&&q.enemies.every(validMember));
    plan.groups.push({kind:'trainer',slots:1,team:q.enemies});
  }
  return plan;
}
