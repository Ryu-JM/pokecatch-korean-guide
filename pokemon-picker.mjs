// 포켓몬 이름을 입력해 고르는 칸. 브라우저의 datalist는 휴대폰에서 목록이 안 뜨거나 이미 적힌 이름 때문에 검색이 안 되는 일이 있어 목록을 직접 그린다.
const LEAD="ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ",VOWEL="ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ",TAIL=["",..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"];
const SPLIT={ㄳ:"ㄱㅅ",ㄵ:"ㄴㅈ",ㄶ:"ㄴㅎ",ㄺ:"ㄹㄱ",ㄻ:"ㄹㅁ",ㄼ:"ㄹㅂ",ㄽ:"ㄹㅅ",ㄾ:"ㄹㅌ",ㄿ:"ㄹㅍ",ㅀ:"ㄹㅎ",ㅄ:"ㅂㅅ",ㅘ:"ㅗㅏ",ㅙ:"ㅗㅐ",ㅚ:"ㅗㅣ",ㅝ:"ㅜㅓ",ㅞ:"ㅜㅔ",ㅟ:"ㅜㅣ",ㅢ:"ㅡㅣ"};
const plain=s=>String(s??"").normalize("NFC").toLowerCase().replace(/[\s·-]/g,"");
// 한글을 누른 자판 순서로 푼다. "로파파"를 치는 도중의 "로팦"도 로파파와 맞는다.
const keys=s=>[...plain(s)].map(c=>{const n=c.charCodeAt(0)-0xac00;return n>=0&&n<11172?LEAD[Math.floor(n/588)]+VOWEL[Math.floor(n%588/28)]+TAIL[n%28]:c}).join("").replace(/[ㄳㄵㄶㄺㄻㄼㄽㄾㄿㅀㅄㅘㅙㅚㅝㅞㅟㅢ]/g,c=>SPLIT[c]);

// list의 원소는 {id, num, name, en}. 이름이 똑같은 것, 그 글자로 시작하는 것, 중간에 들어 있는 것 순서로 돌려준다.
export function createSearch(list){
  const rows=list.map(mon=>({mon,name:plain(mon.name),base:plain(mon.name.split(" - ")[0]),keys:keys(mon.name),en:plain(mon.en)}));
  return text=>{
    const id=String(text??"").match(/#\s*(\d+)\s*$/)?.[1],q=id??plain(text);
    if(!q)return list;
    if(/^\d+$/.test(q)){const hit=rows.filter(({mon})=>id?String(mon.id)===q:String(mon.id)===q||String(mon.num)===q);if(hit.length||id)return hit.map(r=>r.mon)}
    const k=keys(q),rank=r=>r.name===q||r.base===q||r.en===q?0:r.keys.startsWith(k)||r.en.startsWith(q)?1:r.keys.includes(k)||r.en.includes(q)?2:3;
    return rows.map(r=>[rank(r),r.mon]).filter(x=>x[0]<3).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  };
}

export const pickerLabel=mon=>mon.name+" · #"+mon.id;

// area 안에서 selector에 맞는 입력 칸을 모두 고르는 칸으로 만든다. 칸이 나중에 다시 그려져도 동작한다.
export function attachPicker(area,selector,list,onPick){
  const search=createSearch(list),byId=new Map(list.map(m=>[String(m.id),m])),box=document.createElement("ul");
  box.className="picker-list";box.id=area.id+"-picker";box.setAttribute("role","listbox");box.setAttribute("aria-label","포켓몬 검색 결과");box.hidden=true;document.body.append(box);
  let input=null,active=-1,typed=false;
  const options=()=>box.querySelectorAll("[data-id]");
  const place=()=>{
    if(!input)return;
    const view=window.visualViewport,top=view?.offsetTop??0,bottom=top+(view?.height??innerHeight),card=(input.closest(".member")||input).getBoundingClientRect(),r=input.getBoundingClientRect();
    box.style.left=card.left+scrollX+"px";box.style.width=card.width+"px";box.style.top=r.bottom+scrollY+6+"px";
    box.style.maxHeight=Math.max(140,Math.min(320,bottom-r.bottom-14))+"px";
  };
  // 휴대폰 자판이 올라와 목록이 들어갈 자리가 모자라면 입력 칸을 화면 위쪽으로 올린다.
  const reveal=()=>{
    if(!input)return;
    const view=window.visualViewport,top=view?.offsetTop??0,bottom=top+(view?.height??innerHeight),r=input.getBoundingClientRect();
    if(bottom-r.bottom<240)window.scrollBy(0,r.top-top-16);
    place();
  };
  const mark=n=>{
    const all=options();all[active]?.setAttribute("aria-selected","false");active=all.length?(n+all.length)%all.length:-1;
    const el=all[active];if(!el){input?.removeAttribute("aria-activedescendant");return}
    el.setAttribute("aria-selected","true");input.setAttribute("aria-activedescendant",el.id);
    if(el.offsetTop<box.scrollTop)box.scrollTop=el.offsetTop;else if(el.offsetTop+el.offsetHeight>box.scrollTop+box.clientHeight)box.scrollTop=el.offsetTop+el.offsetHeight-box.clientHeight;
  };
  const draw=()=>{
    const found=search(typed?input.value:"");
    box.innerHTML=found.map(m=>'<li role="option" aria-selected="false" id="'+box.id+"-"+m.id+'" data-id="'+m.id+'">'+window.pkImage(m.id,"",40)+'<span>'+m.name+'</span></li>').join("")||'<li class="picker-empty" role="presentation">찾는 포켓몬이 없어요</li>';
    box.scrollTop=0;active=-1;input.removeAttribute("aria-activedescendant");
    if(typed&&found.length)mark(0);
  };
  const open=(el,typing=false)=>{
    if(input===el&&!box.hidden)return;
    input=el;typed=false;el.setAttribute("role","combobox");el.setAttribute("aria-autocomplete","list");el.setAttribute("aria-controls",box.id);el.setAttribute("aria-expanded","true");
    if(!typing)el.select();box.hidden=false;draw();reveal();
  };
  const close=()=>{if(!input)return;input.setAttribute("aria-expanded","false");input.removeAttribute("aria-activedescendant");box.hidden=true;box.innerHTML="";input=null;typed=false};
  const choose=mon=>{const el=input;el.value=pickerLabel(mon);el.dataset.selectedId=mon.id;el.setCustomValidity("");close();onPick(el)};
  // 고르지 않고 나가면, 이름을 끝까지 적었을 때는 그 포켓몬으로 바꾸고 아니면 원래 포켓몬으로 되돌린다.
  const leave=()=>{
    if(!input)return;
    const q=plain(input.value),hit=typed&&q?search(input.value)[0]:null,exact=hit&&[hit.name,hit.name.split(" - ")[0],hit.en,hit.id,hit.num,pickerLabel(hit)].some(x=>plain(x)===q);
    if(exact)return choose(hit);
    const before=byId.get(input.dataset.selectedId);if(before)input.value=pickerLabel(before);
    close();
  };
  const mine=e=>e.target.matches?.(selector);
  area.addEventListener("focusin",e=>{if(mine(e))open(e.target)});
  area.addEventListener("click",e=>{if(mine(e))open(e.target)});
  area.addEventListener("focusout",e=>{if(mine(e))leave()});
  area.addEventListener("input",e=>{if(!mine(e))return;open(e.target,true);typed=true;draw()});
  area.addEventListener("keydown",e=>{
    if(!mine(e)||e.isComposing)return;
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();open(e.target);mark(active<0&&e.key==="ArrowUp"?-1:active+(e.key==="ArrowDown"?1:-1))}
    else if(e.key==="Enter"&&input){e.preventDefault();const id=options()[active]?.dataset.id;if(id)choose(byId.get(id))}
    else if(e.key==="Escape"&&input){typed=false;leave()}
  });
  box.addEventListener("mousedown",e=>e.preventDefault());
  box.addEventListener("click",e=>{const li=e.target.closest("[data-id]");if(!li||!input)return;const el=input;choose(byId.get(li.dataset.id));el.blur()});
  window.visualViewport?.addEventListener("resize",reveal);window.addEventListener("resize",place);
}
