const $=s=>document.querySelector(s);
let data=[],extras=null,dex=[];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
Promise.all([
 fetch("../data/legendaries.json").then(r=>{if(!r.ok)throw Error();return r.json()}),
 fetch("../data/legendary-extras.json").then(r=>{if(!r.ok)throw Error();return r.json()}),
 fetch("../data/pokedex.json").then(r=>{if(!r.ok)throw Error();return r.json()})
]).then(([a,b,c])=>{data=a;extras=b;dex=c.list;render();renderExtras();})
.catch(()=>{$("#count").textContent="전설 포켓몬 데이터를 불러오지 못했습니다.";});
function name(id){return dex.find(p=>p.id===id)?.nameKo||"ID "+id;}
function render(){
 const q=$("#q").value.trim().toLowerCase(),r=$("#region").value;
 const a=data.filter(x=>(!r||x.region===r)&&(!q||[x.nameKo,x.nameEn,x.location,x.region,x.weather,x.unlock,x.unlockEn,x.num].join(" ").toLowerCase().includes(q)));
 $("#count").textContent=a.length+" / "+data.length+"개 전설의 구역";
 $("#rows").innerHTML=a.map(x=>'<tr><td>'+esc(x.region)+'</td><td>'+window.pkImage(x.num,x.nameKo,58)+'<b>'+esc(x.nameKo)+'</b><small>'+esc(x.nameEn)+' · #'+x.num+'</small></td><td>'+esc(x.locationKo||x.location)+'</td><td>'+esc(x.weather)+'<small>'+esc(x.weatherEn)+'</small></td><td>'+esc(x.unlock)+'<details><summary>원문 조건</summary><small>'+esc(x.unlockEn)+'</small></details></td></tr>').join("")||'<tr><td colspan="5">검색 결과가 없습니다.</td></tr>';
}
function renderExtras(){
 $("#roaming-rows").innerHTML=extras.roaming.map(x=>'<tr><td>'+esc(x.region)+'</td><td>'+x.ids.map(id=>window.pkImage(id,name(id),48)+'<b>'+esc(name(id))+'</b>').join(" / ")+'</td><td>'+esc(x.weather)+'</td><td>'+esc(x.unlockKo)+'</td></tr>').join("");
 $("#event-rows").innerHTML=extras.events.map(x=>'<tr><td>'+window.pkImage(x.id,x.nameKo,52)+'<b>'+esc(x.nameKo)+'</b><small>#'+x.id+'</small></td><td>'+esc(x.powerMult)+'×</td><td>'+esc(x.locationKo)+'</td><td>'+esc(x.weaknessKo)+'</td><td>'+esc(x.weather)+'</td></tr>').join("");
 $("#mega-rows").innerHTML=extras.mega.map(x=>'<article class="raid-card"><div class="raid-card-head">'+window.pkImage(x.id,x.nameKo,64)+'<div><b>'+esc(x.nameKo)+'</b><small>폼 ID #'+x.id+' · '+esc(x.location)+'</small></div></div><p>'+esc(x.conditionKo)+'</p><details><summary>원문 조건 보기</summary><p>'+esc(x.conditionEn)+'</p></details></article>').join("");
 $("#puzzle-rows").innerHTML=extras.puzzles.map(x=>'<tr><td>'+window.pkImage(x.id,x.nameKo,52)+'<b>'+esc(x.nameKo)+'</b><small>#'+x.id+'</small></td><td>'+esc(x.region)+'</td><td>'+esc(x.locationKo||x.location)+'</td><td>'+esc(x.solutionKo)+'<small>'+esc(x.solutionEn)+'</small></td></tr>').join("");
}
$("#q").addEventListener("input",render);$("#region").addEventListener("change",render);
