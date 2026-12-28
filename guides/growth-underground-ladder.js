const caveNames={flooded:"침수 동굴",volcanic:"화산 동굴",crystal:"수정 동굴",dark:"어둠 동굴",ancient:"고대 동굴",galleries:"갱도",lush:"수풀 동굴",industrial:"공업 동굴",frozen:"빙결 동굴",ossuary:"유골 동굴",hideout:"아지트",meteor:"운석 동굴"};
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
  const names=new Map((dex.list||[]).map(p=>[Number(p.id),p.nameKo||p.name||("도감 #"+p.id)]));
  const name=id=>names.get(Number(id))||("도감 #"+id);
  const fmt=n=>Math.round(n).toLocaleString("ko-KR");
  root.innerHTML=sim.themes.map(t=>'<option value="'+escL(t.key)+'">'+(caveNames[t.key]||t.key)+'</option>').join("");
  const render=()=>{
   const theme=sim.themes.find(t=>t.key===root.value)||sim.themes[0];
   out.innerHTML=theme.stages.map(s=>{
    const first=s.floors.find(f=>f.fromFloor===1)||s.floors[0];
    const party=s.teamIds.map(id=>'<span class="mon">'+window.pkImage(Number(id),name(id),42)+'<span>'+escL(name(id))+'</span></span>').join("");
    const detail=s.floors.map(f=>'<tr><td>'+f.fromFloor+'F</td><td><b>'+fmt(f.lowFloor)+'F</b></td><td>'+fmt(f.medianFloor)+'F</td><td>'+fmt(f.highFloor)+'F</td></tr>').join("");
    return '<article class="rank-card"><span class="muted">R'+s.rank+' · '+rankNames[s.rank]+'</span><h3 style="margin:5px 0">안정 목표 '+fmt(first.lowFloor)+'층</h3><p class="muted">중앙값 '+fmt(first.medianFloor)+'층 · 10~90% '+fmt(first.lowFloor)+'–'+fmt(first.highFloor)+'층</p><div class="mons">'+party+'</div><details style="margin-top:10px"><summary class="muted">출발 층별 세부 목표</summary><div class="wrap"><table><thead><tr><th>출발</th><th>10백분위</th><th>중앙값</th><th>90백분위</th></tr></thead><tbody>'+detail+'</tbody></table></div></details><p class="muted">후보 '+s.candidatesScreened+'팀 · 사전 '+s.screeningRuns+'회 · 재검증 '+first.samples+'회/출발 층</p></article>';
   }).join("");
  };
  root.addEventListener("change",render);
  render();
 }catch(e){console.error(e);out.innerHTML='<p class="muted">현행 엔진 시뮬레이션을 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.</p>';}
})();
