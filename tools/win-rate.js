import {available,defaultMember,tastePenalty,modeLimit} from "../engine/utils/winModes.mjs";
import index from "../engine/data/pokemon-index.json" with {type:"json"};
import dex from "../data/pokedex.json" with {type:"json"};
import forms from "../data/pokemon-forms.json" with {type:"json"};
import {formNames} from "../engine/utils/pokemonNames.mjs";

const $=s=>document.querySelector(s);
const ko=formNames(dex.list,forms.forms);
const byId=new Map(dex.list.map(p=>[p.id,p.num]));
const mons=Object.keys(index).map(Number).map(id=>({id,name:ko.get(id)||index[id].nameEn||("No."+id),en:index[id].nameEn||""}))
 .sort((a,b)=>(byId.get(a.id)??a.id)-(byId.get(b.id)??b.id)||a.id-b.id);
const themeNames={flooded:"침수 동굴",volcanic:"화산 동굴",crystal:"수정 동굴",dark:"어둠 동굴",galleries:"갱도",ancient:"고대 동굴",lush:"수풀 동굴",industrial:"공업 동굴",frozen:"빙결 동굴",ossuary:"유골 동굴",hideout:"아지트",meteor:"운석 동굴"};
const tasteNames={atk:"매운맛(공격)",spa:"신맛(특공)",def:"떫은맛(방어)",spd:"단맛(특방)",spe:"쓴맛(스피드)"};
const teamTransferKey="pokecatch-guide:team-sim:v1";

function opts(){
 const mode=$("#mode").value;
 const rows=available[mode]||[];
 $("#target").innerHTML=rows.map(x=>'<option value="'+x.id+'">'+(mode==="underground"?(themeNames[x.id]||x.id):(ko.get(x.id)||index[x.id]?.nameEn||("No."+x.id))+" · #"+x.id)+'</option>').join("");
 const tier=$("#tier"),tierWrap=$("#tier-wrap"),floorWrap=$("#from-floor-wrap");
 $("#stage-label").textContent=mode==="underground"?"평균 도달 층":"평균 진행 단계";
 tierWrap.hidden=mode==="underground";
 floorWrap.hidden=mode!=="underground";
 if(mode==="elite"){
  tier.disabled=false;
  tier.innerHTML=[0,1,2,3,4,5].map(n=>'<option value="'+n+'">'+(n===0?"Normal (R0)":"Elite "+n+" (R"+n+")")+'</option>').join("");
 }else if(mode==="mega"){
  tier.innerHTML='<option value="1">R1 (고정)</option>';
  tier.disabled=true;
 }else if(mode==="underground"){
  tier.innerHTML='<option value="0">R0</option>';
  tier.disabled=true;
 }else{
  tier.disabled=false;
  tier.innerHTML=[0,1,2,3,4,5].map(n=>'<option value="'+n+'">R'+n+'</option>').join("");
 }
}

