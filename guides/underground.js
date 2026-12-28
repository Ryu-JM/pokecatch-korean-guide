import data from "../data/underground-full.json" with {type:"json"};
import dex from "../data/pokedex.json" with {type:"json"};
import formData from "../data/pokemon-forms.json" with {type:"json"};
import alternativeData from "../data/underground-daily-alternatives.json" with {type:"json"};
import alternativeRules from "../data/underground-party-options.json" with {type:"json"};
import {createPartyPlanner} from "../engine/utils/undergroundAlternatives.mjs";
import review from "../data/underground-review.json" with {type:"json"};
import {reviewedSchedule} from "../engine/utils/undergroundProjection.mjs";
import reserveData from "../data/underground-reserves.json" with {type:"json"};
const $=s=>document.querySelector(s),pk=new Map(dex.list.map(p=>[Number(p.id),p]));
const formById=new Map((formData.forms||[]).map(f=>[Number(f.id),f]));
const name=id=>pk.get(Number(id))?.nameKo||pk.get(Number(id))?.name||"포켓몬 #"+id;
const fmt=n=>Math.round(n).toLocaleString("ko-KR");
const mins=n=>{const m=Math.ceil(n);return m>=60?Math.floor(m/60)+"시간 "+String(m%60).padStart(2,"0")+"분":m+"분"};
const themeNames={flooded:"침수 동굴",ancient:"고대 동굴",crystal:"수정 동굴",dark:"어둠 동굴",volcanic:"화산 동굴",galleries:"갱도",lush:"수풀 동굴",industrial:"공업 동굴",frozen:"빙결 동굴",ossuary:"유골 동굴",hideout:"아지트",meteor:"운석 동굴"};
const types={water:"물",grass:"풀",electric:"전기",fire:"불꽃",dragon:"드래곤",rock:"바위",dark:"악",ghost:"고스트",bug:"벌레",steel:"강철",psychic:"에스퍼",ice:"얼음",ground:"땅",flying:"비행",normal:"노말",poison:"독",fighting:"격투",fairy:"페어리"};
const safe=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function renderFloorLadder(){
 const t=data.themes.find(x=>x.key=$("#progress-theme").value)||data.themes[0];
 const rank=Number($("#progress-stage").value.slice(1));
 const current=growthSim?.themes?.find(x=>x.key===t.key);
 const simulated=current?.stages?.find(x=>x.rank===rank);
 if(simulated){
  const cards=simulated.floors.map(row=>{
   return '<article class="tile"><b>출발 '+row.fromFloor+'F → 평균 '+fmt(row.meanFloor)+'F</b><p class="muted">중앙값 '+fmt(row.medianFloor)+'F · 10–90% 범위 '+fmt(row.lowFloor)+'–'+fmt(row.highFloor)+'F</p><div class="pk-inline">'+simulated.teamIds.map(id=>window.pkImage(id,name(id),52)).join("")+'</div><p>'+simulated.teamIds.map(id=>safe(name(id))).join(" · ")+'</p><p class="muted">'+row.samples+'회 · 최고 '+fmt(row.bestFloor)+'F · 표준편차 '+row.stdDev+'</p></article>';
  }).join("");
  $("#floor-ladder").innerHTML='<div class="tile" style="grid-column:1/-1"><b>'+themeNames[t.key]+' · R'+rank+' 성장 시뮬레이션</b><p class="muted">현재 전투 엔진 '+growthSim.gameVersion+' / '+growthSim.build+' · 파티 3마리 Lv.100, 동일 R'+rank+', 이로치·맛 취향 없음, 주간 상태 아님. 동굴별·랭크별 후보 파티를 100회 예비검증해 중앙값이 가장 높은 팀을 고른 뒤 각 출발 층을 1,000회 재검증했습니다. 후보 출처: '+(simulated.candidateSources||[]).join(" / ")+'.</p></div>'+cards;
  return;
 }
 if(growthSim&&current?.status==="no-candidate"){
  $("#floor-ladder").innerHTML='<div class="tile">이 동굴의 비교 가능한 기준 파티를 찾지 못했습니다.</div>';
  return;
 }
 if(rank!==0&&rank!==5){
  $("#floor-ladder").innerHTML='<div class="tile"><b>R'+rank+' 시뮬레이션 준비 중</b><p class="muted">현재 엔진 기준 R0~R5 비교 결과가 생성되면 이 단계가 표시됩니다. 임의 보간값은 표시하지 않습니다.</p></div>';
  return;
 }
 const stage=rank===5?"r5":"r0";
 const pool=stage==="r5"?(t.maxPushNonLegendTeams||[]):(t.pushNonLegendTeams||[]);
 const starts=stage==="r5"?[1,25,50,75,100,150]:[1,25,50,75];
 const label=stage==="r5"?"R5 고층 준비":"R0 초기 성장";
 const cards=starts.map(floor=>{
  const candidates=pool.map(team=>{
   const row=(stage==="r5"?team.r5:team.r0)?.byFromFloor?.find(x=>x.fromFloor===floor);
   return row?{team,row}:null;
  }).filter(Boolean).sort((a,b)=>b.row.avgFloor-a.row.avgFloor||b.row.shardEqPerHour-a.row.shardEqPerHour);
  const best=candidates[0];
  if(!best)return '<article class="tile"><b>출발 '+floor+'F</b><p class="muted">이 구간의 검증된 팀 데이터가 없습니다.</p></article>';
  const {team,row}=best;
  return '<article class="tile"><b>출발 '+floor+'F → 평균 '+fmt(row.avgFloor)+'F</b><p class="muted">최고 표본 도달 '+fmt(row.maxFloor)+'F · '+row.runs+'회 시뮬레이션</p><div class="pk-inline">'+team.ids.map(id=>window.pkImage(id,name(id),52)).join("")+'</div><p>'+team.ids.map(id=>safe(name(id))).join(" · ")+'</p><p class="muted">샤드 등가 '+fmt(row.shardEq)+' · 시간당 '+fmt(row.shardEqPerHour)+' · 예상 '+mins(row.durationMin)+'</p></article>';
 }).join("");
 $("#floor-ladder").innerHTML='<div class="tile" style="grid-column:1/-1"><b>'+themeNames[t.key]+' · '+label+'</b><p class="muted">최신 엔진 시뮬레이션 데이터가 아직 이 페이지에 반영되지 않았습니다. 잠시 후 새로고침해 주세요.</p></div>'+cards;
}
function renderPools(){const t=data.themes.find(x=>x.key===$("#theme").value)||data.themes[0],rows=t[$("#pool").value]||[];$("#theme-info").innerHTML='<div class="tile">추천 타입<b>'+t.types.map(x=>types[x]||x).join(" · ")+'</b></div><div class="tile">추천 포켓몬<b>'+rows.length+'마리</b></div><div class="tile">테마<b>'+themeNames[t.key]+'</b></div>';$("#mons").innerHTML=rows.slice(0,18).map((p,i)=>'<div class="tile">'+window.pkImage(p.id,name(p.id),64)+'<b>'+(i+1)+'. '+name(p.id)+'</b><span class="muted">#'+p.id+' · '+(p.isLegend?"전설":"비전설")+(p.isMega?" · 메가":"")+'</span><p>R0 점수 '+p.soloR0+' · R5 점수 '+(p.soloR5??"-")+'</p><p class="muted">추천 맛: '+(p.flavorKo||({辣:"매운맛",涩:"떫은맛",苦:"쓴맛",甜:"단맛",酸:"신맛"}[p.flavorZh]||"확인 필요"))+'</p></div>').join("");}
let reserveMode="one";
let reserveSelected=Math.max(0,reserveData.slots.findIndex(s=>s.target===73821));
let reserveActive=0;
let reserveGroup=0;
const reserveTeams=Object.values(reserveData.teams);
const signed=n=>(n>0?"+":"")+fmt(n);
function reserveCategory(code){
 const id=Math.abs(Number(code));
 return code<0?"일반색":"이로치 · "+(reserveData.pools[id]||"전설");
}
function reserveMember(code,changed=false){
 const id=Math.abs(Number(code));
 return '<div class="reserve-member'+(changed?" is-replaced":"")+'">'+window.pkImage(id,name(id),56)+'<b>'+safe(name(id))+'</b><small>'+safe(reserveCategory(code))+'</small></div>';
}
function renderReserves(){
 const mode=$("#reserve-mode").value||reserveMode;
 reserveMode=mode;
 const one=mode==="one";
 $("#reserve-slot-wrap").hidden=!one;
 $("#reserve-group-wrap").hidden=one;
 if(one){
  const slot=reserveData.slots[reserveSelected]||reserveData.slots[0];
  const row=reserveData.teams[slot.team];
  const choice=slot.choices[reserveActive]||slot.choices[0];
  const ids=row.ids.map((id,i)=>i===slot.position?choice.id:id);
  $("#reserve-summary").innerHTML='<div class="tile"><b>팀 '+safe(row.letter||String(slot.team+1))+' · '+safe(themeNames[row.cave]||row.cave)+'</b><p>교체 위치 '+(slot.position+1)+'번 · 기준 팀 샤드 등가 '+fmt(row.eq)+'</p><p>대체 후 '+fmt(choice.eq)+' · 변화 '+signed(choice.delta)+' · '+reserveData.runs+'회 표본</p></div>';
  $("#reserve-result").innerHTML='<div class="reserve-trio">'+ids.map((id,i)=>reserveMember(id,i===slot.position)).join("")+'</div><button type="button" data-reserve-sim="single">시뮬레이터에서 검증</button><h4>대체 후보 비교</h4><div class="reserve-choice-list">'+slot.choices.map((op,i)=>'<button type="button" data-reserve-choice="'+i+'" aria-pressed="'+(i===reserveActive)+'"><span><b>'+safe(name(Math.abs(op.id)))+'</b><small>'+safe(reserveCategory(op.id))+'</small></span><b>'+fmt(op.eq)+'</b><span>'+signed(op.delta)+'</span></button>').join("")+'</div><p class="muted">나머지 두 멤버는 고정하고 한 자리만 교체한 실측 결과입니다. 대체 후보는 해당 팀의 다른 두 멤버와 함께 사용합니다.</p>';
 }else{
  const plan=reserveData.plans[reserveGroup];
  $("#reserve-summary").innerHTML='<div class="tile"><b>'+fmt(plan.eq)+' 샤드 등가 / 하루</b><p>원본 전체 팀 '+fmt(reserveData.eq)+' · 차이 '+signed(plan.delta)+' · 10개 팀 합산</p></div>';
  $("#reserve-result").innerHTML='<div class="reserve-plan-grid">'+reserveTeams.map((team,i)=>'<article class="tile reserve-plan-team"><b>팀 '+safe(team.letter||String(i+1))+' · '+safe(themeNames[team.cave]||team.cave)+'</b><div class="reserve-trio">'+plan.ids[i].map((id,pos)=>reserveMember(id,id!==team.ids[pos])).join("")+'</div><button type="button" data-reserve-sim="full" data-reserve-index="'+i+'">시뮬레이터에서 검증</button></article>').join("")+'</div><p class="muted">색이 강조된 멤버가 원래 파티에서 교체된 자리입니다. 각 시나리오의 10개 팀은 서로 다른 개체를 사용하도록 구성되어 있습니다.</p>';
 }
 $("#reserve-note").textContent='기준: Lv.100 · R5 · 최대 맛 취향 · 150층 시작 · '+reserveData.runs+'회 검증. 게임 내 파견을 자동 실행하지 않는 참고용 대체 파티 데이터입니다.';
}
function renderStamina(){const s=data.stamina;$("#stamina").innerHTML=[["파티 인원",s.teamSize+"마리"],["기본 슬롯",s.baseSlots+"개"],["최대 슬롯",s.maxSlots+"개"],["기본 일일 원정",s.baseDailyTrips+"회"],["최대 일일 원정",s.maxDailyTrips+"회"],["최대 층수",fmt(s.maxFloors)+"층"],["추가 슬롯 비용",s.slotCosts.map(fmt).join(" / ")],["최대 고유 포켓몬",s.maxUniqueMons+"마리"]].map(x=>'<div class="tile">'+x[0]+'<b>'+x[1]+'</b></div>').join("");$("#schedules").innerHTML=Object.entries(data.pushSchedules).map(([key,v])=>'<div class="tile" style="margin:8px 0"><h3>'+({nonLegendNoFarmMega:"비전설 · 메가 파밍 제외",nonLegend:"비전설",noLegOrFarmMega:"전설 메가 · 메가 파밍 제외",noFarmRegMega:"일반 메가 파밍 제외",noLegMega:"전설 메가 제외",withLegend:"전설 포함"}[key]||key)+'</h3><p>원정 '+v.tripCount+'회 · 샤드 환산 '+fmt(v.totalShardEq)+' · 총 소요 '+mins(v.totalDurationMin)+'</p><p class="muted">최장 단일 원정 '+mins(v.maxSingleMin)+' · 슬롯 최장 '+mins(v.maxSlotMin)+'</p></div>').join("");}
const frozenDaily=await fetch("../data/underground-daily-batches-0.6.232.json").then(r=>{if(!r.ok)throw Error("daily data HTTP "+r.status);return r.json()});
const daily=reviewedSchedule(frozenDaily,review);
const growthSim=await fetch("../data/underground-growth-sim.json").then(r=>r.ok?r.json():null).catch(()=>null);
const storageKey="pc-kr-underground-daily:"+daily.schema+":"+daily.build;
const planner=createPartyPlanner(alternativeData,alternativeRules);
const state={picked:[],profile:daily.defaultProfile,confirmed:false,wave:0,choices:{},editing:null};
function readState(){try{const s=JSON.parse(localStorage.getItem(storageKey)||"null");if(s){state.picked=[...new Set((s.picked||[]).filter(k=>daily.themeKeys.includes(k)))].slice(0,daily.limits.slots);state.profile=["allRobust","fourWaves"].includes(s.profile)?s.profile:daily.defaultProfile;state.confirmed=!!s.confirmed&&state.picked.length===daily.limits.slots;state.wave=Math.max(0,Math.min(Number(s.wave)||0,10));const route=routeFor();state.choices=planner.compatible&&state.profile==="allRobust"&&route?planner.restore(s.choices,route.waves):{};}}catch{}}
function saveState(){try{localStorage.setItem(storageKey,JSON.stringify(state));}catch{}}
function routeFor(){if(state.picked.length!==daily.limits.slots)return null;const missing=daily.themeKeys.filter(k=>!state.picked.includes(k));return daily.profiles[state.profile].routes.find(r=>r.missing.length===missing.length&&missing.every(k=>r.missing.includes(k)))||null;}
function teamMap(){return new Map(daily.profiles[state.profile].teams.map(t=>[t.id,t]));}
const tasteCode={辣:"atk",涩:"spa",酸:"def",甜:"spe",苦:"spd"};
function sendTeamToSimulator(cave,fromFloor,codes,members=alternativeRules.members){
 const team=codes.map(code=>{
  const meta=members[code]||{},shiny=meta.shiny??(code>0);
  return {id:Math.abs(Number(code)),level:100,rank:5,shiny,shinyBonus:shiny?20:0,taste:tasteCode[meta.flavor]||"",tastePct:20,penalty:tasteCode[meta.hate]||"spa",penaltyPct:20,ban:[]};
 });
 const request={mode:"underground",target:cave,fromFloor:fromFloor||150,night:false,autoSwitch:true,runs:1000,seed:23001,team};
 sessionStorage.setItem("pokecatch-guide:team-sim:v1",JSON.stringify({version:1,request}));
 location.href="../tools/win-rate.html?from=team";
}
function altBadge(code){
 const meta=alternativeRules.members[code]||{};
 return (code>0?"이로치":"일반색")+(meta.pool&&meta.pool!=="ordinary"?" · "+meta.pool:"");
}
function altTaste(code){
 const meta=alternativeRules.members[code]||{};
 const tastes={辣:"매운맛",涩:"떫은맛",酸:"신맛",苦:"쓴맛",甜:"단맛"};
 return [meta.flavor&&tastes[meta.flavor]?tastes[meta.flavor]+" +20%":"",meta.hate&&tastes[meta.hate]?"싫어함 "+tastes[meta.hate]:""].filter(Boolean).join(" · ");
}
function altMetric(teamId,codes,base){
 const row=planner.stats(teamId,codes);
 if(!row)return codes.join()===base.ids.join()?"기준 팀 측정값 사용":"이 조합은 실측 수익 데이터가 없습니다.";
 const delta=Math.round(row.eq)-Math.round(base.eq);
 return "실측 샤드 등가 "+fmt(row.eq)+" · 평균 F"+Number(row.floor).toFixed(1)+" · 평균 "+mins(row.min)+(codes.join()===base.ids.join()?"":" · 원래 팀 대비 "+(delta>0?"+":"")+fmt(delta));
}
function teamCard(t){
 const base=alternativeData.teams[t.id];
 const editable=planner.compatible&&state.profile==="allRobust"&&!!base;
 const codes=editable?planner.current(t.id,state.choices):t.ids;
 const changed=editable&&codes.join()!==base.ids.join();
 const memberHtml=codes.map((code,i)=>{
  const pos=alternativeRules.slots[t.id]?.includes(i);
  const open=state.editing?.teamId===t.id&&state.editing?.pos===i;
  const options=pos&&open?planner.alternatives(t.id,i,state.choices):[];
  const candidates=options.slice(0,12).map(o=>'<option value="'+safe(o.token)+'">'+safe(name(Math.abs(o.code)))+' · '+altBadge(o.code)+' · '+(o.stats?fmt(o.stats.eq)+" 등가":"미실측")+'</option>').join("");
  return '<div class="alt-member">'+window.pkImage(Math.abs(code),name(Math.abs(code)),48)+'<b>'+safe(name(Math.abs(code)))+'</b><small>R5 · '+(code>0?"이로치":"일반색")+'</small><small>'+safe(formById.get(Math.abs(Number(code)))?.formKo||"기본 폼")+'</small><small>'+safe(altTaste(code))+'</small>'+(pos?'<button type="button" data-alt-open="'+safe(t.id)+':'+i+'">'+(open?"닫기":"교체")+'</button>':"")+(open?'<div class="alt-edit"><input type="search" data-alt-search="'+safe(t.id)+':'+i+'" placeholder="후보 포켓몬 검색"><select data-alt-choice="'+safe(t.id)+':'+i+'"><option value="">교체 후보 선택</option>'+candidates+'</select><small>상위 12개 표시 · 검색하면 다른 후보도 찾을 수 있습니다.</small></div>':"")+'</div>';
 }).join("");
 let regularButton="";
 if(editable){
  const regular=codes.map((code,i)=>code===base.ids[i]&&alternativeRules.members[code]?.legend?-code:code);
  const token=planner.encode(t.id,regular);
  if(regular.join()!==codes.join()&&planner.accepts(t.id,token,state.choices))regularButton='<button type="button" data-alt-regular="'+safe(t.id)+'">전설 일반색으로</button>';
 }
 return '<article class="dispatch-team"><b>팀 '+safe(t.id)+' · '+themeNames[t.key]+'</b><p>출발 F'+fmt(t.fromFloor)+' · 평균 도달 F'+fmt(t.holdout.meanFloor)+' · 평균 소요 '+mins(t.holdout.meanMin)+'</p><p>샤드 등가 '+fmt(t.holdout.meanEq)+' · 검증 표본 '+t.holdout.runs+'회</p><p class="muted">'+(editable?altMetric(t.id,codes,base):"원본 검증 파티")+'</p><div class="alt-members">'+memberHtml+'</div><div class="box-actions"><button type="button" data-sim-team="'+safe(t.id)+'">시뮬레이터에서 검증</button>'+(editable?regularButton+(changed?'<button type="button" data-alt-reset="'+safe(t.id)+'">이 팀 원래 구성 복원</button>':""):"")+'</div></article>';
}
function renderDaily(){
 const labels=daily.themeKeys.map(k=>'<button type="button" data-cave="'+k+'" aria-pressed="'+state.picked.includes(k)+'">'+(state.picked.includes(k)?"✓ ":"○ ")+themeNames[k]+'</button>').join("");
 $("#cave-picker").innerHTML=labels;
 $("#profile-picker").innerHTML=Object.entries(daily.profiles).map(([key,p])=>'<button type="button" data-profile="'+key+'" aria-pressed="'+(state.profile===key)+'"><b>'+(key==="allRobust"?"수익 우선":"시간 절약")+'</b><br>'+p.teams.length+'개 팀 · '+p.holdout.meanWallMin.toFixed(1)+'분 평균 · 샤드 등가 '+fmt(p.holdout.meanEq)+'</button>').join("");
 $("#start-plan").disabled=state.picked.length!==daily.limits.slots;
 const route=state.confirmed?routeFor():null,teams=teamMap();
 if(!route){$("#dispatch-summary").innerHTML='<div class="tile">동굴 슬롯<b>'+daily.limits.slots+'개 선택</b></div><div class="tile">하루 원정<b>'+daily.limits.maxTrips+'회</b></div><div class="tile">시작 층수<b>F'+daily.limits.fromFloor+'</b></div>';$("#dispatch-progress").textContent=state.picked.length===4?"시작 버튼을 눌러 계획을 확정하세요.":"비어 있는 동굴을 정확히 4개 선택하세요.";$("#current-wave").innerHTML="";$("#complete-wave").disabled=true;$("#undo-wave").disabled=true;$("#all-waves").innerHTML="";return;}
 const waves=route.waves.map(ids=>ids.map(id=>teams.get(id)).filter(Boolean));
 const count=waves.slice(0,state.wave).reduce((n,w)=>n+w.length,0);
 $("#dispatch-summary").innerHTML='<div class="tile">선택한 동굴<b>'+state.picked.map(k=>themeNames[k]).join(" · ")+'</b></div><div class="tile">전체 일정<b>'+waves.length+'개 파동 · '+daily.limits.maxTrips+'회</b></div><div class="tile">예상 전체 시간<b>'+mins(route.holdoutWallMin)+'</b></div><div class="tile">예상 샤드 등가<b>'+fmt(daily.profiles[state.profile].holdout.meanEq)+'</b></div>';
 $("#dispatch-progress").innerHTML='<b>'+count+'/'+daily.limits.maxTrips+'회 수령 기록</b><div class="dispatch-progress"><span style="width:'+(count/daily.limits.maxTrips*100)+'%"></span></div><small>파동 '+Math.min(state.wave+1,waves.length)+' / '+waves.length+' · 기록은 게임에 자동 반영되지 않습니다.</small>';
 const current=waves[state.wave]||[];
 $("#current-wave").innerHTML=state.wave>=waves.length?'<div class="tile"><b>오늘의 원정 '+daily.limits.maxTrips+'회 일정 완료</b></div>':'<h4>현재 파동 '+(state.wave+1)+' · '+current.length+'개 원정</h4>'+current.map(teamCard).join("");
 $("#complete-wave").disabled=state.wave>=waves.length;
 $("#undo-wave").disabled=state.wave===0;
 $("#all-waves").innerHTML=waves.map((w,i)=>'<section class="tile"><b>파동 '+(i+1)+(i<state.wave?" · 수령 기록 완료":i===state.wave?" · 현재":" · 대기")+'</b><p>'+w.map(t=>safe(themeNames[t.key])+" · 팀 "+t.id).join(" / ")+'</p></section>').join("");
}

