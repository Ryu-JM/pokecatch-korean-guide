import {createUndergroundSolver} from "../engine/utils/undergroundBoxSolver.mjs";
import {boxMembers,parseBox} from "../engine/utils/box.mjs";
import targets from "../engine/data/win-targets.json" with {type:"json"};
import dex from "../data/pokedex.json" with {type:"json"};
import formData from "../data/pokemon-forms.json" with {type:"json"};

const $=s=>document.querySelector(s);
const labels={flooded:"침수 동굴",ancient:"고대 동굴",crystal:"수정 동굴",dark:"어둠 동굴",volcanic:"화산 동굴",galleries:"갤러리 통로"};
const names=new Map(dex.list.map(p=>[Number(p.id),p.nameKo||p.name||("#"+p.id)]));
const themeRows=targets.underground.themes;
let box=null,solver=null,memberNames=new Map(),memberByKey=new Map();
const forms=new Map((formData.forms||[]).map(f=>[Number(f.id),f]));
const fileInput=$("#box-file"),themeBox=$("#themes"),run=$("#run"),cancel=$("#cancel"),BOX_KEY="pokecatch-korean-box-v1";
function log(s){$("#status").textContent=s;}
function renderThemes(){
 themeBox.innerHTML=themeRows.map(t=>'<label class="theme"><input type="checkbox" value="'+t.key+'"> '+(labels[t.key]||t.key)+'</label>').join("");
 themeBox.addEventListener("change",()=>{
  const selected=[...themeBox.querySelectorAll("input:checked")];
  const limit=box?.underground?.slots??3;if(selected.length>limit){selected.at(-1).checked=false;log("동굴 슬롯은 "+limit+"개이므로 테마를 정확히 "+limit+"개 선택하세요.");}
  $("#theme-count").textContent=themeBox.querySelectorAll("input:checked").length+"/"+(box?.underground?.slots??3);
 });
}
fileInput.addEventListener("change",async()=>{
 box=null;$("#file-info").textContent="";
 const f=fileInput.files?.[0];if(!f)return;
 try{
  const parsed=parseBox(await f.text());
  if(!parsed.underground)throw Error("지하 통로 정보가 없는 Box JSON입니다.");
  box=parsed;const members=boxMembers(parsed);memberByKey=new Map(members.map((m,i)=>["0:"+i,m]));memberNames=new Map(members.map((m,i)=>["0:"+i,names.get(Number(m.id))||("포켓몬 #"+m.id)]));
  $("#file-info").textContent=parsed.mons.length+"마리 불러옴 · 슬롯 "+parsed.underground.slots+"개 · 최고 층 F"+parsed.underground.best;
  log("Box 파일을 읽었습니다. 실제 게임의 현재 동굴 테마 "+parsed.underground.slots+"개와 야간 여부를 선택하세요."+(parsed.linkTo==null?" 지역 연결 정보가 없어 지역 제한은 적용하지 않습니다. 실제 게임에서 원정 가능 여부를 확인하세요.":""));
 }catch(e){log("파일 오류: "+(e.message==="Invalid Box file"?"지원하지 않는 Box JSON 형식이거나 필수 정보가 누락되었습니다.":e.message));}
});
function loadSavedBox(){
 const raw=localStorage.getItem(BOX_KEY);
 if(!raw){box=null;$("#file-info").textContent="저장된 Box가 없습니다. Box 관리 페이지에서 먼저 Box를 가져오세요.";return false;}
 try{
  const parsed=parseBox(raw);
  if(!parsed.underground)throw Error("지하 통로 진행 정보가 없습니다.");
  box=parsed;
  const members=boxMembers(parsed);
  memberByKey=new Map(members.map((m,i)=>["0:"+i,m]));
  memberNames=new Map(members.map((m,i)=>["0:"+i,names.get(Number(m.id))||("포켓몬 #"+m.id)]));
  $("#file-info").textContent="저장된 Box 자동 불러오기 완료 · "+parsed.mons.length+"마리 · 동굴 슬롯 "+parsed.underground.slots+"개 · 최고 층 F"+parsed.underground.best;
  $("#theme-count").textContent=themeBox.querySelectorAll("input:checked").length+"/"+parsed.underground.slots;
  log("저장된 Box를 불러왔습니다. 게임 첫 화면에 보이는 동굴 "+parsed.underground.slots+"개를 선택하세요."+(parsed.linkTo==null?" 지역 연결 정보가 없어 지역 제한은 적용하지 않습니다. 실제 게임에서 원정 가능 여부를 확인하세요.":""));
  return true;
 }catch(e){box=null;$("#file-info").textContent="저장된 Box를 읽지 못했습니다: "+(e.message==="Invalid Box file"?"Box 형식이 올바르지 않습니다.":e.message);log("Box 관리 페이지에서 다시 가져와 주세요.");return false;}
}
$("#reload-box").addEventListener("click",()=>loadSavedBox());
function showPlan(result){
 const plan=result.income;
 const fmt=n=>Math.round(n).toLocaleString("ko-KR");
 $("#result").hidden=false;
 $("#summary").innerHTML=[
  ["결과",result.status==="complete"?"하루 목표 달성":"부분 계획"],
  ["추천 원정",plan.count+" / "+result.pool.tripUpperBound+"회"],
  ["예상 샤드 등가",fmt(plan.eq)],
  ["예상 소요",Math.ceil(plan.minutes)+"분"],
  ["수령 횟수",plan.visits+"회"],
  ["검증 표본",result.coverage.verifyPerTeam.toLocaleString("ko-KR")+"회 / 팀"]
 ].map(([k,v])=>'<div class="metric"><span>'+k+'</span><b>'+v+'</b></div>').join("");
 $("#trip-list").innerHTML=plan.trips.map((t,i)=>'<article class="trip"><h3>원정 '+(i+1)+' · '+(labels[t.theme]||t.theme)+'</h3><p>시작 F'+t.fromFloor+' · 예상 평균 도달 F'+(t.meanFloor??"-")+' · 예상 시간 '+Math.ceil(t.minutes)+'분</p><p>예상 샤드 등가 '+fmt(t.eq)+' · 평균 탈출 '+(t.exits??"-")+'</p><div class="mons">'+t.order.map(k=>{const m=memberByKey.get(k);if(!m)return '<span>'+(memberNames.get(k)||("Box "+k))+'</span>';const form=forms.get(Number(m.id));const shiny=m.shiny?"이로치":"일반색";const formLabel=form?.formKo||"기본 폼";return '<span class="trip-member"><b>'+(memberNames.get(k)||("포켓몬 #"+k))+'</b><small>R'+m.rank+' · '+shiny+'</small><small>'+formLabel+' · #'+m.id+'</small></span>';}).join("")+'</div><small>팀 ID는 아래에서 Box 순번으로 표시됩니다. 원정 간 포켓몬 중복은 엔진에서 제외합니다.</small></article>').join("");
 $("#quality-note").textContent="품질: "+result.quality+" · 후보 "+result.coverage.screened+" · 최종 검증 팀 "+result.coverage.finalists+" · 계산 샘플 "+result.computed.toLocaleString("ko-KR")+" · lootVerified="+result.lootVerified+" (전리품 실측 검증 아님)";
}
run.addEventListener("click",async()=>{
 if(!box){log("먼저 Box 관리 페이지에서 Box를 가져오거나 백업 JSON 파일을 선택하세요.");return;}
 // Missing region-link metadata is non-blocking; requestContext treats region eligibility as unverified.
 const themes=[...themeBox.querySelectorAll("input:checked")].map(x=>x.value);
 if(themes.length!==box.underground.slots){log("현재 Box 슬롯 수에 맞춰 동굴 테마를 "+box.underground.slots+"개 선택하세요.");return;}
 const starts=targets.underground.starts.filter(f=>f<=Math.max(1,box.underground.best));
 const maxTrips=[0,8,9,10,10][box.underground.slots];
 const night=$("#night").checked;
 const input={box,target:{slots:box.underground.slots,maxTrips,starts,themes},
  context:{unlocked:true,snapshot:"new-day",returnedBeforeStart:true,factoryRunning:false},
  mode:"underground",night,quality:$("#quality").value,windowMinutes:1440,themeSeed:7027,
  seeds:{screen:13001,verify:23001},profile:{}};
 run.disabled=true;cancel.disabled=false;$("#result").hidden=true;$("#trip-list").innerHTML="";$("#summary").innerHTML="";$("#quality-note").textContent="";
 solver=createUndergroundSolver({workerFactory:()=>new Worker(new URL("../engine/utils/boxTeam/compute.worker.mjs",import.meta.url),{type:"module"}),events:null});
 const job=solver.start(input,p=>log(p.phase==="shortlist"?"후보 시뮬레이션 중 · "+p.computed.toLocaleString("ko-KR")+"회 계산":p.phase==="plan"?"원정 조합 최적화 중 · 후보 "+p.rows+"개":"최종 검증 중"));
 try{
  const result=await job.result;
  if(result.status==="complete"||result.status==="partial"){showPlan(result);log("계산 완료 · 추천 결과를 확인하세요.");}
  else {$("#result").hidden=true;log("계산 결과: "+result.status+" / "+result.reason+(result.missing?" · 누락: "+result.missing.join(", "):""));}
 }catch(e){$("#result").hidden=true;$("#trip-list").innerHTML="";$("#summary").innerHTML="";log("계산 실패: "+e.message);}
 finally{solver?.dispose();solver=null;run.disabled=false;cancel.disabled=true;}
});
cancel.addEventListener("click",()=>{solver?.cancel();log("계산 취소 요청을 보냈습니다.");});
renderThemes();
loadSavedBox();
