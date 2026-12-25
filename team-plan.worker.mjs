// 사탕 공장 팀과 포록 보스 팀을 차례로 계산한다. 먼저 끝난 쪽부터 돌려준다.
import {blocPlan,candyPlan} from './engine/utils/teamPlan.mjs';
self.onmessage=({data:{roster,shared}})=>{
  const run=(name,job)=>{let step;while(!(step=job.next()).done)self.postMessage({name,progress:step.value});self.postMessage({name,result:step.value});return step.value;};
  try{
    const bloc=run('bloc',blocPlan({roster,shared:new Set(shared)}));
    run('candy',candyPlan({roster,shared:new Set([...shared,...(bloc?.steps||[]).map(s=>s.id)])}));
  }catch(e){self.postMessage({error:e.message})}
};
