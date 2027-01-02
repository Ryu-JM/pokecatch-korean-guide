// 게임 번들을 브라우저에서 열어 전투 데이터를 뽑고, 시뮬레이터와 도감 데이터를 그 버전에 맞춘다.
// 실행: node scripts/update-win-data.mjs          바뀐 항목만 출력
//       node scripts/update-win-data.mjs --write  파일에 반영
// 숫자와 기술만 맞춘다. 전투 규칙(engine/utils/winCombat.mjs)이 바뀌었는지는 패치노트와 번들을 보고 따로 확인한다.
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';
import {chromium} from 'playwright';

const HOME='https://pokecatch-online.app/',write=process.argv.includes('--write');
const root=new URL('../',import.meta.url);
const read=async f=>JSON.parse(await readFile(new URL(f,root),'utf8'));
const get=async url=>{const r=await fetch(url,{signal:AbortSignal.timeout(60000)});if(!r.ok)throw Error(url+' '+r.status);return r.text()};

async function download(){
  const boot=await get(HOME+'boot.js');
  const url=/https:\/\/pokecatch-online\.app\/bundle\/app\.\w+\.js/.exec(boot)?.[0],build=/BUILD="(\w+)"/.exec(boot)?.[1];
  if(!url||!build)throw Error('게임 번들 주소나 빌드 번호를 찾지 못했어요');
  return {build,js:await get(url)};
}

