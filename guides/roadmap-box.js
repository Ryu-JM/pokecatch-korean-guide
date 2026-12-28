(()=> {
"use strict";
const ROOT=document.querySelector("#box-growth-advisor");
if(!ROOT)return;
const BOX_KEY="pokecatch-korean-box-v1";
const RESOURCE_KEY="pokecatch-korean-resources-v1";
const RESOURCE_FIELDS=[["gold","골드"],["bp","BP"],["expM","경험치(백만 단위)"],["rareCandy","희귀 사탕"],["shard0","흔한 주얼 조각"],["shard1","조금 드문 주얼 조각"],["shard2","드문 주얼 조각"],["shard3","전설의 주얼 조각"]];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=n=>Number(n||0).toLocaleString("ko-KR");
const statNames={atk:"공격",spa:"특수공격",def:"방어",spd:"특수방어",spe:"스피드"};
let boxData=null,dex=new Map(),priority=[],underground=null,candy=null,bloc=null,elite=null,world=null,rankItems=new Map(),rankRules=null;
const themeNames={flooded:"침수 동굴",volcanic:"화산 동굴",crystal:"수정 동굴",dark:"어둠 동굴",ancient:"고대 동굴",galleries:"갱도",lush:"수풀 동굴",industrial:"공업 동굴",frozen:"빙결 동굴",ossuary:"유골 동굴",hideout:"아지트",meteor:"운석 동굴"};
const poolNames={legend:"전설 허용",nonLegend:"전설 제외",sinnohNonLegend:"신오 및 이전 · 전설 제외"};
const typeNames={normal:"노말",fire:"불꽃",water:"물",electric:"전기",grass:"풀",ice:"얼음",fighting:"격투",poison:"독",ground:"땅",flying:"비행",psychic:"에스퍼",bug:"벌레",rock:"바위",ghost:"고스트",dragon:"드래곤",dark:"악",steel:"강철",fairy:"페어리"};
const name=id=>dex.get(Number(id))?.nameKo||dex.get(Number(id))?.name||("도감 #"+id);
const img=id=>window.pkImage?window.pkImage(Number(id),name(id),42):"";
const translatePriority=value=>{
 let t=String(value??"");
 const rules=[
 [/闪光/g,"이로치"],[/满口味/g,"최대 맛 취향"],[/精英前置硬门槛核心/g,"엘리트 공략 선행 필수 핵심"],[/全神兽路线出场/g,"전체 전설 공략 경로 출전"],[/培育屋/g,"키우미집"],[/路线出场/g,"경로 출전"],[/刚需/g,"필수"],[/场/g,"회"],[/次/g,"회"],[/项/g,"항목"],[/零传说起步/g,"전설 없이 시작하는"],[/宠之一/g,"마리 중 하나"],[/地下大洞窟/g,"지하 대동굴"],[/高效刷宝石主力/g,"주얼 파밍 주력"],[/全五区神兽通池/g,"5개 지역 전설 공통 풀"],[/全卡带/g,"모든 카세트"],[/解锁/g,"해금"],[/Rank/g,"R"],[/稳定过/g,"안정적으로 클리어"],[/稳过/g,"안정적으로 클리어"],[/精英/g,"엘리트"],[/刷/g,"파밍"],[/闪/g,"이로치"],[/神兽/g,"전설 포켓몬"],[/通池/g,"공통 후보"],[/主力/g,"주력"],[/起步/g,"초기 구성"],[/口味/g,"맛 취향"],[/宝石/g,"주얼"],[/全/g,"전체"],[/（/g,"("],[/）/g,")"],[/，/g,", "]
 ];
 for(const [re,to] of rules)t=t.replace(re,to);
 return t;
};
const costKo=value=>{
 let t=String(value??"자료 없음");
 const rules=[
 [/全员裸面板/g,"전원 기본 능력치"],[/裸面板/g,"기본 능력치"],[/含传说(\d+)阶/g,"전설의 주얼 $1단계 포함"],[/(\d+)阶/g,"$1단계"],[/(\d+)颗宝石/g,"$1개 주얼"],[/传说阶/g,"전설 단계"],[/无传说阶|0传说阶/g,"전설의 주얼 없음"],[/\b(\d+)闪/g,"이로치 $1마리"],[/口味\(共(\d+)颗\)/g,"맛 취향(총 $1개)"],[/共/g,"총"],[/闪图/g,"이로치 도감"],[/闪/g,"이로치"],[/阶/g,"단계"],[/\b(\d+)口味/g,"$1마리 맛 취향"],[/裸R0/g,"기본 R0"],[/1 Mega/g,"메가진화 1마리"],[/Mega/g,"메가진화"],[/闪图/g,"이로치 도감"],[/宝石/g,"주얼"],[/关都/g,"관동"],[/城都/g,"성도"],[/丰缘/g,"호연"],[/神奥/g,"신오"],[/合众/g,"하나"],[/卡洛斯/g,"칼로스"],[/天然味/g,"기본 맛"],[/无口味/g,"맛 취향 없음"],[/无/g,"없음"],[/口味/g,"맛 취향"],[/颗/g,"개"]
 ];
 for(const [re,to] of rules)t=t.replace(re,to);
 return t;
};
const bestOwned=()=>{const out=new Map();for(const m of boxData?.mons||[]){const id=Number(m.id),old=out.get(id);if(!old||m.rank>old.rank||m.rank===old.rank&&m.level>old.level||m.rank===old.rank&&m.level===old.level&&m.shiny&&!old.shiny)out.set(id,m)}return out};
const buildPriority=()=>new Map(priority.map(p=>[Number(p.id),p]));
function loadBox(){
 const raw=localStorage.getItem(BOX_KEY);
 if(!raw)return null;
 try{const d=JSON.parse(raw);return d?.format==="pc-box-1"&&Array.isArray(d.mons)?d:null}catch{return null}
}
function targets(kind,sub,rank){
 if(kind==="underground"){
  const theme=underground?.themes?.find(x=>x.key===sub),stage=theme?.stages?.find(x=>x.rank===Number(rank));
  return (stage?.parties||[]).map(p=>({title:"추천 파티 "+p.slot,ids:p.teamIds,detail:"시뮬레이션 중앙값 "+p.screening?.median+"층 · 100회 후보 선별",floors:p.floors}));
 }
 if(kind==="candy"){
  const row=candy?.types?.find(x=>x.type===sub),team=row?.nonLegendTeam;
  const tier=team?.byTier?.[rank]||team;
  return tier?.ids?.length?[{title:"비전설 타입 대응 파티",ids:tier.ids,detail:(typeNames[sub]||sub)+" 타입 상대 · "+({r0:"기본 R0",t20:"단일 맛 +20% R0",r2:"이로치 · 단일 맛 R2",r5:"이로치 · 단일 맛 R5"}[rank]||rank)}]:[];
 }
 if(kind==="bloc"){
  const boss=bloc?.bosses?.find(x=>String(x.bossId)===String(sub)),plan=boss?.plans?.[rank];
  return plan?.ids?.length?[{title:name(boss.bossId)+" 대응 파티",ids:plan.ids,detail:"포록 보스 · "+rank.toUpperCase()}]:[];
 }
 if(kind==="elite"){
  const boss=elite?.bosses?.find(x=>Number(x.foeId)===Number(sub)),block=rank==="normal"?boss?.normal:boss?.elites?.[rank];
  return (block?.top5||[]).map((t,i)=>({title:"추천 파티 "+(i+1)+"위",ids:t.ids,detail:"승률 "+t.winRate+"% · 평균 "+Number(t.avgTurns||0).toFixed(1)+"턴 · "+costKo(t.costSummary||block.minCostSummary||"")}));
 }
 const pool=world?.shield?.pools?.[sub]?.[rank];
 return (pool?.teams||[]).map((t,i)=>({title:"월드보스 "+(i+1)+"라운드",ids:t.ids,detail:"예상 피해 "+fmt(t.expectedDmg)+" · 팀 전투력 "+fmt(t.sumPower)}));
}
function legendaryChallengeRecommendations(owned){
 const tiers=[["normal","일반",0],["1","엘리트 I",1],["2","엘리트 II",2],["3","엘리트 III",3],["4","엘리트 IV",4],["5","엘리트 V",5]],rows=[];
 for(const boss of elite?.bosses||[]){
  for(const [key,label,difficulty] of tiers){
   const block=key==="normal"?boss.normal:boss.elites?.[key];
   for(const team of block?.top5||[]){
    const ids=(team.ids||[]).map(Number);
    if(ids.length!==6)continue;
    const members=ids.map(id=>owned.get(id)||null),have=members.filter(Boolean),missing=ids.filter((id,i)=>!members[i]);
    const levels=have.map(m=>Number(m.level)||0),ranks=have.map(m=>Number(m.rank)||0);
    const ready=levels.filter(level=>level>=90).length,under70=levels.filter(level=>level<70).length;
    const avgLevel=levels.length?levels.reduce((a,b)=>a+b,0)/levels.length:0,minLevel=levels.length?Math.min(...levels):0;
    const avgRank=ranks.length?ranks.reduce((a,b)=>a+b,0)/ranks.length:0,coverage=have.length/6;
    const score=coverage*48+ready*6+avgLevel*.22+avgRank*2+Number(team.winRate||0)*.015-difficulty*1.1-under70*2;
    const status=missing.length?"추가 확보 필요":minLevel>=90?"즉시 도전 후보":minLevel>=70?"육성 후 도전":"집중 육성 필요";
    rows.push({boss,key,label,difficulty,team,ids,have,missing,coverage,score,block,levels,ready,under70,avgLevel,minLevel,avgRank,status});
   }
  }
 }
 rows.sort((a,b)=>b.score-a.score||b.ready-a.ready||b.avgLevel-a.avgLevel||b.have.length-a.have.length||a.difficulty-b.difficulty||Number(b.team.winRate||0)-Number(a.team.winRate||0)||Number(a.team.avgTurns||99)-Number(b.team.avgTurns||99));
 const bestByBoss=new Map();
 for(const row of rows)if(!bestByBoss.has(row.boss.foeId))bestByBoss.set(row.boss.foeId,row);
 const ranked=[...bestByBoss.values()].sort((a,b)=>b.score-a.score||b.ready-a.ready||b.avgLevel-a.avgLevel).slice(0,8);
 const statusText=row=>row.status==="즉시 도전 후보"?"현재 Box 레벨 기준 즉시 도전 후보":row.status==="육성 후 도전"?"최저 레벨 멤버를 Lv.90 이상으로 육성 권장":row.status==="집중 육성 필요"?"저레벨 멤버가 있어 집중 육성 필요":"미보유 멤버 확보 필요";
 return ranked.map(row=>{
  const region=({kanto:"관동",johto:"성도",hoenn:"호연",sinnoh:"신오",unova:"하나",kalos:"칼로스"})[row.boss.region]||row.boss.region;
  return '<article class="rm-tile"><div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><b>'+esc(name(row.boss.foeId))+' · '+esc(row.label)+'</b><span class="muted">'+esc(region)+' · #'+row.boss.foeId+'</span></div><p><b>'+row.have.length+'/6마리 보유</b> · Lv.90 이상 '+row.ready+'/6 · 평균 Lv.'+row.avgLevel.toFixed(1)+' · 최저 Lv.'+(row.minLevel||0)+'</p><p><b>'+esc(row.status)+'</b> · '+esc(statusText(row))+'</p><div class="pokemon-list">'+row.ids.map(id=>{const mon=owned.get(id);return '<span class="pokemon-pill">'+img(id)+'<span>'+esc(name(id))+(mon?' · Lv.'+mon.level+' R'+mon.rank:' · 미보유')+'</span></span>'}).join("")+'</div><p class="muted">원본 추천 승률 '+Number(row.team.winRate||0)+'% · 평균 '+Number(row.team.avgTurns||0).toFixed(1)+'턴 · 평균 기절 '+Number(row.team.avgKo||0).toFixed(2)+' · '+esc(costKo(row.team.costSummary||row.block.minCostSummary||""))+'</p><p class="muted">'+(row.missing.length?"추가 확보 필요: "+row.missing.map(name).join(" · "):"Box 내 6마리 확보")+'</p><button type="button" class="copy-team" data-open-elite="'+row.boss.foeId+'" data-tier="'+row.key+'">이 보스로 상세 추천 보기</button></article>';
 }).join("")||'<p class="muted">전설 도전 추천 데이터를 찾지 못했습니다.</p>';
}
function makeCard(id,owned,priorityMap,usageCount=0){
 const p=owned.get(Number(id)),pr=priorityMap.get(Number(id)),gap=[];
 const usageLine=usageCount?'<span class="muted">선택한 조건의 추천 파티 등장: '+usageCount+'회</span>':"";
 if(!p)return '<div class="rm-tile"><div class="row" style="align-items:center;gap:8px">'+img(id)+'<b>'+esc(name(id))+'</b></div><span class="muted">미보유 · 확보 필요</span>'+usageLine+'</div>';
 if(p.level<100)gap.push("Lv."+p.level+" → 100");
 const rankGoal=Number(String(pr?.targetBuild||"").match(/Rank\s*(\d+)/i)?.[1]||0);
 if(rankGoal&&p.rank<rankGoal)gap.push("R"+p.rank+" → R"+rankGoal);
 if(!p.shiny&&/闪光|이로치|闪/i.test(pr?.targetBuild||""))gap.push("이로치 목표");
 const goal=translatePriority(pr?.targetBuild||"콘텐츠 추천 파티 포함");
 const taste=[...Object.entries(p.up||{}).map(([k,v])=>(statNames[k]||k)+" +"+Math.round(Number(v)*100)+"%"),...(p.h?[(statNames[p.h]||p.h)+" 하락"]:[])].join(" · ");
 return '<div class="rm-tile"><div class="row" style="align-items:center;gap:8px">'+img(id)+'<b>'+esc(name(id))+'</b></div><span class="muted">보유 · Lv.'+p.level+' · R'+p.rank+(p.shiny?" · 이로치":"")+'</span>'+(taste?'<span class="muted">현재 맛 취향: '+esc(taste)+'</span>':'<span class="muted">맛 취향 정보 없음</span>')+'<span class="muted">권장 목표: '+esc(goal)+'</span><span class="muted">'+(gap.length?"다음 육성: "+esc(gap.join(" / ")):"주요 육성 조건 충족")+'</span>'+usageLine+(pr?.reasons?.length?'<span class="muted">'+esc(pr.reasons.slice(0,2).map(translatePriority).join(" · "))+'</span>':"")+'</div>';
}
function loadResources(){
 try{const x=JSON.parse(localStorage.getItem(RESOURCE_KEY)||"{}");return Object.fromEntries(RESOURCE_FIELDS.map(([k])=>[k,Math.max(0,Number(x[k])||0)]))}catch{return Object.fromEntries(RESOURCE_FIELDS.map(([k])=>[k,0]))}
}
function renderResources(owned){
 const state=loadResources(),names=["흔함","조금 드묾","드묾","전설"];
 const candidates=[...owned.entries()].map(([id,mon])=>{
  const item=rankItems.get(Number(id));if(!item||mon.rank>=5)return null;
  const tier=Number(item.gemTier);if(!Number.isInteger(tier)||tier<0||tier>3)return null;
  const cost=Number(item.shardPrice||rankRules?.mechanics?.gemPrices?.[tier]||0)*(mon.rank+1);
  return {id,mon,item,tier,cost,score:Number(item.combo||item.end||0)};
 }).filter(x=>x&&x.cost>0)
  .sort((a,b)=>b.score-a.score||a.tier-b.tier||a.cost-b.cost||a.id-b.id);
 // Allocate each shard balance only once. Independent cards must not all claim the same
 // balance can fund them; recommendations are a sequential, affordable upgrade plan.
 const remaining={...state},upgrades=[],deferred=[];
 for(const candidate of candidates){
  if(remaining["shard"+candidate.tier]>=candidate.cost){
   remaining["shard"+candidate.tier]-=candidate.cost;
   upgrades.push({...candidate,remaining:remaining["shard"+candidate.tier]});
  }else deferred.push({...candidate,shortage:candidate.cost-remaining["shard"+candidate.tier]});
 }
 for(const candidate of deferred)candidate.shortage=Math.max(0,candidate.cost-remaining["shard"+candidate.tier]);
 const totalByTier=[0,1,2,3].map(t=>({tier:t,count:candidates.filter(x=>x.tier===t).length}));
 const panel=document.querySelector("#box-resource-advisor");if(!panel)return;
 panel.innerHTML='<div class="rm-advisor-head"><div><b>내 재화 현황 · 즉시 가능한 스펙업</b><p>잔액은 직접 입력해 이 브라우저에 저장합니다. Box와 별도로 관리됩니다.</p></div><button type="button" id="resource-clear">재화 입력 초기화</button></div><div class="branch-tools">'+RESOURCE_FIELDS.map(([key,label])=>'<label>'+label+'<input inputmode="numeric" min="0" step="1" data-resource="'+key+'" value="'+state[key]+'" style="width:150px;padding:9px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--text)"></label>').join("")+'</div><p class="muted">랭크업 비용은 다음 단계에 필요한 해당 등급 주얼 조각 '+names.map((n,i)=>n+" "+(rankRules?.mechanics?.gemPrices?.[i]??0)).join(" · ")+'개에 현재 랭크 단계 수를 곱해 계산합니다. 추천 우선순위가 높은 대상부터 잔액을 차감해, 같은 재화를 여러 포켓몬에 중복 배정하지 않습니다. 골드·BP·경험치·희귀 사탕은 잔액만 기록하며 검증된 투자 비용표가 연결되기 전까지 가능 여부에는 사용하지 않습니다.</p><div class="rm-advisor-head"><b>예산 내 실행 가능한 랭크업 '+upgrades.length+'건</b><span class="muted">추천 후보 '+candidates.length+'마리</span></div><div class="rm-grid">'+(upgrades.slice(0,8).map(x=>'<div class="rm-tile"><div class="row" style="align-items:center;gap:8px">'+img(x.id)+'<b>'+esc(name(x.id))+'</b></div><p class="muted">R'+x.mon.rank+' → R'+(x.mon.rank+1)+' · '+names[x.tier]+' 주얼 조각 '+fmt(x.cost)+'개</p><b>종합 우선순위 '+x.score.toFixed(1)+'</b><p class="muted">배정 후 남은 '+names[x.tier]+' 조각 '+fmt(x.remaining)+'개</p></div>').join("")||'<p class="muted">현재 입력한 재화로 실행 가능한 랭크업이 없습니다.</p>')+'</div><div class="rm-advisor-head" style="margin-top:14px"><b>재화 부족으로 대기 중인 다음 후보</b></div><div class="rm-grid">'+(deferred.slice(0,4).map(x=>'<div class="rm-tile"><div class="row" style="align-items:center;gap:8px">'+img(x.id)+'<b>'+esc(name(x.id))+'</b></div><p class="muted">R'+x.mon.rank+' → R'+(x.mon.rank+1)+' · '+names[x.tier]+' 조각 '+fmt(x.cost)+'개 필요</p><p class="muted">현재 배정 가능 잔액보다 '+fmt(x.shortage)+'개 부족</p></div>').join("")||'<p class="muted">대기 중인 랭크업 후보가 없습니다.</p>')+'</div><p class="muted">랭크업 대상 후보 '+totalByTier.reduce((a,x)=>a+x.count,0)+'마리 · 배정 후 잔여 재화: '+[0,1,2,3].map(t=>names[t]+" "+fmt(remaining["shard"+t])).join(" · ")+'개. 재화 입력은 게임 서버로 전송되지 않습니다.</p>';
 panel.querySelectorAll("[data-resource]").forEach(input=>input.addEventListener("change",()=>{
  const next=loadResources();next[input.dataset.resource]=Math.max(0,Math.floor(Number(input.value)||0));localStorage.setItem(RESOURCE_KEY,JSON.stringify(next));renderResources(owned);
 }));
 panel.querySelector("#resource-clear").addEventListener("click",()=>{localStorage.removeItem(RESOURCE_KEY);renderResources(owned)});
}
function render(){
 boxData=loadBox();
 if(!boxData){ROOT.innerHTML='<b>내 재화 현황</b><p>Box가 없어도 재화 잔액은 기록할 수 있습니다. 포켓몬별 스펙업 추천을 받으려면 Box를 가져오세요.</p><section id="box-resource-advisor" class="rm-tile" style="margin:14px 0"></section><a href="../tools/box.html">내 Box 가져오기 ↗</a>';renderResources(new Map());return;}
 const owned=bestOwned(),priorityMap=buildPriority();
 const kind=document.querySelector("#box-advisor-kind")?.value||"underground";
 const sub=document.querySelector("#box-advisor-sub")?.value||underground?.themes?.[0]?.key||"flooded";
 const rank=document.querySelector("#box-advisor-rank")?.value||"0";
 const groups=targets(kind,sub,rank);
 const allIds=[...new Set(groups.flatMap(g=>g.ids||[]))];
 const ownedIds=allIds.filter(id=>owned.has(Number(id)));
 const missingIds=allIds.filter(id=>!owned.has(Number(id)));
 const priorityOwned=[...owned.keys()].map(id=>priorityMap.get(id)).filter(Boolean).sort((a,b)=>(b.priorityScore||0)-(a.priorityScore||0));
 const selectorOptions=kind==="underground"?(underground?.themes||[]).map(x=>'<option value="'+x.key+'">'+themeNames[x.key]+'</option>').join(""):kind==="candy"?(candy?.types||[]).map(x=>'<option value="'+x.type+'">'+(typeNames[x.type]||x.type)+'</option>').join(""):kind==="bloc"?(bloc?.bosses||[]).map(x=>'<option value="'+x.bossId+'">'+esc(name(x.bossId))+'</option>').join(""):kind==="elite"?(elite?.bosses||[]).map(x=>'<option value="'+x.foeId+'">'+esc(name(x.foeId))+'</option>').join(""):Object.entries(poolNames).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join("");
 const rankOptions=kind==="underground"?[0,1,2,3,4,5].map(x=>'<option value="'+x+'">R'+x+'</option>').join(""):kind==="candy"?'<option value="r0">R0</option><option value="t20">T20</option><option value="r2">R2</option><option value="r5">R5</option>':kind==="bloc"?'<option value="r0">R0</option><option value="r5">R5</option>':kind==="elite"?'<option value="normal">일반</option><option value="1">엘리트 I</option><option value="2">엘리트 II</option><option value="3">엘리트 III</option><option value="4">엘리트 IV</option><option value="5">엘리트 V</option>':'<option value="r0">R0</option><option value="s0">이로치 R0</option><option value="r1">이로치 R1</option><option value="r2">이로치 R2</option><option value="r5">이로치 R5</option>';
 ROOT.innerHTML='<div class="rm-advisor-head"><div><b>내 Box 기반 콘텐츠별 육성 추천</b><p>Box '+boxData.mons.length+'마리 · '+owned.size+'종 보유 · 핵심 성장 후보 '+priority.length+'종 중 '+priorityOwned.length+'종 보유</p></div><div class="row" style="gap:8px"><button type="button" id="box-advisor-refresh">Box 다시 읽기</button><a href="../tools/box.html">Box 수정 ↗</a></div></div><section id="box-resource-advisor" class="rm-tile" style="margin:14px 0"></section><section class="rm-tile" style="margin:14px 0"><div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><div><b>내 Box 기반 전설 도전 추천</b><p class="muted">일반·엘리트 I–V 추천 파티와 현재 보유 Box를 대조해, 지금 도전하기 좋은 보스를 자동으로 정렬합니다. 각 보스에서 보유 비율이 가장 높은 추천 파티를 표시합니다.</p></div><span class="muted">보유 개체 기준</span></div><div class="rm-grid">'+legendaryChallengeRecommendations(owned)+'</div></section><div class="branch-tools"><label>공략 콘텐츠<select id="box-advisor-kind"><option value="underground">지하통로</option><option value="candy">사탕 공장</option><option value="bloc">포록 보스</option><option value="elite">엘리트 전설전</option><option value="world">월드보스</option></select></label><label id="box-advisor-sub-label">구역<select id="box-advisor-sub">'+selectorOptions+'</select></label><label>육성 랭크<select id="box-advisor-rank">'+rankOptions+'</select></label></div><div id="box-advisor-result"></div><div class="rm-note">추천 파티는 공략 데이터에 기록된 기준 파티와 내 Box의 보유 여부를 대조한 결과입니다. 보유하지 않은 포켓몬을 임의로 대체하거나, Box 개체의 기술·맛·개체별 성능까지 재시뮬레이션한 결과는 아닙니다.</div><h3>전체 공통 육성 우선순위 · 보유 포켓몬</h3><div class="rm-grid">'+(priorityOwned.slice(0,8).map(p=>makeCard(p.id,owned,priorityMap)).join("")||'<p class="muted">현재 Box에 공통 성장 우선순위 후보가 없습니다.</p>')+'</div>';
 document.querySelector("#box-advisor-kind").value=kind;
 document.querySelector("#box-advisor-sub").value=sub;
 document.querySelector("#box-advisor-rank").value=rank;
 const kindEl=document.querySelector("#box-advisor-kind"),subEl=document.querySelector("#box-advisor-sub"),rankEl=document.querySelector("#box-advisor-rank");
 document.querySelector("#box-advisor-refresh").addEventListener("click",render);
 ROOT.querySelectorAll("[data-open-elite]").forEach(button=>button.addEventListener("click",()=>{
  kindEl.value="elite";kindEl.dispatchEvent(new Event("change"));
  subEl.value=button.dataset.openElite;rankEl.value=button.dataset.tier;
  subEl.dispatchEvent(new Event("change"));rankEl.dispatchEvent(new Event("change"));
 }));
 renderResources(owned);
 const update=()=>{const k=kindEl.value,opts=k==="underground"?(underground?.themes||[]).map(x=>({value:x.key,label:themeNames[x.key]})):k==="candy"?(candy?.types||[]).map(x=>({value:x.type,label:typeNames[x.type]||x.type})):k==="bloc"?(bloc?.bosses||[]).map(x=>({value:String(x.bossId),label:name(x.bossId)})):k==="elite"?(elite?.bosses||[]).map(x=>({value:String(x.foeId),label:name(x.foeId)})):Object.entries(poolNames).map(([value,label])=>({value,label}));subEl.innerHTML=opts.map(x=>'<option value="'+x.value+'">'+esc(x.label)+'</option>').join("");const rk=k==="underground"?[0,1,2,3,4,5].map(x=>({value:String(x),label:"R"+x})):k==="candy"?["r0","t20","r2","r5"].map(x=>({value:x,label:x.toUpperCase()})):k==="bloc"?["r0","r5"].map(x=>({value:x,label:x.toUpperCase()})):k==="elite"?[{value:"normal",label:"일반"},1,2,3,4,5].map(x=>typeof x==="number"?({value:String(x),label:"엘리트 "+["","I","II","III","IV","V"][x]}):x):["r0","s0","r1","r2","r5"].map(x=>({value:x,label:x.toUpperCase()}));rankEl.innerHTML=rk.map(x=>'<option value="'+x.value+'">'+x.label+'</option>').join("");subEl.value=opts[0]?.value||"";rankEl.value=rk[0]?.value||"";show();};
 const show=()=>{const list=targets(kindEl.value,subEl.value,rankEl.value);const ids=[...new Set(list.flatMap(x=>x.ids||[]))],usage=new Map();list.forEach(g=>(g.ids||[]).forEach(id=>usage.set(Number(id),(usage.get(Number(id))||0)+1)));const byUse=(a,b)=>(usage.get(Number(b))||0)-(usage.get(Number(a))||0)||((priorityMap.get(Number(b))?.priorityScore||0)-(priorityMap.get(Number(a))?.priorityScore||0))||((owned.get(Number(a))?.level??100)-(owned.get(Number(b))?.level??100));const have=ids.filter(id=>owned.has(Number(id))).sort(byUse),miss=ids.filter(id=>!owned.has(Number(id))).sort(byUse);const el=document.querySelector("#box-advisor-result");el.innerHTML=list.map(g=>{const gh=g.ids.filter(id=>owned.has(Number(id)));return '<div class="rm-tile"><b>'+esc(g.title)+'</b><p class="muted">'+esc(g.detail||"")+'</p><p><b>'+gh.length+'/'+g.ids.length+'</b>종 보유 · 기준 파티 충족도 '+Math.round(gh.length/Math.max(1,g.ids.length)*100)+'%</p><div class="pokemon-list">'+g.ids.map(id=>'<span class="pokemon-pill">'+img(id)+'<span>'+esc(name(id))+(owned.has(Number(id))?" · 보유":" · 미보유")+'</span></span>').join("")+'</div></div>'}).join("")+(have.length?'<h3>지금 키울 보유 멤버 · 추천 조합 출현 빈도순</h3><div class="rm-grid">'+have.map(id=>makeCard(id,owned,priorityMap,usage.get(Number(id))||0)).join("")+'</div>':"")+(miss.length?'<h3>기준 파티의 미보유 멤버 · 추천 조합 출현 빈도순</h3><div class="rm-grid">'+miss.map(id=>makeCard(id,owned,priorityMap,usage.get(Number(id))||0)).join("")+'</div>':"")+(ids.length?"":'<p class="muted">이 조건의 추천 파티 데이터가 없습니다.</p>');};
 kindEl.addEventListener("change",update);
 subEl.addEventListener("change",show);
 rankEl.addEventListener("change",show);
 show();
}
Promise.all([
 fetch("../data/priority.json").then(r=>{if(!r.ok)throw Error("priority "+r.status);return r.json()}),
 fetch("../data-v2/pokedex.json").then(r=>{if(!r.ok)throw Error("dex "+r.status);return r.json()}),
 fetch("../data/underground-conquest-parties.json").then(r=>{if(!r.ok)throw Error("underground "+r.status);return r.json()}),
 fetch("../data/candy-factory.json").then(r=>{if(!r.ok)throw Error("candy "+r.status);return r.json()}),
 fetch("../data/bloc-boss.json").then(r=>{if(!r.ok)throw Error("bloc "+r.status);return r.json()}),
 fetch("../data/legend-challenges-v2-lite.json").then(r=>{if(!r.ok)throw Error("elite "+r.status);return r.json()}),
 fetch("../data/world-boss.json").then(r=>{if(!r.ok)throw Error("world "+r.status);return r.json()}),
 fetch("../data/priority-2d.json").then(r=>{if(!r.ok)throw Error("rank "+r.status);return r.json()}),
 fetch("../data/rank-priority.json").then(r=>{if(!r.ok)throw Error("rank rules "+r.status);return r.json()})
]).then(([p,d,u,c,b,e,w,ranks,rr])=>{priority=p.regularPriority||[];dex=new Map((d.list||[]).map(m=>[Number(m.id),m]));underground=u;candy=c;bloc=b;elite=e;world=w;rankItems=new Map((ranks.systems?.rank?.items||[]).map(x=>[Number(x.id),x]));rankRules=rr;render()}).catch(e=>{ROOT.innerHTML='<b>내 Box 추천 데이터를 불러오지 못했습니다.</b><p>'+esc(e.message)+'</p>';});
})();
