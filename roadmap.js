import * as g from "./engine/utils/growthRoadmap.mjs";
import {megaMethod} from "./engine/utils/megaMethod.mjs";
import * as raid from "./engine/utils/raidSchedule.mjs";
import {GOAL,goalOf} from "./engine/utils/raidGoal.mjs";
import {arceusForms,worldKey} from "./engine/utils/winModes.mjs";
import {statsOf} from "./engine/utils/winStats.mjs";
import {askCalc,lastCalc as storedCalc,saveCalc} from "./calc-store.mjs";
import {track} from "./progress.mjs";
import {$,BOX_KEY,dayFile,dex,dexLink,esc,img,load,partyHtml,pokedex,read,readBox,tone,typeKo} from "./site-common.mjs";

const STATE_KEY="pokecatch-roadmap-v1",SIM_KEY="pokecatch-box-simulator-team-v1";
const statKo={atk:"공격",spa:"특수공격",def:"방어",spd:"특수방어",spe:"스피드"};
const place=text=>window.pkHabitatKo(text,pokedex.list);
// 받침에 맞는 조사. 이름이 한글로 끝나지 않으면 받침 없는 쪽을 쓴다.
const josa=(word,pair)=>{const c=(word.match(/[가-힣](?=[^가-힣]*$)/)?.[0]||"가").charCodeAt(0)-0xac00,[a,b]=pair.split("/");return word+(c%28?a:b)};

let box=readBox();
const saved=read(STATE_KEY,{}),state={cleared:Number.isInteger(saved.cleared)&&saved.cleared>=0&&saved.cleared<=g.LAST_CHAPTER?saved.cleared:null,starters:saved.starters||{},caught:Array.isArray(saved.caught)?saved.caught:[]};
// 주소의 ?raid=종류-보스-난이도 로 목표 레이드를 바로 연다. 월드 보스는 &types=타입,타입,타입 도 읽는다.
const query=new URLSearchParams(location.search),asked=/^(\w+)-(\d+)-(\w+)$/.exec(query.get("raid")||"");
state.raid=asked?{kind:asked[1],id:Number(asked[2]),stage:asked[3],types:query.get("types")?.split(",")}:saved.raid&&typeof saved.raid==="object"?saved.raid:{kind:"mega"};
let phase=asked?"target":(state.cleared??0)>=g.LAST_CHAPTER?"post":"story";
const save=()=>{try{localStorage.setItem(STATE_KEY,JSON.stringify(state))}catch{}};

const [{chapters:story},PLAN,rules]=await Promise.all(["story-chapters","growth-plan","win-targets"].map(load)),VERSION=[rules.version,rules.build];
const FILES={kalos:["progression-kalos-a","progression-kalos-b"]};
const regionChapters=async key=>(await Promise.all((FILES[key]||["progression-"+key]).map(load))).flatMap(d=>d.chapters);
const todoItem=(id,title,why,go="",shiny=false)=>'<li>'+window.pkImage(id,dex.name(id),72,shiny)+'<div><b>'+title+'</b><div class="why">'+why+'</div></div>'+(go?'<div class="go">'+go+'</div>':"<span></span>")+'</li>';
const link=(href,text)=>'<a class="text-link" href="'+href+'">'+text+'</a>';
// 맨 위 큰 화면. 목표 포켓몬의 타입 색을 바탕에 깐다.
function hero({id,shiny,title,text,rate,rateLabel,big,buttons}){
  const el=$("#hero");el.style.setProperty("--c",tone(id));
  el.innerHTML='<h1>'+title+'</h1><p>'+text+'</p>'+window.pkBig(id,dex.name(id),shiny)+'<div class="foot">'+(rate!=null||big?'<div class="rate"><span>'+rateLabel+'</span><strong>'+(big||"승률 "+rate+"%")+'</strong></div>':"")+'<div class="actions">'+buttons+'</div></div>';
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
  const team=members.map(m=>m.raw?{id:m.raw.id,level:m.raw.level,rank:m.raw.rank,shiny:m.raw.shiny,taste:m.raw.taste}:m.state==="ready"||m.state==="train"?{...m.mine,taste:Object.entries(m.mine.up||{}).sort((a,b)=>b[1]-a[1])[0]?.[0]||""}:{id:m.id,level:m.level,rank:0,shiny:false,taste:""});
  try{localStorage.setItem(SIM_KEY,JSON.stringify(team))}catch{}
}
const unlockHtml=cleared=>{
  const next=PLAN.unlocks.find(u=>u.after>cleared);
  return next?'<p class="unlock">다음에 열리는 콘텐츠: <b>'+next.name+'</b> ('+window.pkChapter(next.after)+' 클리어)</p>':"";
};
const boxHint=()=>box?"":'<p class="notice">내 Box가 없어서 처음 시작하는 기준으로 보여드려요. '+link("./tools/box.html","Box를 불러오면")+' 가진 포켓몬에 맞춰 바뀝니다.</p>';

