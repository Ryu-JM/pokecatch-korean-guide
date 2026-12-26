// 보스 추천 파티를 사이트의 전투 엔진으로 다시 찾는다. 게임에서 보스 수치가 바뀌면 그 보스만 골라 돌린다.
// 실행: node scripts/update-raid-teams.mjs 717 71501 ...
// 여섯 마리 모두 Lv.100, 이로치 없음, 같은 랭크로 두고, 승률 80%가 되는 가장 낮은 육성 단계를 찾는다.
// 메가진화와 전설·환상은 한 마리씩만 넣는다. 승률은 1,000번 싸운 결과다.
import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import {availableParallelism} from 'node:os';
import {readFile,writeFile} from 'node:fs/promises';
import {simulate,simulateBatch,prepare} from '../engine/utils/winRate.mjs';
import {counterValue} from '../engine/utils/counterTeam.mjs';
import {partyIssue} from '../engine/utils/boxTeam/party.mjs';
import box from '../engine/data/box-rules.json' with {type:'json'};
import dex from '../engine/data/pokemon-index.json' with {type:'json'};
import rules from '../engine/data/win-rules.json' with {type:'json'};
import targets from '../engine/data/win-targets.json' with {type:'json'};

const SEED=20261226,GOAL=80,SIZE=6,POOL=28;
const LEVELS=[{rank:0,taste:false},...[0,1,2,3,4,5].map(rank=>({rank,taste:true}))];
const labels=['裸面板 R0','口味·R0','R1','R2','R3','R4','R5'];
const legend=id=>dex[id].legendary||dex[id].mythical,legal=team=>!partyIssue('elite',team);
function member(id,{rank,taste}){
  const {atk,spa}=rules.stats[id].base,best=atk>=spa?'atk':'spa';
  return {id,level:100,rank,shiny:false,taste:taste?best:'',...(taste?{tastePct:20,penalty:best==='spa'?'atk':'spa',penaltyPct:20}:{})};
}

// starts: 같은 보스의 다른 단계에서 찾은 파티. 여기서도 이어서 바꿔 본다.
function search(stage,level,starts){
  const base={night:false,...stage,seed:SEED},cache=new Map();
  const test=team=>{
    const key=team.map(m=>m.id).sort((a,b)=>a-b).join();
    if(!cache.has(key)){
      const r=simulate({...base,team,runs:100});
      cache.set(key,{team,rate:r.rate,score:r.rate+Math.min(.5,r.avgDamage/2e6)-r.avgTurns/1e5});
    }
    return cache.get(key);
  };
  // 월드보스 아르세우스와, 처음 잡는 단계에서는 그 보스 자신을 뺀다.
  const family=id=>box.forms[id]??box.singles[id]??id;
  const usable=id=>family(id)!==493&&(stage.mode==='elite'||family(id)!==family(stage.target));
  const all=Object.keys(dex).map(Number).filter(usable).map(id=>member(id,level)).map(m=>({m,v:counterValue(m,stage.target)})).sort((a,b)=>b.v-a.v).map(x=>x.m);
  // 전설과 메가진화는 한 자리뿐이라, 나머지 자리를 채울 후보를 따로 넉넉히 둔다.
  const single=m=>legend(m.id)||dex[m.id].formEn?.startsWith('Mega')||m.id>70000&&m.id<80000;
  const pool=[...all.filter(m=>!single(m)).slice(0,POOL),...all.filter(single).slice(0,14)];
  const climb=(team,list=pool)=>{
    let now=test(team);
    for(let moved=true;moved;){
      moved=false;
      for(let i=0;i<SIZE;i++)for(const m of list){
        if(now.team.some(o=>o.id===m.id))continue;
        const next=now.team.map((o,j)=>j===i?m:o);
        if(!legal(next))continue;
        const r=test(next);
        if(r.score>now.score+.002){now=r;moved=true}
      }
    }
  };
  const fill=list=>{const team=[];for(const m of list)if(team.length<SIZE&&legal([...team,m]))team.push(m);return team};
  // 전설 없이 깨는 파티도 따로 찾는다.
  const common=pool.filter(m=>!legend(m.id));
  climb(fill(common),common);climb(fill(all));
  for(const ids of starts)climb(ids.map(id=>member(id,level)));
  const exact=[...cache.values()].sort((a,b)=>b.score-a.score).slice(0,60);
  const rows=[...exact.slice(0,24),...exact.filter(x=>!x.team.some(m=>legend(m.id))).slice(0,6)];
  return [...new Set(rows)].map(({team})=>{
    const r=simulate({...base,team,runs:1000});
    // 파티 순서는 피해를 많이 준 순서로 보여 준다.
    return {ids:team.map(m=>m.id),winRate:+(r.rate*100).toFixed(1),avgTurns:+r.avgTurns.toFixed(1),avgKo:+r.avgFainted.toFixed(2)};
  }).sort((a,b)=>b.winRate-a.winRate||a.avgKo-b.avgKo);
}
// 서로 두 마리 이상 다른 파티를 고르고, 전설 없는 파티가 충분히 강하면 하나는 넣는다.
function choose(rows,count){
  const out=[],differs=r=>out.every(o=>r.ids.filter(id=>!o.ids.includes(id)).length>=2);
  for(const r of rows)if(out.length<count&&differs(r))out.push(r);
  const free=rows.find(r=>r.winRate>=GOAL&&!r.ids.some(legend));
  if(free&&!out.some(r=>!r.ids.some(legend)))out[out.length-1]=free;
  const enough=out.filter(r=>r.winRate>=GOAL);
  return enough.length?enough:out;
}
// 다른 자료와 같은 형식의 육성 요약. 화면에서 한국어로 바꾼다.
function cost(ids,{rank,taste}){
  const mega=ids.some(id=>id>70000&&id<80000&&id!==72001)?'1 Mega · ':'';
  if(!taste)return mega+'全员裸面板 R0';
  const gems=rank?'共 '+rank*SIZE+' 阶/'+rank*(rank+1)/2*SIZE+' 颗宝石('+(ids.some(legend)?'含传说'+rank+'阶':'0传说阶')+')':'0 宝石';
  return mega+gems+' · 0 闪 · 6 口味(共96颗)';
}
function solve({stage,count},starts){
  // 육성할수록 강해지므로 반씩 좁혀 80%가 되는 가장 낮은 단계를 찾는다.
  const found=new Map(),at=i=>found.get(i)??found.set(i,search(stage,LEVELS[i],starts)).get(i);
  let i=0,hi=LEVELS.length-1;
  while(i<hi){const mid=i+hi>>1;if(at(mid)[0].winRate>=GOAL)hi=mid;else i=mid+1}
  const teams=choose(at(i),count).map((r,n)=>({...r,costSummary:cost(r.ids,LEVELS[i]),tierLabel:labels[i],rank:n+1}));
  const {foes}=prepare({...stage,night:false,runs:1,seed:SEED,team:teams[0].ids.map(id=>member(id,LEVELS[0]))});
  return {minTierLabel:labels[i],minCostSummary:teams[0].costSummary,bossHp:foes[0].max,teams};
}