// 페이지 안에서 실행된다. T는 게임의 모듈 표다.
function extract(eliteIds){
  const T=window.__T,C=T.CONFIG,G=T.Game,Z=T.LegendZones,S=T.STATUS;
  const knobs=z=>{const k=Z.knobs(z.id,z.id);return {id:z.id,hp:k.hp??C.LEGEND_ZONE.HP,power:k.power??C.LEGEND_ZONE.POWER,weather:z.weather||'clear',damage:z.weatherDamage,burst:z.burst,counter:z.counter,night:!!(z.night||z.when==='night'||z.moon)}};
  const move=([key,m])=>{
    const hits=C.MULTI_HIT[key],power=G.movePower(key),status=S.MOVES[key],r={type:m.type,cat:m.cat,power,accuracy:G.moveAcc(key)/100};
    if(status){r.effect=status[0];r.chance=(power>0?Math.min(status[1],S.capOf(key)):Math.min(m.acc||status[1],S.capOf(key)))/100}
    if(hits!=null){r.hits=hits;r.perHit=Array.isArray(hits)?hits[0]:m.power}
    if(C.MOVE_BLACKLIST.includes(key))r.blacklisted=true;
    // 상대나 내 상태에 따라 두 배가 되는 기술, 남은 HP에 따라 위력이 달라지는 기술.
    if(C.POWER_IF?.[key])r.powerIf=C.POWER_IF[key];
    if(C.POWER_HP?.[key])r.powerHp=C.POWER_HP[key];
    return [key,r];
  };
  // 지하통로: 모든 지역을 끝냈을 때 나오는 포켓몬으로 본다. 게임의 pools()와 같은 조건이다.
  const underground=({THEMES,LOOT,WALL_MS,WALL_FROM,WALL_DEEP,START_BONUS,LOOT_MULT,...rule})=>{
    const regions=T.STORY.REGIONS.filter(r=>r.dex&&!r.follows),last=Math.max(151,...regions.map(r=>r.dex[1])),[from,to]=regions.find(r=>r.key==='sinnoh').dex;
    const grown=(a,b,types)=>T.POKEDEX.filter(p=>p.id>=a&&p.id<=b&&!p.legendary&&!p.mythical&&!p.baby&&!p.unique&&p.types.some(t=>types.includes(t))&&!(T.EVOLUTIONS[p.id]||[]).some(e=>e.to<=b&&G.DEX[e.to])).map(p=>p.id);
    const total=id=>Object.values(G.DEX[id].stats).reduce((a,b)=>a+b,0);
    return {rule:{size:rule.TEAM,starts:[1,...rule.START_FLOORS],extra:rule.EXTRA_FIGHTS,start:rule.LV0,step:rule.STEP,guard:rule.GUARD_EVERY,guardMult:rule.GUARD_MULT,cap:rule.FLOORS,camp:rule.CAMP,ranks:rule.FOE_RANKS,
      wall:{from:{1:WALL_MS,...WALL_FROM},deep:WALL_DEEP}},
      themes:THEMES.map(({key,types})=>({key,types,wild:grown(1,last,types),guard:grown(from,to,types).sort((a,b)=>total(b)-total(a)).slice(0,rule.GUARD_POOL)})),
      loot:{bands:LOOT.BANDS,shards:LOOT.SHARDS,guardShards:LOOT.GUARD_SHARDS,mult:LOOT_MULT,bonus:START_BONUS,items:LOOT.ITEMS.map(({id,w,g,guard})=>[id,w,guard?g??w:null])}};
  };
  // 곱셈에서 생기는 아주 작은 소수 오차는 바뀐 수치로 보지 않는다.
  const eliteKnobs=(...a)=>{const k=Z.eliteKnobs(...a);return {...k,hp:+k.hp.toFixed(9),power:+k.power.toFixed(9)}};
  return JSON.stringify({
    version:C.VERSION,
    stats:Object.fromEntries(T.POKEDEX.map(p=>[p.id,{base:p.stats,types:p.types,learn:p.learnAll.map(([level,key])=>[level,key])}])),
    moves:Object.fromEntries(Object.entries(T.MOVES).map(move)),
    immunity:Object.fromEntries(['burn','freeze','paralysis','sleep','poison','confusion'].map(e=>[e,T.POKEDEX.filter(p=>!S.canGet({uid:'x',id:p.id,level:100,foe:true},e)).map(p=>p.id)])),
    chart:T.TYPE_CHART,weather:Object.fromEntries(Object.entries(C.WEATHER.TYPES).map(([k,w])=>[k,w.damage||{}])),
    // 배회하는 전설은 구역 표에 없지만 엘리트와 이로치 난이도가 있어서, 사이트에 있는 번호로 값을 읽는다.
    elites:Object.fromEntries(eliteIds.map(id=>[id,{adj:Z.ELITE_ADJ[id],tiers:[1,2,3,4,5].map(t=>eliteKnobs(id,id,t,false)),chroma:eliteKnobs(id,id,5,true)}])),
    zones:Z.ZONES.map(knobs),megaZones:Z.MEGA_ZONES.map(knobs),
    chapterRaids:T.MegaChapters.RAIDS.map(r=>({id:r.mega,hp:r.hp,power:r.power,chapter:T.MegaChapters.chapterOf(r.key)+1})),
    gyms:Object.fromEntries(T.STORY.CHAPTERS.flatMap((c,i)=>c.steps.filter(s=>s.kind==='gym').map(s=>[i+1,s.power??1]))),
    towerShiny:C.TOWER.SHINY&&{floors:C.TOWER.SHINY.FLOORS,stat:C.TOWER.SHINY.STAT},worldPower:Z.knobs(493,493).power,worldHp:Z.knobs(493,493).hp,
    // 아르세우스 엘리트: 세 가지 타입이 나오는 주로 놓고 값을 읽는다. 주마다 서버가 HP와 세기를 조금 바꿀 수 있어서 게임의 기본값을 쓴다.
    worldElite:(()=>{
      const now=Date.now();G.S.wb={fight:{first:now-36e5,n:1,fallAt:now-18e5,s2:now-6e4,types:['fire','water','grass'],type:'fire'}};
      if(!T.WorldBoss.trio())throw Error('아르세우스 엘리트의 세 가지 타입을 만들지 못했어요');
      return {tiers:[1,2,3,4,5].map(t=>eliteKnobs(493,493,t,false)),chroma:eliteKnobs(493,493,5,true)};
    })(),
    pity:C.MEGA_RAID.PITY&&{from:C.MEGA_RAID.PITY.FROM,step:C.MEGA_RAID.PITY.STEP},eliteBase:C.ELITE.BASE,hpMean:C.POWER_HP_MEAN,
    boss:C.RAID.BOSS,shinyFoe:C.SHINY_STAT_BONUS,chromaBonus:Math.round((C.ELITE.CHROMA.STAT??C.SHINY_STAT_BONUS)*100),
    deoxys:Object.fromEntries([386,38601,38602,38603].map(id=>{const pair=({hp,power})=>[hp,power],z=Z.knobs(386,id);
      return [id,{zone:[z.hp??C.LEGEND_ZONE.HP,z.power??C.LEGEND_ZONE.POWER],elite:[1,2,3,4,5].map(t=>pair(eliteKnobs(386,id,t,false))),chroma:pair(eliteKnobs(386,id,5,true))}]})),underground:underground(C.UNDERGROUND)
  });
}

