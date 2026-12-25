// 이로치 레이드에 함께 나가는 트레이너. 내 포켓몬 2마리 뒤에 트레이너 두 명이 두 마리씩 채운다(게임 v0.6.32).
// 게임은 보스에게 잘 맞는 트레이너를 섞어 뽑으므로, 같은 규칙으로 여러 조합을 만들어 평균을 낸다.
import {counterValue} from './counterTeam.mjs';
import rules from '../data/win-rules.json' with {type:'json'};
import targets from '../data/win-targets.json' with {type:'json'};
import data from '../data/raid-allies.json' with {type:'json'};
export const RAID_OWN=data.own,RAID_ALLIES=data.allies;
function dice(seed){let s=seed>>>0;return ()=>{s=(s+0x6d2b79f5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const cache=new Map();
export function raidAllies(boss,count=10){
  const key=boss+'|'+count;if(cache.has(key))return cache.get(key);
  const region=targets.raid.bosses.find(b=>b.id===boss)?.region,rand=dice(20261225+boss),any=n=>Math.floor(rand()*n);
  const fit=new Map(data.finals[region].filter(id=>rules.stats[id]).map(id=>[id,counterValue({id,level:100,rank:0,shiny:false,taste:''},boss)]));
  const sorted=[...fit.keys()].sort((a,b)=>fit.get(b)-fit.get(a));
  const teams=data.trainers.map((types,i)=>{const ids=types?sorted.filter(id=>rules.stats[id].types.some(t=>types.includes(t))):sorted;return {i,ids,value:ids.length>1?(fit.get(ids[0])+fit.get(ids[1]))/2:0};}).filter(t=>t.value>0);
  const best=[...teams].sort((a,b)=>b.value-a.value).slice(0,Math.max(data.offered,Math.ceil(teams.length/3)));
  const party=()=>{
    const offered=[],add=list=>{const free=list.filter(t=>!offered.includes(t));if(free.length)offered.push(free[any(free.length)]);};
    for(let i=0;i<Math.min(data.fit,data.offered);i++)add(best);
    while(offered.length<data.offered&&offered.length<teams.length)add(teams);
    const out=[];
    for(let n=0;n<RAID_ALLIES/2;n++){
      const t=offered.splice(any(offered.length),1)[0],mine=[];
      while(mine.length<2){
        const id=t.ids[Math.floor(rand()**2*t.ids.length)];if(mine.some(m=>m.id===id))continue;
        mine.push({id,level:data.level[0]+any(data.level[1]-data.level[0]+1),rank:data.rank[0]+any(data.rank[1]-data.rank[0]+1),shiny:false,taste:'',tastePct:20,penalty:'spa',penaltyPct:20,ally:true});
      }
      out.push(...mine);
    }
    return out;
  };
  const result=Array.from({length:count},party);cache.set(key,result);return result;
}
