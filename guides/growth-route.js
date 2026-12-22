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
function renderStages(plan){
 $("#overview").innerHTML=[
 ["추천 기간",plan.planWeeks+"주"],["진행 단계",plan.summary.stages+"단계"],["시뮬레이션 행동",plan.summary.actions+"회"],["전설 보스 클리어",plan.summary.eliteLegendaryClears+"회"],["엘리트 리그",plan.summary.eliteLeagueClears+"/25"],["획득 보석",plan.summary.eliteGemsEarned+"개"]
 ].map(([k,v])=>'<div class="metric"><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>').join("");
 $("#stages").innerHTML=plan.stages.map(s=>{
  const m=s.summary;
  const unlocked=m.unlocks||[],r5=m.rank5||[],taste=m.maxTaste||[];
  const milestones=[...unlocked.map(x=>({label:"해금",...x})),...r5.map(x=>({label:"R5",...x})),...taste.map(x=>({label:"맛 최대",...x}))];
  const steps=s.steps.map(x=>{
   let label=stepNames[x.type]||x.type;
   const detail=x.type==="battle_wave"?((x.zoneBattles||0)+" 구역 · "+(x.leagueBattles||0)+" 리그 · 보석 "+(x.gems||0)):x.type==="training_wave"?"투자 "+x.trainingNodes+"회":x.undergroundFloor?"목표 "+x.undergroundFloor+"층":x.blocR5?.length?"블록 보스 R5":"";
   return '<span class="step">'+x.number+". "+label+(detail?" · "+detail:"")+'</span>';
  }).join("");
  return '<article class="stage"><div class="stage-head"><div><h3>'+s.number+". "+esc(s.titleKo)+'</h3><p class="muted">단계 내 전투 '+m.battles+'회 · 훈련 '+m.trainingActions+'회</p></div><span class="week">'+s.weekRange[0]+'주차'+(s.weekRange[1]!==s.weekRange[0]?"–"+s.weekRange[1]+"주차":"")+'</span></div><div class="stage-stats"><span class="pill">구역 '+m.zoneClears+'</span><span class="pill">리그 '+m.leagueClears+'</span><span class="pill">보석 +'+m.gemsEarned+'</span><span class="pill">블록 R5 +'+m.blocR5Gained+'</span>'+(m.ugFloors.length?m.ugFloors.map(x=>'<span class="pill">지하 '+x+'층</span>').join(""):"")+(m.towerFloors.length?m.towerFloors.map(x=>'<span class="pill">타워 '+x+'층</span>').join(""):"")+'</div>'+(milestones.length?'<div class="mons">'+milestones.map(x=>'<div class="mon">'+sprite(x.id,36)+'<span><b>'+esc(x.label)+'</b><br>'+esc(x.name)+'</span></div>').join("")+'</div>':"")+'<details><summary class="muted">세부 진행 '+s.steps.length+'개 단계 펼치기</summary><div class="steps">'+steps+'</div></details></article>';
 }).join("");
 $("#gates").innerHTML=plan.gates.map(g=>'<tr><td><div class="mon">'+sprite(g.formId,44)+'<b>'+esc(g.name)+'</b></div></td><td>'+esc(g.bossKo)+' (#'+g.bossId+')</td><td>엘리트 '+g.tier+'</td><td>'+g.winRate+'% <span class="muted">('+g.wins+'/'+g.trials+')</span></td><td>'+g.readyCount+'/'+g.totalMembers+'</td></tr>').join("");
}
Promise.all([
 fetch("../data/growth-route-plan.json").then(r=>{if(!r.ok)throw Error("growth route plan");return r.json()}),
 fetch("../data/priority.json").then(r=>r.json()),
 fetch("../data/rank-priority.json").then(r=>r.json()),
 fetch("../data/pokedex.json").then(r=>r.json())
]).then(([plan,p,r,dex])=>{
 (dex.list||[]).forEach(x=>dexById.set(x.id,x));
 renderStages(plan);
 $("#growth").innerHTML=p.growthTable.map((x,i)=>'<article class="rank-card"><span class="muted">우선순위 '+(i+1)+'</span><b>'+ko(x.item)+'</b><h3>'+ko(x.statMult)+'</h3><p class="muted">'+ko(x.extra)+'</p></article>').join("");
 $("#rank").innerHTML=r.rankTable.map(x=>'<tr><td>R'+x.rank+'</td><td>'+x.totalGems+'</td><td>'+x.statPct+'</td><td>'+x.xpMult+'</td></tr>').join("");
}).catch(err=>{console.error(err);$("#overview").innerHTML='<p class="muted">성장 루트 데이터를 불러오지 못했습니다.</p>';$("#stages").innerHTML='<p class="muted">새로고침 후 다시 시도해 주세요.</p>';});
