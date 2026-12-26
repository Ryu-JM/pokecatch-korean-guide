// 이로치 도감을 채운 만큼 그 지방 이로치의 능력치가 오른다. 모든 화면이 쓰므로 큰 전투 자료를 불러오지 않는다.
import rules from '../data/box-rules.json' with {type:'json'};

export const BONUS_STEPS=10,BONUS_MAX=20; // win-targets.json의 dexSteps, dexMax와 같다
const unown=id=>id===201||id>20100&&id<20200;
// 포켓몬 id를 받아 보너스(%)를 돌려주는 함수를 만든다.
export function shinyBonusOf(box){
  const got=new Set(box.shinyDex.flatMap(id=>[id,unown(id)?201:rules.forms[id]]));
  const bonuses={};
  for(const [region,pool] of Object.entries(rules.pools)){
    const n=pool.filter(id=>got.has(id)).length;
    bonuses[region]=Math.floor(n*BONUS_STEPS/pool.length)*(BONUS_MAX/BONUS_STEPS);
  }
  return id=>bonuses[rules.regions[id]]??0;
}
