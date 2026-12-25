import * as g from "./engine/utils/growthRoadmap.mjs";
import * as raid from "./engine/utils/raidSchedule.mjs";
import {$,BOX_KEY,dex,dexLink,esc,img,load,partyHtml,readBox,tone,typeKo} from "./site-common.mjs";

let box=readBox();
const ownLabel=m=>m.state==="ready"||m.state==="train"?"보유 Lv."+m.mine.level:m.state==="evolve"?"진화 필요":box?"미보유":"";
const clock=new Intl.DateTimeFormat("ko-KR",{timeZone:"Asia/Seoul",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const dayText=new Intl.DateTimeFormat("ko-KR",{timeZone:"Asia/Seoul",month:"long",day:"numeric",weekday:"short"});
const CALENDAR="https://qglircqqrtgdvxawisoz.supabase.co/storage/v1/object/public/day/";
let calendar={day:"",file:null,triedAt:0};
async function dayFile(day,now){
  if(calendar.day!==day)calendar={day,file:null,triedAt:0};
  if(now-calendar.triedAt<(calendar.file?900000:60000))return calendar.file;
  calendar.triedAt=now;
  try{
    const r=await fetch(CALENDAR+day+".json",{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(9000)});
    const file=r.ok?await r.json():null;
    if(file?.v===1&&file.day===day)calendar.file=file;
  }catch{}
  return calendar.file;
}
function raidParty(teams){
  const pick=g.pickTeam(teams,g.indexBox(box?.mons),dex);
  return partyHtml(pick.members,ownLabel)+'<p class="muted">승률 '+pick.team.winRate+'% · 평균 '+Number(pick.team.avgTurns).toFixed(1)+'턴</p>';
}
const raidTeam=teams=>teams?.length?'<details><summary>추천 파티 보기</summary>'+raidParty(teams)+'</details>':"";
const openTeams=el=>new Set([...el.querySelectorAll("details[open]")].map(d=>d.parentElement.dataset.key));
function put(el,html){ // 1분마다 다시 그려도 펼친 파티는 유지한다.
  if(el.dataset.html===html)return;
  const open=openTeams(el);el.innerHTML=html;el.dataset.html=html;
  el.querySelectorAll("details").forEach(d=>{if(open.has(d.parentElement.dataset.key))d.open=true});
}
async function drawDaily(period,file){
  const known=id=>dex.byId.has(id);
  let row=raid.dailyRow(file?.raids?.days?.[period.day],known);
  if(!row)try{row=raid.dailyRow((await load("daily-raids")).days[period.day],known)}catch{}
  $("#daily-status").textContent=row?clock.format(period.resetAt)+"에 바뀜":"오늘 일정을 아직 확인하지 못했어요. 1분마다 다시 확인해요.";
  put($("#daily"),row?raid.REGION_KEYS.map((key,i)=>'<a href="'+dexLink(row[key])+'" style="--c:'+tone(row[key])+'">'+window.pkImage(row[key],"이로치 "+dex.name(row[key]),96,true)+esc(dex.name(row[key]))+'<small>'+g.REGIONS[i].name+'</small></a>').join(""):"");
}
let megaDay=0; // 오늘부터 며칠 뒤를 보고 있는지
const MEGA_DAYS=13;
async function drawMega(now){
  const [data,teams]=await Promise.all([load("chapter-raids"),load("chapter-mega-raids-lite")]),rows=raid.chapterRaidsOn(data.raids,data.threshold,raid.kstDay(now)+megaDay,now);
  $("#mega-day").textContent=(megaDay===0?"오늘 · ":megaDay===1?"내일 · ":"")+dayText.format(now+megaDay*86400000);
  $("#mega-prev").disabled=megaDay===0;$("#mega-next").disabled=megaDay===MEGA_DAYS;
  const line=row=>row.raids.map(x=>{
    const t=teams.bosses.find(b=>b.foeId===x.megaId)?.encounters,e=x.shinyOnly?t?.shiny:t?.normal||t?.shiny;
    const head='<time>'+clock.format(row.time)+(row.state==="active"?'<small>진행 중</small>':row.state==="past"?'<small>지남</small>':"")+'</time>'+img(x.megaId,64)+'<span><b>'+esc(dex.name(x.megaId))+'</b><span class="muted">'+esc(x.placeKo)+' · '+esc(x.weatherKo)+(x.shinyOnly?" · 이로치만":"")+'</span></span>';
    return '<li class="'+row.state+'" data-key="'+row.time+x.key+'">'+(e?.top3?.length?'<details><summary class="boss">'+head+'</summary>'+raidParty(e.top3)+'</details>':'<div class="boss">'+head+'</div>')+'</li>';
  }).join("");
  put($("#mega"),rows.length?'<ol class="day">'+rows.map(line).join("")+'</ol>':'<p class="muted">이날은 열리는 메가 레이드가 없어요.</p>');
}
const showMega=()=>drawMega(Date.now()).catch(()=>put($("#mega"),'<p class="muted">시간표를 불러오지 못했어요.</p>'));
$("#mega-prev").addEventListener("click",()=>{if(megaDay>0){megaDay--;showMega()}});
$("#mega-next").addEventListener("click",()=>{if(megaDay<MEGA_DAYS){megaDay++;showMega()}});
async function drawLegend(period,file,now){
  const {bosses}=await load("mega-raid-challenges-lite"),id=raid.legendaryBoss(file,period,bosses.map(b=>b.foeId)),end=period.active?period.closes:period.opens,left=Math.max(0,Math.ceil((end-now)/3600000));
  const time='<time>'+(period.active?"지금 열림":dayText.format(period.opens))+'<small>'+(period.active?"종료":"시작")+"까지 "+(left>=48?Math.floor(left/24)+"일":left+"시간")+'</small></time>',boss=bosses.find(b=>b.foeId===id);
  put($("#legend"),boss?'<div class="raid" data-key="legend"><div class="boss">'+img(id,60)+'<div><b>'+esc(dex.name(id))+'</b><span class="muted">'+boss.types.map(t=>typeKo[t]).join(" · ")+'</span></div>'+time+'</div>'+raidTeam(boss.capture?.top3)+'</div>'
    :'<div class="raid none"><div class="boss"><div><b>보스 확인 전</b><span class="muted">'+clock.format(period.opens)+'부터 하루 동안</span></div>'+time+'</div></div>');
}
async function drawRaids(){
  const now=Date.now(),period=raid.legendaryWindow(now);
  $("#raid-day").textContent=dayText.format(now);
  showMega();
  const file=await dayFile(period.day,now);
  await Promise.all([drawDaily(period,file),drawLegend(period,file,now).catch(()=>put($("#legend"),'<p class="muted">일정을 불러오지 못했어요.</p>'))]);
}
function drawBox(){
  $("#box-link").textContent=box?"내 Box "+box.mons.length+"마리":"내 Box 불러오기";
  if(box)$("#roadmap-text").textContent="내 Box "+box.mons.length+"마리에 맞춘 다음 목표를 확인하세요.";
}
drawBox();
drawRaids();
addEventListener("storage",e=>{if(e.key===BOX_KEY){box=readBox();drawBox();drawRaids()}});
setInterval(()=>{if(!document.hidden)drawRaids()},60000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)drawRaids()});
