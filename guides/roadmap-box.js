(()=> {
"use strict";
const ROOT=document.querySelector("#box-growth-advisor");
if(!ROOT)return;
const BOX_KEY="pokecatch-korean-box-v1";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const stat=(m)=>"Lv."+m.level+" · R"+m.rank+(m.shiny?" · 이로치":"");
function render(data,dex){
 const raw=localStorage.getItem(BOX_KEY);
 if(!raw){ROOT.innerHTML='<b>내 Box 육성 추천</b><p>아직 이 브라우저에 Box 데이터가 없습니다. Box 페이지에서 JSON을 가져오면 보유 포켓몬을 기준으로 추천합니다.</p><a href="../tools/box.html">내 Box 가져오기 ↗</a>';return;}
 let box;try{box=JSON.parse(raw)}catch{ROOT.innerHTML='<b>내 Box 데이터 확인 필요</b><p>저장된 Box 정보를 읽을 수 없습니다. Box 페이지에서 JSON을 다시 가져와 주세요.</p><a href="../tools/box.html">내 Box 열기 ↗</a>';return;}
 if(box.format!=="pc-box-1"||!Array.isArray(box.mons)){ROOT.innerHTML='<b>내 Box 데이터 형식 확인 필요</b><p>Box 페이지에서 최신 형식으로 다시 가져와 주세요.</p><a href="../tools/box.html">내 Box 열기 ↗</a>';return;}
 const owned=new Map();
 for(const m of box.mons){const p=owned.get(Number(m.id));if(!p||m.rank>p.rank||m.rank===p.rank&&m.level>p.level||m.rank===p.rank&&m.level===p.level&&m.shiny&&!p.shiny)owned.set(Number(m.id),m);}
 const priorities=(data.regularPriority||[]).map(p=>({...p,mon:dex.get(Number(p.id))})).filter(p=>p.mon);
 const have=priorities.filter(p=>owned.has(Number(p.id))).sort((a,b)=>(b.priorityScore||0)-(a.priorityScore||0));
 const missing=priorities.filter(p=>!owned.has(Number(p.id))).sort((a,b)=>(b.priorityScore||0)-(a.priorityScore||0)).slice(0,5);
 const total=owned.size,rankTarget=p=>{const m=String(p.targetBuild||"").match(/Rank\s*(\d+)/i);return m?Number(m[1]):0};
 const card=p=>{const m=owned.get(Number(p.id)),target=rankTarget(p),gap=[];if(m.level<100)gap.push("레벨 "+m.level+" → 100");if(m.rank<target)gap.push("랭크 R"+m.rank+" → R"+target);if(!m.shiny&&/闪光|이로치|闪/i.test(p.targetBuild||""))gap.push("이로치 목표");return '<article class="rm-tile"><b>'+esc(p.mon.nameKo||p.mon.name||p.nameZh||("도감 #"+p.id))+' · #'+p.id+'</b><span class="muted">'+esc(stat(m))+' · 우선순위 점수 '+Number(p.priorityScore||0).toFixed(1)+'</span><span class="muted">'+esc(p.targetBuild||"권장 육성 조건 미기재")+'</span><span class="muted">'+(gap.length?"다음 육성: "+esc(gap.join(" / ")):"현재 기록상 주요 육성 조건 충족")+'</span><span class="muted">'+esc((p.reasons||[]).slice(0,2).join(" · "))+'</span></article>'};
 ROOT.innerHTML='<div class="rm-advisor-head"><div><b>내 Box 육성 추천</b><p>보유 '+total+'종 · 핵심 우선순위 후보 '+priorities.length+'종 중 보유 '+have.length+'종</p></div><a href="../tools/box.html">Box 수정 ↗</a></div><p class="muted">우선순위 점수와 추천 이유는 현재 저장된 성장 분석 데이터 기준입니다. 아래는 보유 여부와 현재 육성 상태를 대조한 목록이며, 전투 시뮬레이션으로 검증한 최적 파티를 뜻하지는 않습니다.</p><h3>보유 중 · 우선 육성 후보</h3><div class="rm-grid">'+(have.slice(0,12).map(card).join("")||'<p class="muted">현재 Box에서 핵심 우선순위 후보를 찾지 못했습니다.</p>')+'</div><h3>미보유 · 확보 고려 후보</h3><div class="rm-grid">'+(missing.map(p=>'<article class="rm-tile"><b>'+esc(p.mon.nameKo||p.mon.name||p.nameZh||("도감 #"+p.id))+' · #'+p.id+'</b><span class="muted">우선순위 점수 '+Number(p.priorityScore||0).toFixed(1)+' · '+esc(p.targetBuild||"")+'</span><span class="muted">'+esc((p.reasons||[]).slice(0,2).join(" · "))+'</span></article>').join("")||'<p class="muted">미보유 핵심 후보가 없습니다.</p>')+'</div>';
}
Promise.all([fetch("../data/priority.json").then(r=>{if(!r.ok)throw Error("priority "+r.status);return r.json()}),fetch("../data-v2/pokedex.json").then(r=>{if(!r.ok)throw Error("dex "+r.status);return r.json()})]).then(([data,p])=>render(data,new Map((p.list||[]).map(m=>[Number(m.id),m])))).catch(e=>{ROOT.innerHTML='<b>내 Box 추천 데이터를 불러오지 못했습니다.</b><p>'+esc(e.message)+'</p>';});
})();