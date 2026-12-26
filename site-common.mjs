// 메인 화면과 로드맵이 같이 쓰는 자료와 화면 조각
import * as g from "./engine/utils/growthRoadmap.mjs";
import {shinyBonusOf} from "./engine/utils/shinyBonus.mjs";

export const $=s=>document.querySelector(s),BOX_KEY="pokecatch-korean-box-v1",PATCH_KEY="pokecatch-korean-patch-seen-v1";
export const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cache=new Map();
export const load=name=>{
  if(!cache.has(name))cache.set(name,fetch("./data/"+name+".json").then(r=>{if(!r.ok)throw Error(name+" "+r.status);return r.json()}).catch(e=>{cache.delete(name);throw e}));
  return cache.get(name);
};
export const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
export const typeKo={normal:"노말",fire:"불꽃",water:"물",electric:"전기",grass:"풀",ice:"얼음",fighting:"격투",poison:"독",ground:"땅",flying:"비행",psychic:"에스퍼",bug:"벌레",rock:"바위",ghost:"고스트",dragon:"드래곤",dark:"악",steel:"강철",fairy:"페어리"};
export const pokedex=await load("pokedex"),dex=g.createDex(pokedex.list);
export const img=(id,size=56)=>window.pkImage(id,dex.name(id),size);
export const tone=id=>window.pkTone(dex.byId.get(id)?.types);
export const dexLink=id=>"./dex.html?pokemon="+id;
// 이로치에는 내 이로치 도감으로 계산한 능력치 보너스를 붙여 둔다.
export function readBox(){
  const box=read(BOX_KEY,null);if(box?.format!=="pc-box-1"||!Array.isArray(box.mons))return null;
  const bonus=shinyBonusOf({shinyDex:Array.isArray(box.shinyDex)?box.shinyDex:[]});
  return {...box,mons:box.mons.map(m=>m.shiny?{...m,shinyBonus:bonus(m.id)}:m)};
}
export const partyHtml=(members,label)=>'<div class="party">'+members.map(m=>'<a class="slot '+m.state+'" href="'+dexLink(m.id)+'">'+img(m.id,92)+'<b>'+esc(dex.name(m.id))+'</b><small>'+esc(label(m))+'</small></a>').join("")+'</div>';
// 공개 레이드 일정. 15분 동안은 받은 것을 다시 쓴다.
const CALENDAR="https://qglircqqrtgdvxawisoz.supabase.co/storage/v1/object/public/day/";
let calendar={day:"",file:null,triedAt:0};
export async function dayFile(day,now){
  if(calendar.day!==day)calendar={day,file:null,triedAt:0};
  if(now-calendar.triedAt<(calendar.file?900000:60000))return calendar.file;
  calendar.triedAt=now;
  try{
    const r=await fetch(CALENDAR+day+".json",{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(9000)});
    const file=r.ok?await r.json():null;
    if(file?.v===1&&file.day===day)calendar.file=file;
  }catch{}
  return calendar.file;
}
