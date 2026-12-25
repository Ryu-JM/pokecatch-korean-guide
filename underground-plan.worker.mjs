// 시작 층 하나를 정해 하루 원정 계획을 세우고, 그 계획이 버는 재화를 돌려준다.
import {createUndergroundSolver} from "./engine/utils/undergroundBoxSolver.mjs";
// 단계마다 걸리는 몫에 맞춰 0~1로 바꾼다.
const ratio=p=>{
  const part=p.total?p.done/p.total:0;
  return p.phase==="shortlist"?.62*part:p.phase==="edits"?.62+.06*part:p.phase==="screen"||p.phase==="verify"?.68+.32*part:.62;
};
const solver=createUndergroundSolver({workerFactory:()=>new Worker(new URL("./engine/utils/boxTeam/compute.worker.mjs",import.meta.url),{type:"module"}),events:null});
onmessage=async({data:{id,input}})=>{
  try{
    const r=await solver.start(input,p=>postMessage({id,progress:ratio(p)})).result;
    postMessage({id,status:r.status,reason:r.reason,plan:r.income});
  }catch(e){console.error(e);postMessage({id,status:"error"})}
};
