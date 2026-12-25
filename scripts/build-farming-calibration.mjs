// 원본 가이드의 방치 자료와 같은 파티를 엔진으로 돌려 챕터별 보정값을 만든다.
// 실행: node scripts/build-farming-calibration.mjs
import {readFile,writeFile} from 'node:fs/promises';
import {lapRate} from '../engine/utils/farmSim.mjs';
const load=async f=>JSON.parse(await readFile(new URL('../data/'+f+'.json',import.meta.url),'utf8'));
const dex=new Map((await load('pokedex')).list.map(p=>[p.id,p])),{routes,source}=await load('farming-0.6.29'),baseExp=id=>dex.get(id).baseExp;
const member=(id,level,full)=>{const s=dex.get(id).stats,taste=s.atk>=s.spa?'atk':'spa';return {id,level,rank:full?5:0,shiny:false,shinyBonus:0,taste:full?taste:'',tastePct:20,penalty:taste==='atk'?'spa':'atk',penaltyPct:20};};
const samples={};
for(const r of routes.filter(r=>!r.preClear&&['exp','gold'].includes(r.kind))){
  const team=[...r.ids.map(id=>member(id,r.level,r.tier==='full')),...r.trainees.map(id=>member(id,51,false))];
  for(const mode of ['standard','offline']){
    const sim=lapRate({team,spot:{chapter:r.chapter,end:r.end,night:r.daytime==='night'},offline:mode==='offline',laps:192,baseExp});
    const k=r.kind==='exp'?r[mode].partyXp.mean/r.trainees.length/sim.xp:r[mode].total.mean/sim.laps;
    // 낮과 밤이 모두 있으면 함께 평균한다. 기준 파티가 거의 못 깨는 경로는 돈 보정에 쓰지 않는다.
    if(Number.isFinite(k)&&(r.kind==='exp'||sim.loss<.2))(((samples[r.kind]??={})[r.chapter]??={})[mode]??=[]).push(k);
  }
}
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length,errors={exp:[],gold:[]},out={source:'farming-0.6.29',gameVersion:source.version};
for(const [kind,chapters] of Object.entries(samples)){
  out[kind]={};
  for(const [chapter,modes] of Object.entries(chapters)){
    out[kind][chapter]={};
    for(const [mode,ks] of Object.entries(modes)){
      out[kind][chapter][mode]=Number(mean(ks).toPrecision(5));
      // 한 파티를 빼고 만든 보정값으로 그 파티를 맞혀 본 오차
      if(ks.length>1)ks.forEach((k,i)=>errors[kind].push(Math.abs(mean(ks.filter((_,j)=>j!==i))/k-1)));
    }
  }
}
out.error=Object.fromEntries(Object.entries(errors).map(([k,e])=>[k,{mean:Number(mean(e).toFixed(4)),n:e.length}]));
await writeFile(new URL('../data/farming-calibration.json',import.meta.url),JSON.stringify(out)+'\n');
console.log(out.error,JSON.stringify(out).slice(0,1500));
