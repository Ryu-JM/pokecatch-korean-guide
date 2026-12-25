import * as g from "./engine/utils/growthRoadmap.mjs";
import * as raid from "./engine/utils/raidSchedule.mjs";

const $=s=>document.querySelector(s),BOX_KEY="pokecatch-korean-box-v1",STATE_KEY="pokecatch-roadmap-v1",SIM_KEY="pokecatch-box-simulator-team-v1";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cache=new Map();
const load=name=>{
  if(!cache.has(name))cache.set(name,fetch("./data/"+name+".json").then(r=>{if(!r.ok)throw Error(name+" "+r.status);return r.json()}).catch(e=>{cache.delete(name);throw e}));
  return cache.get(name);
};
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const typeKo={normal:"노말",fire:"불꽃",water:"물",electric:"전기",grass:"풀",ice:"얼음",fighting:"격투",poison:"독",ground:"땅",flying:"비행",psychic:"에스퍼",bug:"벌레",rock:"바위",ghost:"고스트",dragon:"드래곤",dark:"악",steel:"강철",fairy:"페어리"};
const statKo={atk:"공격",spa:"특수공격",def:"방어",spd:"특수방어",spe:"스피드"};
const pokedex=await load("pokedex"),dex=g.createDex(pokedex.list);
const img=(id,size=56)=>window.pkImage(id,dex.name(id),size);
const tone=id=>window.pkTone(dex.byId.get(id)?.types);
const dexLink=id=>"./dex.html?pokemon="+id;
const place=text=>window.pkHabitatKo(text,pokedex.list);
// 받침에 맞는 조사. 이름이 한글로 끝나지 않으면 받침 없는 쪽을 쓴다.
const josa=(word,pair)=>{const c=(word.match(/[가-힣](?=[^가-힣]*$)/)?.[0]||"가").charCodeAt(0)-0xac00,[a,b]=pair.split("/");return word+(c%28?a:b)};

let box=read(BOX_KEY,null);
if(box?.format!=="pc-box-1"||!Array.isArray(box.mons))box=null;
const saved=read(STATE_KEY,{}),state={cleared:Number.isInteger(saved.cleared)&&saved.cleared>=0&&saved.cleared<=g.LAST_CHAPTER?saved.cleared:null,starters:saved.starters||{},caught:Array.isArray(saved.caught)?saved.caught:[]};
let phase=(state.cleared??0)>=g.LAST_CHAPTER?"post":"story";
const save=()=>{try{localStorage.setItem(STATE_KEY,JSON.stringify(state))}catch{}};

