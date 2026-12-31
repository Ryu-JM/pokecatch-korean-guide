// 게임의 '최적화'가 쓰는 셈: 쓰러지기 전까지 상대에게 줄 피해가 큰 순서로 고른다.
// 다른 방법으로 찾은 팀과 함께 싸워 보고 더 나은 쪽을 쓰는 데에 쓴다.
import {statsOf,usualPower} from './winStats.mjs';
import {partyIssue} from './boxTeam/party.mjs';
import rules from '../data/win-rules.json' with {type:'json'};
const factor=(type,foe)=>foe.reduce((f,t)=>f*(rules.chart[type]?.[t]??1),1);
const maxHp=(m,s)=>s.hp*Math.min(rules.maxHpScale??2.5,1+(rules.levelScale??1.5)*m.level/100)*rules.hpBoost;
function hit(m,s,foe,f){
  const me=rules.stats[m.id];let best=0;
  for(const [lv,key] of me.learn){
    const k=rules.moves[key];if(lv>m.level||!k||k.blacklisted||!k.power||m.ban?.includes(key))continue;
    const phys=k.cat!=='spec',raw=(2*m.level/5+2)*usualPower(k)*(phys?s.atk:s.spa)/Math.max(1,phys?f.def:f.spd)/50+2;
    best=Math.max(best,raw*k.accuracy*(me.types.includes(k.type)?1.5:1)*factor(k.type,rules.stats[foe.id].types));
  }
  return best*rules.levelGap**(m.level-foe.level);
}
export function counterValue(m,boss,level=100){
  const foe={id:boss,level},s=statsOf(m),f=statsOf(foe),hp=maxHp(m,s);
  return hit(m,s,foe,f)*hp/Math.max(1,hp/10,hit(foe,f,m,s));
}
export function counterTeam(mode,list,boss,size){
  const team=[];
  for(const {m} of list.map(m=>({m,v:counterValue(m,boss)})).sort((a,b)=>b.v-a.v))if(team.length<size&&!partyIssue(mode,[...team,m]))team.push(m);
  return team;
}