// Alternative party controls are constrained by the original same-day identity rules.
$("#current-wave").addEventListener("click",e=>{
 const open=e.target.closest("[data-alt-open]");
 if(open){const [teamId,pos]=open.dataset.altOpen.split(":");state.editing=state.editing?.teamId===teamId&&state.editing?.pos===Number(pos)?null:{teamId,pos:Number(pos)};renderDaily();return;}
 const sim=e.target.closest("[data-sim-team]");
 if(sim){const team=daily.profiles[state.profile].teams.find(t=>t.id===sim.dataset.simTeam);if(team)sendTeamToSimulator(team.key,team.fromFloor,state.profile==="allRobust"&&planner.compatible?planner.current(team.id,state.choices):team.ids);return;}
 const reset=e.target.closest("[data-alt-reset]");
 if(reset){delete state.choices[reset.dataset.altReset];state.editing=null;saveState();renderDaily();return;}
 const regular=e.target.closest("[data-alt-regular]");
 if(regular){const id=regular.dataset.altRegular,base=alternativeData.teams[id],codes=planner.current(id,state.choices);const next=codes.map((code,i)=>code===base.ids[i]&&alternativeRules.members[code]?.legend?-code:code);const token=planner.encode(id,next);if(planner.accepts(id,token,state.choices)){state.choices[id]=token;state.editing=null;saveState();renderDaily();}}
});
$("#current-wave").addEventListener("input",e=>{
 const input=e.target.closest("[data-alt-search]");if(!input)return;
 const [teamId,pos]=input.dataset.altSearch.split(":");
 const select=input.parentElement.querySelector("[data-alt-choice]");
 const term=input.value.trim().toLowerCase();
 const rows=planner.alternatives(teamId,Number(pos),state.choices).filter(o=>!term||name(Math.abs(o.code)).toLowerCase().includes(term)).slice(0,30);
 select.innerHTML='<option value="">교체 후보 선택</option>'+rows.map(o=>'<option value="'+safe(o.token)+'">'+safe(name(Math.abs(o.code)))+' · '+altBadge(o.code)+' · '+(o.stats?fmt(o.stats.eq)+" 등가":"미실측")+'</option>').join("");
});
$("#current-wave").addEventListener("change",e=>{
 const select=e.target.closest("[data-alt-choice]");if(!select||!select.value)return;
 const [teamId]=select.dataset.altChoice.split(":");
 if(planner.accepts(teamId,select.value,state.choices)){state.choices[teamId]=select.value;state.editing=null;saveState();renderDaily();}
});

