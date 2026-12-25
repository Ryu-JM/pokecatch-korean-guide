// 로드맵이 추천한 파티의 승률을 현재 전투 엔진으로 계산한다.
import { simulate } from './engine/utils/winRate.mjs';
self.onmessage=({data:{id,jobs}})=>{
  const rates=jobs.map((job,i)=>{if(i)self.postMessage({id,progress:i/jobs.length});try{return Math.round(simulate({night:false,runs:1000,seed:20261222,...job}).rate*100)}catch{return null}});
  self.postMessage({id,rates});
};