/* ---------- 레이드 ---------- */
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
const partyHtml=(members,label)=>'<div class="party">'+members.map(m=>'<a class="slot '+m.state+'" href="'+dexLink(m.id)+'">'+img(m.id,92)+'<b>'+esc(dex.name(m.id))+'</b><small>'+esc(label(m))+'</small></a>').join("")+'</div>';
const ownLabel=m=>m.state==="ready"||m.state==="train"?"보유 Lv."+m.mine.level:m.state==="evolve"?"진화 필요":box?"미보유":"";
function raidTeam(teams){
  if(!teams?.length)return "";
  const pick=g.pickTeam(teams,g.indexBox(box?.mons),dex);
  return '<details><summary>추천 파티 보기</summary>'+partyHtml(pick.members,ownLabel)+'<p class="muted">승률 '+pick.team.winRate+'% · 평균 '+Number(pick.team.avgTurns).toFixed(1)+'턴</p></details>';
}
const openTeams=el=>new Set([...el.querySelectorAll("details[open]")].map(d=>d.parentElement.dataset.key));
function put(el,html){ // 1분마다 다시 그려도 펼친 파티는 유지한다.
  if(el.dataset.html===html)return;
  const open=openTeams(el);el.innerHTML=html;el.dataset.html=html;
  el.querySelectorAll("details").forEach(d=>{if(open.has(d.parentElement.dataset.key))d.open=true});
}
async function drawDaily(period,file){
  const known=id=>dex.byId.has(id);
  let row=raid.dailyRow(file?.raids?.days?.[period.day],known),live=!!row;
  if(!row)try{row=raid.dailyRow((await load("daily-raids")).days[period.day],known)}catch{}
  $("#daily-status").textContent=row?"한국 시간 "+clock.format(period.resetAt)+"에 바뀜"+(live?"":" · 저장된 기록"):"오늘 일정을 아직 확인하지 못했어요. 1분마다 다시 확인해요.";
  put($("#daily"),row?raid.REGION_KEYS.map((key,i)=>'<a href="'+dexLink(row[key])+'">'+window.pkImage(row[key],"이로치 "+dex.name(row[key]),96,true)+esc(dex.name(row[key]))+'<small>'+g.REGIONS[i].name+'</small></a>').join(""):"");
}
async function drawMega(now){
  const [data,teams]=await Promise.all([load("chapter-raids"),load("chapter-mega-raids-lite")]),{rows,next}=raid.chapterRaidsToday(data.raids,data.threshold,now);
  const line=row=>row.raids.map(x=>{
    const t=teams.bosses.find(b=>b.foeId===x.megaId)?.encounters,e=x.shinyOnly?t?.shiny:t?.normal||t?.shiny;
    return '<div class="raid" data-key="'+row.time+x.key+'"><div class="boss">'+img(x.megaId,60)+'<div><b>'+esc(dex.name(x.megaId))+'</b><span class="muted">'+esc(x.placeKo)+' · '+esc(x.weatherKo)+(x.shinyOnly?" · 이로치만":"")+'</span></div><time>'+clock.format(row.time)+(row.active?'<small>진행 중</small>':row===next?'<small>'+dayText.format(row.time)+'</small>':"")+'</time></div>'+raidTeam(e?.top3)+'</div>';
  }).join("");
  $("#mega-title").textContent=rows.length?"오늘의 메가 레이드":"다음 메가 레이드";
  put($("#mega"),rows.length?rows.map(line).join(""):'<p class="muted">오늘 남은 레이드는 없어요.</p>'+(next?line(next):""));
}
async function drawLegend(period,file,now){
  const {bosses}=await load("mega-raid-challenges-lite"),id=raid.legendaryBoss(file,period,bosses.map(b=>b.foeId)),end=period.active?period.closes:period.opens,left=Math.max(0,Math.ceil((end-now)/3600000));
  const time='<time>'+(period.active?"지금 열림":dayText.format(period.opens))+'<small>'+(period.active?"종료":"시작")+"까지 "+(left>=48?Math.floor(left/24)+"일":left+"시간")+'</small></time>',boss=bosses.find(b=>b.foeId===id);
  put($("#legend"),boss?'<div class="raid" data-key="legend"><div class="boss">'+img(id,60)+'<div><b>'+esc(dex.name(id))+'</b><span class="muted">'+boss.types.map(t=>typeKo[t]).join(" · ")+'</span></div>'+time+'</div>'+raidTeam(boss.capture?.top3)+'</div>'
    :'<div class="raid none"><div class="boss"><div><b>보스 확인 전</b><span class="muted">'+clock.format(period.opens)+'부터 하루 동안</span></div>'+time+'</div></div>');
}
async function drawRaids(){
  const now=Date.now(),period=raid.legendaryWindow(now);
  $("#raid-day").textContent=dayText.format(now);
  drawMega(now).catch(()=>put($("#mega"),'<p class="muted">시간표를 불러오지 못했어요.</p>'));
  const file=await dayFile(period.day,now);
  await Promise.all([drawDaily(period,file),drawLegend(period,file,now).catch(()=>put($("#legend"),'<p class="muted">일정을 불러오지 못했어요.</p>'))]);
}

