import { moveOptions, editMoves, partyIssue } from "../engine/utils/boxTeam/party.mjs";
import db from "../engine/data/win-rules.json" with { type: "json" };
import boxRules from "../engine/data/box-rules.json" with { type: "json" };
import targets from "../engine/data/win-targets.json" with { type: "json" };

function pickBox(s){
 const mons=[],stats=["atk","spa","def","spd","spe"],run=s.candy?.run;
 const factoryUids=new Set(run?.mons?.map(entry=>entry.src)??[]),factoryIndices=[];
 const rawLink=s.link?.to,linkTo=typeof rawLink==="string"&&Object.hasOwn(boxRules.pools,rawLink)?rawLink:null;
 function add(m,source){if(!m||m.lent)return;const reg=m.reg==="kanto2"?"johto":m.reg||"kanto",up={};for(const k of stats)if(m.taste?.up?.[k])up[k]=Number(m.taste.up[k]);const index=mons.length;mons.push({id:Number(m.id),level:Number(m.level),rank:Number(m.rank??0),shiny:!!m.shiny,source,region:reg,away:!!linkTo&&reg===linkTo,up,h:stats.includes(m.taste?.h)?m.taste.h:"",ban:(m.ban??[]).filter(k=>typeof k==="string"&&Object.hasOwn(db.moves,k))});if(source==="box"&&m.uid!=null&&factoryUids.has(m.uid))factoryIndices.push(index)}
 for(const m of s.mons??[])add(m,"box");
 for(const slot of s.under?.slots??[])for(const m of slot.mons??[])add(m,"under");
 for(const item of s.pension?.mons??[])add(item.mon,"daycare");
 const shinyDex=Object.keys(s.dex??{}).filter(id=>s.dex[id]?.shiny).map(Number),under=s.under;

 const underground=under?{extra:under.extra??0,slots:Math.max(1+(under.extra??0),under.slots?.length??0),best:under.best??0}:undefined;
 return{format:"pc-box-1",mons,shinyDex,autoSwitch:s.autoSwitch!==false,linkTo,...underground&&{underground},...run&&{factoryIndices}};
}
function downloadBox(select){if(location.origin!=="https://pokecatch-online.app")return alert("게임 페이지에서 실행하세요.");const raw=localStorage.getItem("gachamon-save-v1");if(!raw)return alert("이 브라우저에서 게임 저장 데이터를 찾지 못했습니다.");try{const file=new Blob([JSON.stringify(select(JSON.parse(raw)))],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(file);a.download="pokecatch-box.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}catch(e){alert("Box 추출 실패: "+e.message)}}
const bookmark="javascript:(()=>{const s=document.createElement('script');s.src='https://ryu-jm.github.io/pokecatch-korean-guide/tools/box-export.js';document.head.appendChild(s)})()";
const $=s=>document.querySelector(s),KEY="pokecatch-korean-box-v1",PLAN_KEY="pokecatch-korean-box-plans-v1",SIM_KEY="pokecatch-box-simulator-team-v1",SIM_META_KEY="pokecatch-box-simulator-meta-v1";
let dex=[],box=null,party=Array(6).fill("");
const sourceName={box:"박스",under:"지하 통로",daycare:"돌봄·보육"},stats=["atk","spa","def","spd","spe"];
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
  if(Object.keys(up).length>boxRules.taste.raised||Object.entries(up).some(([k,v])=>!stats.includes(k)||k===h||!Number.isFinite(v)||v<=0||v>boxRules.taste.max))throw Error((i+1)+"번째 포켓몬의 맛 보정 정보가 올바르지 않습니다.");
  const ban=Array.isArray(m.ban)?[...new Set(m.ban)]:[];
  if(ban.some(k=>typeof k!=="string"||!Object.hasOwn(db.moves,k)))throw Error((i+1)+"번째 포켓몬의 기술 비활성화 정보가 올바르지 않습니다.");
  return{id,level,rank,shiny:m.shiny,source:m.source,...Object.hasOwn(boxRules.pools,m.region)&&{region:m.region},away:m.away,up:{...up},h,ban};
 });
 if(data.shinyDex.some(id=>!Number.isSafeInteger(id)||!db.stats[id]))throw Error("이로치 도감 ID가 올바르지 않습니다.");
 const linkTo=typeof data.linkTo==="string"&&Object.hasOwn(boxRules.pools,data.linkTo)?data.linkTo:null;
 let underground;
 if(data.underground!==undefined){const u=data.underground;if(!u||!Number.isInteger(u.extra)||u.extra<0||u.extra>3||!Number.isInteger(u.slots)||u.slots<1+u.extra||u.slots>4||!Number.isInteger(u.best)||u.best<0||u.best>targets.underground.cap)throw Error("지하 통로 진행 정보가 올바르지 않습니다.");underground={extra:u.extra,slots:u.slots,best:u.best}}
 const factoryIndices=data.factoryIndices??[];
 if(!Array.isArray(factoryIndices)||factoryIndices.some(i=>!Number.isInteger(i)||!mons[i]||mons[i].source!=="box"))throw Error("사탕 공장 점유 정보가 올바르지 않습니다.");
 return{format:"pc-box-1",mons,shinyDex:[...new Set(data.shinyDex)],autoSwitch:data.autoSwitch,...underground&&{underground},linkTo,factoryIndices:[...new Set(factoryIndices)]};
}
function planList(){try{const p=JSON.parse(localStorage.getItem(PLAN_KEY)||"[]");return Array.isArray(p)?p:[]}catch{return[]}}
function savePlans(p){localStorage.setItem(PLAN_KEY,JSON.stringify(p.slice(-3)))}
function shinyBonus(mon){if(!mon.shiny)return 0;const got=new Set((box?.shinyDex||[]).flatMap(id=>[id,boxRules.forms[id]]));const region=boxRules.regions[mon.id],pool=boxRules.pools[region]||[],n=pool.filter(id=>got.has(id)).length;return Math.floor(n*targets.dexSteps/pool.length)*(targets.dexMax/targets.dexSteps)}function selected(){return party.map((v,i)=>v===""?null:{...box.mons[Number(v)],key:"box:"+v,slot:i}).filter(Boolean)}
function issue(){const team=selected(),mode=$("#party-rule").value;if(team.length!==6)return{reason:"INCOMPLETE",team};return{reason:partyIssue(mode,team,mode==="elite"?"elite":"zone"),team}}
function checkParty(){const result=issue(),el=$("#party-check");let msg="",state="neutral";if(!box)msg="Box를 먼저 가져와 주세요.";else if(result.reason==="INCOMPLETE")msg="6개 슬롯 중 "+result.team.length+"개가 채워졌습니다. 나머지 슬롯을 선택하세요.";else if(result.reason){state="bad";const labels={DUPLICATE_INDIVIDUAL:"같은 보유 개체가 중복되었습니다.",DUPLICATE_FAMILY:"같은 종족·폼 제한에 걸립니다.",MEGA_LIMIT:"메가진화 포켓몬은 한 마리만 편성할 수 있습니다.",TEAM_APART:"함께 편성할 수 없는 포켓몬 조합입니다.",LEGEND_LIMIT:"정예 계열 파티에는 전설·환상 포켓몬을 1마리까지만 편성할 수 있습니다."};msg=labels[result.reason]||"게임 파티 규칙을 통과하지 못했습니다. ("+result.reason+")"}else{state="good";msg="6마리 파티가 "+($("#party-rule").value==="elite"?"정예·리그·메가":"일반 전투")+" 편성 규칙을 통과했습니다."}el.textContent=msg;el.dataset.state=state;return result}
function moveLabel(key){return key.split("-").map(x=>x.charAt(0).toUpperCase()+x.slice(1)).join(" ")}
function renderParty(){
 const opts=box?.mons.map((m,i)=>({m,i})).filter(({m})=>!!db.stats[m.id]).map(({m,i})=>{const p=dex.find(x=>x.id===m.id);return '<option value="'+i+'">'+esc(p?.nameKo||p?.name||("ID "+m.id))+' · Lv.'+m.level+' · R'+m.rank+(m.shiny?' ★':'')+' · #'+m.id+'</option>'}).join("")||"";
 $("#party").innerHTML=party.map((v,i)=>{const m=v!==""?box?.mons[Number(v)]:null;let moves="";if(m){const learned=moveOptions(m);moves='<div class="moves"><b>사용 가능 기술 ('+learned.filter(k=>!m.ban.includes(k)).length+'/'+learned.length+')</b>'+learned.map(k=>'<label><input type="checkbox" data-move-slot="'+i+'" data-move="'+esc(k)+'" '+(!m.ban.includes(k)?"checked":"")+'> '+esc(moveLabel(k))+'</label>').join("")+(learned.length?'':'<small>현재 레벨에서 사용 가능한 기술 정보가 없습니다.</small>')+'</div>'}return '<div class="party-slot"><b>슬롯 '+(i+1)+'</b><label for="party-'+i+'">보유 개체</label><select id="party-'+i+'" data-slot="'+i+'"><option value="">선택 안 함</option>'+opts+'</select>'+moves+'</div>'}).join("");
 party.forEach((v,i)=>{$("#party-"+i).value=v});checkParty();
}
function renderPlans(){const p=planList();$("#plans").innerHTML='<option value="">저장된 파티 불러오기</option>'+p.map((x,i)=>'<option value="'+i+'">'+esc(x.name||("파티 "+(i+1)))+'</option>').join("")}
function render(){const mons=box?.mons||[],shiny=mons.filter(m=>m.shiny).length;$("#auto-switch").checked=box?.autoSwitch!==false;$("#auto-switch").disabled=!box;$("#total").textContent=mons.length;$("#shiny").textContent=shiny;$("#other").textContent=mons.filter(m=>m.source!=="box").length;const q=$("#q").value.trim().toLowerCase(),f=$("#filter").value;const list=mons.map((m,i)=>({m,i,p:dex.find(x=>x.id===m.id)})).filter(({m,p})=>(!q||[p?.nameKo,p?.name,m.id,p?.num].join(" ").toLowerCase().includes(q))&&(f==="all"||(f==="shiny"?m.shiny:m.source===f)));$("#rows").innerHTML=list.map(({m,i,p})=>'<tr><td><b>'+esc(p?.nameKo||p?.name||("ID "+m.id))+'</b><small>'+esc(p?.name||"")+' · #'+(p?.num??m.id)+'</small></td><td>'+m.level+'</td><td>R'+m.rank+'</td><td>'+(m.shiny?"★ 이로치":"일반")+'</td><td>'+esc(sourceName[m.source]||m.source)+'</td><td><button data-add="'+i+'">슬롯에 추가</button></td></tr>').join("")||'<tr><td colspan="6">검색 결과가 없습니다.</td></tr>';renderParty()}
async function load(){ $("#bookmark").href=bookmark;try{dex=(await fetch("../data/pokedex.json").then(r=>r.json())).list}catch{}try{const raw=localStorage.getItem(KEY);if(raw){box=normalize(JSON.parse(raw));$("#status").textContent="저장된 Box를 불러왔습니다."}}catch(e){$("#status").textContent="저장된 Box를 읽지 못했습니다: "+e.message}render();renderPlans()}
$("#file").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;try{const next=normalize(JSON.parse(await file.text()));const ok=confirm(next.mons.length+"마리의 Box를 가져올까요? 기존 Box와 저장된 파티를 교체합니다.");if(!ok)return;box=next;party=Array(6).fill("");localStorage.setItem(KEY,JSON.stringify(box));savePlans([]);$("#status").textContent=box.mons.length+"마리 가져오기 완료. 이 브라우저에 저장했습니다."+(box.linkTo==null?" 지역 연결 정보 없음: 지역 제한은 검사하지 않으며, Box·재화·일반 파티 분석은 계속 사용할 수 있습니다.":" 연결 지역: "+box.linkTo+".")}catch(err){$("#status").textContent="가져오기 실패: "+err.message}finally{e.target.value="";render();renderPlans()}});
$("#export").addEventListener("click",()=>{if(!box)return $("#status").textContent="먼저 Box JSON을 가져와 주세요.";const a=document.createElement("a"),url=URL.createObjectURL(new Blob([JSON.stringify(box,null,2)],{type:"application/json"}));a.href=url;a.download="pokecatch-box-local.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
$("#clear").addEventListener("click",()=>{if(!confirm("이 브라우저의 Box와 저장된 파티를 삭제할까요?"))return;localStorage.removeItem(KEY);localStorage.removeItem(PLAN_KEY);localStorage.removeItem(SIM_KEY);localStorage.removeItem(SIM_META_KEY);box=null;party=Array(6).fill("");$("#status").textContent="로컬 Box와 파티를 삭제했습니다.";render();renderPlans()});
$("#party").addEventListener("change",e=>{const selectEl=e.target.closest("select[data-slot]");if(selectEl){const i=Number(selectEl.dataset.slot);party[i]=selectEl.value;renderParty();return}const checkEl=e.target.closest("input[data-move-slot]");if(checkEl){const slot=Number(checkEl.dataset.moveSlot),index=Number(party[slot]),member=box.mons[index],key=checkEl.dataset.move;const next=editMoves(member,checkEl.checked?{restore:[key]}:{disable:[key]});if(!next){checkEl.checked=!checkEl.checked;$("#status").textContent="공격 기술을 최소 한 개는 남겨야 합니다.";return}box.mons[index]=next;localStorage.setItem(KEY,JSON.stringify(box));$("#status").textContent="기술 설정을 저장했습니다.";renderParty()}});
$("#rows").addEventListener("click",e=>{const b=e.target.closest("[data-add]");if(!b)return;const i=Number(b.dataset.add),slot=party.findIndex(x=>x==="");if(slot<0)return $("#status").textContent="6개 슬롯이 모두 찼습니다.";if(party.includes(String(i)))return $("#status").textContent="같은 보유 개체를 두 슬롯에 넣을 수 없습니다.";party[slot]=String(i);renderParty()});
$("#save-plan").addEventListener("click",()=>{if(!box)return $("#status").textContent="먼저 Box를 가져와 주세요.";const result=checkParty();if(result.reason)return $("#status").textContent="유효한 6마리 파티만 저장할 수 있습니다.";const p=planList();p.push({name:$("#plan-name").value.trim()||"이름 없는 파티",slots:party,rule:$("#party-rule").value,updatedAt:new Date().toISOString()});savePlans(p);renderPlans();$("#plans").value=String(Math.min(p.length,3)-1);$("#status").textContent="유효한 파티를 저장했습니다."});
$("#load-plan").addEventListener("click",()=>{const p=planList()[Number($("#plans").value)];if(!p)return $("#status").textContent="불러올 파티를 선택해 주세요.";party=Array.from({length:6},(_,i)=>p.slots?.[i]??"");$("#party-rule").value=p.rule||"zone";renderParty();$("#status").textContent=p.name+" 파티를 불러왔습니다."});
$("#delete-plan").addEventListener("click",()=>{const i=Number($("#plans").value),p=planList();if(!p[i])return $("#status").textContent="삭제할 파티를 선택해 주세요.";p.splice(i,1);savePlans(p);renderPlans();$("#status").textContent="저장된 파티를 삭제했습니다."});
$("#clear-party").addEventListener("click",()=>{party=Array(6).fill("");renderParty()});
$("#party-rule").addEventListener("change",checkParty);
$("#send-sim").addEventListener("click",()=>{if(!box)return $("#status").textContent="먼저 Box를 가져와 주세요.";const result=checkParty();if(result.reason)return $("#status").textContent="6마리의 합법적인 파티를 구성해야 시뮬레이터로 보낼 수 있습니다.";const payload=result.team.map(m=>{const best=Object.entries(m.up||{}).sort((a,b)=>b[1]-a[1])[0];return{id:m.id,level:m.level,rank:m.rank,shiny:m.shiny,shinyBonus:shinyBonus(m),up:m.up||{},h:m.h||"",ban:m.ban||[],taste:best?.[0]||"",tastePct:best?.[1]||20,penalty:m.h||"spa",penaltyPct:20}});localStorage.setItem(SIM_KEY,JSON.stringify(payload));const candidateProfiles={};for(const m of box.mons){if(!db.stats[m.id])continue;const best=Object.entries(m.up||{}).sort((a,b)=>b[1]-a[1])[0],profile={id:m.id,level:m.level,rank:m.rank,shiny:m.shiny,shinyBonus:shinyBonus(m),taste:best?.[0]||"",tastePct:best?.[1]||20,penalty:m.h||"spa",penaltyPct:20,ban:m.ban||[]},previous=candidateProfiles[m.id];if(!previous||profile.rank>previous.rank||profile.rank===previous.rank&&profile.level>previous.level||profile.rank===previous.rank&&profile.level===previous.level&&profile.shiny&&!previous.shiny)candidateProfiles[m.id]=profile}localStorage.setItem(SIM_META_KEY,JSON.stringify({autoSwitch:box.autoSwitch,linkTo:box.linkTo,rule:$("#party-rule").value,candidateIds:Object.keys(candidateProfiles).map(Number),candidateProfiles}));location.href="../simulator.html?fromBox=1"});
$("#auto-switch").addEventListener("change",()=>{if(!box)return;box.autoSwitch=$("#auto-switch").checked;localStorage.setItem(KEY,JSON.stringify(box));$("#status").textContent="자동 교체 설정을 Box 백업에 저장했습니다."});
$("#q").addEventListener("input",render);$("#filter").addEventListener("change",render);load();