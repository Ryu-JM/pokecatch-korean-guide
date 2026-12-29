// 친구가 빌려준 포켓몬. 내 Box와 섞이지 않게 따로 저장하고 지하통로 추천에만 쓴다.
export const FRIEND_KEY="pokecatch-friend-mons-v1";
const RANKS=["","I","II","III","IV","V"];
export const parisDay=()=>new Date().toLocaleDateString("en-CA",{timeZone:"Europe/Paris"});
const valid=m=>Number.isSafeInteger(m?.id)&&m.id>0&&Number.isInteger(m.level)&&m.level>=1&&m.level<=100&&Number.isInteger(m.rank)&&m.rank>=0&&m.rank<=5&&typeof m.shiny==="boolean"&&m.loot>=0&&m.loot<=.5;

// 게임의 "친구가 빌려준 포켓몬" 화면을 그대로 받아 읽는다. DOMParser로 만든 문서는 스크립트를 실행하지 않고 그림도 받지 않는다.
export function parseLend(html){
  const doc=new DOMParser().parseFromString(html,"text/html"),mons=[];
  for(const grid of doc.querySelectorAll(".evt-lend-grid")){
    const loot=Number(grid.previousElementSibling?.querySelector("em")?.textContent.match(/\d+/)?.[0]??0)/100;
    for(const cell of grid.querySelectorAll(".pc-cell")){
      const [label,...rest]=(cell.getAttribute("title")??"").split(" · "),locked=cell.classList.contains("evt-lock"),src=cell.querySelector(".sprbox img[data-id]");
      // 잠긴 칸에 남은 시간이 있으면 오늘 이미 빌린 것이고, 없으면 아직 끝내지 않은 지방이라 빌릴 수 없다.
      if(locked&&!/\d/.test(cell.querySelector(".evt-cd")?.textContent??""))continue;
      const mon={id:Number(src?.dataset.id),level:Number(label.match(/(\d+)\D*$/)?.[1]),rank:Math.max(0,RANKS.indexOf(cell.querySelector(".rk-n")?.textContent.trim()??"")),
        shiny:/\/shiny\//.test(src?.getAttribute("src")??""),loot,from:(cell.dataset.uid??"").split(":")[1]??"",name:locked?"":rest.join(" · ").replace(/의 대여$/,"").split("#")[0],off:locked};
      if(valid(mon))mons.push(mon);
    }
  }
  // 잠긴 칸에는 친구 이름이 없어 같은 친구의 다른 칸에서 가져온다. 저장할 때는 번호로 바꿔 친구의 계정 id를 남기지 않는다.
  const names=new Map(mons.filter(m=>m.name).map(m=>[m.from,m.name])),ids=[...new Set(mons.map(m=>m.from))];
  return mons.map(m=>({...m,name:names.get(m.from)??"",from:ids.indexOf(m.from)}));
}
export function saveFriends(state){try{state?.mons.length?localStorage.setItem(FRIEND_KEY,JSON.stringify(state)):localStorage.removeItem(FRIEND_KEY)}catch{}}
export const importFriends=mons=>saveFriends({at:parisDay(),day:parisDay(),mons});
// 날짜(파리 시간)가 바뀌면 빌린 포켓몬이 돌아오므로 제외 표시를 지운다.
export function readFriends(){
  let s;try{s=JSON.parse(localStorage.getItem(FRIEND_KEY))}catch{}
  const day=parisDay(),mons=(Array.isArray(s?.mons)?s.mons:[]).filter(valid);
  return {at:s?.at??day,day,mons:s?.day===day?mons:mons.map(m=>({...m,off:false}))};
}