/* ---------- 로드맵 ---------- */
const story=(await load("story-chapters")).chapters,PLAN=await load("growth-plan");
const FILES={kalos:["progression-kalos-a","progression-kalos-b"]};
const regionChapters=async key=>(await Promise.all((FILES[key]||["progression-"+key]).map(load))).flatMap(d=>d.chapters);
const todoItem=(id,title,why,go="",shiny=false)=>'<li>'+window.pkImage(id,dex.name(id),72,shiny)+'<div><b>'+title+'</b><div class="why">'+why+'</div></div>'+(go?'<div class="go">'+go+'</div>':"<span></span>")+'</li>';
const link=(href,text)=>'<a class="text-link" href="'+href+'">'+text+'</a>';
const track=(rows,many)=>'<ul class="counts'+(many?" many":"")+'" style="--n:'+rows.length+'">'+rows.map(r=>'<li class="'+(r.now?"now-at":"")+'"'+(r.now?' aria-current="step"':"")+'>'+esc(r.name)+'<strong>'+r.done+'<small>/'+r.total+'</small></strong><div class="bar"><i style="width:'+Math.round(100*r.done/r.total)+'%"></i></div></li>').join("")+'</ul>';
// 맨 위 큰 화면. 목표 포켓몬의 타입 색을 바탕에 깐다.
function hero({id,shiny,title,text,rate,rateLabel,buttons}){
  const el=$("#hero");el.style.setProperty("--c",tone(id));
  el.innerHTML='<h1>'+title+'</h1><p>'+text+'</p>'+window.pkBig(id,dex.name(id),shiny)+'<div class="foot">'+(rate!=null?'<div class="rate"><span>'+rateLabel+'</span><strong>승률 '+rate+'%</strong></div>':"")+'<div class="actions">'+buttons+'</div></div>';
}
const listNames=(ids,max=4)=>ids.slice(0,max).map(dex.name).join(", ")+(ids.length>max?" 외 "+(ids.length-max)+"마리":"");

function memberTodo(m){
  const name=dex.name(m.id);
  if(m.state==="train")return todoItem(m.id,esc(name)+" Lv."+m.mine.level+" → Lv."+m.level,"내 Box에 있어요. 레벨만 올리면 돼요.");
  if(m.state==="evolve")return todoItem(m.id,esc(josa(dex.name(m.from),"을/를"))+" "+esc(name)+"까지 진화","내 Box의 "+esc(dex.name(m.from))+" Lv."+m.mine.level+" · 목표 Lv."+m.level,link(dexLink(m.from),"진화 조건"));
  const w=m.where,base=w&&w.id!==m.id?esc(josa(dex.name(w.id),"을/를"))+" 잡아 진화 · ":"";
  return todoItem(m.id,esc(name)+" 영입",w?base+w.spots.map(s=>esc(place(s.text))).join(" 또는 ")+" · 목표 Lv."+m.level:"직접 만나는 장소가 자료에 없어요. 도감에서 획득 조건을 확인하세요.",link(dexLink(w?.id??m.id),"획득 정보"));
}
function saveSimTeam(members){
  const team=members.map(m=>m.state==="ready"||m.state==="train"?{...m.mine,taste:Object.entries(m.mine.up||{}).sort((a,b)=>b[1]-a[1])[0]?.[0]||""}:{id:m.id,level:m.level,rank:0,shiny:false,taste:""});
  try{localStorage.setItem(SIM_KEY,JSON.stringify(team))}catch{}
}
const unlockHtml=cleared=>{
  const open=PLAN.unlocks.filter(u=>u.after<=cleared),next=PLAN.unlocks.find(u=>u.after>cleared);
  return '<div class="unlock">'+(open.length?'<p>함께 하면 좋은 콘텐츠: '+open.map(u=>'<b>'+u.name+'</b>').join(", ")+'</p>':"")+(next?'<p>다음에 열리는 콘텐츠: <b>'+next.name+'</b> (Ch.'+next.after+' 클리어) · '+next.note+'</p>':"")+'</div>';
};
const boxHint=()=>box?"":'<p class="notice">내 Box가 없어서 처음 시작하는 기준으로 보여드려요. '+link("./tools/box.html","Box를 불러오면")+' 가진 포켓몬에 맞춰 바뀝니다.</p>';