function teamUI(prefill){
 const existing=Array.isArray(prefill)?prefill:(document.querySelectorAll(".member").length?getTeam():[]);
 const size=modeLimit($("#mode").value);
 const defs=[248,94,212,47,442,130],names=["첫 번째","두 번째","세 번째","네 번째","다섯 번째","여섯 번째"];
 $("#team-title").textContent="내 파티 ("+size+"마리)";
 $("#team").innerHTML=Array.from({length:size},(_,i)=>{
  const m=existing[i]||defaultMember(defs[i],100);
  const found=mons.find(x=>x.id===Number(m.id));
  const id=found?.id??defs[i],label=found?.name||"포켓몬";
  const taste=m.taste||"",penalty=m.penalty||tastePenalty[taste]||"spa";
  const shiny=!!m.shiny,bonus=shiny?Number(m.shinyBonus??20):0;
  return '<div class="member"><h3>'+names[i]+'</h3><div class="member-image" id="member-image-'+i+'">'+window.pkImage(id,label,80)+'</div>'+
   '<label class="field">포켓몬 검색·선택<input data-k="id" data-i="'+i+'" data-selected-id="'+id+'" list="pokemon-options" autocomplete="off" placeholder="도감 번호 또는 이름 입력" value="'+label+' · #'+id+'"></label>'+
   '<div class="grid"><label class="field">레벨<input data-k="level" type="number" min="1" max="100" value="'+Number(m.level??100)+'"></label><label class="field">랭크<select data-k="rank">'+[0,1,2,3,4,5].map(n=>'<option value="'+n+'" '+(Number(m.rank??0)===n?"selected":"")+'>R'+n+'</option>').join("")+'</select></label></div>'+
   '<div class="grid"><label class="field">이로치<select data-k="shiny"><option value="false" '+(!shiny?"selected":"")+'>아니오</option><option value="true" '+(shiny?"selected":"")+'>예</option></select></label><label class="field">도감 보너스<select data-k="shinyBonus" '+(!shiny?"disabled":"")+'>'+[0,5,10,15,20].map(n=>'<option value="'+n+'" '+(bonus===n?"selected":"")+'>+'+n+'%</option>').join("")+'</select></label></div>'+
   '<div class="grid"><label class="field">주요 맛<select data-k="taste"><option value="">없음</option>'+Object.entries(tasteNames).map(([v,n])=>'<option value="'+v+'" '+(taste===v?"selected":"")+'>'+n+'</option>').join("")+'</select></label><label class="field">상쇄 맛<select data-k="penalty">'+Object.entries(tasteNames).map(([v,n])=>'<option value="'+v+'" '+(penalty===v?"selected":"")+'>'+n+'</option>').join("")+'</select></label></div></div>';
 }).join("");
 const dl=document.createElement("datalist");
 dl.id="pokemon-options";
 dl.innerHTML=mons.map(m=>'<option value="'+m.name+' · #'+m.id+'">').join("");
 $("#team").append(dl);
}

function getTeam(){
 return [...document.querySelectorAll(".member")].map(el=>{
  const v=k=>el.querySelector('[data-k="'+k+'"]').value;
  const id=+el.querySelector('[data-k="id"]').dataset.selectedId;
  const shiny=v("shiny")==="true";
  return {...defaultMember(id,+v("level")),rank:+v("rank"),shiny,shinyBonus:shiny?+v("shinyBonus"):0,taste:v("taste"),tastePct:20,penalty:v("penalty")||tastePenalty[v("taste")]||"spa",penaltyPct:20};
 });
}

$("#team").addEventListener("change",e=>{
 const t=e.target;
 if(t.matches('input[data-k="id"]')){
  const m=mons.find(x=>x.name+" · #"+x.id===t.value);
  if(m){t.dataset.selectedId=m.id;$("#member-image-"+t.dataset.i).innerHTML=window.pkImage(m.id,m.name,80);t.setCustomValidity("");}
  else{t.setCustomValidity("목록에서 포켓몬을 선택해 주세요.");t.reportValidity();}
 }
 if(t.matches('select[data-k="shiny"]')){
  const bonus=t.closest(".member").querySelector('[data-k="shinyBonus"]');
  bonus.disabled=t.value!=="true";
  if(t.value!=="true")bonus.value="0";
  else if(bonus.value==="0")bonus.value="20";
 }
});
$("#team").addEventListener("input",e=>{
 const t=e.target;
 if(t.matches('input[data-k="id"]')){
  const m=mons.find(x=>x.name+" · #"+x.id===t.value);
  if(m){t.dataset.selectedId=m.id;$("#member-image-"+t.dataset.i).innerHTML=window.pkImage(m.id,m.name,80);t.setCustomValidity("");}
 }
});
$("#mode").addEventListener("change",()=>{
 const previous=getTeam();
 opts();
 teamUI(previous);
});

function restoreTeamRequest(){
 if(new URLSearchParams(location.search).get("from")!=="team")return;
 let saved=null;
 try{saved=JSON.parse(sessionStorage.getItem(teamTransferKey)||"null");}catch{}
 const request=saved?.request;
 if(saved?.version!==1||request?.mode!=="underground"||!Array.isArray(request.team)||request.team.length!==3){
  $("#status").textContent="원정 파티 전달 정보를 찾지 못했습니다. 지하통로 페이지에서 다시 전송해 주세요.";
  return;
 }
 if(!available.underground.some(x=>x.id===request.target)){
  $("#status").textContent="전달된 동굴 정보가 현재 데이터와 일치하지 않습니다.";
  return;
 }
 $("#mode").value="underground";
 opts();
 teamUI(request.team);
 $("#target").value=request.target;
 $("#from-floor").value=String(request.fromFloor||150);
 $("#runs").value=String(request.runs||1000);
 $("#seed").value=String(request.seed??23001);
 $("#night").value=String(!!request.night);
 sessionStorage.removeItem(teamTransferKey);
 history.replaceState(null,"",location.pathname);
 $("#status").textContent="원정 파티를 가져왔습니다. 시작 층과 조건을 확인한 뒤 시뮬레이션을 실행하세요.";
}

