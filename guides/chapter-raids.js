(function(){
const $=s=>document.querySelector(s), HOUR=3600000, dataUrl="../data/chapter-raids.json";
let data,days=1;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function weatherRoll(key,slot){let hash=0x811c9dc5;for(const ch of `mraid:${key}|${slot}`){hash=Math.imul(hash^ch.charCodeAt(0),0x01000193)}hash=Math.imul(hash^(hash>>>16),0x85ebca6b);hash=Math.imul(hash^(hash>>>13),0xc2b2ae35);return((hash^(hash>>>16))>>>0)/0x100000000}
function isOpen(key,slot,threshold){let hits=0;while(hits<16&&weatherRoll(key,slot-hits)<threshold)hits++;return hits%2===1}
function localDate(d){return new Intl.DateTimeFormat("ko-KR",{month:"long",day:"numeric",weekday:"long"}).format(d)}
function localTime(d){return new Intl.DateTimeFormat("ko-KR",{hour:"2-digit",minute:"2-digit",hour12:false}).format(d)}
function schedule(now,count){
 const base=new Date(now),days=[];
 for(let i=0;i<count;i++){const start=new Date(base.getFullYear(),base.getMonth(),base.getDate()+i),end=new Date(base.getFullYear(),base.getMonth(),base.getDate()+i+1),events=[];
  for(let slot=Math.ceil(start.getTime()/HOUR);slot*HOUR<end.getTime();slot++){
   const time=new Date(slot*HOUR),raids=data.raids.filter(r=>isOpen(r.key,slot,data.threshold));
   if(raids.length)events.push({time,raids});
  }
  days.push({date:start,events});
 }
 return days;
}
function render(){
 const now=new Date(),result=schedule(now,days),todayStart=new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime();
 const upcoming=result.flatMap(day=>day.events.map(e=>({...e,day:day.date}))).filter(e=>e.time.getTime()>=Math.floor(now.getTime()/HOUR)*HOUR);
 const next=upcoming[0];
 $("#status").textContent=`현재 현지 시각 ${localDate(now)} ${localTime(now)} · ${Intl.DateTimeFormat().resolvedOptions().timeZone||"현지 시간대"} · 시간 단위 갱신`;
 $("#spotlight").innerHTML=next?next.raids.map(r=>`<article class="raid-card"><div>${window.pkImage(r.megaId,r.nameKo,72)}</div><div><p class="chapter">Ch.${r.chapter} · ${localTime(next.time)} ${next.time.getTime()===Math.floor(now.getTime()/HOUR)*HOUR?"진행 중":"다음 출현"}</p><h3>${esc(r.nameKo)}</h3><p>${esc(r.regionKo)} · ${esc(r.placeKo)}</p><p>${esc(r.weatherKo)} · 메가스톤 ${r.dropRate===1?"첫 승리 확정":"색상별 기본 3%"}</p></div></article>`).join(""):'<p class="raid-empty">표시 기간에 예정된 레이드가 없습니다.</p>';
 $("#schedule").innerHTML=result.map((day,i)=>{
  const ev=day.events.filter(e=>days===7||e.time.getTime()>=Math.floor(now.getTime()/HOUR)*HOUR);
  return `<section class="raid-day"><h3>${i===0?"오늘 · ":""}${localDate(day.date)} <span class="raid-meta">· ${ev.length}개 시간대</span></h3>${ev.length?ev.map(e=>`<div class="raid-row"><div class="raid-time">${localTime(e.time)}${e.time.getTime()===Math.floor(now.getTime()/HOUR)*HOUR?'<small>진행 중</small>':""}</div><div class="raid-bosses">${e.raids.map(r=>`<div class="raid-boss">${window.pkImage(r.megaId,r.nameKo,42)}<div><b>${esc(r.nameKo)}</b><small>Ch.${r.chapter} · ${esc(r.placeKo)}</small></div></div>`).join("")}</div></div>`).join(""):'<p class="raid-empty">남은 시간대에 예정된 레이드가 없습니다.</p>'}</section>`;
 }).join("");
}
function renderBosses(){$("#boss-list").innerHTML=data.raids.map(r=>`<article class="raid-card">${window.pkImage(r.megaId,r.nameKo,72)}<div><h3>${esc(r.nameKo)}</h3><p>Ch.${r.chapter} · ${esc(r.regionKo)} · ${esc(r.placeKo)}</p><p>${esc(r.weatherKo)} · ${r.shinyOnly?"이로치 전용":"일반 90% · 이로치 10%"}</p><p>메가스톤 ${r.dropRate===1?"첫 승리 확정":"색상별 기본 3%"}</p></div></article>`).join("")}
$("#today").addEventListener("click",()=>{days=1;$("#today").setAttribute("aria-pressed","true");$("#week").setAttribute("aria-pressed","false");render()});
$("#week").addEventListener("click",()=>{days=7;$("#today").setAttribute("aria-pressed","false");$("#week").setAttribute("aria-pressed","true");render()});
fetch(dataUrl).then(r=>{if(!r.ok)throw Error("레이드 데이터를 불러오지 못했습니다.");return r.json()}).then(d=>{data=d;$("#version").textContent=d.gameVersion;$("#generated").textContent=d.generatedAt.slice(0,10);renderBosses();render();setInterval(render,30000)}).catch(e=>{$("#status").textContent=e.message});
})();