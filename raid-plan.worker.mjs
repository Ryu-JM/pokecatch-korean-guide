// 목표 레이드 로드맵 계산. 화면을 막지 않도록 따로 돌린다.
import {matchup,raidPlan} from './engine/utils/raidPlan.mjs';
import {raidAllies} from './engine/utils/raidAllies.mjs';
self.onmessage=({data:{foe,...input}})=>{
  try{
    const job=raidPlan(input);let step;
    while(!(step=job.next()).done)self.postMessage({progress:step.value});
    const r=step.value,ids=new Set([...r.team,...(r.plan?.team||[])].map(m=>m.id));
    self.postMessage({result:{...r,allies:input.quest.mode==='raid'?raidAllies(input.quest.target)[0]:[],why:Object.fromEntries([...ids].map(id=>[id,Array.isArray(foe)?foe.map(([type,form])=>({...matchup(id,form),foe:type})):foe&&matchup(id,foe)]))}});
  }catch(e){self.postMessage({error:e.message})}
};