let drawing=0,simMembers=[],eliteMembers=[];
async function drawStory(turn){
  const cleared=state.cleared??0;
  if(cleared>=g.LAST_CHAPTER)$("#starter-field").hidden=true;
  if(cleared>=g.LAST_CHAPTER){hero({id:718,title:"스토리를<br>모두 깼어요",text:"이제 전설을 모으고 엘리트에 도전할 차례예요.",buttons:'<button type="button" class="btn main" data-go="post">스토리 이후 진행 보기</button>'});return ""}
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
  hero({id:ace.id,title:"다음은<br>"+esc(info.label),text:window.pkChapter(no)+". 상대는 최고 Lv."+plan.branch.enemyMaxLv+(weak?"이고 "+weak+"에 약해요.":"이에요."),rate:t.winRate,rateLabel:"추천 파티로 싸우면",buttons:'<button type="button" class="btn main" data-clear="'+no+'">깼어요</button><button type="button" class="btn" data-sim="mode=chapter&target='+no+'">시뮬레이션</button>'});
  const notices=(state.cleared===null?'<p class="notice">어디까지 깼는지 위에서 골라 주세요. 지금은 처음부터 시작하는 기준이에요.</p>':"")+boxHint()+shaky;
  return (notices?'<div>'+notices+'</div>':"")+'<div class="two"><section><h2>이 파티로 싸우세요</h2><p class="muted">'+(box?plan.ready+"/6마리 준비됨 · ":"")+'평균 '+Number(t.avgTurns).toFixed(1)+'턴</p>'+partyHtml(plan.members,m=>"Lv."+m.level+(m.state==="ready"?" 준비됨":m.state==="train"?" 육성":m.state==="evolve"?" 진화":""))+'</section><section><h2>싸우기 전에 할 일</h2><ol class="todo">'+todo+'</ol></section></div>'+
    '<section><h2>'+region.name+' 지방</h2>'+strip(story.slice(region.first-1,region.last).map(c=>({no:window.pkChapterNo(c.no),name:c.label,done:c.no<=cleared,now:c.no===no})))+unlockHtml(cleared)+'</section>'+
    '<p class="source">게임 v0.6.21 시뮬레이션 자료예요. 실제와 다를 수 있어요.</p>';
}
const strip=stops=>'<ol class="strip'+(stops[0].id?"":" steps")+'" tabindex="0">'+stops.map(s=>s.id?'<li><a href="'+dexLink(s.id)+'" style="--c:'+tone(s.id)+'">'+img(s.id,104)+esc(s.name)+'</a></li>':'<li class="'+(s.now?"at":s.done?"done":"")+'"'+(s.now?' aria-current="step"':"")+'><b>'+s.no+'</b>'+esc(s.name)+(s.done?" 완료":"")+'</li>').join("")+'</ol>';
// 시뮬레이터에 전투 대상이 없는 폼
const NO_SIM=new Set([38601,38602,38603]);
const legendLabel=m=>m.state==="ready"?"준비됨":m.state==="train"?"Lv."+m.mine.level+" → 100":m.state==="evolve"?"진화 필요":box?"미보유":"Lv.100";
const eliteLabel=m=>{const n=m.need,out=[m.state==="catch"&&box?"미보유":m.state==="evolve"?"진화 필요":n.level&&m.mine?"Lv."+m.mine.level+" → 100":"",n.rank?"랭크 1":"",n.taste?statKo[m.stat]+" 맛":""].filter(Boolean);return out.length?out.join(" · "):"준비됨"};
// 화면을 막지 않도록 승률은 별도 작업자에서 계산한다.
let simWorker,simId=0;const simWaiting=new Map();
function simulateAll(jobs,onProgress){
  if(!jobs.length)return Promise.resolve([]);
  if(!simWorker){
    simWorker=new Worker(new URL("./roadmap-sim.worker.mjs",import.meta.url),{type:"module"});
    simWorker.onmessage=({data})=>{const row=simWaiting.get(data.id);if(!row)return;if(data.progress)return row.onProgress?.(data.progress);row.done(data.rates);simWaiting.delete(data.id)};
    simWorker.onerror=()=>{for(const row of simWaiting.values())row.done(null);simWaiting.clear();simWorker=null};
  }
  return new Promise(done=>{simWaiting.set(++simId,{done,onProgress});simWorker.postMessage({id:simId,jobs})});
}
function eliteJobs(rows){
  const jobs=[],slots=[];
  for(const row of rows)for(const o of row.options)for(const goal of [false,true]){
    if(!goal&&!o.owned)continue;
    slots.push([o,goal?"goal":"now"]);jobs.push({mode:"elite",target:row.id,tier:row.elite,team:o.members.map(m=>g.simMember(m,goal))});
  }
  return {jobs,pick(rates){slots.forEach(([o,key],i)=>{o[key]=rates[i]??null});return g.pickElite(rows)}};
}
const whereIn=(places,id)=>{const p=dex.byId.get(id),x=places.find(l=>l.num===id)||places.find(l=>l.num===p?.num);return x?x.region+" "+x.locationKo+(x.weather&&x.weather!=="무관"?" · "+x.weather:"")+(x.unlock?" · "+x.unlock.replace(/ · $/,""):""):"배회하는 전설 · 지역을 돌아다니며 만나요"};
const RARITY={common:"흔함",uncommon:"조금 드묾",rare:"드묾"};
function tradeItem(p){
  const m=p.item?.metrics,uses=m?[m.eliteShinyTop1&&"엘리트 추천 파티 "+m.eliteShinyTop1+"개",m.blocHits&&"포록 보스 "+m.blocHits+"마리",m.ugThemes&&"지하통로 "+m.ugThemes+"곳",m.candyFactory&&"사탕 공장"].filter(Boolean):[];
  const region=g.REGIONS.find(r=>r.key===p.region)?.name,why=[];
  if(uses.length)why.push((p.goal===p.id?"":"이로치 "+esc(josa(dex.name(p.goal),"으로/로"))+" 진화시키면 ")+uses.join(", ")+"에 써요.");
  if(p.added.length&&!(uses.length&&!p.up&&p.need>5))why.push((p.added.length>1?(p.item?"진화까지 하면 ":"진화시키면서 ")+region+" 이로치 도감이 "+p.added.length+"칸 차요.":region+" 이로치 도감이 1칸 차요.")+(p.up?" "+region+" 이로치의 능력치 보너스가 "+p.bonus+"%로 올라요.":p.need?" "+p.need+"칸 더 채우면 "+region+" 이로치의 능력치 보너스가 "+(p.bonus+2)+"%가 돼요.":""));
  return todoItem(p.id,"이로치 "+esc(dex.name(p.id)),why.join(" ")+giveHtml(p),"",true);
}
const dayKo=t=>new Date(t).toLocaleString("ko-KR",{month:"long",day:"numeric",hour:"numeric"});
const giveHtml=p=>!box?"":p.mine.length?'<div class="give"><span>'+(p.sure?"내놓을 이로치":"세 칸짜리는 없어요. 두 칸(절반쯤 성사)")+'</span>'+p.mine.map(m=>'<span class="give-mon">'+window.pkImage(m.id,"",32,true)+esc(dex.name(m.id))+(m.until?" <small>"+dayKo(m.until)+"까지 세 칸</small>":"")+'</span>').join("")+'</div>':'<div class="give"><span>지금 내놓을 만한 이로치가 없어요.</span></div>';
function prepareHtml(t){
  if(!t.prepare.length)return "";
  const n=t.picks.length;
  return '<h4>준비해 두면 좋은 이로치</h4>'+(t.prepareLevel===3?"":'<p class="muted">추천 포켓몬의 인기가 높아 막대 세 칸이 되는 이로치가 없어서, 절반쯤 성사되는 두 칸으로 골랐어요.</p>')+'<ol class="todo small">'+t.prepare.map(x=>{
    const spots=dex.byId.get(x.id).habitats||[],how=x.parent?"이로치 "+esc(josa(dex.name(x.parent),"을/를"))+" 키우미집에 맡기면 알에서 "+(x.egg===x.id?"":"이로치 "+esc(josa(dex.name(x.egg),"이/가"))+" ")+"1/16 확률로 나와요."+(x.egg===x.id?"":" 진화시켜서 내놓으세요."):spots.slice(0,2).map(s=>esc(place(s))).join(" 또는 ")+"에서 만나요.";
    return todoItem(x.id,"이로치 "+esc(dex.name(x.id)),(x.covers===n?"위 추천 "+(n>1?n+"마리 모두":"포켓몬")+"에":"위 추천 "+n+"마리 중 "+x.covers+"마리에")+" 막대 "+(t.prepareLevel===3?"세":"두")+" 칸이에요. "+how,"",true);
  }).join("")+'</ol>';
}
async function drawPost(turn){
  const [snowball,legend,rank,taste,shiny,places,caves,market,grid,shinyDemand]=await Promise.all(["snowball","legend-challenges-v2-lite","rank-priority","taste-priority","shiny-priority","legendaries","underground-growth-sim","trade-market","pokedex-grid","shiny-demand"].map(load));
  if(turn!==drawing)return null;
  $("#starter-field").hidden=true;
  const manual=state.caught.filter(id=>dex.byId.has(id)).map(id=>({id,level:100,rank:0,shiny:false,up:{},manual:true})),owned=g.indexBox([...(box?.mons||[]),...manual.filter(m=>!box?.mons.some(x=>x.id===m.id))]);
  const C=g.cavePlan(caves,owned,dex,PLAN.cave.goalRank),L=g.legendPlan({snowball,bosses:legend.bosses,owned,dex,firstTeam:PLAN.firstLegendTeam}),R=g.rankPlan(rank,owned,dex,{...PLAN.rank,skip:new Set(C.members.map(m=>m.id))}),T=g.tastePlan(taste,owned,dex),S=g.shinyPlan(shiny,box,dex),E=g.elitePlan(snowball,legend.bosses,owned,dex);
  const goal=L.next[0],allReady=goal?.members.every(m=>m.state==="ready")&&!NO_SIM.has(goal.foeId);
  // 엘리트와 지금 노리는 전설의 승률은 한 번에 계산해 저장한다.
  const {jobs,pick}=eliteJobs(E.next);
  if(allReady)jobs.push({mode:goal.kind==="roam"?"roam":"zone",target:goal.foeId,tier:0,team:goal.members.map(m=>g.simMember({...g.eliteMember(m.id,owned,dex)}))});
  const eliteKey=[VERSION,jobs],lastElite=jobs.length?lastCalc("elite",eliteKey):null,e=lastElite?.value.pick||null,mineRate=allReady&&lastElite?.value.legend?.id===goal.foeId?lastElite.value.legend.rate:null;
  const path=[["legends","전설 모으기",L.done,L.total],["cave","지하통로 팀 키우기",C.done,C.total],["candy","사탕 공장 팀 키우기",0,1,"계산 전"],["bloc","포록 보스 팀 키우기",0,1,"계산 전"],["grow","핵심 포켓몬 키우기",R.done,R.total],["trade","이로치 교환하기",S.done,S.total],["elite","엘리트 이기기",E.done,E.total]];
  const at=path.findIndex(p=>p[2]<p[3]&&!p[4]);
  const pathHtml='<ol class="path">'+path.map(([id,name,done,total,wait],i)=>'<li class="'+(done>=total?"done":i===at?"at":"")+'"><a href="#'+id+'"><b>'+(i+1)+'</b><span>'+name+'<small>'+(wait?box?wait:"Box 필요":done>=total?"완료":done+"/"+total)+'</small></span></a></li>').join("")+'</ol>';
  const head=(n,title,why)=>'<div class="step-head"><b>'+n+'</b><div><h2>'+title+'</h2><p class="muted">'+why+'</p></div></div>';
  const need=goal?.members.filter(m=>m.state!=="ready")||[];
  const grow=[];
  const r=R.next[0];
  if(r)grow.push(todoItem(r.id,esc(dex.name(r.id))+" 랭크 "+r.now+" → "+r.target,"같은 타입 주얼 "+r.gems+"개가 필요해요. 조각으로 사면 "+r.shards.toLocaleString("ko-KR")+"개. 랭크업하면 레벨이 "+rank.mechanics.resetLevel+"로 돌아가요."));
  if(T[0])grow.push(todoItem(T[0].id,esc(dex.name(T[0].id))+" "+statKo[T[0].stat]+" 맛 취향 "+T[0].have+" → "+T[0].need,"포록을 먹여 "+statKo[T[0].stat]+"을 최대 20% 올려요."));
  if(!r&&R.missing[0])grow.push(todoItem(R.missing[0].id,esc(dex.name(R.missing[0].id))+" 영입","엘리트와 지하통로에서 가장 많이 쓰이는 핵심 포켓몬이에요.",link(dexLink(R.missing[0].id),"획득 정보")));
  const s=S.next[0];
  if(s)grow.push(todoItem(s.id,"이로치 "+esc(dex.name(s.id))+" 영입",(s.near?"이로치 "+esc(josa(dex.name(s.near),"이/가"))+" 있으니 진화시키면 돼요.":s.kind==="fossil"?"화석에서 되살린 "+esc(josa(dex.name(s.base),"을/를"))+" 키우미집에 맡겨 알에서 노려요.":esc(josa(dex.name(s.base),"을/를"))+" 키우미집에 맡겨 알에서 노려요."),link("./shiny.html","전체 순위"),true));
  simMembers=goal?.members||[];eliteMembers=e?.members||[];
  const early=(state.cleared??0)<g.LAST_CHAPTER?'<p class="notice">아직 스토리가 남아 있어요. 스토리를 먼저 끝내면 아래 목표를 모두 진행할 수 있어요.</p>':"";
  const eliteName=e&&"엘리트 "+["","I","II","III","IV","V"][e.elite]+" "+dex.name(e.id),first=R.next[0]?.id||S.next[0]?.id||e?.form||493;
  if(goal){
    const [spot,...unlock]=whereIn(places,goal.foeId).split(" · ").filter(x=>!x.startsWith("보유:"));
    hero({id:goal.foeId,title:"다음은<br>"+esc(dex.name(goal.foeId)),text:esc(spot+(unlock.length?". "+unlock.join(" · "):"")),rate:mineRate??goal.team.winRate,rateLabel:mineRate!=null?"내 Box로 싸우면":"파티가 Lv.100이면",buttons:'<button type="button" class="btn main" data-caught="'+goal.foeId+'">잡았어요</button>'+(NO_SIM.has(goal.foeId)?"":'<button type="button" class="btn" data-sim="mode='+(goal.kind==="roam"?"roam":"zone")+'&target='+goal.foeId+'">시뮬레이션</button>')});
  }else hero({id:first,title:"전설은<br>다 모았어요",text:L.blocked.length?"남은 전설은 선행 포켓몬이 필요해요: "+esc(listNames(L.blocked.map(s=>s.foeId))):"이제 핵심 포켓몬을 키우고 엘리트에 도전하세요.",buttons:'<a class="btn main" href="#grow">키울 포켓몬 보기</a>'});
  const notices=boxHint()+early;
  const strips=L.next.length>1?'<h3>그다음 전설</h3>'+strip(L.next.slice(1,11).map(s=>({id:s.foeId,name:dex.name(s.foeId)}))):"";
  const undo=state.caught.length?'<button type="button" class="quiet" data-uncatch>직접 체크한 '+state.caught.length+'마리 되돌리기</button>':"";
  const party='<section id="legends">'+head(1,"전설 모으기","전설은 뒤에 나올 엘리트 파티의 재료예요. "+L.total+"마리 중 "+L.done+"마리를 모았어요.")+(goal?'<h3>지금은 '+esc(dex.name(goal.foeId))+' <small>'+(!box?"Lv.100 기준 파티":need.length?goal.ready+"/"+goal.members.length+"마리 준비됨":"파티가 모두 준비됐어요")+'</small></h3>'+partyHtml(goal.members,legendLabel).replace('class="party"','class="party six"'):"")+strips+undo+'</section>';
  const elite=e?'<section id="elite">'+head(7,"엘리트 이기기","이기면 새 폼을 얻어요. 가진 포켓몬으로 가장 적게 키워서 이길 수 있는 상대예요.")+'<div class="party-head"><div><h3>'+esc(eliteName)+'</h3><p>'+(e.hasBoss||!box?"":"먼저 "+esc(josa(dex.name(e.id),"을/를"))+" 잡아야 해요. ")+"이기면 "+esc(dex.name(e.form))+" 폼을 얻어요. "+(e.now!=null?"지금 승률은 "+e.now+"%":box?"아직 없는 포켓몬이 있어요":"")+(e.now>=80?"예요. 바로 도전하세요.":e.goal!=null?(e.now!=null?"이고, ":box?". ":"")+"전원 Lv.100, 맛 취향, 랭크 1이면 "+e.goal+"%예요.":"")+'</p></div><button type="button" class="btn" data-sim="mode=elite&target='+e.id+'&tier='+e.elite+'" data-team="elite">시뮬레이션</button></div>'+partyHtml(e.members.map(m=>eliteLabel(m)==="준비됨"?m:{...m,state:m.state==="ready"?"train":m.state}),eliteLabel).replace('class="party"','class="party six"')+'</section>':E.next.length?'<section id="elite">'+head(7,"엘리트 이기기","이기면 새 폼을 얻어요.")+NOT_YET+'</section>':"";
  const caveLabel=m=>m.done?"랭크 "+m.rank+" 완성":m.state==="catch"?(box?"미보유 · ":"")+"랭크 "+PLAN.cave.goalRank:m.state==="evolve"?(dex.byId.get(m.id).category==="mega"?"메가진화 후 랭크 ":"진화 후 랭크 ")+PLAN.cave.goalRank:"랭크 "+m.rank+" → "+PLAN.cave.goalRank;
  const cave='<section id="cave">'+head(2,"지하통로 팀 키우기",C.done===C.total?"첫 팀을 완성했어요. 이 팀이 버는 주얼로 두 번째 팀을 키우세요.":"랭크업에 쓰는 주얼이 여기서 나와요. 이 세 마리만 먼저 랭크 "+PLAN.cave.goalRank+"까지 올리세요.")+partyHtml(C.members.map(m=>({...m,state:m.done?"ready":"train"})),m=>caveLabel(C.members.find(x=>x.id===m.id)))+'<p><a class="btn main" href="./underground.html">오늘 보낼 팀과 시작 층 보기</a></p></section>';
  const waiting=(id,n,title,why)=>'<section id="'+id+'">'+head(n,title,why)+(box?'<div class="working">'+NOT_YET+'</div>':'<p class="notice">'+link("./tools/box.html","Box를 가져오면")+' 누구를 어디까지 키울지 계산해요.</p>')+'</section>';
  const daily=waiting("candy",3,"사탕 공장 팀 키우기","상대 타입이 날마다 바뀌어요. 바꾸지 않고 매일 보낼 수 있는 한 팀을 만들어요.")+waiting("bloc",4,"포록 보스 팀 키우기","맛 취향에 쓰는 포록이 여기서 나와요. 보스 16마리 중 하나가 날마다 나와서, 여러 보스에게 두루 센 포켓몬부터 키워요.");
  dailyInput=box?dailyState(C.members.map(m=>m.id),(e?.members||[]).map(m=>m.id)):null;
  const parts=[];
  if(jobs.length)parts.push({last:lastElite,weight:1,steps:[[1,"이길 수 있는 엘리트를 찾는 중"]],run:async on=>{
    const rates=await simulateAll(jobs,on);if(!rates)throw Error("승률 계산 실패");
    const p=pick(rates),keep=p&&{id:p.id,elite:p.elite,form:p.form,hasBoss:p.hasBoss,now:p.now,goal:p.goal,members:p.members};
    return ()=>saveCalc("elite",eliteKey,{pick:keep,legend:allReady?{id:goal.foeId,rate:rates.at(-1)}:null});
  }});
  if(dailyInput)parts.push(dailyPart(turn,dailyInput));
  if(parts.length)calc=mergeCalc(parts,"아직 계산하지 않았어요. 계산하기를 누르면 도전할 엘리트"+(box?"와 사탕 공장, 포록 보스 팀":"")+"을 찾아요.");
  const growHtml='<section id="grow">'+head(5,"핵심 포켓몬 키우기","여러 콘텐츠에 두루 쓰이는 포켓몬이에요. 주얼이 남으면 위에서부터 키우세요.")+'<ol class="todo">'+(grow.join("")||'<li><span></span><div>추천할 육성이 남아 있지 않아요.</div></li>')+'</ol></section>';
  const trade='<section id="trade">'+head(6,"이로치 교환하기","하루 교환 한도에 맞춰 골랐어요. 이로치는 같은 등급끼리만 바꿀 수 있어요. 제안을 올릴 때 수요 막대가 세 칸이면 2시간 안에 꼭 성사돼요. 오늘 인기로 골랐으니 올리기 전에 화면에서 막대를 확인하세요.")+(box?"":'<p class="notice">'+link("./tools/box.html","Box를 가져오면")+" 이미 가진 이로치를 빼고 골라요.</p>")+g.tradeOffers({plan:g.tradePlan({shiny,market,grid,box,dex}),demand:g.createDemand(shinyDemand),market,grid,shiny,box,dex}).map(t=>'<div class="trade"><h3>'+RARITY[t.rarity]+" <small>"+t.limit+"마리</small></h3>"+(t.picks.length?'<ol class="todo">'+t.picks.map(tradeItem).join("")+"</ol>"+prepareHtml(t):'<p class="muted">이 등급에서 새로 영입할 이로치가 없어요.</p>')+"</div>").join("")+"</section>";
  return (notices?'<div>'+notices+'</div>':"")+pathHtml+party+cave+daily+growHtml+trade+elite+
    '<p class="source">게임 v0.5.21~v0.6.42 자료와 여러 공략을 종합한 추천이에요. 최신 버전과 다를 수 있어요.</p>';
}
/* ---------- 목표 레이드 ---------- */
const megaKo=(id,baseId,chapterRaid)=>{
  const m=megaMethod(dex.byId.get(id)),base=dex.name(baseId),places=(m.places||[]).map(x=>esc(place(x))).join(" 또는 ");
  if(chapterRaid)return esc(chapterRaid.placeKo+" 메가 레이드("+chapterRaid.weatherKo+")에서 이기면 메가스톤이 나와요.");
  return ({wild:"야생 "+esc(base)+" 계열을 쓰러뜨리면 메가스톤이 나와요."+(places?" 장소: "+places+".":""),rank5:"랭크 5인 "+esc(josa(base,"을/를"))+" 한 마리 만들면 메가스톤을 받아요.",
    tower:"배틀타워 "+m.floor+"층에 도달하면 메가스톤을 받아요.",eggs:esc(josa(base,"을/를"))+" 키우미집에 두고 알 25개를 부화시키면 메가스톤을 받아요.",hatch:esc(josa(base,"을/를"))+" 알에서 부화시키면 메가스톤을 받아요.",
    geode:"지하통로 150층부터 나오는 지존의 원석에서 메가스톤이 나와요.",coin:"미르시티 게임코너 코인 푸셔 경품으로 메가스톤을 받아요.",battle:places+"에서 "+esc(josa(base,"을/를"))+" 데리고 싸우면 메가스톤이 나와요.",
    korrina:"마스터타워에서 코르니를 이기면 메가스톤을 받아요."})[m.kind]||"메가스톤 획득 조건은 도감에서 확인하세요.";
};
const GEM_PRICE={legendary:1000,rare:340,uncommon:170},roman=["","I","II","III","IV","V"];
const RAID_KINDS={mega:"전설 메가 레이드",zone:"일반 전설",roam:"배회하는 전설",chapter:"챕터 메가 레이드",daily:"오늘의 이로치 레이드",world:"월드 보스"};
// 월드 보스의 엘리트와 이로치는 주마다 세 가지 타입이 달라진다. 아직 고르지 않은 칸은 빈 글자다.
const worldPicks=()=>{const t=Array.isArray(state.raid.types)?state.raid.types:[],seen=new Set();return [0,1,2].map(i=>Object.hasOwn(arceusForms,t[i])&&!seen.has(t[i])&&seen.add(t[i])?t[i]:"")};
const worldTypes=()=>{const t=worldPicks();return t.every(Boolean)?worldKey(t).split(","):null};
// 종류마다 다른 자료를 {id, stages:[난이도, 이름, 전투 조건, 추천 파티]} 하나로 맞춘다.
async function raidList(kind){
  const elites=(b,skip)=>Object.entries(b.elites||{}).filter(([n])=>n!==skip).map(([n,e])=>[n,"엘리트 "+roman[n],{mode:"elite",target:b.foeId,tier:Number(n)},e?.top5||e?.top3]);
  // 이로치 난이도는 전설마다 어려운 정도가 크게 달라서, 미리 찾아 둔 가장 센 파티와 그 승률(max)을 함께 쓴다.
  const strongest=(await load("shiny-raid-parties")).raids,shinyStage=(b,has)=>has?[["shiny","이로치",{mode:"chroma",target:b.foeId},strongest[b.foeId]?.teams,strongest[b.foeId]?.max]]:[];
  if(kind==="mega"){const [{bosses},targets]=await Promise.all([load("mega-raid-challenges-lite"),load("win-targets")]);return bosses.map(b=>({id:b.foeId,info:"화요일에 하루 동안 열려요. 어떤 보스가 나오는지는 홈에서 확인하세요.",stages:[["normal","포획 단계",{mode:"mega",target:b.foeId,tier:1},b.capture?.top3],...elites(b),...shinyStage(b,targets.shinyTargets.includes(b.foeId))]}))}
  if(kind==="chapter"){
    const [{bosses},{raids}]=await Promise.all([load("chapter-mega-raids-lite"),load("chapter-raids")]);
    return bosses.map(b=>{const r=raids.find(x=>x.megaId===b.foeId);return {id:b.foeId,info:r?r.placeKo+" · "+r.weatherKo+". 열리는 시간은 홈의 하루 일정에서 확인하세요.":"",stages:[["normal","일반",{mode:"chapterRaid",target:b.foeId},b.encounters.normal?.top3],["shiny","이로치",{mode:"chapterRaid",target:b.foeId,shinyFoe:true},b.encounters.shiny?.top3]].filter(s=>s[3])}});
  }
  if(kind==="world"){
    const {weeks}=await load("world-raid-parties"),types=worldTypes(),row=weeks[types?types.join():"any"],open="아르세우스를 잡고 두 번째 방패까지 깨지면 열려요. ";
    const stage=(key,name,tier,info)=>[key,name,{mode:"worldElite",target:493,tier,...(types?{worldTypes:types}:{})},row&&[row],row?.max[tier-1],info];
    return [{id:493,info:"매주 토요일 새벽에 시작해요. 모두가 함께 첫 번째 방패를 깨면 24시간 동안 잡을 수 있어요.",stages:[["normal","포획 단계",{mode:"worldCatch",target:493},[weeks.capture],weeks.capture.max[0]],...[1,2,3,4,5].map(n=>stage(String(n),"엘리트 "+roman[n],n,open+"세 가지 타입을 무작위 순서로 바꿔 가며 싸워요.")),stage("shiny","이로치",6,open+"엘리트 V까지 깨면 도전할 수 있어요.")]}];
  }
  if(kind==="daily"){
    const period=raid.legendaryWindow(Date.now()),known=id=>dex.byId.has(id),file=await dayFile(period.day,Date.now());
    const row=raid.dailyRow(file?.raids?.days?.[period.day],known)||raid.dailyRow((await load("daily-raids")).days[period.day],known);
    return row?raid.REGION_KEYS.map((key,i)=>({id:row[key],shiny:true,info:g.REGIONS[i].name+" 이로치 레이드. 내 포켓몬 2마리와 함께하는 포켓몬 4마리가 싸워요.",stages:[["normal","일반",{mode:"raid",target:row[key]},[]]]})):[];
  }
  const [{bosses},targets,places]=await Promise.all([load("legend-challenges-lite"),load("win-targets"),load("legendaries")]);
  // 테오키스의 다른 폼처럼 전투 대상이 따로 없는 폼은 뺀다.
  const sims=new Set([...targets.zones,...targets.extraZones].map(z=>z.id));
  return bosses.filter(b=>b.kind===kind&&(sims.has(b.foeId)||b.hasElite)).map(b=>({id:b.foeId,info:whereIn(places,b.foeId),stages:[...(sims.has(b.foeId)?[["normal","일반",{mode:kind,target:b.foeId},b.normal?.top5]]:[]),...(b.hasElite?elites(b):[]),...shinyStage(b,targets.shinyTargets.includes(b.foeId))]}));
}
const legend=id=>dex.byId.get(id)?.rarity==="legendary";
function raidMember(id,owned){
  const m=g.eliteMember(id,owned,dex),have=m.state==="ready"||m.state==="train"?"box":m.state,s=dex.byId.get(id).stats;
  return {...g.simMember(m),level:have==="box"?m.mine.level:100,best:s.atk>=s.spa?"atk":"spa",legend:legend(id),have,start:g.raised(m)?.rank??0,...(have==="evolve"?{from:m.from}:{})};
}
// 같은 종은 한 마리만 나갈 수 있는 난이도가 있어, 종마다 능력치 합이 가장 높은 한 마리를 쓴다(이로치 보너스와 맛 취향까지 본다).
function raidRoster(){
  const best=new Map();
  for(const m of box?.mons||[]){
    if(m.level<30||m.away||!dex.byId.has(m.id))continue;
    const member=raidMember(m.id,new Map([[m.id,m]])),sum=Object.values(statsOf(member)).reduce((a,b)=>a+b,0);
    if(!(best.get(m.id)?.sum>=sum))best.set(m.id,{member,sum});
  }
  return [...best.values()].map(b=>b.member);
}
let raidWorker,raidJob=0;
function planRaid(input,onProgress){
  raidWorker?.terminate();const job=++raidJob;
  return new Promise((done,fail)=>{
    raidWorker=new Worker(new URL("./raid-plan.worker.mjs",import.meta.url),{type:"module"});
    raidWorker.onmessage=({data})=>{
      if(job!==raidJob)return;
      if(data.progress)onProgress(data.progress);
      else if(data.error)fail(Error(data.error));
      else done(data.result);
    };
    raidWorker.onerror=e=>fail(Error(e.message||"계산 실패"));
    raidWorker.postMessage(input);
  });
}
const matchText=w=>{
  if(!w)return "";
  // 타입을 바꾸는 월드 보스는 타입마다 따로 본다.
  if(Array.isArray(w)){
    const hits=new Map();for(const x of w)if(x.eff>=2)hits.set(x.type,[...(hits.get(x.type)||[]),typeKo[x.foe]]);
    const walls=w.flatMap(x=>x.taken).filter(t=>t.eff<1).map(t=>typeKo[t.type]);
    return [[...hits].map(([type,foes])=>foes.join("·")+" 타입일 때 "+typeKo[type]+" 기술이 잘 들어가요.").join(" "),walls.length?"상대의 "+walls.join("·")+" 공격을 적게 받아요.":""].filter(Boolean).join(" ");
  }
  const good=w.eff>=2?typeKo[w.type]+" 기술이 "+w.eff+"배로 들어가요.":"",wall=w.taken.filter(t=>t.eff<1),weak=wall.length?"상대의 "+wall.map(t=>typeKo[t.type]).join("·")+" 공격을 "+(wall.every(t=>!t.eff)?"안 받아요.":"적게 받아요."):"";
  return [good,weak].filter(Boolean).join(" ");
};
// 사탕 공장과 포록 보스. 버튼을 눌러야 계산하고, 그 전까지는 저장해 둔 지난 결과를 쓴다.
let dailyInput=null,dailyWorker,candyTeam=[];
const OLD_DAILY_KEY="pokecatch-daily-teams-v1",CANDY_NOTE={50:"하루에 받는 이상한사탕 25개를 모두 챙겨요.",70:"이상한사탕을 5개 더 받아요.",90:"이상한사탕을 5개 더 받아요."};
function dailyRoster(){
  const best=new Map();
  for(const m of box.mons){
    if(m.level<30||m.away||!dex.byId.has(m.id))continue;
    const key=m.id+(m.shiny?"s":""),old=best.get(key);
    if(!old||m.rank>old.rank||m.rank===old.rank&&m.level>old.level)best.set(key,m);
  }
  return [...best].map(([key,m])=>({...raidMember(m.id,new Map([[m.id,m]])),key}));
}
const DAILY_STEPS={bloc:[[.3,"보스 16마리와 하나씩 싸워 보는 중"],[.8,"누구를 키우면 좋은지 찾는 중"],[1,"키운 뒤의 결과를 확인하는 중"]],candy:[[.15,"내 포켓몬을 한 마리씩 싸워 보게 하는 중"],[.55,"지금 낼 수 있는 가장 센 팀을 찾는 중"],[.8,"누구를 어디까지 키우면 좋은지 찾는 중"],[1,"18가지 타입으로 다시 확인하는 중"]]};
function dailyState(cave,elite){
  const roster=dailyRoster(),key=[VERSION,2,cave,roster.map(m=>[m.key,m.level,m.rank,m.taste,m.shinyBonus])];let last=lastCalc("daily",key);
  // 예전 방식으로 저장한 결과도 Box가 그대로면 쓴다.
  if(!last&&!outdated){const old=read(OLD_DAILY_KEY,null);if(old?.result?.candy!==undefined&&old.result.bloc!==undefined)last=freshOnly({fresh:old.stamp===JSON.stringify(key.slice(1)),value:{roster,result:old.result}})}
  return {cave,elite,roster,key,last};
}
function dailyPart(turn,{cave,roster,key,last}){
  const done=last&&"candy" in last.value.result&&"bloc" in last.value.result;
  return {last:done?last:null,weight:6,steps:[...DAILY_STEPS.bloc.map(([v,t])=>[v*.4,"포록 보스: "+t]),...DAILY_STEPS.candy.map(([v,t])=>[.4+v*.6,"사탕 공장: "+t])],run:(on,part)=>new Promise((ok,fail)=>{
    const worker=dailyWorker=new Worker(new URL("./team-plan.worker.mjs",import.meta.url),{type:"module"}),result={};
    worker.onerror=e=>fail(Error(e.message||"계산 실패"));
    worker.onmessage=({data})=>{
      if(turn!==drawing)return worker.terminate();
      if(data.error)return fail(Error(data.error));
      if(data.progress)return on(data.name==="bloc"?data.progress*.4:.4+data.progress*.6);
      result[data.name]=data.result;
      if("candy" in result&&"bloc" in result){worker.terminate();ok(()=>saveCalc("daily",key,{roster,result}))}
      else if(!done)part(()=>saveCalc("daily",key,{roster,result:{...result}})); // 지난 결과가 없으면 먼저 끝난 쪽부터 보여준다.
    };
    worker.postMessage({roster,shared:cave});
  })};
}
function paintDaily({cave,elite,last}){
  if(!last)return;
  const {roster,result}=last.value,path=(id,text,done)=>{const li=$('.path a[href="#'+id+'"]')?.parentElement;if(li){li.querySelector("small").textContent=text;li.classList.toggle("done",done)}};
  const uses=id=>[cave.includes(id)&&"지하통로",result.candy?.team.some(m=>m.id===id)&&"사탕 공장",result.bloc?.steps.some(m=>m.id===id)&&"포록 보스",elite.includes(id)&&"엘리트"].filter(Boolean);
  const also=(id,here)=>{const u=uses(id).filter(x=>x!==here);return u.length?'<p class="also">'+u.join("·")+"에도 써요</p>":""};
  const step=(s,i,here,why,after)=>{const b=s.from,t=s.to,todo=[];
    if(t.rank>b.rank)todo.push("랭크 "+b.rank+" → "+t.rank,"랭크를 올린 뒤 다시 Lv.100까지 키우기");else if(t.level>b.level)todo.push("Lv."+b.level+" → 100");
    if(t.taste&&!b.taste)todo.push(statKo[t.taste]+" 맛 취향 최대");
    return '<li class="'+(i?"":"at")+'"><b class="no">'+(i+1)+"</b>"+window.pkImage(s.id,dex.name(s.id),84,b.shiny)+"<div><h3>"+(b.shiny?"이로치 ":"")+esc(dex.name(s.id))+" 키우기</h3>"+(why?'<p class="why">'+why+"</p>":"")+also(s.id,here)+'<ul class="work">'+todo.map(x=>"<li>"+x+"</li>").join("")+"</ul></div>"+(after?'<div class="after"><span>'+after[0]+"</span><strong>"+after[1]+"</strong></div>":"")+"</li>"};
  const paint=name=>{
    const r=result[name],box=$("#"+name+" .working,#"+name+" .result");if(!box||r===undefined)return;
    let html;
    if(!r){html='<p class="notice">Lv.30이 넘는 포켓몬이 모자라 팀을 짤 수 없어요.</p>';path(name,"포켓몬 부족",false)}
    else if(name==="candy"){
      candyTeam=r.first;const low=Math.floor(r.now.worst),label=m=>"Lv."+m.level+(m.rank?" · 랭크 "+m.rank:"");
      path(name,r.goal?low+"/"+r.goal+"층":"완료",!r.goal);
      html='<div class="party-head"><div><h3>지금 보낼 팀</h3><p>어떤 타입이 나와도 평균 '+low+"층까지 가요. "+(low>=50?"이상한사탕 25개는 이미 매일 받을 수 있어요.":"50층을 넘기면 이상한사탕 25개를 모두 받아요.")+'</p></div><button type="button" class="btn" data-sim="mode=candy&target='+r.now.hard+'&fromFloor=1" data-team="candy">가장 어려운 '+typeKo[r.now.hard]+" 타입 시뮬레이션</button></div>"+partyHtml(r.first.map(m=>({...m,state:"ready"})),label).replace('class="party"','class="party six"')
        +(r.goal?"<h3>다음 목표는 "+r.goal+'층</h3><p class="muted">'+CANDY_NOTE[r.goal]+(r.after.worst>=r.goal?"":" 아래까지 키우면 "+Math.floor(r.after.worst)+"층이라 조금 더 필요해요.")+'</p><ol class="route small">'+r.steps.map((s,i)=>step(s,i,"사탕 공장","",["끝내면",Math.floor(s.value)+"층"])).join("")+"</ol>":'<p class="muted">가장 어려운 타입에서도 90층을 넘어요. 더 키우지 않아도 돼요.</p>');
    }else{
      path(name,r.now.rainbow+"/"+r.now.of,r.now.rainbow===r.now.of);
      html='<div class="party-head"><div><h3>'+(r.steps.length?"이 "+r.steps.length+"마리부터":"다 키웠어요")+"</h3><p>무지개 포록 3개까지 받는 보스가 지금 "+r.now.of+"마리 중 "+r.now.rainbow+"마리예요. "+(r.steps.length?"모두 키우면 "+r.after.rainbow+"마리, 평일 하루 포록은 평균 "+r.now.blocks.toFixed(1)+"개에서 "+r.after.blocks.toFixed(1)+"개로 늘어요.":"")+'</p></div></div><ol class="route small">'+r.steps.map((s,i)=>step(s,i,"포록 보스","보스 "+r.now.of+"마리 중 "+s.use+"마리에게 써요.")).join("")+'</ol><div class="bloc-pick"><label>오늘 나온 보스 <select id="bloc-boss">'+r.rows.map(x=>'<option value="'+x.boss+'">'+esc(dex.name(x.boss))+'</option>').join("")+'</select></label><div id="bloc-team"></div></div>';
    }
    box.outerHTML='<div class="result">'+html+"</div>";
    if(name==="bloc"&&r){const show=()=>{const x=r.rows.find(x=>x.boss===Number($("#bloc-boss").value)),by=new Map(roster.map(m=>[m.key,m]));$("#bloc-team").innerHTML='<p class="muted">지금 내 Box에서 가장 센 열 마리예요. 포록 약 '+Math.round(x.blocks)+"개"+(x.rainbow>=.5?", 무지개 포록 약 "+Math.round(x.rainbow)+"개":"")+"를 받아요.</p>"+partyHtml(x.team.filter(k=>by.has(k)).map(k=>({...by.get(k),state:"ready"})),m=>"Lv."+m.level+(m.rank?" · 랭크 "+m.rank:"")).replace('class="party"','class="party ten"')};$("#bloc-boss").onchange=show;show()}
  };
  paint("candy");paint("bloc");
}
const NOT_YET='<p class="notice">위에서 계산하기를 누르면 여기에 나와요.</p>';
const RAID_STEPS=[[.15,"내 포켓몬을 한 마리씩 싸워 보게 하는 중"],[.5,"지금 낼 수 있는 가장 센 파티를 찾는 중"],[.95,"누구를 어디까지 키우면 이기는지 찾는 중"],[1,"찾은 순서를 1,000번씩 싸워 확인하는 중"]];
async function drawTarget(turn){
  $("#starter-field").hidden=true;
  if(!RAID_KINDS[state.raid.kind])state.raid={kind:"mega"};
  const kind=state.raid.kind,bosses=await raidList(kind);if(turn!==drawing)return null;
  document.querySelectorAll(".raid-type").forEach(el=>{el.hidden=true});
  $("#raid-kind").value=kind;
  if(!bosses.length){$("#raid-boss").innerHTML=$("#raid-stage").innerHTML="";hero({id:143,title:"오늘 일정을<br>아직 몰라요",text:"일정이 올라오면 여기에서 고를 수 있어요.",buttons:""});return ""}
  const boss=bosses.find(b=>b.id===state.raid.id)||bosses[0],stage=boss.stages.find(s=>s[0]===state.raid.stage)||boss.stages[0];
  state.raid={...state.raid,kind,id:boss.id,stage:stage[0]};save();
  $("#raid-boss").innerHTML=bosses.map(b=>'<option value="'+b.id+'">'+esc(dex.name(b.id))+'</option>').join("");$("#raid-boss").value=String(boss.id);
  $("#raid-stage").innerHTML=boss.stages.map(s=>'<option value="'+s[0]+'">'+s[1]+'</option>').join("");$("#raid-stage").value=stage[0];$("#raid-stage").parentElement.hidden=boss.stages.length<2;
  const [,stageName,quest,top,max,stageInfo]=stage,world=kind==="world",changing=quest.mode==="worldElite",picks=worldPicks();
  if(changing)document.querySelectorAll(".raid-type").forEach((el,i)=>{
    el.hidden=false;const s=el.querySelector("select");
    s.innerHTML='<option value="">아직 몰라요</option>'+Object.keys(arceusForms).map(t=>'<option value="'+t+'"'+(picks.some((p,j)=>p===t&&j!==i)?" disabled":"")+'>'+typeKo[t]+'</option>').join("");s.value=picks[i];
  });
  const goalRate=goalOf(max),easier=goalRate<GOAL,oneLegend=["elite","chroma","mega","raid","worldElite"].includes(quest.mode),harder=boss.stages[boss.stages.indexOf(stage)+1],owned=g.indexBox((box?.mons||[]).filter(m=>dex.byId.has(m.id))),teams=(top||[]).slice(0,5).map(t=>t.ids),shiny=!!boss.shiny||stage[0]==="shiny";
  const head={id:boss.id,shiny,title:esc(dex.name(boss.id))+"<br>"+(boss.stages.length>1?stageName+" ":"")+"깨기",text:esc(stageInfo||boss.info)};
  const sim='mode='+quest.mode+'&target='+quest.target+(quest.tier?'&tier='+quest.tier:'')+(quest.shinyFoe?'&shinyFoe=true':'')+(quest.worldTypes?'&types='+quest.worldTypes.join():'');
  if(!box&&!teams.length){hero({...head,text:"이 레이드는 내 Box가 있어야 파티를 계산할 수 있어요.",buttons:'<a class="btn main" href="./tools/box.html">Box 불러오기</a>'});return ""}
  const roster=raidRoster(),extra=[...new Set(teams.flat())].filter(id=>dex.byId.has(id)&&!roster.some(m=>m.id===id)).map(id=>raidMember(id,owned));
  // 찾아 둔 파티가 공격이 아닌 능력치를 키울 때는 그 맛 취향을 따른다.
  const flavor=new Map((top||[]).flatMap(t=>t.ids.map((id,i)=>[id,t.taste?.[i]])));
  for(const m of [...roster,...extra]){const s=dex.byId.get(m.id).stats;m.low=s.atk>=s.spa?"spa":"atk";m.best=flavor.get(m.id)||m.best}
  const key=[VERSION,goalRate,box?.mons.length,roster.map(m=>[m.id,m.level,m.rank,m.taste,m.shiny,m.shinyBonus])],slot="raid-"+[kind,boss.id,stage[0],...(quest.worldTypes||[])].join("-"),last=lastCalc(slot,key),r=last?.value;
  calc=mergeCalc([{last,weight:1,steps:RAID_STEPS,run:async on=>{const next=await planRaid({quest,foe:changing?quest.worldTypes?.map(t=>[t,arceusForms[t]])||null:boss.id,roster,extra,teams,goal:goalRate},on);return ()=>saveCalc(slot,key,next)}}],"아직 계산하지 않은 레이드예요. 계산하기를 누르면 이길 수 있는 파티와 키울 순서를 찾아요.");
  if(!r){hero({...head,buttons:""});return boxHint()}
  const [rank,raids,places]=await Promise.all([load("rank-priority"),load("chapter-raids"),load("legendaries")]);if(turn!==drawing)return null;
  const plan=r.plan,win=!plan,final=win?r.team:plan.team,gems=(from,to)=>(to?rank.rankTable[to-1].totalGems:0)-(from?rank.rankTable[from-1].totalGems:0);
  simMembers=[...final,...r.allies].map(m=>({raw:m}));
  hero({...head,rate:r.team.length?r.now:null,rateLabel:(boss.stages.length>1?stageName+" 난이도, ":"")+"내 Box로 지금 싸우면",big:r.team.length?null:"승률 "+plan.rate+"%",...(r.team.length?{}:{rateLabel:"아래 파티를 갖추면"}),buttons:'<button type="button" class="btn main" data-sim="'+sim+'" data-team="raid">'+(win?"이 파티로":"목표 파티로")+' 시뮬레이션</button>'+(win&&harder?'<button type="button" class="btn" data-stage="'+harder[0]+'">'+harder[1]+" 계산하기</button>":"")});
  const allyHtml=(r.allies.length?'<details><summary>함께하는 포켓몬 예시</summary>'+partyHtml(r.allies.map(m=>({...m,state:"ready"})),m=>"Lv."+m.level+" · 랭크 "+m.rank)+"</details>":"");
  const rule=quest.mode==="raid"?'<p class="muted">함께하는 4마리는 게임의 트레이너 두 명이 채워요. 누가 올지는 매번 달라서 여러 조합의 평균 승률을 냈어요. 친구에게 빌린 포켓몬을 넣으면 그 자리를 대신해요.</p><p class="muted">내 포켓몬의 랭크가 높으면 보스 체력도 늘어요. 이로치는 랭크가 높아도 늘지 않아요. 전설은 1마리만 넣을 수 있어요.</p>':'<p class="muted">'+(oneLegend?"이 난이도에는 전설을 1마리만 넣을 수 있어서, 그 규칙에 맞춰 짰어요.":"이 난이도에는 전설을 여러 마리 넣을 수 있어요."+(boss.stages.some(s=>/^(elite|worldElite)$/.test(s[2].mode))?" 엘리트는 1마리만 돼서 파티가 달라져요.":""))+"</p>";
  const worldRule=world?'<p class="muted">'+(changing?(quest.worldTypes?"이번 주 타입 "+quest.worldTypes.map(t=>typeKo[t]).join("·")+"에 맞춰 계산했어요. ":"이번 주 타입을 아직 모를 때의 준비예요. 18가지 타입을 고르게 만난다고 보고 평균 승률을 냈어요. 위에서 타입 세 가지를 모두 고르면 그 타입에 맞춰 다시 짜요. ")+"보스의 HP와 세기는 주마다 조금 달라질 수 있어요. ":"")+"아르세우스끼리는 싸울 수 없어서 빼고 짰어요.</p>":"";
  const hard=easier?'<p class="notice">이 난이도는 모두 랭크 5인 가장 센 파티도 승률이 약 '+max+"%예요. 그래서 승률 "+goalRate+"%를 목표로 잡았어요. 여러 번 도전할 생각으로 준비하세요.</p>":"";
  const now=m=>'Lv.'+m.level+(m.rank?' · 랭크 '+m.rank:''),card=(list,label)=>partyHtml(list.map(m=>({...m,state:label(m)==="준비됨"||win?"ready":"train"})),label).replace('class="party"',list.length>3?'class="party six"':'class="party"');
  if(win)return boxHint()+'<section><h2>'+(easier?stageName+" 난이도에 지금 도전할 만해요":(boss.stages.length>1?stageName+" 난이도는 ":"")+"지금 바로 깰 수 있어요")+'</h2>'+hard+'<p class="muted">내 Box의 이 파티로 싸우면 승률이 '+r.now+'%예요.</p>'+worldRule+rule+card(r.team,now)+allyHtml+'</section><p class="source">게임 v0.6.42 규칙으로 1,000번 싸운 결과예요.</p>';
  const obtain=s=>{
    const id=s.id,p=dex.byId.get(id);
    if(s.before.have==="evolve")return p.category==="mega"?"내 Box의 "+esc(josa(dex.name(s.before.from),"을/를"))+" 메가진화하세요. "+megaKo(id,p.num,raids.raids.find(x=>x.megaId===id)):"내 Box의 "+esc(josa(dex.name(s.before.from),"을/를"))+" 진화시키세요. "+link(dexLink(s.before.from),"진화 조건");
    if(p.category==="mega")return "아직 없어요. "+esc(josa(dex.name(p.num),"을/를"))+" 구해 메가진화하세요. "+megaKo(id,p.num,raids.raids.find(x=>x.megaId===id));
    if(legend(id)&&places.some(l=>l.num===p.num))return "아직 없어요. 장소: "+esc(whereIn(places,id));
    const w=g.whereToCatch(id,g.LAST_CHAPTER,dex);if(w)w.spots=w.spots.filter(x=>!/[A-Za-z]{3}/.test(place(x.text)));
    return "아직 없어요. "+(w?.spots.length?(w.id!==id?esc(josa(dex.name(w.id),"을/를"))+" 잡아 진화시키세요. ":"")+"장소: "+w.spots.slice(0,2).map(x=>esc(place(x.text))).join(" 또는 "):link(dexLink(id),"획득 조건 보기"));
  };
  const steps=plan.steps.map((s,i)=>{
    const have=s.before.have,b=s.before,to=s.to,name=esc(dex.name(s.id)),price=GEM_PRICE[dex.byId.get(s.id).rarity],n=gems(b.rank,to.rank),todo=[];
    if(have!=="box")todo.push(obtain(s));
    if(to.rank>b.rank)todo.push("랭크 "+b.rank+" → "+to.rank+" · 주얼 "+n+"개"+(price?"(조각 "+(n*price).toLocaleString("ko-KR")+"개)":""));
    if(have==="box"&&to.rank>b.rank)todo.push("랭크를 올리면 레벨이 "+rank.mechanics.resetLevel+"로 돌아가니 다시 Lv.100까지 키우기");
    else if(have!=="box"||b.level<100)todo.push(have==="box"?"Lv."+b.level+" → 100":"Lv.100까지 키우기");
    if(to.taste&&!b.taste)todo.push(statKo[to.taste]+" 맛 취향 최대");
    const why=matchText(r.why[s.id]),title=s.out?esc(josa(dex.name(s.out),"을/를"))+" 빼고 "+esc(josa(dex.name(s.id),"을/를"))+" 넣기":have==="box"?name+" 키우기":name+(have==="evolve"?" 진화시키기":dex.byId.get(s.id).category==="mega"?" 얻기":" 잡기");
    return '<li class="'+(i?"":"at")+'"><b class="no">'+(i+1)+'</b>'+window.pkImage(s.id,dex.name(s.id),96,b.shiny)+'<div>'+(i?"":'<span class="tag">지금 할 일</span>')+'<h3>'+title+'</h3>'+(why?'<p class="why">'+why+'</p>':"")+(todo.length?'<ul class="work">'+todo.map(t=>'<li>'+t+'</li>').join("")+'</ul>':"")+'</div>'+(s.rate!=null?'<div class="after"><span>끝내면</span><strong>'+s.rate+'%</strong></div>':"")+'</li>';
  }).join("");
  const goal=m=>{const w=plan.steps.find(s=>s.id===m.id);return w?"Lv.100"+(m.rank?" · 랭크 "+m.rank:""):"준비됨"};
  return boxHint()+(plan.rate<5?'<section><h2>아직은 이기기 어려워요</h2><p class="muted">지금 가진 포켓몬으로는 아래 파티를 모두 랭크 5까지 올려도 승률이 '+plan.rate+'%예요. 엘리트부터 깨면서 다른 포켓몬을 더 모으세요.</p></section>':steps?'<section><h2>'+(plan.rate>=goalRate?easier?"이 순서로 키우면 도전할 만해요":"이 순서로 키우면 깰 수 있어요":"여기까지 키워도 아직 어려워요")+'</h2>'+hard+'<p class="muted">'+(r.team.length?"승률이 "+r.now+"%에서 "+plan.rate+"%로 올라가요. ":"")+"들인 노력에 비해 승률이 많이 오르는 일부터 적었어요.</p><ol class=\"route\">"+steps+'</ol></section>':"")+
    '<section><h2>목표 파티</h2><p class="muted">'+(plan.rate>=goalRate?"":"모두 랭크 5까지 올려도 ")+"승률 "+plan.rate+'%</p>'+worldRule+rule+card(final,goal)+allyHtml+'</section>'+(r.team.length&&r.now>0?'<section><h2>지금 가장 강한 파티</h2><p class="muted">승률 '+r.now+'%</p>'+card(r.team,now)+'</section>':"")+
    '<p class="source">게임 v0.6.42 규칙으로 단계마다 1,000번 싸운 결과예요. 승률 '+goalRate+'%가 넘으면 '+(easier?"도전할 만하다고":"깰 수 있다고")+' 봤어요.</p>';
}
$("#raid-kind").innerHTML=Object.entries(RAID_KINDS).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join("");
document.querySelectorAll(".raid-type select").forEach((s,i)=>s.addEventListener("change",()=>{const types=worldPicks();types[i]=s.value;state.raid={...state.raid,types};save();draw()}));
$("#raid-kind").addEventListener("change",e=>{state.raid={...state.raid,kind:e.target.value,id:undefined};save();draw()});
$("#raid-boss").addEventListener("change",e=>{state.raid={...state.raid,id:Number(e.target.value)};save();draw()});
document.addEventListener("click",e=>{const b=e.target.closest("[data-stage]");if(!b)return;state.raid={...state.raid,stage:b.dataset.stage};save();draw("missing");scrollTo({top:0})});
$("#raid-stage").addEventListener("change",e=>{state.raid={...state.raid,stage:e.target.value};save();draw()});

