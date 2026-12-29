// 전설 도전 순서(data/snowball.json)와 첫 전설 파티(data/growth-plan.json)의 승률을 지금 전투 엔진으로 다시 잰다.
// 모두 Lv.100, 랭크 0, 맛 취향 없음 기준으로 1,000번 싸운다. 승률이 80%에 못 미치는 단계는
// 앞 단계에서 잡은 전설이나 일반 포켓몬만 쓰는 다른 추천 파티로 바꾼다. 일반 전설의 수치나 전투 규칙이 바뀌면 돌린다.
// 실행: node scripts/update-route-rates.mjs
import {readFile,writeFile} from 'node:fs/promises';
import {simulate} from '../engine/utils/winRate.mjs';
import {beingOf} from '../engine/utils/boxTeam/party.mjs';
import dex from '../engine/data/pokemon-index.json' with {type:'json'};
import targets from '../engine/data/win-targets.json' with {type:'json'};
import box from '../engine/data/box-rules.json' with {type:'json'};
const GOAL=80,at=f=>new URL('../data/'+f+'.json',import.meta.url),load=async f=>JSON.parse(await readFile(at(f),'utf8'));
const save=async(f,d)=>{const old=await readFile(at(f),'utf8');await writeFile(at(f),JSON.stringify(d,null,/^\{\n( +)/.exec(old)?.[1]??0)+(old.endsWith('\n')?'\n':''))};
const [route,plan,normal]=await Promise.all(['snowball','growth-plan','legend-challenges-lite'].map(load));
const stage=({foeId:id,kind})=>id>38600&&id<38604?{mode:'elite',encounter:'zone',target:386,forme:id,tier:0}:kind==='roam'?{mode:'roam',target:id,tier:0}:{mode:'zone',target:id,tier:0};
const cache=new Map();
function measure(step,ids){
  const key=[step.foeId,...ids].join();
  if(!cache.has(key)){const r=simulate({...stage(step),night:false,runs:1000,seed:20261226,team:ids.map(id=>({id,level:100,rank:0,shiny:false,taste:''}))});
    cache.set(key,{winRate:+(r.rate*100).toFixed(1),avgKo:+r.avgFainted.toFixed(2),avgTurns:+r.avgTurns.toFixed(1)});}
  return cache.get(key);
}
const legend=id=>dex[id].legendary||dex[id].mythical,family=id=>box.forms[id]??box.singles[id]??id;
const routes=[route,...route.plans],teamsOf=id=>[plan.firstLegendTeam.ids,...routes.flatMap(p=>p.mainSteps.filter(s=>s.foeId===id).map(s=>s.teamIds)),
  ...(normal.bosses.find(b=>b.foeId===id)?.normal?.top5??[]).filter(t=>t.winRate).map(t=>t.ids)];
const isMega=id=>beingOf({id})==='mega';
const pools=new Map(route.mainSteps.map(s=>[s.foeId,teamsOf(s.foeId)]));
for(const [i,p] of routes.entries()){
  const caught=new Set();
  // 첫 파티로 잡던 단계는 로드맵의 첫 전설 파티로 맞춘다.
  const start=p.starters.ids.join(),early=plan.firstLegendTeam.ids;
  for(const step of p.mainSteps){
    if(step.teamIds.join()===start&&start!==early.join()&&measure(step,early).winRate>=GOAL){step.teamIds=early;delete step.teamNamesZh;}
    let best={ids:step.teamIds,...measure(step,step.teamIds)};
    const usable=id=>family(id)!==family(step.foeId)&&(!legend(id)||caught.has(id)||caught.has(family(id))),others=pools.get(step.foeId)??[];
    if(best.winRate<GOAL)for(const ids of others){
      if(!ids.every(usable))continue;
      // 80%가 넘으면 메가진화 없이 바로 꾸릴 수 있는 파티를 먼저 고른다.
      const r=measure(step,ids),rank=x=>[Math.min(x.winRate,GOAL),-x.ids.filter(isMega).length,x.winRate],a=rank({ids,...r}),b=rank(best),i=a.findIndex((v,i)=>v!==b[i]);
      if(i>=0&&a[i]>b[i])best={ids,...r};
    }
    // 그대로 쓸 파티가 없으면, 다른 추천 파티의 포켓몬으로 한 자리씩 바꿔 본다.
    for(let better=best.winRate<GOAL;better;){
      better=false;
      for(const id of new Set(others.flat()))if(usable(id)&&!best.ids.some(x=>family(x)===family(id))&&(!isMega(id)||!best.ids.some(isMega)))for(let i=0;i<best.ids.length;i++){
        const ids=best.ids.map((x,j)=>j===i?id:x),r=measure(step,ids);
        if(r.winRate>best.winRate){best={ids,...r};better=best.winRate<GOAL;break;}
      }
    }
    if(best.ids!==step.teamIds)console.log('루트 '+i,step.foeId,measure(step,step.teamIds).winRate+'%',step.teamIds.join(),'→',best.winRate+'%',best.ids.join());
    const {ids,...r}=best;if(ids!==step.teamIds)delete step.teamNamesZh;Object.assign(step,r,{teamIds:ids});caught.add(step.foeId);
    if(r.winRate<GOAL)console.log('루트 '+i,step.foeId,r.winRate+'% (바꿀 파티 없음)');
  }
  p.starters={ids:early,minStepWinRate:Math.min(...p.mainSteps.filter(s=>s.teamIds.join()===early.join()).map(s=>s.winRate))};
}
const first=plan.firstLegendTeam;
first.winRate=Object.fromEntries(route.mainSteps.filter(s=>stage(s).mode!=='elite').map(s=>[s.foeId,Math.round(measure(s,first.ids).winRate)]).filter(([,r])=>r>=GOAL).sort((a,b)=>a[0]-b[0]));
first.note='Lv.100, 랭크 0, 맛 취향 없음. 이 저장소의 전투 엔진('+targets.version+')으로 상대마다 1,000번 계산해 80%가 넘는 상대만 적었다.';
route.rateVersion=targets.version;
console.log('첫 전설 파티',JSON.stringify(first.winRate));
if(!process.argv.includes('--first'))await save('snowball',route);
await save('growth-plan',plan);
