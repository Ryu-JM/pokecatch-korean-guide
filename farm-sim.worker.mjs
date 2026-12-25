// 내 Box로 방치 효율을 계산한다. 화면을 막지 않도록 따로 돌린다.
import {searchParty} from './engine/utils/farmSim.mjs';
self.onmessage=({data:{exp,...input}})=>{
  try{
    const job=searchParty({...input,baseExp:id=>exp[id]});let step;
    while(!(step=job.next()).done)self.postMessage({progress:step.value});
    self.postMessage({result:step.value});
  }catch(e){self.postMessage({error:e.message})}
};