// 이 화면에서 버튼으로 시작하는 계산. drawPost와 drawTarget이 채운다.
let calc=null,outdated=false;
// Box나 규칙이 바뀌기 전의 결과는 이미 끝낸 일을 다시 시키므로 보여주지 않고, 그 자리에서 다시 계산한다.
const freshOnly=last=>{if(last&&!last.fresh){outdated=true;return null}return last};
const lastCalc=(slot,key)=>freshOnly(storedCalc(slot,key));
function mergeCalc(parts,first){
  const done=parts.map(p=>p.last).filter(Boolean),ats=done.map(l=>l.at).filter(Boolean),partial=done.length<parts.length;
  return {parts,first,outdated,last:done.length?{at:ats.length===done.length?Math.min(...ats):0,fresh:!partial&&done.every(l=>l.fresh),partial}:null};
}
const ask=error=>{if(calc)askCalc($("#calc"),{...calc,error},()=>draw(true))};
function cancelCalc(){
  dailyWorker?.terminate();raidWorker?.terminate();raidJob++;
  if(simWaiting.size){simWorker?.terminate();simWorker=null;simWaiting.clear()}
}
// 바뀐 것만 계산한다. 모두 그대로면 전부 다시 계산한다.
async function runCalc(turn,changed=false){
  const stale=calc.parts.filter(p=>!p.last?.fresh),parts=stale.length?stale:calc.parts,all=parts.reduce((n,p)=>n+p.weight,0),bar=$("#calc");
  let from=0;const spans=parts.map(p=>{const s=[from/all,p.weight/all];from+=p.weight;return s});
  bar.hidden=false;const set=track(bar,parts.flatMap((p,i)=>p.steps.map(([v,text])=>[spans[i][0]+v*spans[i][1],text])),{note:changed?"Box나 게임 규칙이 바뀌어서 새로 계산하고 있어요":"결과는 저장돼서 새로고침해도 남아요"});
  const show=async save=>{if(turn!==drawing)return;save();await paint(turn)};
  try{
    for(const [i,p] of parts.entries()){
      const save=await p.run(v=>{if(turn===drawing)set(spans[i][0]+v*spans[i][1])},show);
      if(turn!==drawing)return;
      await show(save);
    }
    if(turn===drawing)ask();
  }catch(e){console.error(e);if(turn===drawing){cancelCalc();ask("계산하지 못했어요. 다시 눌러 주세요.")}}
}
async function paint(turn){
  calc=null;dailyInput=null;outdated=false;
  const html=await (phase==="story"?drawStory(turn):phase==="target"?drawTarget(turn):drawPost(turn));
  if(html===null||turn!==drawing)return false;
  $("#plan").innerHTML=html;
  if(dailyInput)paintDaily(dailyInput);
  const at=$("#plan .steps .at");if(at)at.parentElement.scrollLeft=at.offsetLeft-at.parentElement.offsetLeft-20;
  return true;
}
// run이 true면 다시 계산하고, "missing"이면 저장한 결과가 없을 때만 계산한다.
async function draw(run=false){
  const turn=++drawing;cancelCalc();$("#calc").hidden=true;
  document.querySelectorAll("[data-phase]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.phase===phase)));
  $("#cleared-field").hidden=phase==="target";document.querySelectorAll(".target-field").forEach(el=>{el.hidden=phase!=="target"});if(phase!=="target")document.querySelectorAll(".raid-type").forEach(el=>{el.hidden=true});
  const mons=box?.mons||[];
  $("#box-link").textContent=box?"내 Box "+mons.length+"마리":"내 Box 불러오기";
  $("#cleared").value=String(state.cleared??"");
  $("#plan").setAttribute("aria-labelledby","tab-"+phase);
  try{
    if(!await paint(turn)||!calc)return;
    if(run===true||run&&!calc.last||calc.outdated)runCalc(turn,calc.outdated);else ask();
  }catch(e){
    console.error(e);
    if(turn===drawing)$("#plan").innerHTML='<p class="notice">로드맵 자료를 불러오지 못했어요. 새로고침해 주세요.</p>';
  }
}
function setCleared(n){state.cleared=n;save();if(n>=g.LAST_CHAPTER)phase="post";draw()}
$("#cleared").innerHTML='<option value="" disabled>골라 주세요</option><option value="0">이제 시작해요</option>'+g.REGIONS.map(r=>'<optgroup label="'+r.name+'">'+story.slice(r.first-1,r.last).map(c=>'<option value="'+c.no+'">'+window.pkChapter(c.no)+' · '+esc(c.label)+'</option>').join("")+'</optgroup>').join("");
$("#cleared").addEventListener("change",e=>{phase="story";setCleared(Number(e.target.value))});
$("#starter").addEventListener("change",e=>{const key=g.regionOf(Math.min(g.LAST_CHAPTER,(state.cleared??0)+1)).key;if(e.target.value)state.starters[key]=Number(e.target.value);else delete state.starters[key];save();draw()});
document.querySelector(".setup .seg").addEventListener("click",e=>{const b=e.target.closest("[data-phase]");if(b){phase=b.dataset.phase;draw()}});
$("#roadmap").addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  if(b.dataset.clear)setCleared(Number(b.dataset.clear));
  else if(b.dataset.go){phase=b.dataset.go;draw()}
  else if(b.dataset.caught){state.caught=[...new Set([...state.caught,Number(b.dataset.caught)])];save();draw()}
  else if("uncatch" in b.dataset){state.caught=[];save();draw()}
  else if(b.dataset.sim){saveSimTeam(b.dataset.team==="elite"?eliteMembers:b.dataset.team==="candy"?candyTeam.map(raw=>({raw})):simMembers);location.href="./simulator.html?"+b.dataset.sim+"&fromBox=1"}
});
addEventListener("storage",e=>{if(e.key===BOX_KEY){box=readBox();draw()}});
draw();
// 게임에서 북마크로 막 넘어왔을 때 한 번만 알린다.
try{
  const u=JSON.parse(sessionStorage.getItem("pokecatch-box-updated"));sessionStorage.removeItem("pokecatch-box-updated");
  if(Number.isInteger(u?.count)){const more=u.count-u.before;$("#updated").textContent="내 Box를 "+u.count+"마리로 바꿨어요."+(more>0?" 지난번보다 "+more+"마리 늘었어요.":"")+" 스토리 이후와 목표 레이드는 새 Box로 다시 계산해요.";$("#updated").hidden=false}
}catch{}
