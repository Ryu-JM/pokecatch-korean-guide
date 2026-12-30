import db from "../engine/data/win-rules.json" with { type: "json" };
import boxRules from "../engine/data/box-rules.json" with { type: "json" };
import {USED_KEY,importUsed} from "../under-used.mjs";
import {FRIEND_KEY,importFriends,parseLend} from "../friend-mons.mjs";
import targets from "../engine/data/win-targets.json" with { type: "json" };

// 저장 공간이 모자라면 게임은 포켓몬과 도감을 짧은 배열(fmt 2)로 저장한다.
function unpackSave(s){
  if(s?.fmt!==2||!s.mz)return s;
  const {m=[],r=[],dx}=s.mz,out={...s,mons:m.map(e=>Array.isArray(e)?{uid:e[0],id:e[1],level:e[2],reg:r[e[4]],...e[7]}:e)};
  if(dx===1)out.dex=Object.fromEntries(Object.entries(s.dex??{}).map(([id,d])=>[id,Array.isArray(d)?{shiny:d[3]}:d]));
  return out;
}
function pickBox(save){
 const s=unpackSave(save);
 const mons=[],stats=["atk","spa","def","spd","spe"],run=s.candy?.run;
 const usedUids=s.under?.used??{},usedToday=[];
 const factoryUids=new Set(run?.mons?.map(entry=>entry.src)??[]),factoryIndices=[];
 const rawLink=s.link?.to,linkTo=typeof rawLink==="string"&&Object.hasOwn(boxRules.pools,rawLink)?rawLink:null;
 function add(m,source){if(!m||m.lent)return;const reg=m.reg==="kanto2"?"johto":m.reg||"kanto",up={};for(const k of stats)if(m.taste?.up?.[k])up[k]=Number(m.taste.up[k]);const index=mons.length;mons.push({id:Number(m.id),level:Number(m.level),rank:Number(m.rank??0),shiny:!!m.shiny,source,region:reg,away:!!linkTo&&reg===linkTo,up,h:stats.includes(m.taste?.h)?m.taste.h:"",ban:(m.ban??[]).filter(k=>typeof k==="string"&&Object.hasOwn(db.moves,k))});if(m.uid!=null&&usedUids[m.uid])usedToday.push(index);if(source==="box"&&m.uid!=null&&factoryUids.has(m.uid))factoryIndices.push(index)}
 for(const m of s.mons??[])add(m,"box");
 for(const slot of s.under?.slots??[])for(const m of slot.mons??[])add(m,"under");
 for(const item of s.pension?.mons??[])add(item.mon,"daycare");
 const shinyDex=Object.keys(s.dex??{}).filter(id=>s.dex[id]?.shiny).map(Number),under=s.under;

 // 게임은 지난 최고 층을 top으로 옮기고 best를 새 기록용으로 0부터 다시 센다. 시작 층은 둘 중 높은 쪽으로 열린다.
 const underground=under?{extra:under.extra??0,slots:Math.max(1+(under.extra??0),under.slots?.length??0),best:Math.max(under.top??0,under.best??0)}:undefined;
 return{format:"pc-box-1",mons,shinyDex,autoSwitch:s.autoSwitch!==false,linkTo,...underground&&{underground},...run&&{factoryIndices},...under?.day&&{used:{day:under.day,count:under.sent??0,mons:usedToday}}};
}
function downloadBox(select){if(location.origin!=="https://pokecatch-online.app")return alert("게임 페이지에서 실행하세요.");const raw=localStorage.getItem("gachamon-save-v1");if(!raw)return alert("이 브라우저에서 게임 저장 데이터를 찾지 못했습니다.");try{const file=new Blob([JSON.stringify(select(JSON.parse(raw)))],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(file);a.download="pokecatch-box.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}catch(e){alert("Box 추출 실패: "+e.message)}}
// 게임은 다른 사이트의 스크립트를 막으므로 추출 코드를 북마크 안에 모두 넣는다.
// 휴대폰에서 붙여 넣을 수 있게 짧아야 한다. 필요한 항목만 보내고 가공은 pickBox가 한다. %와 # 문자는 쓰지 않는다.
const bookmark="javascript:(async()=>{try{let s=JSON.parse(localStorage['gachamon-save-v1']||0),d={},t='';if(!s)return alert('게임 탭에서 눌러 주세요');for(let k of['fmt','mz','mons','dex','under','pension','link','candy','autoSwitch','fl'])d[k]=s[k];let l=document.querySelector('.evt-lend-lv');if(l){d.lend=l.parentNode.innerHTML;d.open=document.querySelector('[data-tab=lend] em')?.textContent}for(let c of new Uint8Array(await new Response(new Blob([JSON.stringify(d)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()))t+=String.fromCharCode(c);t='https://ryu-jm.github.io/pokecatch-korean-guide/tools/box.html\\x23box=z.'+btoa(t);open(t)||(location=t)}catch(e){alert(e)}})()";
const $=s=>document.querySelector(s),KEY="pokecatch-korean-box-v1",PLAN_KEY="pokecatch-korean-box-plans-v1",SIM_KEY="pokecatch-box-simulator-team-v1",SIM_META_KEY="pokecatch-box-simulator-meta-v1";
let dex=[],box=null;
const sourceName={box:"박스",under:"지하통로",daycare:"돌봄·보육"},stats=["atk","spa","def","spd","spe"];
const statKo={atk:"공격",spa:"특수공격",def:"방어",spd:"특수방어",spe:"스피드"};
function esc(s){return String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
function normalize(input){
 if(!input||typeof input!=="object")throw Error("JSON 형식이 올바르지 않습니다.");
 let data=input.format===undefined?pickBox(input):input;
 if(data.format!=="pc-box-1"||!Array.isArray(data.mons)||!data.mons.length)throw Error("지원하는 Box 파일이 아니거나 포켓몬 목록이 비어 있습니다.");
 if(!Array.isArray(data.shinyDex)||typeof data.autoSwitch!=="boolean")throw Error("Box 필수 정보가 누락됐습니다.");
 const mons=data.mons.map((m,i)=>{
  const id=Number(m.id),level=Number(m.level),rank=Number(m.rank);
  if(!Number.isSafeInteger(id)||id<=0||!Number.isInteger(level)||level<1||level>100||!Number.isInteger(rank)||rank<0||rank>db.maxRank||typeof m.shiny!=="boolean"||typeof m.away!=="boolean"||!["box","under","daycare"].includes(m.source))throw Error((i+1)+"번째 포켓몬의 ID·레벨·랭크·보관 정보가 올바르지 않습니다.");
  const up=m.up&&typeof m.up==="object"&&!Array.isArray(m.up)?m.up:{},h=m.h||"";
  if(h!==""&&!stats.includes(h))throw Error((i+1)+"번째 포켓몬의 싫어하는 맛 능력치가 올바르지 않습니다.");
  if(Object.keys(up).length>boxRules.taste.raised||Object.entries(up).some(([k,v])=>!stats.includes(k)||k===h||!Number.isFinite(v)||v<=0||v>boxRules.taste.max))throw Error((i+1)+"번째 포켓몬의 맛 취향 정보가 올바르지 않습니다.");
  const ban=Array.isArray(m.ban)?[...new Set(m.ban)]:[];
  if(ban.some(k=>typeof k!=="string"||!Object.hasOwn(db.moves,k)))throw Error((i+1)+"번째 포켓몬의 기술 비활성화 정보가 올바르지 않습니다.");
  return{id,level,rank,shiny:m.shiny,source:m.source,...Object.hasOwn(boxRules.pools,m.region)&&{region:m.region},away:m.away,up:{...up},h,ban};
 });
 if(data.shinyDex.some(id=>!Number.isSafeInteger(id)))throw Error("이로치 도감 ID가 올바르지 않습니다.");
 const linkTo=typeof data.linkTo==="string"&&Object.hasOwn(boxRules.pools,data.linkTo)?data.linkTo:null;
 let underground;
 if(data.underground!==undefined){const u=data.underground;if(!u||!Number.isInteger(u.extra)||u.extra<0||u.extra>3||!Number.isInteger(u.slots)||u.slots<1+u.extra||u.slots>4||!Number.isInteger(u.best)||u.best<0||u.best>targets.underground.cap)throw Error("지하통로 진행 정보가 올바르지 않습니다.");underground={extra:u.extra,slots:u.slots,best:u.best}}
 const factoryIndices=data.factoryIndices??[];
 if(!Array.isArray(factoryIndices)||factoryIndices.some(i=>!Number.isInteger(i)||!mons[i]||mons[i].source!=="box"))throw Error("사탕 공장 점유 정보가 올바르지 않습니다.");
 return{format:"pc-box-1",mons,shinyDex:[...new Set(data.shinyDex)],autoSwitch:data.autoSwitch,...underground&&{underground},linkTo,factoryIndices:[...new Set(factoryIndices)]};
}
function render(){$("#undo").hidden=!localStorage.getItem(PREV_KEY);const mons=box?.mons||[],shiny=mons.filter(m=>m.shiny).length;$("#total").textContent=mons.length;$("#shiny").textContent=shiny;const q=$("#q").value.trim().toLowerCase(),f=$("#filter").value;const list=mons.map((m,i)=>({m,i,p:dex.find(x=>x.id===m.id)})).filter(({m,p})=>(!q||[p?.nameKo,p?.name,m.id,p?.num].join(" ").toLowerCase().includes(q))&&(f==="all"||(f==="shiny"?m.shiny:m.source===f)));$("#rows").innerHTML=list.map(({m,i,p})=>'<tr><td><div class="cell">'+window.pkImage(m.id,"",56,m.shiny)+'<div><b>'+esc(p?.nameKo||p?.name||("ID "+m.id))+'</b></div></div></td><td>'+m.level+'</td><td>R'+m.rank+'</td><td>'+(m.shiny?"★ 이로치":"일반")+'</td><td>'+esc(sourceName[m.source]||m.source)+'</td></tr>').join("")||'<tr><td colspan="5">검색 결과가 없습니다.</td></tr>';}
async function load(){ $("#bookmark").href=bookmark;try{dex=(await fetch("../data/pokedex.json").then(r=>r.json())).list}catch{}try{const raw=localStorage.getItem(KEY);if(raw){box=normalize(JSON.parse(raw));$("#status").textContent="저장된 Box "+box.mons.length+"마리를 불러왔어요.";$("#how").open=false}}catch(e){$("#status").textContent="저장된 Box를 읽지 못했습니다: "+e.message}render();}
const PREV_KEY=KEY+"-prev",UPDATED_KEY="pokecatch-box-updated",GAME="https://pokecatch-online.app";
function apply(next){const old=localStorage.getItem(KEY);if(old)localStorage.setItem(PREV_KEY,old);localStorage.setItem(KEY,JSON.stringify(next));box=next}
// 북마크를 누를 때 게임에 친구가 빌려준 포켓몬 목록이 열려 있었으면 함께 온다. 없으면 전에 가져온 목록을 그대로 둔다.
let lent=0;
function takeFriends(text){try{const {lend,fl,open}=JSON.parse(text),got=typeof lend==="string"?parseLend(lend,fl,open):null;if(!got?.mons.length)return 0;importFriends(got);return got.mons.length}catch(e){console.error(e);return 0}}
// 게임이 적어 둔, 오늘 지하통로에 보낸 포켓몬과 횟수. 백업 파일처럼 기록이 없으면 비운다.
function takeUsed(text){try{const raw=JSON.parse(text);importUsed(raw.format===undefined?pickBox(raw).used:null)}catch(e){console.error(e);importUsed(null)}}
function importBox(text,trusted=false){try{const next=normalize(JSON.parse(text)),before=box?.mons.length;if(!trusted&&!confirm(next.mons.length+"마리의 Box를 가져올까요? 기존 Box를 바꿉니다."))return false;apply(next);lent=takeFriends(text);takeUsed(text);$("#status").textContent=box.mons.length+"마리를 가져왔어요."+(lent?" 친구 포켓몬 "+lent+"마리도 가져왔어요.":"");$("#how").open=false;try{sessionStorage.setItem(UPDATED_KEY,JSON.stringify({count:next.mons.length,before}))}catch{}return true}catch(err){$("#status").textContent="가져오기 실패: "+(err instanceof SyntaxError?"Box 파일의 내용이 아니거나 일부만 복사됐어요.":err.message);return false}finally{render()}}
// 게임에서 누른 북마크가 주소 # 뒤에 담아 보낸 Box
async function unpack(packed){const [kind,body]=packed.split("."),bytes=Uint8Array.from(atob(body.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));return kind==="z"?new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).text():new TextDecoder().decode(bytes)}
async function receive(){
 const packed=/^#box=([zj]\.[\w+/=-]+)$/.exec(location.hash)?.[1];if(!packed)return;
 history.replaceState(null,"",location.pathname);
 let text;try{text=await unpack(packed)}catch{$("#status").textContent="가져오기 실패: 게임에서 받은 내용이 잘렸어요. 게임에서 \"Box 추출\"을 다시 눌러 주세요.";return}
 // 게임이 아닌 곳에서 온 링크는 바꾸기 전에 물어본다.
 let from="";try{from=new URL(document.referrer).origin}catch{}
 if(importBox(text,from===GAME))location.replace(lent?"../underground.html":"../roadmap.html");
}
$("#file").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;const text=await file.text();e.target.value="";importBox(text)});
$("#paste-import").addEventListener("click",()=>{if(importBox($("#paste").value))$("#paste").value="";$("#status").scrollIntoView({block:"center"})});
const devices=[...document.querySelectorAll("[data-device]")];
function showDevice(name){for(const b of devices){const on=b.dataset.device===name;b.setAttribute("aria-selected",on);document.getElementById("how-"+b.dataset.device).hidden=!on}}
for(const b of devices)b.addEventListener("click",()=>showDevice(b.dataset.device));
showDevice(/Android/i.test(navigator.userAgent)?"android":/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1?"ios":"pc");
$("#bookmark").addEventListener("click",e=>{e.preventDefault();$("#copied").textContent="누르지 말고 즐겨찾기 막대로 끌어다 놓아 주세요.";$("#copied").scrollIntoView({block:"center"})});
for(const b of document.querySelectorAll(".copy"))b.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(bookmark);b.textContent="복사했어요"}catch{prompt("아래 코드를 모두 복사하세요.",bookmark);return}setTimeout(()=>b.textContent="추출 코드 복사",2500)});
$("#export").addEventListener("click",()=>{if(!box)return $("#status").textContent="먼저 Box JSON을 가져와 주세요.";const a=document.createElement("a"),url=URL.createObjectURL(new Blob([JSON.stringify(box,null,2)],{type:"application/json"}));a.href=url;a.download="pokecatch-box-local.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
$("#clear").addEventListener("click",()=>{if(!confirm("이 브라우저의 Box를 지울까요?"))return;localStorage.removeItem(KEY);localStorage.removeItem(PREV_KEY);localStorage.removeItem(PLAN_KEY);localStorage.removeItem(FRIEND_KEY);localStorage.removeItem(USED_KEY);localStorage.removeItem(SIM_KEY);localStorage.removeItem(SIM_META_KEY);box=null;$("#how").open=true;$("#status").textContent="Box를 지웠어요.";render();});
$("#undo").addEventListener("click",()=>{const prev=localStorage.getItem(PREV_KEY);if(!prev)return;try{const old=normalize(JSON.parse(prev));if(!confirm("바꾸기 전 Box("+old.mons.length+"마리)로 되돌릴까요?"))return;apply(old);importUsed(null);$("#status").textContent=old.mons.length+"마리의 이전 Box로 되돌렸어요."}catch(e){$("#status").textContent="되돌리지 못했어요: "+e.message}render()});
$("#q").addEventListener("input",render);$("#filter").addEventListener("change",render);load().then(receive);addEventListener("hashchange",receive);
