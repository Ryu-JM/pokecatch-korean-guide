const caveNames={flooded:"침수 동굴",volcanic:"화산 동굴",crystal:"수정 동굴",dark:"어둠 동굴",ancient:"고대 동굴",galleries:"갤러리 통로"};
const rankNames=["기초 파티","초기 강화","중급 강화","상급 강화","고급 강화","최종 강화"];
const escL=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
(async()=>{
 const root=document.querySelector("#growth-cave");
 const out=document.querySelector("#growth-ladder-summary");
 if(!root||!out)return;
 try{
  const [sim,dex]=await Promise.all([
   fetch("../data/underground-growth-sim.json").then(r=>{if(!r.ok)throw Error("simulation data unavailable");return r.json()}),
   fetch("../data/pokedex.json").then(r=>r.json())
  ]);
  if(sim.schema!=="pokecatch-underground-growth-v3")throw Error("two-party simulation data is not ready");
  const names=new Map((dex.list||[]).map(p=>[Number(p.id),p.nameKo||p.name||("도감 #"+p.id)]));
  const name=id=>names.get(Number(id))||("도감 #"+id);
  const fmt=n=>Math.round(n).toLocaleString("ko-KR");
  root.innerHTML=sim.themes.map(t=>'<option value="'+escL(t.key)+'">'+(caveNames[t.key]||t.key)+'</option>').join("");
  const render=()=>{
   const theme=sim.themes.find(t=>t.key===root.value)||sim.themes[0];
   out.innerHTML=theme.stages.map(s=>{
    const primaryMedian=s.parties?.[0]?.screening?.median||1;
    const parties=(s.parties||[]).map(p=>{
     const first=p.floors.find(f=>f.fromFloor===1)||p.floors[0];
     const mons=p.teamIds.map(id=>'<span class="mon">'+window.pkImage(Number(id),name(id),48)+'<span>'+escL(name(id))+'</span></span>').join("");
     const detail=p.floors.map(f=>'<tr><td>'+f.fromFloor+'F</td><td><b>'+fmt(f.lowFloor)+'F</b></td><td>'+fmt(f.medianFloor)+'F</td><td>'+fmt(f.highFloor)+'F</td></tr>').join("");
     return '<article class="party-card"><h4>'+(p.slot===1?"1회차 · 최고 도달 파티":"2회차 · 대체 파티")+'</h4><p class="party-meta">후보 '+s.candidatesScreened+'팀 중 '+(p.slot===1?"최고 중앙값":(p.selectionReason==="diverse-alternative"?"중복을 줄인 대체 후보":"차선 후보"))+' · 사전 검증 중앙값 '+fmt(p.screening.median)+'F · 1회차 대비 '+Math.round(p.screening.median/primaryMedian*100)+'% · 중복 '+(p.slot===1?"기준 파티":"중복 "+p.overlapWithPrimary+"마리")</p><div class="mons">'+mons+'</div><p><b>안정 목표 '+fmt(first.lowFloor)+'F</b> · 중앙값 '+fmt(first.medianFloor)+'F</p><p class="party-meta">10~90백분위 '+fmt(first.lowFloor)+'–'+fmt(first.highFloor)+'F · 출발 1F 기준</p><details><summary class="muted">출발 층별 결과와 파티 정보</summary><div class="wrap"><table><thead><tr><th>출발</th><th>10백분위</th><th>중앙값</th><th>90백분위</th></tr></thead><tbody>'+detail+'</tbody></table></div><p class="party-meta">출처: '+escL((p.candidateSources||[]).join(" / "))+' · 사전 검증 '+s.screeningRuns+'회 · 출발 층별 재검증 '+first.samples+'회</p></details></article>';
    }).join("");
    return '<article class="rank-card rank-stage"><div class="rank-stage-head"><h3>R'+s.rank+' · '+rankNames[s.rank]+'</h3><span class="muted">동일 랭크 Lv.100 파티 · 하루 2회 원정용 · 2회차는 다른 포켓몬 조합 우선</span></div><div class="party-grid">'+parties+'</div></article>';
   }).join("");
  };
  root.addEventListener("change",render);
  render();
 }catch(e){console.error(e);out.innerHTML='<p class="muted">2개 파티 시뮬레이션 데이터가 아직 준비되지 않았습니다. 데이터 갱신 후 다시 새로고침해 주세요.</p>';}
})();
