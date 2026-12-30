// 친구가 빌려준 포켓몬. 내 Box와 섞이지 않게 따로 저장하고 지하통로 추천에만 쓴다.
export const FRIEND_KEY="pokecatch-friend-mons-v1";
const RANKS=["","I","II","III","IV","V"];
export const parisDay=()=>new Date().toLocaleDateString("en-CA",{timeZone:"Europe/Paris"});
const valid=m=>Number.isSafeInteger(m?.id)&&m.id>0&&Number.isInteger(m.level)&&m.level>=1&&m.level<=100&&Number.isInteger(m.rank)&&m.rank>=0&&m.rank<=5&&typeof m.shiny==="boolean"&&m.loot>=0&&m.loot<=.5;

// 게임의 "친구가 빌려준 포켓몬" 화면을 그대로 받아 읽는다. DOMParser로 만든 문서는 스크립트를 실행하지 않고 그림도 받지 않는다.
// 지금 연 팀에 넣은 포켓몬은 그 화면에서 빠지므로 게임 기록(fl)에 남은 것을 더한다. open은 게임이 센, 빌릴 수 있는 수다.
export function parseLend(html,fl,open){
  const doc=new DOMParser().parseFromString(html,"text/html"),mons=[],used=fl?.day===parisDay()?fl.used??{}:{};let shown=0;
  for(const grid of doc.querySelectorAll(".evt-lend-grid")){
    const loot=Number(grid.previousElementSibling?.querySelector("em")?.textContent.match(/\d+/)?.[0]??0)/100;
    for(const cell of grid.querySelectorAll(".pc-cell")){
      const [label,...rest]=(cell.getAttribute("title")??"").split(" · "),locked=cell.classList.contains("evt-lock"),mark=cell.querySelector(".evt-cd")?.textContent.trim()??"",src=cell.querySelector(".sprbox img[data-id]");
      // 잠긴 칸의 표시에 숫자가 없으면 아직 끝내지 않은 지방이라 빌릴 수 없다. 설명과 표시가 똑같이 "팀 2"면 다른 지하통로 팀에 넣어 둔 것이라 빌릴 수 있고, 나머지는 오늘 이미 빌린 것이다.
      if(!locked)shown++;else if(!/\d/.test(mark))continue;
      const away=locked&&rest.join(" · ").trim()!==mark;
      const mon={id:Number(src?.dataset.id),level:Number(label.match(/(\d+)\D*$/)?.[1]),rank:Math.max(0,RANKS.indexOf(cell.querySelector(".rk-n")?.textContent.trim()??"")),
        shiny:/\/shiny\//.test(src?.getAttribute("src")??""),loot,uid:cell.dataset.uid??"",from:(cell.dataset.uid??"").split(":")[1]??"",name:locked?"":rest.join(" · ").replace(/의 대여$/,"").split("#")[0],off:away};
      if(valid(mon))mons.push(mon);
    }
  }
  const seen=new Set(mons.map(m=>m.uid)),loots=new Map(mons.map(m=>[m.from,m.loot]));
  for(const [uid,c] of Object.entries(fl?.copies??{})){
    const from=String(c?.lent?.from??""),name=String(c?.lent?.name??"").split("#")[0],same=mons.find(m=>m.uid===uid);
    if(same){same.name||=name;continue}
    const mon={id:Number(c?.id),level:Number(c?.level),rank:Number(c?.rank??0),shiny:!!c?.shiny,loot:loots.get(from)??0,uid,from,name,off:false};
    if(!seen.has(uid)&&valid(mon))mons.push(mon);
  }
  for(const m of mons)if(used[m.uid])m.off=true;
  // 잠긴 칸에는 친구 이름이 없어 같은 친구의 다른 칸에서 가져온다. 저장할 때는 번호로 바꿔 친구의 계정 id를 남기지 않는다.
  const names=new Map(mons.filter(m=>m.name).map(m=>[m.from,m.name])),ids=[...new Set(mons.map(m=>m.from))];
  return {mons:mons.map(({uid,...m})=>({...m,name:names.get(m.from)??"",from:ids.indexOf(m.from)})),hidden:Math.max(0,(parseInt(open)||0)-shown)};
}
export function saveFriends(state){try{state?.mons.length?localStorage.setItem(FRIEND_KEY,JSON.stringify(state)):localStorage.removeItem(FRIEND_KEY)}catch{}}
export const importFriends=({mons,hidden})=>saveFriends({at:parisDay(),day:parisDay(),mons,hidden});
// 날짜(파리 시간)가 바뀌면 빌린 포켓몬이 돌아오므로 제외 표시를 지운다.
export function readFriends(){
  let s;try{s=JSON.parse(localStorage.getItem(FRIEND_KEY))}catch{}
  const day=parisDay(),mons=(Array.isArray(s?.mons)?s.mons:[]).filter(valid);
  return {at:s?.at??day,day,hidden:s?.hidden>0?Number(s.hidden):0,mons:s?.day===day?mons:mons.map(m=>({...m,off:false}))};
}
