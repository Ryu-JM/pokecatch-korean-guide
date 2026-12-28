import data from "../data/underground-full.json" with {type:"json"};
import dex from "../data/pokedex.json" with {type:"json"};
import {caveLabel,caveNames,caveTypes} from "../cave-names.mjs";
const $=s=>document.querySelector(s),pk=new Map(dex.list.map(p=>[Number(p.id),p]));
const name=id=>pk.get(Number(id))?.nameKo||pk.get(Number(id))?.name||"포켓몬 #"+id;
const fmt=n=>Math.round(n).toLocaleString("ko-KR");
const mins=n=>{const m=Math.ceil(n);return m>=60?Math.floor(m/60)+"시간 "+String(m%60).padStart(2,"0")+"분":m+"분"};
const safe=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function renderFloorLadder(){
 const t=data.themes.find(x=>x.key===$("#progress-theme").value)||data.themes[0];
 const rank=Number($("#progress-stage").value.slice(1));
 const current=growthSim?.themes?.find(x=>x.key===t.key);
 const simulated=current?.stages?.find(x=>x.rank===rank);
 if(simulated){
  const cards=simulated.floors.map(row=>{
   return '<article class="tile"><b>출발 '+row.fromFloor+'F → 평균 '+fmt(row.meanFloor)+'F</b><p class="muted">중앙값 '+fmt(row.medianFloor)+'F · 10–90% 범위 '+fmt(row.lowFloor)+'–'+fmt(row.highFloor)+'F</p><div class="pk-inline">'+simulated.teamIds.map(id=>window.pkImage(id,name(id),52)).join("")+'</div><p>'+simulated.teamIds.map(id=>safe(name(id))).join(" · ")+'</p><p class="muted">'+row.samples+'회 · 최고 '+fmt(row.bestFloor)+'F · 표준편차 '+row.stdDev+'</p></article>';
  }).join("");
  $("#floor-ladder").innerHTML='<div class="tile" style="grid-column:1/-1"><b>'+caveNames[t.key]+' · R'+rank+' 성장 시뮬레이션</b><p class="muted">현재 전투 엔진 '+growthSim.gameVersion+' / '+growthSim.build+' · 파티 3마리 Lv.100, 동일 R'+rank+', 이로치·맛 취향 없음, 주간 상태 아님. 동굴별·랭크별 후보 파티를 100회 예비검증해 중앙값이 가장 높은 팀을 고른 뒤 각 출발 층을 1,000회 재검증했습니다. 후보 출처: '+(simulated.candidateSources||[]).join(" / ")+'.</p></div>'+cards;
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
 $("#floor-ladder").innerHTML='<div class="tile" style="grid-column:1/-1"><b>'+caveNames[t.key]+' · '+label+'</b><p class="muted">최신 엔진 시뮬레이션 데이터가 아직 이 페이지에 반영되지 않았습니다. 잠시 후 새로고침해 주세요.</p></div>'+cards;
}
function renderPools(){const t=data.themes.find(x=>x.key===$("#theme").value)||data.themes[0],rows=t[$("#pool").value]||[];$("#theme-info").innerHTML='<div class="tile">나오는 타입<b>'+caveTypes[t.key]+'</b></div><div class="tile">추천 포켓몬<b>'+rows.length+'마리</b></div><div class="tile">테마<b>'+caveNames[t.key]+'</b></div>';$("#mons").innerHTML=rows.slice(0,18).map((p,i)=>'<div class="tile">'+window.pkImage(p.id,name(p.id),64)+'<b>'+(i+1)+'. '+name(p.id)+'</b><span class="muted">#'+p.id+' · '+(p.isLegend?"전설":"비전설")+(p.isMega?" · 메가":"")+'</span><p>R0 점수 '+p.soloR0+' · R5 점수 '+(p.soloR5??"-")+'</p><p class="muted">추천 맛: '+(p.flavorKo||({辣:"매운맛",涩:"떫은맛",苦:"쓴맛",甜:"단맛",酸:"신맛"}[p.flavorZh]||"확인 필요"))+'</p></div>').join("");}
function renderStamina(){const s=data.stamina;$("#stamina").innerHTML=[["파티 인원",s.teamSize+"마리"],["기본 슬롯",s.baseSlots+"개"],["최대 슬롯",s.maxSlots+"개"],["기본 일일 원정",s.baseDailyTrips+"회"],["최대 일일 원정",s.maxDailyTrips+"회"],["최대 층수",fmt(s.maxFloors)+"층"],["추가 슬롯 비용",s.slotCosts.map(fmt).join(" / ")],["최대 고유 포켓몬",s.maxUniqueMons+"마리"]].map(x=>'<div class="tile">'+x[0]+'<b>'+x[1]+'</b></div>').join("");}
const PLANS={withLegend:"전설까지 모두",noLegMega:"전설 메가 빼고",noFarmRegMega:"따로 모아야 하는 메가 빼고",noLegOrFarmMega:"전설 메가와 따로 모아야 하는 메가 빼고",nonLegend:"전설 없이",nonLegendNoFarmMega:"전설과 따로 모아야 하는 메가 없이"};
const plan=()=>data.pushSchedules[$("#plan-pool").value];
function renderPlan(){
 const p=plan();
 $("#plan-summary").innerHTML='<div class="tile">하루 '+p.tripCount+'번 보내면<b>조각 약 '+fmt(p.totalShardEq)+'개</b></div><div class="tile">한 팀 평균 시간<b>'+mins(p.totalDurationMin/p.tripCount)+'</b></div>';
 $("#plan-teams").innerHTML=p.teams.map((t,i)=>'<article class="tile"><b>'+caveNames[t.themeKey]+'</b><p>'+caveTypes[t.themeKey]+'</p><p class="muted">평균 '+fmt(t.avgFloor)+'층 · '+mins(t.durationMin)+' · 조각 약 '+fmt(t.shardEq)+'개</p><div class="plan-trio">'+t.ids.map((id,k)=>'<div>'+window.pkImage(id,name(id),64)+'<span>'+safe(name(id))+'</span><small>'+tastes[t.flavors[k]]+'</small></div>').join("")+'</div><button type="button" class="btn" data-sim="'+i+'">시뮬레이터에서 보기</button></article>').join("");
}
const growthSim=await fetch("../data/underground-growth-sim.json").then(r=>r.ok?r.json():null).catch(()=>null);
const tasteCode={辣:"atk",涩:"spa",酸:"def",甜:"spe",苦:"spd"};
const tastes={辣:"매운맛",涩:"떫은맛",酸:"신맛",苦:"쓴맛",甜:"단맛"};
$("#plan-pool").innerHTML=Object.entries(PLANS).map(([k,label])=>'<option value="'+k+'">'+label+'</option>').join("");
$("#plan-pool").addEventListener("change",renderPlan);
$("#plan-teams").addEventListener("click",e=>{
 const t=plan().teams[e.target.closest("[data-sim]")?.dataset.sim];if(!t)return;
 const team=t.ids.map((id,i)=>({id,level:100,rank:5,shiny:true,shinyBonus:20,taste:tasteCode[t.flavors[i]],tastePct:20,penalty:tasteCode[t.hateFlavors[i]],penaltyPct:20,ban:[]}));
 sessionStorage.setItem("pokecatch-guide:team-sim:v1",JSON.stringify({version:1,request:{mode:"underground",target:t.themeKey,fromFloor:t.fromFloor,night:false,autoSwitch:true,runs:1000,seed:23001,team}}));
 location.href="../tools/win-rate.html?from=team";
});
$("#progress-theme").innerHTML=data.themes.map(t=>'<option value="'+t.key+'">'+caveLabel(t.key)+'</option>').join("");
$("#progress-theme").addEventListener("change",renderFloorLadder);
$("#progress-stage").addEventListener("change",renderFloorLadder);
$("#theme").innerHTML=data.themes.map(t=>'<option value="'+t.key+'">'+caveLabel(t.key)+'</option>').join("");
["theme","pool"].forEach(id=>$("#"+id).addEventListener("change",renderPools));
renderPools();renderStamina();renderPlan();renderFloorLadder();