let drawing=0,simMembers=[],eliteMembers=[];
async function drawStory(turn){
  const cleared=state.cleared??0,stages=g.REGIONS.map(r=>({name:r.name,total:r.last-r.first+1,done:Math.max(0,Math.min(cleared,r.last)-r.first+1),now:cleared+1>=r.first&&cleared+1<=r.last}));
  if(cleared>=g.LAST_CHAPTER)$("#starter-field").hidden=true;
  if(cleared>=g.LAST_CHAPTER){hero({id:718,title:"스토리를<br>모두 깼어요",text:"이제 전설을 모으고 정예에 도전할 차례예요.",buttons:'<button type="button" class="btn main" data-go="post">스토리 이후 진행 보기</button>'});return track(stages,true)+chapterList("kalos")}
  const no=cleared+1,info=story[no-1],region=g.regionOf(no),[chapters,setup]=await Promise.all([regionChapters(region.key),load("progression-setup")]);
  if(turn!==drawing)return null;
  const chapter=chapters.find(c=>c.chapterNo===no),starters=setup.regionMeta[region.key].starters.map(s=>s.id),chosen=starters.includes(state.starters[region.key])?state.starters[region.key]:null;
  const plan=g.storyPlan({chapter,refs:setup.branchRef[no],starter:chosen,starters,box,dex});
  simMembers=plan.members;
  $("#starter-field").hidden=false;
  $("#starter").innerHTML='<option value="">'+(plan.starter&&!chosen?"자동 · "+esc(dex.name(plan.starter)):"상관없음")+'</option>'+starters.map(id=>'<option value="'+id+'"'+(id===chosen?" selected":"")+'>'+esc(dex.name(id))+'</option>').join("");
  const weak=plan.branch.weaknesses.slice(0,4).map(w=>typeKo[w.type]+(w.quad?"(4배)":"")).join(", "),t=plan.team;
  const todo=plan.todo.length?plan.todo.map(memberTodo).join(""):todoItem(plan.members[0].id,"파티 준비 완료","추천 파티 6마리가 모두 목표 레벨이에요. 바로 도전하세요.");
  const shaky=box&&!plan.regionSure&&!info.postLeague&&region.key!=="kanto"?'<p class="notice">리그를 깨기 전에는 '+region.name+'에서 얻은 포켓몬만 쓸 수 있어요. 지금 Box 파일에는 얻은 지역이 없어서 다른 지역 포켓몬도 보유로 계산될 수 있어요.</p>':"";
  const ace=plan.branch.enemy.reduce((a,b)=>b.level>=a.level?b:a);
  hero({id:ace.id,title:"다음은<br>"+esc(info.label),text:region.name+" 챕터 "+no+". 상대는 최고 Lv."+plan.branch.enemyMaxLv+(weak?"이고 "+weak+"에 약해요.":"이에요."),rate:t.winRate,rateLabel:"추천 파티로 싸우면",buttons:'<button type="button" class="btn main" data-clear="'+no+'">깼어요</button><button type="button" class="btn" data-sim="mode=chapter&target='+no+'">시뮬레이션</button>'});
  const notices=(state.cleared===null?'<p class="notice">어디까지 깼는지 위에서 골라 주세요. 지금은 처음부터 시작하는 기준이에요.</p>':"")+boxHint()+shaky;
  return (notices?'<div>'+notices+'</div>':"")+'<div class="two"><section><h2>이 파티로 싸우세요</h2><p class="muted">'+(box?plan.ready+"/6마리 준비됨 · ":"")+'평균 '+Number(t.avgTurns).toFixed(1)+'턴</p>'+partyHtml(plan.members,m=>"Lv."+m.level+(m.state==="ready"?" 준비됨":m.state==="train"?" 육성":m.state==="evolve"?" 진화":""))+'</section><section><h2>싸우기 전에 할 일</h2><ol class="todo">'+todo+'</ol></section></div>'+
    '<section><h2>'+region.name+' 지방</h2>'+strip(story.slice(region.first-1,region.last).map(c=>({no:c.no,name:c.label,done:c.no<=cleared,now:c.no===no})))+unlockHtml(cleared)+chapterList(region.key)+'</section>'+track(stages,true)+
    '<p class="source">파티 자료는 게임 v0.6.21 기준이에요. 레벨과 승률은 시뮬레이션 결과라 실제와 다를 수 있어요.</p>';
}
const strip=stops=>'<ol class="strip'+(stops[0].id?"":" steps")+'" tabindex="0">'+stops.map(s=>s.id?'<li><a href="'+dexLink(s.id)+'" style="--c:'+tone(s.id)+'">'+img(s.id,104)+esc(s.name)+'</a></li>':'<li class="'+(s.now?"at":s.done?"done":"")+'"'+(s.now?' aria-current="step"':"")+'><b>'+s.no+'</b>'+esc(s.name)+(s.done?" 완료":"")+'</li>').join("")+'</ol>';
function chapterList(key){
  const cleared=state.cleared??0,r=g.REGIONS.find(x=>x.key===key);
  return '<details class="chapters"><summary>'+r.name+' 챕터 전체 보기</summary><ol>'+story.slice(r.first-1,r.last).map(c=>'<li><label class="'+(c.no<=cleared?"done":"")+'"><input type="checkbox" data-chapter="'+c.no+'"'+(c.no<=cleared?" checked":"")+'>Ch.'+c.no+' '+esc(c.label)+' <span class="muted">Lv.'+c.level+'</span></label></li>').join("")+'</ol></details>';
}

