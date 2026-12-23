(()=> {
"use strict";
const ROOT=document.querySelector("#box-growth-advisor");
if(!ROOT)return;
const BOX_KEY="pokecatch-korean-box-v1";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=n=>Number(n||0).toLocaleString("ko-KR");
const statNames={atk:"공격",spa:"특수공격",def:"방어",spd:"특수방어",spe:"스피드"};
let boxData=null,dex=new Map(),priority=[],underground=null,candy=null,bloc=null,elite=null,world=null;
const themeNames={flooded:"침수 동굴",volcanic:"화산 동굴",crystal:"수정 동굴",dark:"어둠 동굴",ancient:"고대 동굴",galleries:"갤러리 통로"};
const poolNames={legend:"전설 허용",nonLegend:"전설 제외",sinnohNonLegend:"신오 및 이전 · 전설 제외"};
const typeNames={normal:"노말",fire:"불꽃",water:"물",electric:"전기",grass:"풀",ice:"얼음",fighting:"격투",poison:"독",ground:"땅",flying:"비행",psychic:"에스퍼",bug:"벌레",rock:"바위",ghost:"고스트",dragon:"드래곤",dark:"악",steel:"강철",fairy:"페어리"};
const name=id=>dex.get(Number(id))?.nameKo||dex.get(Number(id))?.name||("도감 #"+id);
const img=id=>window.pkImage?window.pkImage(Number(id),name(id),42):"";
const translatePriority=value=>{
 let t=String(value??"");
 const rules=[
 [/闪光/g,"이로치"],[/满口味/g,"최대 맛 보정"],[/精英前置硬门槛核心/g,"정예 공략 선행 필수 핵심"],[/刚需/g,"필수"],[/场/g,"회"],[/零传说起步/g,"전설 없이 시작하는"],[/宠之一/g,"마리 중 하나"],[/地下大洞窟/g,"지하 대동굴"],[/高效刷宝石主力/g,"보석 파밍 주력"],[/全五区神兽通池/g,"5개 지역 전설 공통 풀"],[/全卡带/g,"모든 카세트"],[/解锁/g,"해금"],[/Rank/g,"R"],[/稳定过/g,"안정적으로 클리어"],[/稳过/g,"안정적으로 클리어"],[/闪/g,"이로치"],[/神兽/g,"전설 포켓몬"],[/通池/g,"공통 후보"],[/主力/g,"주력"],[/起步/g,"초기 구성"],[/口味/g,"맛 보정"],[/宝石/g,"보석"],[/（/g,"("],[/）/g,")"],[/，/g,", "]
 ];
 for(const [re,to] of rules)t=t.replace(re,to);
 return t;
};
const costKo=value=>{
 let t=String(value??"자료 없음");
 const rules=[
 [/全员裸面板/g,"전원 기본 능력치"],[/裸面板/g,"기본 능력치"],[/含传说(\d+)阶/g,"전설 보석 $1단계 포함"],[/(\d+)阶/g,"$1단계"],[/(\d+)颗宝石/g,"$1개 보석"],[/传说阶/g,"전설 단계"],[/无传说阶|0传说阶/g,"전설 보석 없음"],[/\b(\d+)闪/g,"이로치 $1마리"],[/口味\\(共(\d+)颗\\)/g,"맛 보정(총 $1개)"],[/\b(\d+)口味/g,"$1마리 맛 보정"],[/裸R0/g,"기본 R0"],[/1 Mega/g,"메가진화 1마리"],[/Mega/g,"메가진화"],[/闪图/g,"이로치 도감"],[/关都/g,"관동"],[/城都/g,"성도"],[/丰缘/g,"호연"],[/神奥/g,"신오"],[/合众/g,"하나"],[/卡洛斯/g,"칼로스"],[/天然味/g,"기본 맛"],[/无口味/g,"맛 보정 없음"],[/无/g,"없음"],[/口味/g,"맛 보정"],[/颗/g,"개"]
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
 return (pool?.teams||[]).map((t,i)=>({title:"월드 보스 "+(i+1)+"라운드",ids:t.ids,detail:"예상 피해 "+fmt(t.expectedDmg)+" · 팀 전투력 "+fmt(t.sumPower)}));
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
 return '<div class="rm-tile"><div class="row" style="align-items:center;gap:8px">'+img(id)+'<b>'+esc(name(id))+'</b></div><span class="muted">보유 · Lv.'+p.level+' · R'+p.rank+(p.shiny?" · 이로치":"")+'</span>'+(taste?'<span class="muted">현재 맛 보정: '+esc(taste)+'</span>':'<span class="muted">맛 보정 정보 없음</span>')+'<span class="muted">권장 목표: '+esc(goal)+'</span><span class="muted">'+(gap.length?"다음 육성: "+esc(gap.join(" / ")):"주요 육성 조건 충족")+'</span>'+usageLine+(pr?.reasons?.length?'<span class="muted">'+esc(pr.reasons.slice(0,2).map(translatePriority).join(" · "))+'</span>':"")+'</div>';
}
function render(){
 boxData=loadBox();
 if(!boxData){ROOT.innerHTML='<b>내 Box 육성 추천</b><p>Box 데이터가 없습니다. Box 페이지에서 JSON을 가져온 뒤 이 페이지를 새로고침하세요.</p><a href="../tools/box.html">내 Box 가져오기 ↗</a>';return;}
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
 const rankOptions=kind==="underground"?[0,1,2,3,4,5].map(x=>'<option value="'+x+'">R'+x+'</option>').join(""):kind==="candy"?'<option value="r0">R0</option><option value="t20">T20</option><option value="r2">R2</option><option value="r5">R5</option>':kind==="bloc"?'<option value="r0">R0</option><option value="r5">R5</option>':kind==="elite"?'<option value="normal">일반</option><option value="1">정예 I</option><option value="2">정예 II</option><option value="3">정예 III</option><option value="4">정예 IV</option><option value="5">정예 V</option>':'<option value="r0">R0</option><option value="s0">이로치 R0</option><option value="r1">이로치 R1</option><option value="r2">이로치 R2</option><option value="r5">이로치 R5</option>';
 ROOT.innerHTML='<div class="rm-advisor-head"><div><b>내 Box 기반 콘텐츠별 육성 추천</b><p>Box '+boxData.mons.length+'마리 · '+owned.size+'종 보유 · 핵심 성장 후보 '+priority.length+'종 중 '+priorityOwned.length+'종 보유</p></div><div class="row" style="gap:8px"><button type="button" id="box-advisor-refresh">Box 다시 읽기</button><a href="../tools/box.html">Box 수정 ↗</a></div></div><div class="branch-tools"><label>공략 콘텐츠<select id="box-advisor-kind"><option value="underground">지하 통로</option><option value="candy">사탕 공장</option><option value="bloc">포록 보스</option><option value="elite">정예 전설전</option><option value="world">월드 보스</option></select></label><label id="box-advisor-sub-label">구역<select id="box-advisor-sub">'+selectorOptions+'</select></label><label>육성 랭크<select id="box-advisor-rank">'+rankOptions+'</select></label></div><div id="box-advisor-result"></div><div class="rm-note">추천 파티는 공략 데이터에 기록된 기준 파티와 내 Box의 보유 여부를 대조한 결과입니다. 보유하지 않은 포켓몬을 임의로 대체하거나, Box 개체의 기술·맛·개체별 성능까지 재시뮬레이션한 결과는 아닙니다.</div><h3>전체 공통 육성 우선순위 · 보유 포켓몬</h3><div class="rm-grid">'+(priorityOwned.slice(0,8).map(p=>makeCard(p.id,owned,priorityMap)).join("")||'<p class="muted">현재 Box에 공통 성장 우선순위 후보가 없습니다.</p>')+'</div>';
 document.querySelector("#box-advisor-kind").value=kind;
 document.querySelector("#box-advisor-sub").value=sub;
 document.querySelector("#box-advisor-rank").value=rank;
 const kindEl=document.querySelector("#box-advisor-kind"),subEl=document.querySelector("#box-advisor-sub"),rankEl=document.querySelector("#box-advisor-rank");
 document.querySelector("#box-advisor-refresh").addEventListener("click",render);
 const update=()=>{const k=kindEl.value,opts=k==="underground"?(underground?.themes||[]).map(x=>({value:x.key,label:themeNames[x.key]})):k==="candy"?(candy?.types||[]).map(x=>({value:x.type,label:typeNames[x.type]||x.type})):k==="bloc"?(bloc?.bosses||[]).map(x=>({value:String(x.bossId),label:name(x.bossId)})):k==="elite"?(elite?.bosses||[]).map(x=>({value:String(x.foeId),label:name(x.foeId)})):Object.entries(poolNames).map(([value,label])=>({value,label}));subEl.innerHTML=opts.map(x=>'<option value="'+x.value+'">'+esc(x.label)+'</option>').join("");const rk=k==="underground"?[0,1,2,3,4,5].map(x=>({value:String(x),label:"R"+x})):k==="candy"?["r0","t20","r2","r5"].map(x=>({value:x,label:x.toUpperCase()})):k==="bloc"?["r0","r5"].map(x=>({value:x,label:x.toUpperCase()})):k==="elite"?[{value:"normal",label:"일반"},1,2,3,4,5].map(x=>typeof x==="number"?({value:String(x),label:"정예 "+["","I","II","III","IV","V"][x]}):x):["r0","s0","r1","r2","r5"].map(x=>({value:x,label:x.toUpperCase()}));rankEl.innerHTML=rk.map(x=>'<option value="'+x.value+'">'+x.label+'</option>').join("");subEl.value=opts[0]?.value||"";rankEl.value=rk[0]?.value||"";show();};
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
 fetch("../data/world-boss.json").then(r=>{if(!r.ok)throw Error("world "+r.status);return r.json()})
]).then(([p,d,u,c,b,e,w])=>{priority=p.regularPriority||[];dex=new Map((d.list||[]).map(m=>[Number(m.id),m]));underground=u;candy=c;bloc=b;elite=e;world=w;render()}).catch(e=>{ROOT.innerHTML='<b>내 Box 추천 데이터를 불러오지 못했습니다.</b><p>'+esc(e.message)+'</p>';});
})();
