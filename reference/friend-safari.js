(function(){
const $=s=>document.querySelector(s),url="../data/friend-safari.json";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let data;
function render(){
 const type=$("#type").value,condition=$("#condition").value,q=$("#search").value.trim().toLocaleLowerCase();
 const rows=(data.pools[type]||[]).filter(p=>(condition==="all"||p.conditions.includes(condition))&&(!q||String(p.id).includes(q)||p.nameKo.toLocaleLowerCase().includes(q)||p.nameEn.toLocaleLowerCase().includes(q)));
 $("#meta").textContent=`${data.typeKo[type]} 타입 · ${rows.length}마리 표시 / 전체 ${data.pools[type].length}마리`;
 $("#cards").innerHTML=rows.length?rows.map(p=>`<article class="safari-card">${window.pkImage(p.id,p.nameKo,58)}<div><h3>${esc(p.nameKo)}</h3><p>#${String(p.id).padStart(3,"0")} · ${esc(p.nameEn)} · ${esc(p.regionKo)}</p><div>${p.conditions.length?p.conditions.map(c=>`<span class="safari-tag">${esc(data.conditionKo[c]||c)}</span>`).join(""):'<span class="safari-tag">상시 출현</span>'}</div></div></article>`).join(""):'<p class="safari-meta">조건에 맞는 포켓몬이 없습니다.</p>';
}
fetch(url).then(r=>{if(!r.ok)throw Error("친구 사파리 데이터를 불러오지 못했습니다.");return r.json()}).then(d=>{
 data=d;$("#type").innerHTML=d.cycle.map(t=>`<option value="${t}">${d.typeKo[t]} 타입 (${d.pools[t].length})</option>`).join("");
 $("#type").addEventListener("change",render);$("#condition").addEventListener("change",render);$("#search").addEventListener("input",render);render();
}).catch(e=>{$("#meta").textContent=e.message});
})();