async function load(js,eliteIds){
  // 번들의 모듈 표를 밖에서 볼 수 있게 한다.
  const open=js.replace(/([\w$]+)=\{(get ART_STILL|ART_STILL:void 0)/,'$1=window.__T={$2');
  if(open===js)throw Error('번들 구조가 바뀌어 모듈 표를 찾지 못했어요');
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage();
    // 게임 서버에는 접속하지 않는다.
    await page.route('**/*',r=>r.request().url()===HOME?r.fulfill({contentType:'text/html',body:'<!doctype html><div id="app"></div>'}):r.abort());
    await page.goto(HOME);
    await page.addScriptTag({content:`window.LANG_PICK={pref:'fr',lang:'fr',LANGS:['fr']};window.LANG_FILES={fr:[]};window.CDN='${HOME}';window.BUILD='';`});
    await page.addScriptTag({content:open});
    return JSON.parse(await page.evaluate(extract,eliteIds));
  }finally{await browser.close()}
}

const changes=[];
const tidy=v=>typeof v==='number'?+v.toFixed(12):Array.isArray(v)?v.map(tidy):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,tidy(x)])):v;
function set(row,key,value,label){
  if(value===undefined||isDeepStrictEqual(tidy(row[key]),tidy(value)))return;
  changes.push(label+' '+key+': '+JSON.stringify(row[key])?.slice(0,160)+' → '+JSON.stringify(value).slice(0,160));
  row[key]=tidy(value);
}

const [rules,targets,reference,box,index,...dexes]=await Promise.all([
  ...['win-rules','win-targets','win-reference','box-rules','pokemon-index'].map(f=>read('engine/data/'+f+'.json')),read('data/pokedex.json'),read('data-v2/pokedex.json')]);

const {build,js}=await download(),bosses=[...targets.zones,...targets.extraZones].filter(z=>z.tiers);
const game=await load(js,bosses.map(z=>z.id));
const known=id=>Object.hasOwn(rules.stats,id),unknown=Object.keys(game.stats).filter(id=>!known(id));
const relearned=new Set();
for(const id of Object.keys(rules.stats)){
  const now=game.stats[id];
  if(!now)throw Error('게임에서 사라진 포켓몬: '+id);
  const same=(a,b)=>isDeepStrictEqual(a.map(String).sort(),b.map(String).sort());
  set(rules.stats[id],'base',now.base,id);set(rules.stats[id],'types',now.types,id);
  if(!same(rules.stats[id].learn,now.learn))relearned.add(+id);
  // 위력이 같은 기술은 먼저 적힌 쪽을 쓰므로 순서까지 맞춘다.
  set(rules.stats[id],'learn',now.learn,id);
}
const repowered=new Set(Object.keys(game.moves).filter(k=>rules.moves[k]?.power!==game.moves[k].power));
// 명중률은 반올림하지 않는다. 끝자리가 달라지면 위력이 같은 두 기술의 순서가 바뀐다.
for(const [key,move] of Object.entries(game.moves)){set(rules.moves,key,move,'기술');rules.moves[key]=move}
for(const [effect,ids] of Object.entries(game.immunity))set(rules.immunity,effect,ids.filter(known),'면역');
for(const [type,row] of Object.entries(game.chart))for(const [t,x] of Object.entries(row))if((rules.chart[type][t]??1)!==x)set(rules.chart[type],t,x,'상성 '+type);
for(const [key,damage] of Object.entries(game.weather))set(rules.weather,key,damage,'날씨');

