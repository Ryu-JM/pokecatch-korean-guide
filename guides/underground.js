import data from "../data/underground-full.json" with {type:"json"};
import dex from "../data/pokedex.json" with {type:"json"};
const $=s=>document.querySelector(s),pk=new Map(dex.list.map(p=>[Number(p.id),p]));
const name=id=>pk.get(Number(id))?.nameKo||pk.get(Number(id))?.name||"포켓몬 #"+id;
const fmt=n=>Math.round(n).toLocaleString("ko-KR");
const mins=n=>{const m=Math.ceil(n);return m>=60?Math.floor(m/60)+"시간 "+String(m%60).padStart(2,"0")+"분":m+"분"};
const themeNames={flooded:"침수 동굴",ancient:"고대 동굴",crystal:"수정 동굴",dark:"어둠 동굴",volcanic:"화산 동굴",galleries:"갤러리 통로"};
const types={water:"물",grass:"풀",electric:"전기",fire:"불꽃",dragon:"드래곤",rock:"바위",dark:"악",ghost:"고스트",bug:"벌레",steel:"강철",psychic:"에스퍼",ice:"얼음",ground:"땅",flying:"비행",normal:"노말",poison:"독",fighting:"격투",fairy:"페어리"};
const safe=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function renderFloorLadder(){
 const t=data.themes.find(x=>x.key=$("#progress-theme").value)||data.themes[0];
 const rank=Number($("#progress-stage").value.slice(1));
 const current=growthSim?.themes?.find(x=>x.key===t.key);
 const simulated=current?.stages?.find(x=>x.rank===rank);
 if(simulated){
  const parties=simulated.parties?.length?simulated.parties:[{slot:1,teamIds:simulated.teamIds,candidateSources:simulated.candidateSources,floors:simulated.floors}];
  const partySections=parties.map(p=>{
   const teamIds=p.teamIds||[];
   const floors=(p.floors||[]).map(row=>{
    return '<article class="tile"><b>출발 '+row.fromFloor+'F → 평균 '+fmt(row.meanFloor)+'F</b><p class="muted">중앙값 '+fmt(row.medianFloor)+'F · 10–90% 범위 '+fmt(row.lowFloor)+'–'+fmt(row.highFloor)+'F</p><div class="pk-inline">'+teamIds.map(id=>window.pkImage(id,name(id),52)).join("")+'</div><p>'+teamIds.map(id=>safe(name(id))).join(" · ")+'</p><p class="muted">'+row.samples+'회 · 최고 '+fmt(row.bestFloor)+'F · 표준편차 '+row.stdDev+'</p></article>';
   }).join("");
   return '<section class="tile" style="grid-column:1/-1"><h3>'+(p.slot===1?"1회차 · 최고 도달 파티":"2회차 · 대체 파티")+'</h3><p class="muted">후보 '+simulated.candidatesScreened+'팀 중 '+(p.slot===1?"최고 중앙값":(p.selectionReason==="diverse-alternative"?"중복을 줄인 대체 후보":"차선 후보"))+' · 사전 검증 중앙값 '+fmt(p.screening?.median??0)+'F · 중복 '+(p.slot===1?"기준 파티":"중복 "+p.overlapWithPrimary+"마리")</p><div class="grid">'+floors+'</div><p class="muted">후보 출처: '+(p.candidateSources||[]).join(" / ")+' · 사전 검증 '+simulated.screeningRuns+'회 · 출발 층별 '+(p.floors?.[0]?.samples||0)+'회 재검증</p></section>';
  }).join("");
  $("#floor-ladder").innerHTML='<div class="tile" style="grid-column:1/-1"><b>'+themeNames[t.key]+' · R'+rank+' 성장 시뮬레이션</b><p class="muted">현재 전투 엔진 '+growthSim.gameVersion+' / '+growthSim.build+' · 파티 3마리 Lv.100, 동일 R'+rank+', 이로치·맛 보정 없음, 낮 시간 기준. 하루 2회 원정을 고려해 서로 다른 추천 파티 2개를 제시합니다. 후보 파티를 100회 예비검증하고 상위 2개 팀을 각각 출발 층별 1,000회 재검증했습니다.</p></div>'+partySections;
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
function renderStamina(){const s=data.stamina;$("#stamina").innerHTML=[["파티 인원",s.teamSize+"마리"],["기본 슬롯",s.baseSlots+"개"],["최대 슬롯",s.maxSlots+"개"],["기본 일일 원정",s.baseDailyTrips+"회"],["최대 일일 원정",s.maxDailyTrips+"회"],["최대 층수",fmt(s.maxFloors)+"층"],["추가 슬롯 비용",s.slotCosts.map(fmt).join(" / ")],["최대 고유 포켓몬",s.maxUniqueMons+"마리"]].map(x=>'<div class="tile">'+x[0]+'<b>'+x[1]+'</b></div>').join("");$("#schedules").innerHTML=Object.entries(data.pushSchedules).map(([key,v])=>'<div class="tile" style="margin:8px 0"><h3>'+({nonLegendNoFarmMega:"비전설 · 메가 파밍 제외",nonLegend:"비전설",noLegOrFarmMega:"전설 제외 · 메가 파밍 제외",noFarmRegMega:"일반 메가 파밍 제외",noLegMega:"전설 메가 제외",withLegend:"전설 포함"}[key]||key)+'</h3><p>원정 '+v.tripCount+'회 · 샤드 환산 '+fmt(v.totalShardEq)+' · 총 소요 '+mins(v.totalDurationMin)+'</p><p class="muted">최장 단일 원정 '+mins(v.maxSingleMin)+' · 슬롯 최장 '+mins(v.maxSlotMin)+'</p></div>').join("");}
const daily=await fetch("../data/underground-daily-batches-0.6.232.json").then(r=>{if(!r.ok)throw Error("daily data HTTP "+r.status);return r.json()});
const growthSim=await fetch("../data/underground-growth-sim.json").then(r=>r.ok?r.json():null).catch(()=>null);
const storageKey="pc-kr-underground-daily:"+daily.schema+":"+daily.build;
const state={picked:[],profile:daily.defaultProfile,confirmed:false,wave:0};
function readState(){try{const s=JSON.parse(localStorage.getItem(storageKey)||"null");if(s){state.picked=[...new Set((s.picked||[]).filter(k=>daily.themeKeys.includes(k)))].slice(0,daily.limits.slots);state.profile=["allRobust","fourWaves"].includes(s.profile)?s.profile:daily.defaultProfile;state.confirmed=!!s.confirmed&&state.picked.length===daily.limits.slots;state.wave=Math.max(0,Math.min(Number(s.wave)||0,10));}}catch{}}
function saveState(){try{localStorage.setItem(storageKey,JSON.stringify(state));}catch{}}
function routeFor(){if(state.picked.length!==daily.limits.slots)return null;const missing=daily.themeKeys.filter(k=>!state.picked.includes(k));return daily.profiles[state.profile].routes.find(r=>r.missing.length===missing.length&&missing.every(k=>r.missing.includes(k)))||null;}
function teamMap(){return new Map(daily.profiles[state.profile].teams.map(t=>[t.id,t]));}
function teamCard(t){return '<article class="dispatch-team"><b>팀 '+safe(t.id)+' · '+themeNames[t.key]+'</b><p>출발 F'+fmt(t.fromFloor)+' · 평균 도달 F'+fmt(t.holdout.meanFloor)+' · 평균 소요 '+mins(t.holdout.meanMin)+'</p><p>샤드 등가 '+fmt(t.holdout.meanEq)+' · 검증 표본 '+t.holdout.runs+'회</p><div class="pk-inline">'+t.ids.map(id=>window.pkImage(id,name(id),48)).join("")+'</div><small>'+t.ids.map(id=>safe(name(id))).join(" · ")+'</small></article>';}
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
$("#cave-picker").addEventListener("click",e=>{const b=e.target.closest("[data-cave]");if(!b||state.confirmed)return;const k=b.dataset.cave;if(state.picked.includes(k))state.picked=state.picked.filter(x=>x!==k);else if(state.picked.length<4)state.picked.push(k);saveState();renderDaily();});
$("#profile-picker").addEventListener("click",e=>{const b=e.target.closest("[data-profile]");if(!b||state.confirmed)return;state.profile=b.dataset.profile;saveState();renderDaily();});
$("#start-plan").addEventListener("click",()=>{if(state.picked.length!==4||!routeFor())return;state.confirmed=true;state.wave=0;saveState();renderDaily();});
$("#complete-wave").addEventListener("click",()=>{const r=routeFor();if(r&&state.wave<r.waves.length){state.wave++;saveState();renderDaily();}});
$("#undo-wave").addEventListener("click",()=>{state.wave=Math.max(0,state.wave-1);saveState();renderDaily();});
$("#reset-plan").addEventListener("click",()=>{state.picked=[];state.confirmed=false;state.wave=0;saveState();renderDaily();});
$("#progress-theme").innerHTML=data.themes.map(t=>'<option value="'+t.key+'">'+(themeNames[t.key]||t.key)+'</option>').join("");
$("#progress-theme").addEventListener("change",renderFloorLadder);
$("#progress-stage").addEventListener("change",renderFloorLadder);
$("#theme").innerHTML=data.themes.map(t=>'<option value="'+t.key+'">'+(themeNames[t.key]||t.key)+'</option>').join("");
["theme","pool"].forEach(id=>$("#"+id).addEventListener("change",renderPools));
readState();renderPools();renderStamina();renderDaily();renderFloorLadder();
