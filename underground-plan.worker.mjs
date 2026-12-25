// 시작 층 하나를 정해 하루 원정 계획을 세우고, 그 계획이 버는 재화를 돌려준다.
import {createUndergroundSolver} from "./engine/utils/undergroundBoxSolver.mjs";
const solver=createUndergroundSolver({workerFactory:()=>new Worker(new URL("./engine/utils/boxTeam/compute.worker.mjs",import.meta.url),{type:"module"}),events:null});
onmessage=async({data:{id,input}})=>{
  try{
    const r=await solver.start(input).result;
    postMessage({id,status:r.status,reason:r.reason,plan:r.income});
  }catch(e){console.error(e);postMessage({id,status:"error"})}
};