const row=(list,id)=>list.find(z=>z.id===id);
for(const now of [...game.zones,...game.megaZones]){
  const old=row([...targets.zones,...targets.extraZones],now.id);
  if(!old){changes.push('사이트에 없는 전설 구역: '+now.id);continue}
  const label='구역 '+now.id;
  for(const key of ['hp','power','weather','burst','counter'])set(old,key,now[key],label);
  if(!!old.night!==now.night)set(old,'night',now.night,label);
  if(now.damage)set(old,'damage',now.damage,label);
  else delete old.damage;
}
for(const old of bosses){
  // 테오키스는 매주 폼이 바뀌어서 폼마다 값이 따로 있다.
  const now=game.elites[old.id],form=old.id===386&&game.deoxys[old.eliteId],knob=([hp,power])=>({hp,power}),label='엘리트 '+old.id;
  set(old,'adj',now.adj,label);
  set(old,'tiers',form?form.elite.map(knob):now.tiers,label);
  set(old,'chroma',form?knob(form.chroma):now.chroma,label);
}
for(const now of game.chapterRaids){
  const old=row(targets.chapterRaids,now.id);
  if(!old){changes.push('사이트에 없는 챕터 메가 레이드: '+now.id);continue}
  for(const key of ['hp','power','chapter'])set(old,key,now[key],'챕터 레이드 '+now.id);
}
set(targets.raid,'boss',game.boss,'이로치 레이드');
set(targets,'deoxys',game.deoxys,'테오키스 폼');
set(targets,'chromaBonus',game.chromaBonus,'이로치 전설 능력치 보너스(%)');
set(rules,'shinyFoe',game.shinyFoe,'이로치 상대 능력치 보너스');
set(rules,'elite',{hp:game.eliteBase.hp,power:game.eliteBase.power},'엘리트 기본값');
set(rules,'hpMean',game.hpMean,'남은 HP로 정해지는 위력의 어림값');
set(targets,'pity',game.pity,'메가 레이드 포획 확률 증가');
set(targets.tower,'shiny',game.towerShiny,'배틀타워 이로치 상대');
set(targets.world,'hp',game.worldHp,'월드보스 포획전');set(targets.world,'power',game.worldPower,'월드보스 포획전');
set(targets.world,'tiers',game.worldElite.tiers,'아르세우스 엘리트');set(targets.world,'chroma',game.worldElite.chroma,'이로치 아르세우스');
// 관장의 세기가 바뀌면 미리 적어 둔 HP도 같은 식으로 다시 구한다.
for(const gym of targets.gyms){
  const power=game.gyms[gym.id];
  if(power===undefined||power===gym.power)continue;
  const scale=p=>rules.gymScale*p*Math.max(1,rules.size/gym.team.length)**rules.gymExp;
  const hp=p=>gym.team.map(([id,level])=>Math.floor((Math.floor(2*rules.stats[id].base.hp*level/100)+level+10)*Math.min(rules.maxHpScale,1+rules.levelScale*level/100)*rules.hpBoost*scale(p)));
  if(!isDeepStrictEqual(hp(gym.power),reference.hp[gym.id]))throw Error('관장 '+gym.id+' HP 식이 맞지 않아요');
  set(reference.hp,gym.id,hp(power),'관장 HP');
  for(const route of rules.chapterRoutes[gym.id]??[])for(const battle of route)if(battle[0]==='gym'){battle[2]=power;battle[3].forEach((m,i)=>{m[2]=hp(power)[i]})}
  set(gym,'power',power,'관장 '+gym.id);
}