let activeWorker;
function stopWorker(){
 if(activeWorker){activeWorker.terminate();activeWorker=undefined;}
 $("#start").disabled=false;
}
$("#start").addEventListener("click",()=>{
 const invalid=[...document.querySelectorAll('.member input[data-k="id"]')].find(t=>!mons.some(m=>m.id===+t.dataset.selectedId&&t.value===m.name+" · #"+m.id));
 if(invalid){invalid.setCustomValidity("목록에서 포켓몬을 선택해 주세요.");invalid.reportValidity();invalid.focus();return;}
 const selectedMode=$("#mode").value,selectedTier=+$("#tier").value;
 const input={mode:selectedMode==="elite"&&selectedTier===0?"zone":selectedMode,
  target:selectedMode==="underground"?$("#target").value:+$("#target").value,
  tier:selectedTier,team:getTeam(),night:$("#night").value==="true",runs:+$("#runs").value,seed:+$("#seed").value};
 if(selectedMode==="underground"){
  input.fromFloor=+$("#from-floor").value;
  input.autoSwitch=true;
  if(!Number.isInteger(input.fromFloor)||input.fromFloor<1||input.fromFloor>500){$("#status").textContent="시작 층은 1~500 사이의 정수로 입력해 주세요.";return;}
 }
 if(input.team.length!==modeLimit(selectedMode)){ $("#status").textContent="현재 전투 유형의 파티 인원 수가 올바르지 않습니다.";return; }
 if(new Set(input.team.map(m=>m.id)).size!==input.team.length){$("#status").textContent="파티에 같은 포켓몬이 중복되어 있습니다. 서로 다른 포켓몬을 선택해 주세요.";return;}
 if(!Number.isInteger(input.seed)||input.seed<0||input.seed>2147483647){$("#status").textContent="난수 시드는 0~2147483647 정수로 입력해 주세요.";return;}
 stopWorker();$("#output").hidden=true;$("#start").disabled=true;$("#status").textContent="전투 계산 준비 중…";$("#bar").style.width="0%";
 try{
  const worker=new Worker(new URL("../engine/utils/winRate.worker.mjs",import.meta.url),{type:"module"});activeWorker=worker;
  worker.onmessage=({data})=>{
   if(activeWorker!==worker)return;
   if(data.progress){const p=data.progress;$("#bar").style.width=(100*p.done/input.runs)+"%";$("#status").textContent=Math.floor(100*p.done/input.runs)+"% · "+p.done.toLocaleString()+" / "+input.runs.toLocaleString()+"회 진행";}
   else if(data.result){
    const r=data.result;$("#output").hidden=false;$("#rate").textContent=(r.rate*100).toFixed(2)+"%";
    $("#damage").textContent=Math.round(r.avgDamage).toLocaleString();$("#stage").textContent=r.avgStage.toFixed(2);$("#turns").textContent=r.avgTurns.toFixed(2);
    $("#ci").textContent="95% 신뢰구간: "+(r.interval[0]*100).toFixed(2)+"% ~ "+(r.interval[1]*100).toFixed(2)+"% · 포획 확률: "+(r.catchChance*100).toFixed(3)+"%";
    $("#extra").textContent="포획 기대 시도 횟수: "+(r.attempts?r.attempts.toFixed(1):"계산 불가")+"회 · 평균 클리어: "+r.avgCleared.toFixed(2);
    $("#status").textContent="완료";$("#bar").style.width="100%";stopWorker();
   }else{$("#status").textContent="계산 오류: "+(data.error||"알 수 없는 오류");$("#bar").style.width="0%";stopWorker();}
  };
  worker.onerror=event=>{$("#status").textContent="Worker 오류: "+(event.message||"계산 작업을 시작하지 못했습니다.");$("#bar").style.width="0%";stopWorker();};
  worker.postMessage(input);
 }catch(error){$("#status").textContent="Worker 시작 오류: "+error.message;$("#bar").style.width="0%";stopWorker();}
});

opts();
teamUI();
restoreTeamRequest();