if(!isMainThread)parentPort.on('message',jobs=>{
  const known=[];
  for(const job of jobs){
    const result=solve(job,known.slice(0,2));
    known.unshift(...result.teams.slice(0,2).map(t=>t.ids));
    parentPort.postMessage({job,result});
  }
  parentPort.postMessage({});
});
else{
  const root=new URL('../data/',import.meta.url),read=async f=>JSON.parse(await readFile(new URL(f+'.json',root),'utf8'));
  // 파일마다 다른 들여쓰기와 끝줄을 그대로 둔다.
  const save=async(f,d)=>{const url=new URL(f+'.json',root),old=await readFile(url,'utf8');await writeFile(url,JSON.stringify(d,null,/^\{\n( +)/.exec(old)?.[1]??0)+(old.endsWith('\n')?'\n':''))};
  const files={zone:'legend-challenges-lite',elite:'legend-challenges-v2-lite',mega:'mega-raid-challenges-lite',chapter:'chapter-mega-raids-lite'};
  const data=Object.fromEntries(await Promise.all(Object.entries(files).map(async([k,f])=>[k,await read(f)])));
  const ids=process.argv.slice(2).map(Number),jobs=[],find=(k,id)=>data[k].bosses.find(b=>b.foeId===id);
  const elites=(id,count,save)=>{for(const tier of [1,2,3,4,5])jobs.push({stage:{mode:'elite',target:id,tier},count,save:[...save,tier]})};
  for(const id of ids){
    if(find('mega',id)){jobs.push({stage:{mode:'mega',target:id,tier:1},count:3,save:['mega',id,'capture']});elites(id,3,['mega',id,'elites'])}
    else if(find('chapter',id))for(const key of Object.keys(find('chapter',id).encounters))jobs.push({stage:{mode:'chapterRaid',target:id,tier:0,...(key==='shiny'?{shinyFoe:true}:{})},count:3,save:['chapter',id,'encounters',key]});
    else if(find('zone',id)){jobs.push({stage:{mode:find('zone',id).kind,target:id,tier:0},count:5,save:['zone',id,'normal']});elites(id,5,['zone',id,'elites'])}
    else throw Error('추천 파티 자료에 없는 보스: '+id);
  }
  const queue=ids.map(id=>jobs.filter(j=>j.stage.target===id));let done=0;
  await Promise.all(Array.from({length:Math.min(ids.length,availableParallelism())},()=>new Promise((ok,fail)=>{
    const worker=new Worker(new URL(import.meta.url)),next=()=>{const job=queue.shift();if(job)worker.postMessage(job);else{worker.terminate();ok()}};
    worker.on('error',fail);
    worker.on('message',({job,result})=>{
      if(!job)return next();
      const [kind,id,part,key]=job.save,{teams,bossHp,...info}=result;
      const strip=list=>list.map(({tierLabel,rank,...t})=>kind==='zone'?{...t,rank}:{...t,tierLabel});
      const block=kind==='zone'?{...info,bossHp,top5:strip(teams)}:{...info,top3:strip(teams)};
      for(const k of kind==='zone'?['zone','elite']:[kind]){
        const boss=find(k,id);boss.gameVersion=targets.version;
        if(key===undefined)boss[part]=block;else boss[part][key]=block;
      }
      console.log(++done+'/'+jobs.length,id,part,key??'',info.minTierLabel,teams.map(t=>t.winRate+'% '+t.ids.join()).join(' | '));
    });
    next();
  })));
  const weather=new Map([...targets.zones,...targets.extraZones].map(z=>[z.id,z.weather]));
  for(const id of ids)for(const k in data){const b=find(k,id);if(b&&weather.has(id))b.weather=weather.get(id)}
  for(const [k,f] of Object.entries(files))if(data[k].bosses.some(b=>ids.includes(b.foeId)))await save(f,data[k]);
}
