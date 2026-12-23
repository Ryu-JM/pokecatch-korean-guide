const $=s=>document.querySelector(s);
let rows=[],dex=[];
const reg={kanto:"관동",johto:"성도",hoenn:"호연",sinnoh:"신오",unova:"하나",kalos:"칼로스"};
function nm(id){return dex.find(p=>p.id===id)?.nameKo||"ID "+id}
function mean(x){return x?.mean??0}
function fmt(x){return Math.round(x||0).toLocaleString("ko-KR")}
function tierLabel(x){return x.tier==="full"?"R5 · 맛 보정 최대":(String(x.tier||"").toUpperCase()||"랭크 정보 없음")}
function esc(x){return String(x??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
function mainMetric(x,s,kind){if(kind==="exp")return mean(x[s].partyXp);if(kind==="gold")return mean(x[s].direct);if(kind==="berry")return mean(x[s].berryExpected);return mean(x[s].souls)}
function metricLabel(kind){return kind==="exp"?"파티 경험치":kind==="gold"?"시간당 골드 수익":kind==="berry"?"시간당 벨루열매":"시간당 영혼 획득"}
function renderBest(list,speed,kind,sort){
 const best=list.slice(0,3);
 $("#bestRoutes").innerHTML=best.length?best.map((x,i)=>{
  const s=x[speed],loc=x.label?.[1]||x.label?.[0]||"";
  const val=kind==="soul"?fmt(mean(s.souls))+"개":kind==="berry"?fmt(mean(s.berryExpected))+"개":kind==="gold"&&sort==="money"?fmt(mean(s.total)):fmt(mainMetric(x,speed,kind));
  const unit=kind==="exp"?"파티 경험치/시간":kind==="gold"?(sort==="money"?"골드 총가치/시간":"직접 획득 골드/시간"):kind==="berry"?"벨루열매 기대/시간":"영혼/시간";
  const goldDetail=kind==="gold"?'<small>직접 획득 '+fmt(mean(s.direct))+' · 판매 가치 포함 '+fmt(mean(s.total))+'</small>':"";
  return `<article class="best-card"><small>${i===0?"현재 조건 1위":"추천 "+(i+1)} · ${reg[x.region]} · Ch.${x.chapter}${x.end!==x.chapter?"–"+x.end:""} · ${tierLabel(x)}</small><b>${esc(loc)} · ${x.daytime==="night"?"밤":"낮"}</b><strong>${val}</strong><small>${unit} · 승률 ${x.winRate==null?"미측정":(x.winRate*100).toFixed(1)+"%"}</small>${goldDetail}<div class="pk-inline">${x.ids.map(id=>window.pkImage(id,nm(id),38)).join("")}</div><small>${x.ids.map(nm).join(", ")}</small></article>`;
 }).join(""):'<div class="muted">선택한 조건에 맞는 경로가 없습니다.</div>';
}
function sortValue(x,s,sort,kind){if(sort==="money")return mean(x[s].total);if(sort==="win")return x[s].winRate||0;return mainMetric(x,s,kind)}
function render(){
 const region=$("#region").value,speed=$("#speed").value,kind=$("#kind").value,sort=$("#sort").value;
 const list=rows.filter(x=>(kind==="berry"?(mean(x[speed].berryExpected)>0):x.kind===kind)&&(!region||x.region===region)).sort((a,b)=>sortValue(b,speed,sort,kind)-sortValue(a,speed,sort,kind));
 const modeNames={fast:"빠른 모드",standard:"표준 모드",offline:"오프라인"};
 $("#speedCompare").innerHTML=["fast","standard","offline"].map(mode=>{
  const candidates=rows.filter(x=>(kind==="berry"?mean(x[mode].berryExpected)>0:x.kind===kind)&&(!region||x.region===region)).sort((a,b)=>sortValue(b,mode,sort,kind)-sortValue(a,mode,sort,kind));
  const best=candidates[0];if(!best)return '<article class="best-card"><small>'+modeNames[mode]+'</small><p>조건에 맞는 경로가 없습니다.</p></article>';
  const value=kind==="soul"?fmt(mean(best[mode].souls))+"개":kind==="berry"?fmt(mean(best[mode].berryExpected))+"개":kind==="gold"&&sort==="money"?fmt(mean(best[mode].total))+"골드":fmt(mainMetric(best,mode,kind));
  const label=kind==="exp"?"파티 경험치/시간":kind==="gold"?(sort==="money"?"골드 총가치/시간":"직접 획득 골드/시간"):kind==="berry"?"벨루열매 기대/시간":"영혼/시간";
  return '<article class="best-card"><small>'+modeNames[mode]+' 1위 · '+reg[best.region]+' Ch.'+best.chapter+(best.end!==best.chapter?"–"+best.end:"")+' · '+tierLabel(best)+'</small><b>'+esc(best.label?.[1]||best.label?.[0]||"")+'</b><strong>'+value+'</strong><small>'+label+' · 승률 '+(best.winRate==null?"미측정":(best.winRate*100).toFixed(1)+"%")+'</small></article>';
 }).join("");
 $("#mainYieldHead").textContent=metricLabel(kind);$("#moneyHead").textContent=kind==="gold"?"골드 총가치":"골드 수익";
 renderBest(list,speed,kind,sort);
 $("#rows").innerHTML=list.slice(0,80).map(x=>{
  const s=x[speed],day=x.daytime==="night"?"밤":"낮",location=x.label?.[1]||x.label?.[0]||"";
  const yieldValue=kind==="soul"?fmt(mean(s.souls))+"개 (기대 "+fmt(mean(s.soulExpected))+"개)":kind==="berry"?fmt(mean(s.berry))+"개 (기대 "+fmt(mean(s.berryExpected))+"개)":fmt(mainMetric(x,speed,kind));
  const gold=kind==="gold"?fmt(mean(s.total)):fmt(mean(s.direct)),win=s.winRate==null?"-":(s.winRate*100).toFixed(1)+"%";
  return '<tr><td>'+reg[x.region]+' Ch.'+x.chapter+(x.end!==x.chapter?"–"+x.end:"")+'<div class="muted">'+location+' · '+day+' · '+tierLabel(x)+'</div></td>'+
   '<td><div class="pk-inline">'+x.ids.map(id=>window.pkImage(id,nm(id),40)).join("")+'</div><div class="muted">'+x.ids.map(nm).join(", ")+'</div></td>'+
   '<td><div class="pk-inline">'+x.trainees.map(id=>window.pkImage(id,nm(id),34)).join("")+'</div><div class="muted">'+(x.trainees.length?x.trainees.map(nm).join(", "):"육성 대상 없음")+'</div></td>'+
   '<td><b>'+yieldValue+'</b></td><td>'+gold+'</td><td>'+win+'</td></tr>';
 }).join("")||'<tr><td colspan="6">선택한 조건에 맞는 데이터가 없습니다.</td></tr>';
 $("#resultCount").textContent=list.length+"개 경로 · 상위 "+Math.min(80,list.length)+"개 표시";
}
Promise.all([fetch("../data/farming-0.6.29.json").then(r=>r.json()),fetch("../data/pokedex.json").then(r=>r.json())])
 .then(([d,p])=>{dex=p.list;rows=d.routes;render()})
 .catch(e=>$("#rows").innerHTML='<tr><td colspan="6">데이터를 불러오지 못했습니다: '+e.message+'</td></tr>');
["#region","#speed","#sort","#kind"].forEach(s=>$(s).addEventListener("change",render));
