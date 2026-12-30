// 오늘 지하통로에 이미 보낸 포켓몬과 보낸 횟수. mons는 저장된 Box의 순서, friends는 친구 목록의 순서다.
import {parisDay} from "./friend-mons.mjs";
export const USED_KEY="pokecatch-under-used-v1",TEAM=3;
const list=x=>[...new Set((Array.isArray(x)?x:[]).filter(i=>Number.isInteger(i)&&i>=0))];
const count=n=>Number.isInteger(n)&&n>0?Math.min(n,99):0;
export function saveUsed(used){
  try{used.count||used.mons.length||used.friends.length?localStorage.setItem(USED_KEY,JSON.stringify({...used,day:parisDay()})):localStorage.removeItem(USED_KEY)}catch{}
}
export const importUsed=used=>saveUsed(used?.day===parisDay()?{count:count(used.count),mons:list(used.mons),friends:[]}:{count:0,mons:[],friends:[]});
// 게임의 날짜(파리 시간)가 바뀌면 모두 돌아온다.
export function readUsed(){
  let s;try{s=JSON.parse(localStorage.getItem(USED_KEY))}catch{}
  return s?.day===parisDay()?{count:count(s.count),mons:list(s.mons),friends:list(s.friends)}:{count:0,mons:[],friends:[]};
}