// 시뮬레이터에 전투 대상이 없는 폼
const NO_SIM=new Set([38601,38602,38603]);
const legendLabel=m=>m.state==="ready"?"준비됨":m.state==="train"?"Lv."+m.mine.level+" → 100":m.state==="evolve"?"진화 필요":box?"미보유":"Lv.100";
const eliteLabel=m=>{const n=m.need,out=[m.state==="catch"&&box?"미보유":m.state==="evolve"?"진화 필요":n.level&&m.mine?"Lv."+m.mine.level+" → 100":"",n.rank?"랭크 1":"",n.taste?statKo[m.stat]+" 맛":""].filter(Boolean);return out.length?out.join(" · "):"준비됨"};
// 화면을 막지 않도록 승률은 별도 작업자에서 계산한다.
let simWorker,simId=0;const simWaiting=new Map();
function simulateAll(jobs){
  if(!jobs.length)return Promise.resolve([]);
  if(!simWorker){
    simWorker=new Worker(new URL("./roadmap-sim.worker.mjs",import.meta.url),{type:"module"});
    simWorker.onmessage=({data})=>{simWaiting.get(data.id)?.(data.rates);simWaiting.delete(data.id)};
    simWorker.onerror=()=>{for(const done of simWaiting.values())done(null);simWaiting.clear();simWorker=null};
  }
  return new Promise(done=>{simWaiting.set(++simId,done);simWorker.postMessage({id:simId,jobs})});
}
async function rateElites(rows){
  const jobs=[],slots=[];
  for(const row of rows)for(const o of row.options)for(const goal of [false,true]){
    if(!goal&&!o.owned)continue;
    slots.push([o,goal?"goal":"now"]);jobs.push({mode:"elite",target:row.id,tier:row.elite,team:o.members.map(m=>g.simMember(m,goal))});
  }
  const rates=await simulateAll(jobs);
  slots.forEach(([o,key],i)=>{o[key]=rates?.[i]??null});
  return g.pickElite(rows);
}
async function drawPost(turn){
  const [snowball,legend,rank,taste,shiny,places,caves]=await Promise.all(["snowball","legend-challenges-v2-lite","rank-priority","taste-priority","shiny-priority","legendaries","underground-growth-sim"].map(load));
  if(turn!==drawing)return null;
  $("#starter-field").hidden=true;
  const manual=state.caught.filter(id=>dex.byId.has(id)).map(id=>({id,level:100,rank:0,shiny:false,up:{},manual:true})),owned=g.indexBox([...(box?.mons||[]),...manual.filter(m=>!box?.mons.some(x=>x.id===m.id))]);
  const C=g.cavePlan(caves,owned,dex,PLAN.cave.goalRank),L=g.legendPlan({snowball,bosses:legend.bosses,owned,dex,firstTeam:PLAN.firstLegendTeam}),R=g.rankPlan(rank,owned,dex,{...PLAN.rank,skip:new Set(C.members.map(m=>m.id))}),T=g.tastePlan(taste,owned,dex),S=g.shinyPlan(shiny,box,dex),E=g.elitePlan(snowball,legend.bosses,owned,dex);
  const stages=[{name:"전설 확보",...L},{name:"지하 통로 팀",...C},{name:"핵심 랭크 육성",...R},{name:"정예 폼 해금",...E}].map(({name,done,total})=>({name,done,total}));
  const at=stages.findIndex(s=>s.done<s.total);if(at>=0)stages[at].now=true;
  const where=id=>{const p=dex.byId.get(id),x=places.find(l=>l.num===id)||places.find(l=>l.num===p?.num);return x?x.region+" "+x.locationKo+(x.weather&&x.weather!=="무관"?" · "+x.weather:"")+(x.unlock?" · "+x.unlock.replace(/ · $/,""):""):"배회 전설 · 지역을 돌아다니며 만나요"};
  const e=await rateElites(E.next),goal=L.next[0],allReady=goal?.members.every(m=>m.state==="ready")&&!NO_SIM.has(goal.foeId);
  const mineRate=allReady?(await simulateAll([{mode:goal.kind==="roam"?"roam":"zone",target:goal.foeId,tier:0,team:goal.members.map(m=>g.simMember({...g.eliteMember(m.id,owned,dex)}))}]))?.[0]:null;
  if(turn!==drawing)return null;
  const need=goal?.members.filter(m=>m.state!=="ready")||[];
  const grow=[];
  const r=R.next[0];
  if(r)grow.push(todoItem(r.id,esc(dex.name(r.id))+" 랭크 "+r.now+" → "+r.target,"같은 타입 보석 "+r.gems+"개가 필요해요. 조각으로 사면 "+r.shards.toLocaleString("ko-KR")+"개. 랭크업하면 레벨이 "+rank.mechanics.resetLevel+"로 돌아가요."+(r.megaFirst?" 랭크를 올리면 메가진화할 수 없으니, 메가로 쓸 개체라면 메가진화부터 하세요.":"")));
  if(T[0])grow.push(todoItem(T[0].id,esc(dex.name(T[0].id))+" "+statKo[T[0].stat]+" 맛 보정 "+T[0].have+" → "+T[0].need,"포록을 먹여 "+statKo[T[0].stat]+"을 최대 20% 올려요."));
  if(!r&&R.missing[0])grow.push(todoItem(R.missing[0].id,esc(dex.name(R.missing[0].id))+" 영입","정예와 지하 통로에서 가장 많이 쓰이는 핵심 포켓몬이에요.",link(dexLink(R.missing[0].id),"획득 정보")));
  const s=S.next[0];
  if(s)grow.push(todoItem(s.id,"이로치 "+esc(dex.name(s.id))+" 영입",(s.near?"이로치 "+esc(josa(dex.name(s.near),"이/가"))+" 있으니 진화시키면 돼요.":s.kind==="fossil"?"화석에서 되살린 "+esc(josa(dex.name(s.base),"을/를"))+" 보육원에 맡겨 알에서 노려요.":esc(josa(dex.name(s.base),"을/를"))+" 보육원에 맡겨 알에서 노려요."),link("./shiny.html","전체 순위"),true));
  simMembers=goal?.members||[];eliteMembers=e?.members||[];
  const early=(state.cleared??0)<g.LAST_CHAPTER?'<p class="notice">아직 스토리가 남아 있어요. 스토리를 먼저 끝내면 아래 목표를 모두 진행할 수 있어요.</p>':"";
  const eliteName=e&&"정예 "+["","I","II","III","IV","V"][e.elite]+" "+dex.name(e.id),first=R.next[0]?.id||S.next[0]?.id||e?.form||493;
  if(goal){
    const [spot,...unlock]=where(goal.foeId).split(" · ").filter(x=>!x.startsWith("보유:"));
    hero({id:goal.foeId,title:"다음은<br>"+esc(dex.name(goal.foeId)),text:esc(spot+(unlock.length?". "+unlock.join(" · "):"")),rate:mineRate??goal.team.winRate,rateLabel:mineRate!=null?"내 Box로 싸우면":"파티가 Lv.100이면",buttons:'<button type="button" class="btn main" data-caught="'+goal.foeId+'">잡았어요</button>'+(NO_SIM.has(goal.foeId)?"":'<button type="button" class="btn" data-sim="mode='+(goal.kind==="roam"?"roam":"zone")+'&target='+goal.foeId+'">시뮬레이션</button>')});
  }else hero({id:first,title:"전설은<br>다 모았어요",text:L.blocked.length?"남은 전설은 선행 포켓몬이 필요해요: "+esc(listNames(L.blocked.map(s=>s.foeId))):"이제 핵심 포켓몬을 키우고 정예에 도전하세요.",buttons:'<a class="btn main" href="#grow">키울 포켓몬 보기</a>'});
  const notices=boxHint()+early;
  const party=goal?'<section><h2>'+esc(dex.name(goal.foeId))+' 파티</h2><p class="muted">'+(!box?"Lv.100 기준":need.length?goal.ready+"/"+goal.members.length+"마리 준비됨":"모두 준비됐어요")+'</p>'+partyHtml(goal.members,legendLabel)+'</section>':"";
  const elite=e?'<section><div class="party-head"><div><h2>'+esc(eliteName)+'</h2><p>'+(e.hasBoss||!box?"":"먼저 "+esc(josa(dex.name(e.id),"을/를"))+" 잡아야 해요. ")+"이기면 "+esc(dex.name(e.form))+" 폼을 얻어요. "+(e.now!=null?"지금 승률은 "+e.now+"%":box?"아직 없는 포켓몬이 있어요":"")+(e.now>=80?"예요. 바로 도전하세요.":e.goal!=null?(e.now!=null?"이고, ":box?". ":"")+"전원 Lv.100, 맛 보정, 랭크 1이면 "+e.goal+"%예요.":"")+'</p></div><button type="button" class="btn" data-sim="mode=elite&target='+e.id+'&tier='+e.elite+'" data-team="elite">시뮬레이션</button></div>'+partyHtml(e.members.map(m=>eliteLabel(m)==="준비됨"?m:{...m,state:m.state==="ready"?"train":m.state}),eliteLabel).replace('class="party"','class="party six"')+'</section>':"";
  const caveLabel=m=>m.done?"랭크 "+m.rank+" 완성":m.state==="catch"?(box?"미보유 · ":"")+"랭크 "+PLAN.cave.goalRank:m.state==="evolve"?(dex.byId.get(m.id).category==="mega"?"메가진화 후 랭크 ":"진화 후 랭크 ")+PLAN.cave.goalRank:"랭크 "+m.rank+" → "+PLAN.cave.goalRank;
  const cave='<section><h2>지하 통로 팀 하나에 보석 몰아주기</h2><p class="muted">'+(C.done===C.total?"첫 팀을 완성했어요. 이 팀이 버는 보석으로 두 번째 팀을 키우세요.":"전설을 모으면서 이 세 마리를 먼저 랭크 "+PLAN.cave.goalRank+"까지 올리세요. 모두 랭크 "+C.rank+"면 "+PLAN.cave.names[C.theme]+"에서 평균 "+C.floor+"층까지 가요.")+'</p>'+partyHtml(C.members.map(m=>({...m,state:m.done?"ready":"train"})),m=>caveLabel(C.members.find(x=>x.id===m.id)))+'</section>';
  return (notices?'<div>'+notices+'</div>':"")+'<div class="two">'+party+'<section id="grow"><h2>같이 키우면 좋아요</h2><ol class="todo">'+(grow.join("")||'<li><span></span><div>추천할 육성이 남아 있지 않아요.</div></li>')+'</ol></section></div>'+cave+
    (L.next.length>1?'<section><h2>그다음 전설</h2>'+strip(L.next.slice(1,11).map(s=>({id:s.foeId,name:dex.name(s.foeId)})))+(state.caught.length?'<button type="button" class="quiet" data-uncatch>직접 체크한 '+state.caught.length+'마리 되돌리기</button>':"")+'</section>':state.caught.length?'<p><button type="button" class="quiet" data-uncatch>직접 체크한 '+state.caught.length+'마리 되돌리기</button></p>':"")+elite+track(stages)+
    '<p class="unlock">매일 할 일: <b>'+PLAN.daily.join(", ")+'</b>. '+link("./strategies.html?view=content","콘텐츠 파티 보기")+'</p><p class="source">전설 순서는 게임 v0.6.1, 랭크와 이로치 순위는 v0.6.01, 맛 순위는 v0.5.21, 지하 통로는 v0.6.292 자료예요. 성장 순서는 여러 공략을 종합한 판단이고, 최신 버전과 다를 수 있어요.</p>';
}
async function draw(){
  const turn=++drawing;
  document.querySelectorAll("[data-phase]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.phase===phase)));
  const mons=box?.mons||[];
  $("#box-link").textContent=box?"내 Box "+mons.length+"마리":"내 Box 불러오기";
  $("#cleared").value=String(state.cleared??"");
  $("#plan").setAttribute("aria-labelledby","tab-"+phase);
  try{
    const wasOpen=$("#plan .chapters")?.open,html=await (phase==="story"?drawStory(turn):drawPost(turn));
    if(html===null||turn!==drawing)return;
    $("#plan").innerHTML=html;
    const at=$("#plan .steps .at");if(at)at.parentElement.scrollLeft=at.offsetLeft-at.parentElement.offsetLeft-20;
    if(wasOpen&&$("#plan .chapters"))$("#plan .chapters").open=true;
  }catch(e){
    console.error(e);
    if(turn===drawing)$("#plan").innerHTML='<p class="notice">로드맵 자료를 불러오지 못했어요. 새로고침해 주세요.</p>';
  }
}
function setCleared(n){state.cleared=n;save();if(n>=g.LAST_CHAPTER)phase="post";draw()}
$("#cleared").innerHTML='<option value="" disabled>골라 주세요</option><option value="0">이제 시작해요</option>'+g.REGIONS.map(r=>'<optgroup label="'+r.name+'">'+story.slice(r.first-1,r.last).map(c=>'<option value="'+c.no+'">Ch.'+c.no+' '+esc(c.label)+'</option>').join("")+'</optgroup>').join("");
$("#cleared").addEventListener("change",e=>{phase="story";setCleared(Number(e.target.value))});
$("#starter").addEventListener("change",e=>{const key=g.regionOf(Math.min(g.LAST_CHAPTER,(state.cleared??0)+1)).key;if(e.target.value)state.starters[key]=Number(e.target.value);else delete state.starters[key];save();draw()});
document.querySelector(".setup .seg").addEventListener("click",e=>{const b=e.target.closest("[data-phase]");if(b){phase=b.dataset.phase;draw()}});
$("#plan").addEventListener("change",e=>{const n=Number(e.target.dataset?.chapter);if(n)setCleared(e.target.checked?n:n-1)});
$("#roadmap").addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  if(b.dataset.clear)setCleared(Number(b.dataset.clear));
  else if(b.dataset.go){phase=b.dataset.go;draw()}
  else if(b.dataset.caught){state.caught=[...new Set([...state.caught,Number(b.dataset.caught)])];save();draw()}
  else if("uncatch" in b.dataset){state.caught=[];save();draw()}
  else if(b.dataset.sim){saveSimTeam(b.dataset.team==="elite"?eliteMembers:simMembers);location.href="./simulator.html?"+b.dataset.sim+"&fromBox=1"}
});
addEventListener("storage",e=>{if(e.key===BOX_KEY){box=read(BOX_KEY,null);draw()}});
draw();
drawRaids();
setInterval(()=>{if(!document.hidden)drawRaids()},60000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)drawRaids()});