// 지하통로의 규칙과 동굴. 전리품 확률은 undergroundBoxLoot.mjs에 있어서 같은지만 확인하고, 같으면 확인한 빌드를 적는다.
const {rule,themes,loot}=game.underground,LOOT_FILE='engine/utils/undergroundBoxLoot.mjs';
for(const [key,value] of Object.entries(rule))set(targets.underground,key,value,'지하통로');
for(const theme of themes){
  const old=targets.underground.themes.find(t=>t.key===theme.key);
  if(old)for(const key of ['types','wild','guard'])set(old,key,theme[key],'동굴 '+theme.key);
  else{targets.underground.themes.push(theme);changes.push('새 동굴 '+theme.key+' '+theme.types.join('·'))}
}
for(const {key} of targets.underground.themes)if(!themes.some(t=>t.key===key))changes.push('게임에서 사라진 동굴: '+key);
const site=await import(new URL(LOOT_FILE,root)),sameLoot=isDeepStrictEqual(tidy([loot.bands,loot.shards,loot.guardShards,...rule.starts.map(f=>loot.mult*(loot.bonus[f]??1)),...loot.items.map(([,w])=>w),...loot.items.map(([,,g])=>g)]),
  tidy([site.bands,site.shardUnits,site.guardUnits,...rule.starts.map(site.multiplier),...Object.values(site.weights),...Object.keys(site.weights).map(k=>site.guardWeights(k))]));
if(!sameLoot)changes.push('지하통로 전리품 확률이 달라요. '+LOOT_FILE+'을 직접 고치고 lootVersion을 '+build+'로 바꾸세요');

// 도감의 능력치와 추천 기술: 위력이 높은 순, 같으면 자기 타입이 먼저다.
const english=k=>k.split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join(' ');
const names=new Map(dexes[1].list.flatMap(p=>p.topMoves.map(m=>[m.name.toLowerCase().replace(/[’'.]/g,'').replaceAll(' ','-'),m.name])));
function topMoves({learn,types}){
  const best=new Map();
  for(const [level,key] of learn){const m=rules.moves[key];if(m?.power&&!m.blacklisted&&level<=100&&!best.has(key))best.set(key,{level,key,m})}
  return [...best.values()].sort((a,b)=>b.m.power-a.m.power||types.includes(b.m.type)-types.includes(a.m.type)).slice(0,4)
    .map(({level,key,m})=>({level,name:names.get(key)??english(key),type:m.type,power:m.power}));
}
for(const dex of dexes){
  for(const p of dex.list){
    const {base,types,learn}=rules.stats[p.id];
    set(p,'stats',base,'도감 '+p.id);set(p,'types',types,'도감 '+p.id);
    set(p,'bst',Object.values(base).reduce((a,b)=>a+b),'도감 '+p.id);
    if(relearned.has(p.id)||learn.some(([,k])=>repowered.has(k)))set(p,'topMoves',topMoves(rules.stats[p.id]),'도감 '+p.id);
  }
  dex.sourceVersion=game.version;
}
for(const p of Object.values(index))set(p,'bst',Object.values(rules.stats[p.id].base).reduce((a,b)=>a+b),'목록 '+p.id);

for(const d of [rules,targets,reference,box])Object.assign(d,{version:game.version,build});
rules.sha256=createHash('sha256').update(js).digest('hex');

console.log([`게임 v${game.version} (${build})`,...changes,unknown.length?'사이트 도감에 없어서 건너뛴 포켓몬: '+unknown.join():''].filter(Boolean).join('\n'));
if(write){
  const save=async(f,d)=>{
    const url=new URL(f,root),end=(await readFile(url,'utf8')).endsWith('\n')?'\n':'';
    await writeFile(url,JSON.stringify(d)+end);
  };
  for(const [f,d] of [['win-rules',rules],['win-targets',targets],['win-reference',reference],['box-rules',box],['pokemon-index',index]])
    for(const dir of ['engine/data/','data/'])await save(dir+f+'.json',d);
  if(sameLoot){const url=new URL(LOOT_FILE,root);await writeFile(url,(await readFile(url,'utf8')).replace(/lootVersion='\w+'/,`lootVersion='${build}'`))}
  await save('data/pokedex.json',dexes[0]);await save('data-v2/pokedex.json',dexes[1]);
}
