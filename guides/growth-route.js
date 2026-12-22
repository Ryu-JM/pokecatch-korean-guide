const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ko=s=>{let t=String(s||"");const rules=[
[/主攻或速度单项最高 ×1.20（+20%）/g,"주력 공격 또는 스피드 능력치 최대 ×1.20(+20%)"],
[/对战塔商店 20 BP 换口味糖，性价比极高/g,"배틀타워 상점에서 20 BP로 맛 사탕 교환, 효율이 높음"],
[/突破精英 I 骑拉帝纳\/捷克罗姆硬门槛关键档/g,"정예 I 기라티나·제크로무 도전의 필수 조건이 되는 핵심 랭크"],
[/突破精英 III\/IV 盖诺赛克特硬门槛，解锁全卡带/g,"정예 III·IV 게노세크트 도전의 필수 조건이며 모든 카세트를 해금"],
[/终局高层对战塔 \/ 地下大洞窟深层冲榜/g,"최종 단계 배틀타워 고층 및 지하 대동굴 심층 랭킹 도전"],
[/高难精英 IV\/V 速刷与世界 Boss 冲分/g,"고난도 정예 IV·V 반복 공략 및 월드 보스 점수 경쟁"],
[/全属性直接翻倍；每阶升级经验需求 ×1.5/g,"모든 능력치 직접 2배 · 랭크 단계마다 레벨업 경험치 요구량 ×1.5"],
[/对战塔 75 层以上商店 250 BP 兑换，百变怪最多存 4 颗（每颗作用于下 1 颗蛋）/g,"배틀타워 75층 이상 상점에서 250 BP로 교환. 메타몽은 최대 4개의 열매 효과를 저장하며 각 효과는 다음 알 1개에 적용됩니다."],
[/击败华蓝道馆（小霞，蓝色徽章）后解锁/g,"관동 블루체육관(이슬·블루 배지) 클리어 후 해금"],
[/异色（闪光）/g,"이로치"],[/满口味性格（Taste）/g,"맛 보정 최대"],[/地下宝石 Rank 5（满阶）/g,"지하 보석 R5(최대 랭크)"],[/地下宝石 Rank /g,"지하 보석 R"],[/全属性/g,"전체 능력치"],[/培育屋/g,"보육원"],[/产糖果效率/g,"사탕 생산 효율"],[/普通宠孵蛋易获取/g,"일반 포켓몬 알 부화로 획득 용이"],[/换口味糖/g,"맛 사탕 교환"],[/性价比极高/g,"효율이 높음"],[/突破精英/g,"정예 도전 돌파"],[/骑拉帝纳/g,"기라티나"],[/捷克罗姆/g,"제크로무"],[/盖诺赛克特/g,"게노세크트"],[/硬门槛/g,"필수 조건"],[/全卡带/g,"모든 카세트"],[/终局高层/g,"최종 단계 고층"],[/地下大洞窟/g,"지하 대동굴"],[/高难精英/g,"고난도 정예"],[/野生/g,"야생"],[/亲代含异色/g,"이로치 부모 포함"],[/异色亲代/g,"이로치 부모"],[/百变怪喂/g,"메타몽에게 급여한"],[/百变怪/g,"메타몽"],[/靛莓果/g,"벨루열매"],[/解锁/g,"해금"],[/对战塔/g,"배틀타워"],[/兑换/g,"교환"],[/商店/g,"상점"],[/每阶升级经验需求/g,"랭크별 레벨업 경험치 요구량"],[/直接翻倍/g,"직접 2배"],[/满阶/g,"최대 랭크"],[/颗/g,"개"],[/（/g,"("],[/）/g,")"],[/；/g," · "],[/，/g,", "]
];for(const [re,to] of rules)t=t.replace(re,to);return t;};
const dexById=new Map();
function mon(id){return dexById.get(Number(id))?.nameKo||"도감 #"+id;}
function sprite(id,size=40){return window.pkImage(Number(id),mon(id),size);}
const stepNames={battle_wave:"전투",training_wave:"훈련·투자",unlock_battle:"해금 전투",milestone:"목표 달성",ug_action:"지하 통로"};
const progressKey="pokecatch-growth-route-progress-v2";
function readProgress(){try{return JSON.parse(localStorage.getItem(progressKey)||"{}")}catch{return {}}}
function saveProgress(v){try{localStorage.setItem(progressKey,JSON.stringify(v))}catch{}}
function updateProgress(){
 const v=readProgress(),done=Object.values(v).filter(Boolean).length,total=7;
 $("#progress-label").textContent=done+" / "+total+"단계 완료";
 $("#progress-fill").style.width=(done/total*100)+"%";
 document.querySelectorAll("[data-stage-check]").forEach(el=>{el.checked=!!v[el.dataset.stageCheck]});
}
function stepCopy(x,s){
 if(x.type==="training_wave"){
  const parts=[];if(x.trainingNodes)parts.push("성장 투자 "+x.trainingNodes+"회");
  if(x.blocR5?.length)parts.push("포록보스 목표: "+x.blocR5.map(b=>b.pokemon+" R5").join(", "));
  return {title:"육성·강화",desc:parts.length?parts.join(" · "):"시뮬레이션에 지정된 강화·훈련 항목을 진행합니다. 구체적인 개체별 강화 순서는 원본 세부 기록에서 확인해야 합니다."};
 }
 if(x.type==="battle_wave"){
  const phase={pre:"선행 전투",mid:"중간 파밍",post_unlock:"해금 후 파밍",post:"마무리 전투"}[x.phase]||"전투 진행";
  const parts=[];if(x.leagueBattles)parts.push("엘리트 리그 "+x.leagueBattles+"회");if(x.zoneBattles)parts.push("지역/전설 구역 "+x.zoneBattles+"회");if(x.gems)parts.push("보석 +"+x.gems);
  return {title:phase,desc:parts.join(" · ")||"전투를 진행합니다."};
 }
 if(x.type==="unlock_battle")return {title:"해금 도전",desc:"단계 상단의 목표 포켓몬을 해금하기 위한 전투입니다. 해금 조건과 추천 파티를 먼저 확인하세요."};
 if(x.type==="ug_action")return {title:"지하 통로 진행",desc:x.undergroundFloor?"지하 "+x.undergroundFloor+"층 목표를 향해 진행합니다.":"지하 통로를 진행하고 다음 층 돌파에 필요한 보상을 확보합니다."};
 if(x.type==="milestone")return {title:"진행 관문",desc:(x.undergroundFloor?"지하 "+x.undergroundFloor+"층":x.blocR5?.length?x.blocR5.map(b=>b.pokemon+" R5").join(", "):"단계 목표")+" 달성 여부를 확인합니다."};
 return {title:"기타 진행",desc:"원본 루트의 해당 행동을 확인합니다."};
}
function renderPriority(data){
 const render=(items,target)=>{ $(target).innerHTML=items.map((x,i)=>{
  const reasons=(x.reasons||[]).map(v=>'<li>'+esc(v)+'</li>').join('');
  return '<article class="priority-card"><div class="priority-card-head">'+sprite(x.id,48)+'<div><b>'+esc(mon(x.id))+'</b><small>'+esc(x.tier)+' · 종합 점수 '+esc(x.score)+'</small></div></div><p class="priority-target">'+esc(x.target)+'</p><ul>'+reasons+'</ul></article>';
 }).join(''); };
 render(data.regularPriority,'#regular-priority');
 render(data.legendPriority,'#legend-priority');
}
function renderTrainingTargets(data){
 const labels={rank:"랭크 강화",level:"레벨 육성",taste:"맛 보정"};
 const groupOrder=["level","rank","taste"];
 $("#training-targets").innerHTML=data.stages.map(s=>{
  const cards=s.investments.map(x=>{
   const cost=[];
   if(x.expM!=null)cost.push("경험치 "+Number(x.expM).toFixed(1)+"M");
   if(x.rareCandies!=null)cost.push("이상한사탕 "+x.rareCandies+"개");
   const purpose=x.purpose?.length?x.purpose.join(" · "):"원본 경로의 다음 성장 단계에 필요한 능력치 투자";
   return '<article class="training-item training-detail">'+sprite(x.id,46)+'<div class="training-copy"><div class="training-item-head"><b>'+esc(x.sequence)+'. '+esc(x.name)+'</b><span class="training-kind">'+esc(labels[x.kind]||"육성")+'</span></div><strong>'+esc(x.goal)+'</strong><small>'+esc(purpose)+'</small>'+(cost.length?'<small class="training-cost">예상 재육성 비용: '+esc(cost.join(" · "))+'</small>':"")+'</div></article>';
  }).join("");
  const bosses=s.bosses.length?'<div class="boss-targets"><b>이 단계의 포록보스 R5 목표:</b>'+s.bosses.map(x=>'<span class="pill">'+esc(x.name)+' · R5 (누적 '+x.cumulative+'종)</span>').join("")+'</div>':"";
  const stats='<div class="stage-stats"><span class="pill">투자 '+s.investments.length+'건</span><span class="pill">전투 '+s.summary.battles+'회</span><span class="pill">리그 '+s.summary.leagueClears+'회</span><span class="pill">보석 +'+s.summary.gemsEarned+'개</span></div>';
  return '<article class="training-stage"><div class="training-stage-head"><h3>'+s.number+'단계 · '+esc(s.title)+'</h3>'+stats+'</div><p class="training-instruction">아래 순서는 원본 성장 루트에서 실제 투자한 순서야. 같은 포켓몬이 여러 번 나오면 앞 단계에서 이미 강화한 랭크를 이어서 올리는 거야.</p><div class="training-list">'+cards+'</div>'+bosses+'</article>';
 }).join("");
}
function renderStages(plan){
 $("#starting").innerHTML=[
 ["필요 포켓몬","54마리 (일반 4 + 전설·환상 50)"],["초기 육성 상태","일반 스타터 4마리 Lv.100 목표"],["이로치·맛 보정","없음"],["지하 슬롯","3개 · 하루 10회"],["경험치 보유량","310.2M"],["이상한사탕","301개"],["배틀 포인트","760 BP"],["시작 보석 조각","0개"]
 ].map(([k,v])=>'<div class="start-card"><span class="muted">'+esc(k)+'</span><b>'+esc(v)+'</b></div>').join("");
 $("#overview").innerHTML=[
 ["추천 기간",plan.planWeeks+"주 (시뮬레이션)"],["진행 단계",plan.summary.stages+"단계"],["전체 행동",plan.summary.actions+"회"],["전설 보스 클리어",plan.summary.eliteLegendaryClears+"회"],["엘리트 리그",plan.summary.eliteLeagueClears+"/25"],["획득 보석",plan.summary.eliteGemsEarned+"개"]
 ].map(([k,v])=>'<div class="metric"><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>').join("");
 $("#stages").innerHTML=plan.stages.map(s=>{
  const m=s.summary,unlocked=m.unlocks||[],r5=m.rank5||[],taste=m.maxTaste||[];
  const milestones=[...unlocked.map(x=>({label:"해금",...x})),...r5.map(x=>({label:"R5",...x})),...taste.map(x=>({label:"맛 최대",...x}))];
  const steps=s.steps.map(x=>{
   const c=stepCopy(x,s);
   const meta=[x.actions+"회 행동"];if(x.gems)meta.push("보석 +"+x.gems);
   return '<div class="route-step"><span class="route-step-num">'+x.number+'</span><div><div class="step-title">'+esc(c.title)+'</div><p>'+esc(c.desc)+'</p><p>'+esc(meta.join(" · "))+'</p></div></div>';
  }).join("");
  const goals=[];
  if(unlocked.length)goals.push("해금: "+unlocked.map(x=>x.name+(x.id?" (#"+x.id+")":"")).join(", "));
  if(r5.length)goals.push("랭크 5: "+r5.map(x=>x.name).join(", "));
  if(taste.length)goals.push("맛 보정 최대: "+taste.map(x=>x.name).join(", "));
  if(m.ugFloors.length)goals.push("지하 통로: "+m.ugFloors.join(", ")+"층");
  if(m.towerFloors.length)goals.push("배틀타워: "+m.towerFloors.join(", ")+"층");
  if(m.blocR5Gained)goals.push("포록보스 R5 "+m.blocR5Gained+"종 추가");
  const phaseNote=s.number===1?"첫 관문에서 승률이 낮은 전투가 포함되어 있습니다. 전투 실패를 감안하고, 선행 리그 보상으로 핵심 포켓몬을 강화한 뒤 해금 전투에 도전하는 흐름입니다.":s.number===2?"지하 150층 도달이 핵심입니다. 지하 보상과 전투 보석을 함께 모으면서 기라티나 원시폼·블랙큐레무 해금 관문을 진행합니다.":s.number===3?"지하 슬롯 확장과 지하 200층, 배틀타워 80층을 병행합니다. 슬롯 구매에 필요한 실제 조각 보유량을 먼저 확인하세요.":s.number===4?"화이트큐레무를 최종 핵심 딜러로 육성하는 구간입니다. R5 달성에는 누적 보석뿐 아니라 레벨 재훈련 비용도 고려해야 합니다.":s.number===5?"여러 포록보스의 R5를 늘려 자원 수급 기반을 안정화하는 구간입니다. 한 포켓몬에만 투자하기보다 보스별 요구 타입과 승률을 확인하세요.":s.number===6?"펄기아 R5와 엘리트 리그 완주가 핵심입니다. 남은 리그와 보석 종류를 확인한 뒤 투자 순서를 조정하세요.":"게노세크트 번개 카세트 해금과 슈바르고 R5를 마무리합니다. 마지막 관문은 현재 버전에서 해금 조건이 바뀌었는지 반드시 확인하세요.";
  return '<article class="stage"><div class="stage-topline"><div class="stage-head"><div><h3>'+s.number+". "+esc(s.titleKo)+'</h3><p class="muted">전투 '+m.battles+'회 · 훈련 '+m.trainingActions+'회</p></div><span class="week">'+s.weekRange[0]+'주차'+(s.weekRange[1]!==s.weekRange[0]?"–"+s.weekRange[1]+"주차":"")+'</span></div><label class="stage-check"><input type="checkbox" data-stage-check="'+s.number+'"> 이 단계 완료</label></div><div class="stage-stats"><span class="pill">구역 '+m.zoneClears+'</span><span class="pill">리그 '+m.leagueClears+'</span><span class="pill">보석 +'+m.gemsEarned+'</span><span class="pill">포록 R5 +'+m.blocR5Gained+'</span>'+(m.ugFloors.length?m.ugFloors.map(x=>'<span class="pill">지하 '+x+'층</span>').join(""):"")+(m.towerFloors.length?m.towerFloors.map(x=>'<span class="pill">타워 '+x+'층</span>').join(""):"")+'</div>'+(milestones.length?'<div class="mons">'+milestones.map(x=>'<div class="mon">'+sprite(x.id,36)+'<span><b>'+esc(x.label)+'</b><br>'+esc(x.name)+'</span></div>').join("")+'</div>':"")+'<div class="stage-advice"><b>이 단계의 핵심</b><br>'+esc(phaseNote)+'<br><b>완료 기준:</b> '+esc(goals.join(" · ")||"표시된 전투·훈련 행동 완료")+'</div><details><summary class="muted">실행 순서 펼치기 ('+s.steps.length+'개 구간)</summary><div class="route-steps">'+steps+'</div></details></article>';
 }).join("");
 $("#gates").innerHTML=plan.gates.map(g=>'<tr><td><div class="mon">'+sprite(g.formId,44)+'<b>'+esc(g.name)+'</b></div></td><td>'+esc(g.bossKo)+' (#'+g.bossId+')</td><td>엘리트 '+g.tier+'</td><td>'+g.winRate+'% <span class="muted">('+g.wins+'/'+g.trials+')</span></td><td>'+g.readyCount+'/'+g.totalMembers+'</td></tr>').join("");
 updateProgress();
 document.querySelectorAll("[data-stage-check]").forEach(el=>el.addEventListener("change",()=>{const v=readProgress();v[el.dataset.stageCheck]=el.checked;saveProgress(v);updateProgress()}));
 $("#reset-progress").addEventListener("click",()=>{saveProgress({});updateProgress()});
}
Promise.all([
 fetch("../data/growth-route-plan.json").then(r=>{if(!r.ok)throw Error("growth route plan");return r.json()}),
 fetch("../data/growth-training.json").then(r=>{if(!r.ok)throw Error("growth training");return r.json()}),
 fetch("../data/growth-priority.json").then(r=>{if(!r.ok)throw Error("growth priority");return r.json()}),
 fetch("../data/priority.json").then(r=>r.json()),
 fetch("../data/rank-priority.json").then(r=>r.json()),
 fetch("../data/pokedex.json").then(r=>r.json())
 ]).then(([plan,training,priority,p,r,dex])=>{
 (dex.list||[]).forEach(x=>dexById.set(x.id,x));
 renderStages(plan);
 renderTrainingTargets(training);
 renderPriority(priority);
 $("#growth").innerHTML=p.growthTable.map((x,i)=>'<article class="rank-card"><span class="muted">우선순위 '+(i+1)+'</span><b>'+ko(x.item)+'</b><h3>'+ko(x.statMult)+'</h3><p class="muted">'+ko(x.extra)+'</p></article>').join("");
 $("#rank").innerHTML=r.rankTable.map(x=>'<tr><td>R'+x.rank+'</td><td>'+x.totalGems+'</td><td>'+x.statPct+'</td><td>'+x.xpMult+'</td></tr>').join("");
}).catch(err=>{console.error(err);$("#overview").innerHTML='<p class="muted">성장 루트 데이터를 불러오지 못했습니다.</p>';$("#stages").innerHTML='<p class="muted">새로고침 후 다시 시도해 주세요.</p>';});