$("#cave-picker").addEventListener("click",e=>{const b=e.target.closest("[data-cave]");if(!b||state.confirmed)return;const k=b.dataset.cave;if(state.picked.includes(k))state.picked=state.picked.filter(x=>x!==k);else if(state.picked.length<4)state.picked.push(k);saveState();renderDaily();});
$("#profile-picker").addEventListener("click",e=>{const b=e.target.closest("[data-profile]");if(!b||state.confirmed)return;state.profile=b.dataset.profile;state.editing=null;saveState();renderDaily();});
$("#start-plan").addEventListener("click",()=>{const route=routeFor();if(state.picked.length!==4||!route)return;state.confirmed=true;state.wave=0;state.editing=null;state.choices=state.profile==="allRobust"&&planner.compatible?planner.restore(state.choices,route.waves):{};saveState();renderDaily();});
$("#complete-wave").addEventListener("click",()=>{const r=routeFor();if(r&&state.wave<r.waves.length){state.wave++;saveState();renderDaily();}});
$("#undo-wave").addEventListener("click",()=>{state.wave=Math.max(0,state.wave-1);saveState();renderDaily();});
$("#reset-plan").addEventListener("click",()=>{state.picked=[];state.confirmed=false;state.wave=0;state.choices={};state.editing=null;saveState();renderDaily();});
$("#reserve-mode").addEventListener("change",()=>{reserveActive=0;renderReserves();});
$("#reserve-slot").addEventListener("change",()=>{reserveSelected=Number($("#reserve-slot").value);reserveActive=0;renderReserves();});
$("#reserve-group").addEventListener("change",()=>{reserveGroup=Number($("#reserve-group").value);renderReserves();});
$("#reserve-result").addEventListener("click",e=>{const sim=e.target.closest("[data-reserve-sim]");if(sim){if(sim.dataset.reserveSim==="single"){const slot=reserveData.slots[reserveSelected],row=reserveData.teams[slot.team],choice=slot.choices[reserveActive]||slot.choices[0],ids=row.ids.map((id,i)=>i===slot.position?choice.id:id);sendTeamToSimulator(row.cave,150,ids);}else{const i=Number(sim.dataset.reserveIndex),row=reserveTeams[i];sendTeamToSimulator(row.cave,150,reserveData.plans[reserveGroup].ids[i]);}return;}const b=e.target.closest("[data-reserve-choice]");if(!b)return;reserveActive=Number(b.dataset.reserveChoice);renderReserves();});
$("#progress-theme").innerHTML=data.themes.map(t=>'<option value="'+t.key+'">'+(themeNames[t.key]||t.key)+'</option>').join("");
$("#progress-theme").addEventListener("change",renderFloorLadder);
$("#progress-stage").addEventListener("change",renderFloorLadder);
$("#theme").innerHTML=data.themes.map(t=>'<option value="'+t.key+'">'+(themeNames[t.key]||t.key)+'</option>').join("");
["theme","pool"].forEach(id=>$("#"+id).addEventListener("change",renderPools));
$("#reserve-slot").innerHTML=reserveData.slots.map((slot,i)=>'<option value="'+i+'">팀 '+safe(reserveData.teams[slot.team].letter||String(slot.team+1))+' · '+safe(name(slot.target))+'</option>').join("");
$("#reserve-group").innerHTML=["원시·메가 전설 4종 부족","4종 형태 모두 없음","이로치 전설 22종 없음","전설 사용 불가"].map((label,i)=>'<option value="'+i+'">'+label+'</option>').join("");
readState();renderPools();renderStamina();renderDaily();renderFloorLadder();renderReserves();
