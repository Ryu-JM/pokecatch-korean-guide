// 이번 주 아르세우스의 세 가지 타입마다 가장 센 파티를 찾아 data/world-raid-parties.json에 적는다.
// 이로치 단계(엘리트 V와 거의 같은 세기)로 찾고, 여섯 단계의 승률을 함께 적는다. 모두 Lv.100, 랭크 5, 맛 취향 최대, 이로치가 아닌 포켓몬 기준이다.
// any는 타입을 아직 모를 때, capture는 포획 단계의 파티다.
// 사용법: node scripts/build-world-raid-parties.mjs [조합마다 찾는 초=10] [조합 이름 ...]
// 조합은 816가지라 4코어에서 약 40분 걸린다. 이미 적힌 파티에서 이어서 찾고, 멈춰도 그때까지 찾은 것은 남는다.
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {availableParallelism} from 'node:os';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {rateOf} from '../engine/utils/raidPlan.mjs';
import {counterTeam,counterValue} from '../engine/utils/counterTeam.mjs';
import {arceusForms,worldKey} from '../engine/utils/winModes.mjs';
import {partyIssue} from '../engine/utils/boxTeam/party.mjs';

const at=path=>new URL('../'+path,import.meta.url),json=path=>JSON.parse(readFileSync(at(path)));
const FILE='data/world-raid-parties.json',SHINY=6,rules=json('engine/data/win-rules.json'),targets=json('engine/data/win-targets.json');
const ids=json('data/pokedex.json').list.map(p=>p.id).filter(id=>rules.stats[id]&&!partyIssue('worldElite',[{id}]));
const best=id=>rules.stats[id].base.atk>=rules.stats[id].base.spa?'atk':'spa',other=s=>s==='spa'?'atk':'spa';
const member=(id,taste=best(id))=>({id,level:100,rank:5,shiny:false,shinyBonus:0,taste,tastePct:20,penalty:other(taste==='atk'||taste==='spa'?taste:best(id)),penaltyPct:20});
const TYPES=targets.types,quest=key=>key==='capture'?{mode:'worldCatch',target:493}:{mode:'worldElite',target:493,tier:SHINY,...(key==='any'?{}:{worldTypes:key.split(',')})};
let seed=20270102;const pick=n=>{seed=(Math.imul(seed,1103515245)+12345)&0x7fffffff;return seed%n;};

function search(key,saved,ms){
  const q=quest(key),MODE=q.mode,legal=t=>new Set(t.map(m=>m.id)).size===6&&!partyIssue(MODE,t),score=(t,runs=100)=>rateOf(q,t,runs).score,end=Date.now()+ms;
  const foes=key==='capture'?[493]:(q.worldTypes||TYPES).map(t=>arceusForms[t]),strong=ids.map(id=>({id,v:foes.reduce((n,f)=>n+counterValue(member(id),f),0)})).sort((a,b)=>b.v-a.v).slice(0,key==='any'?400:130).map(x=>x.id);
  const starts=[saved?.ids.map((id,i)=>member(id,saved.taste[i])),counterTeam(MODE,ids.map(id=>member(id)),foes,6)].filter(Boolean).map(t=>({t,s:score(t,1000)})).sort((a,b)=>b.s-a.s);
  let {t:top,s:topScore}=starts[0];
  // 혼자서는 약해도 파티에 도움이 되는 포켓몬이 있어, 파티의 마지막 자리에 넣어 보고 후보를 고른다.
  const pool=strong.map(id=>{const t=[...top.slice(0,5),member(id)];return {id,s:legal(t)?score(t):-1};}).sort((a,b)=>b.s-a.s).slice(0,45).map(x=>x.id);
  let team=top,now=topScore;
  while(Date.now()<end){
    for(let better=true;better&&Date.now()<end;){
      better=false;
      for(let i=0;i<6&&Date.now()<end;i++){
        const swap=m=>team.map((o,j)=>j===i?m:o),tries=pool.map(id=>swap(member(id))).filter(legal);
        for(const taste of ['atk','spa','def','spd'])if(taste!==team[i].taste)tries.push(swap(member(team[i].id,taste)));
        for(const {t} of tries.map(t=>({t,s:score(t)})).sort((a,b)=>b.s-a.s).slice(0,4)){const s=score(t,1000);if(s>now+.004){team=t;now=s;better=true;}}
      }
    }
    if(now>topScore){top=team;topScore=now;}
    const a=pick(6),b=pick(6),t=top.map((m,j)=>j===a||j===b?member(pool[pick(pool.length)]):m);
    if(legal(t)){team=t;now=score(t,1000);}
  }
  return {ids:top.map(m=>m.id),taste:top.map(m=>m.taste),max:(key==='capture'?[0]:[1,2,3,4,5,SHINY]).map(tier=>Math.round(rateOf({...q,tier},top,1000).rate*100))};
}
if(!isMainThread)parentPort.on('message',({key,saved,ms})=>parentPort.postMessage({key,row:search(key,saved,ms)}));
else{
  const seconds=Number(process.argv[2]||10),weeks=existsSync(at(FILE))?json(FILE).weeks:{},keys=['any','capture'],only=process.argv.slice(3);
  for(let a=0;a<TYPES.length;a++)for(let b=a+1;b<TYPES.length;b++)for(let c=b+1;c<TYPES.length;c++)keys.push(worldKey([TYPES[a],TYPES[b],TYPES[c]]));
  const save=()=>writeFileSync(at(FILE),JSON.stringify({version:targets.version,weeks:Object.fromEntries(keys.filter(k=>weeks[k]).map(k=>[k,weeks[k]]))})+'\n');
  const jobs=only.length?only:keys;let next=0,done=0;
  await Promise.all(Array.from({length:availableParallelism()},()=>new Promise((ok,fail)=>{
    const w=new Worker(new URL(import.meta.url)),give=()=>{if(next>=jobs.length){w.terminate();return ok();}const key=jobs[next++];w.postMessage({key,saved:weeks[key],ms:seconds*1000*(key==='any'?20:1)});};
    w.on('error',fail);w.on('message',({key,row})=>{weeks[key]=row;if(++done%20===0||key==='any'){save();console.log(done+'/'+jobs.length,key,row.max.join(' '));}give();});give();
  })));
  save();
}
