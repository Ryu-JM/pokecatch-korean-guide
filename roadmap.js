import * as g from "./engine/utils/growthRoadmap.mjs";
import {dexNeed,targetRoute} from "./engine/utils/targetRoute.mjs";
import {$,BOX_KEY,dex,dexLink,esc,img,load,partyHtml,pokedex,read,readBox,tone,typeKo} from "./site-common.mjs";

const STATE_KEY="pokecatch-roadmap-v1",SIM_KEY="pokecatch-box-simulator-team-v1";
const statKo={atk:"공격",spa:"특수공격",def:"방어",spd:"특수방어",spe:"스피드"};
const place=text=>window.pkHabitatKo(text,pokedex.list);
// 받침에 맞는 조사. 이름이 한글로 끝나지 않으면 받침 없는 쪽을 쓴다.
const josa=(word,pair)=>{const c=(word.match(/[가-힣](?=[^가-힣]*$)/)?.[0]||"가").charCodeAt(0)-0xac00,[a,b]=pair.split("/");return word+(c%28?a:b)};

let box=readBox();
const saved=read(STATE_KEY,{}),state={cleared:Number.isInteger(saved.cleared)&&saved.cleared>=0&&saved.cleared<=g.LAST_CHAPTER?saved.cleared:null,starters:saved.starters||{},caught:Array.isArray(saved.caught)?saved.caught:[]};
const query=new URLSearchParams(location.search),asked=Number(query.get("target"));
state.target=dex.byId.has(asked)?asked:dex.byId.has(saved.target)?saved.target:null;
// 랭크를 고른 적이 없으면 지금 가진 개체의 다음 랭크를 목표로 한다.
const nextRank=id=>Math.min(5,(g.indexBox(box?.mons).get(id)?.rank??0)+1),askedRank=query.has("rank")?Number(query.get("rank")):dex.byId.has(asked)?NaN:saved.targetRank;
state.targetRank=Number.isInteger(askedRank)&&askedRank>=0&&askedRank<=5?askedRank:nextRank(state.target);
let phase=dex.byId.has(asked)?"target":(state.cleared??0)>=g.LAST_CHAPTER?"post":"story";
const save=()=>{try{localStorage.setItem(STATE_KEY,JSON.stringify(state))}catch{}};

const story=(await load("story-chapters")).chapters,PLAN=await load("growth-plan");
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
  const team=members.map(m=>m.state==="ready"||m.state==="train"?{...m.mine,taste:Object.entries(m.mine.up||{}).sort((a,b)=>b[1]-a[1])[0]?.[0]||""}:{id:m.id,level:m.level,rank:0,shiny:false,taste:""});
  try{localStorage.setItem(SIM_KEY,JSON.stringify(team))}catch{}
}
const unlockHtml=cleared=>{
  const next=PLAN.unlocks.find(u=>u.after>cleared);
  return next?'<p class="unlock">다음에 열리는 콘텐츠: <b>'+next.name+'</b> (Ch.'+next.after+' 클리어)</p>':"";
};
const boxHint=()=>box?"":'<p class="notice">내 Box가 없어서 처음 시작하는 기준으로 보여드려요. '+link("./tools/box.html","Box를 불러오면")+' 가진 포켓몬에 맞춰 바뀝니다.</p>';

let drawing=0,simMembers=[],eliteMembers=[];
async function drawStory(turn){
  const cleared=state.cleared??0;
  if(cleared>=g.LAST_CHAPTER)$("#starter-field").hidden=true;
  if(cleared>=g.LAST_CHAPTER){hero({id:718,title:"스토리를<br>모두 깼어요",text:"이제 전설을 모으고 정예에 도전할 차례예요.",buttons:'<button type="button" class="btn main" data-go="post">스토리 이후 진행 보기</button>'});return ""}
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
    '<section><h2>'+region.name+' 지방</h2>'+strip(story.slice(region.first-1,region.last).map(c=>({no:c.no,name:c.label,done:c.no<=cleared,now:c.no===no})))+unlockHtml(cleared)+'</section>'+
    '<p class="source">게임 v0.6.21 시뮬레이션 자료예요. 실제와 다를 수 있어요.</p>';
}
const strip=stops=>'<ol class="strip'+(stops[0].id?"":" steps")+'" tabindex="0">'+stops.map(s=>s.id?'<li><a href="'+dexLink(s.id)+'" style="--c:'+tone(s.id)+'">'+img(s.id,104)+esc(s.name)+'</a></li>':'<li class="'+(s.now?"at":s.done?"done":"")+'"'+(s.now?' aria-current="step"':"")+'><b>'+s.no+'</b>'+esc(s.name)+(s.done?" 완료":"")+'</li>').join("")+'</ol>';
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
const whereIn=(places,id)=>{const p=dex.byId.get(id),x=places.find(l=>l.num===id)||places.find(l=>l.num===p?.num);return x?x.region+" "+x.locationKo+(x.weather&&x.weather!=="무관"?" · "+x.weather:"")+(x.unlock?" · "+x.unlock.replace(/ · $/,""):""):"배회 전설 · 지역을 돌아다니며 만나요"};
async function drawPost(turn){
  const [snowball,legend,rank,taste,shiny,places,caves]=await Promise.all(["snowball","legend-challenges-v2-lite","rank-priority","taste-priority","shiny-priority","legendaries","underground-growth-sim"].map(load));
  if(turn!==drawing)return null;
  $("#starter-field").hidden=true;
  const manual=state.caught.filter(id=>dex.byId.has(id)).map(id=>({id,level:100,rank:0,shiny:false,up:{},manual:true})),owned=g.indexBox([...(box?.mons||[]),...manual.filter(m=>!box?.mons.some(x=>x.id===m.id))]);
  const C=g.cavePlan(caves,owned,dex,PLAN.cave.goalRank),L=g.legendPlan({snowball,bosses:legend.bosses,owned,dex,firstTeam:PLAN.firstLegendTeam}),R=g.rankPlan(rank,owned,dex,{...PLAN.rank,skip:new Set(C.members.map(m=>m.id))}),T=g.tastePlan(taste,owned,dex),S=g.shinyPlan(shiny,box,dex),E=g.elitePlan(snowball,legend.bosses,owned,dex);
  const e=await rateElites(E.next),goal=L.next[0],allReady=goal?.members.every(m=>m.state==="ready")&&!NO_SIM.has(goal.foeId);
  const mineRate=allReady?(await simulateAll([{mode:goal.kind==="roam"?"roam":"zone",target:goal.foeId,tier:0,team:goal.members.map(m=>g.simMember({...g.eliteMember(m.id,owned,dex)}))}]))?.[0]:null;
  if(turn!==drawing)return null;
  const path=[["legends","전설 모으기",L.done,L.total],["cave","지하 통로 팀 키우기",C.done,C.total],["grow","핵심 포켓몬 키우기",R.done,R.total],["elite","정예 이기기",E.done,E.total]];
  const at=path.findIndex(p=>p[2]<p[3]);
  const pathHtml='<ol class="path">'+path.map(([id,name,done,total],i)=>'<li class="'+(done>=total?"done":i===at?"at":"")+'"><a href="#'+id+'"><b>'+(i+1)+'</b><span>'+name+'<small>'+(done>=total?"완료":done+"/"+total)+'</small></span></a></li>').join("")+'</ol>';
  const head=(n,title,why)=>'<div class="step-head"><b>'+n+'</b><div><h2>'+title+'</h2><p class="muted">'+why+'</p></div></div>';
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
    const [spot,...unlock]=whereIn(places,goal.foeId).split(" · ").filter(x=>!x.startsWith("보유:"));
    hero({id:goal.foeId,title:"다음은<br>"+esc(dex.name(goal.foeId)),text:esc(spot+(unlock.length?". "+unlock.join(" · "):"")),rate:mineRate??goal.team.winRate,rateLabel:mineRate!=null?"내 Box로 싸우면":"파티가 Lv.100이면",buttons:'<button type="button" class="btn main" data-caught="'+goal.foeId+'">잡았어요</button>'+(NO_SIM.has(goal.foeId)?"":'<button type="button" class="btn" data-sim="mode='+(goal.kind==="roam"?"roam":"zone")+'&target='+goal.foeId+'">시뮬레이션</button>')});
  }else hero({id:first,title:"전설은<br>다 모았어요",text:L.blocked.length?"남은 전설은 선행 포켓몬이 필요해요: "+esc(listNames(L.blocked.map(s=>s.foeId))):"이제 핵심 포켓몬을 키우고 정예에 도전하세요.",buttons:'<a class="btn main" href="#grow">키울 포켓몬 보기</a>'});
  const notices=boxHint()+early;
  const strips=L.next.length>1?'<h3>그다음 전설</h3>'+strip(L.next.slice(1,11).map(s=>({id:s.foeId,name:dex.name(s.foeId)}))):"";
  const undo=state.caught.length?'<button type="button" class="quiet" data-uncatch>직접 체크한 '+state.caught.length+'마리 되돌리기</button>':"";
  const party='<section id="legends">'+head(1,"전설 모으기","전설은 뒤에 나올 정예 파티의 재료예요. "+L.total+"마리 중 "+L.done+"마리를 모았어요.")+(goal?'<h3>지금은 '+esc(dex.name(goal.foeId))+' <small>'+(!box?"Lv.100 기준 파티":need.length?goal.ready+"/"+goal.members.length+"마리 준비됨":"파티가 모두 준비됐어요")+'</small></h3>'+partyHtml(goal.members,legendLabel).replace('class="party"','class="party six"'):"")+strips+undo+'</section>';
  const elite=e?'<section id="elite">'+head(4,"정예 이기기","이기면 새 폼을 얻어요. 가진 포켓몬으로 가장 적게 키워서 이길 수 있는 상대예요.")+'<div class="party-head"><div><h3>'+esc(eliteName)+'</h3><p>'+(e.hasBoss||!box?"":"먼저 "+esc(josa(dex.name(e.id),"을/를"))+" 잡아야 해요. ")+"이기면 "+esc(dex.name(e.form))+" 폼을 얻어요. "+(e.now!=null?"지금 승률은 "+e.now+"%":box?"아직 없는 포켓몬이 있어요":"")+(e.now>=80?"예요. 바로 도전하세요.":e.goal!=null?(e.now!=null?"이고, ":box?". ":"")+"전원 Lv.100, 맛 보정, 랭크 1이면 "+e.goal+"%예요.":"")+'</p></div><button type="button" class="btn" data-sim="mode=elite&target='+e.id+'&tier='+e.elite+'" data-team="elite">시뮬레이션</button></div>'+partyHtml(e.members.map(m=>eliteLabel(m)==="준비됨"?m:{...m,state:m.state==="ready"?"train":m.state}),eliteLabel).replace('class="party"','class="party six"')+'</section>':"";
  const caveLabel=m=>m.done?"랭크 "+m.rank+" 완성":m.state==="catch"?(box?"미보유 · ":"")+"랭크 "+PLAN.cave.goalRank:m.state==="evolve"?(dex.byId.get(m.id).category==="mega"?"메가진화 후 랭크 ":"진화 후 랭크 ")+PLAN.cave.goalRank:"랭크 "+m.rank+" → "+PLAN.cave.goalRank;
  const cave='<section id="cave">'+head(2,"지하 통로 팀 키우기",C.done===C.total?"첫 팀을 완성했어요. 이 팀이 버는 보석으로 두 번째 팀을 키우세요.":"랭크업에 쓰는 보석이 여기서 나와요. 이 세 마리만 먼저 랭크 "+PLAN.cave.goalRank+"까지 올리세요.")+partyHtml(C.members.map(m=>({...m,state:m.done?"ready":"train"})),m=>caveLabel(C.members.find(x=>x.id===m.id)))+'</section>';
  const growHtml='<section id="grow">'+head(3,"핵심 포켓몬 키우기","여러 콘텐츠에 두루 쓰이는 포켓몬이에요. 보석이 남으면 위에서부터 키우세요.")+'<ol class="todo">'+(grow.join("")||'<li><span></span><div>추천할 육성이 남아 있지 않아요.</div></li>')+'</ol></section>';
  return (notices?'<div>'+notices+'</div>':"")+pathHtml+party+cave+growHtml+elite+
    '<p class="source">게임 v0.5.21~v0.6.292 자료와 여러 공략을 종합한 추천이에요. 최신 버전과 다를 수 있어요.</p>';
}
/* ---------- 목표 포켓몬 ---------- */
const itemKo={"Thunder Stone":"천둥의돌","Moon Stone":"달의돌","Fire Stone":"불꽃의돌","Leaf Stone":"리프의돌","Sun Stone":"태양의돌","Water Stone":"물의돌","Ice Stone":"얼음의돌","Shiny Stone":"빛의돌","Dusk Stone":"어둠의돌","Dawn Stone":"각성의돌","Soothe Bell":"평온의방울","King’s Rock":"왕의징표석","Link Cable":"연결의끈","Metal Coat":"금속코트",Protector:"프로텍터","Dragon Scale":"용의비늘",Electirizer:"에레키부스터",Magmarizer:"마그마부스터","Razor Fang":"예리한이빨","Razor Claw":"예리한손톱","Shed Shell":"아름다운허물","Prism Scale":"고운비늘","Reaper Cloth":"영계의천","Deep Sea Tooth":"심해의이빨","Deep Sea Scale":"심해의비늘","Oval Stone":"둥글둥글돌",Sachet:"향기주머니","Whipped Dream":"휘핑팝"};
const evolveKo=text=>{
  const item=/^Item: (.+)$/.exec(text)?.[1],lv=/^Lv\.(\d+)/.exec(text)?.[1],mate=/Level up with (.+) in party/.exec(text)?.[1];
  if(item)return josa(itemKo[item]||item,"을/를")+" 쓰면 진화해요.";
  if(mate)return "파티에 "+josa(pokedex.list.find(p=>p.name===mate)?.nameKo||mate,"을/를")+" 넣고 레벨을 올리면 진화해요.";
  if(lv)return "Lv."+lv+(/Daytime/.test(text)?", 낮에":/Nighttime/.test(text)?", 밤에":/upside/.test(text)?"에 기기를 뒤집으면":/Rain/.test(text)?", 비나 안개가 낄 때":"에")+" 진화해요.";
  return "진화 조건은 도감에서 확인하세요.";
};
const megaKo=s=>{
  const m=s.method,base=dex.name(s.base),places=(m.places||[]).map(x=>esc(place(x))).join(" 또는 ");
  if(s.raid)return esc(s.raid.placeKo+" 메가 레이드("+s.raid.weatherKo+")에서 이기면 메가스톤이 나와요. 확률은 3%부터 시작해요.");
  return ({wild:"야생 "+esc(base)+" 계열을 쓰러뜨리면 메가스톤이 나와요. 확률은 "+m.chance+"%부터 시작해요."+(places?" 장소: "+places+".":""),rank5:"랭크 5인 "+esc(josa(base,"을/를"))+" 한 마리 만들면 메가스톤을 받아요. 메가진화는 랭크 0인 다른 개체로 하세요.",
    tower:"배틀 타워 "+m.floor+"층에 도달하면 메가스톤을 받아요.",eggs:esc(josa(base,"을/를"))+" 보육원에 두고 알 25개를 부화시키면 메가스톤을 받아요.",hatch:esc(josa(base,"을/를"))+" 알에서 부화시키면 메가스톤을 받아요.",
    geode:"지하 통로 150층부터 나오는 최고급 지오드에서 10% 확률로 메가스톤이 나와요.",coin:"미르게임코너 코인 푸셔 경품으로 메가스톤을 받아요.",battle:places+"에서 "+esc(josa(base,"을/를"))+" 데리고 싸우면 메가스톤이 나와요. 확률은 1%부터 시작해요.",
    korrina:"마스터타워에서 코르니를 이기면 메가스톤을 받아요."})[m.kind]||"메가스톤 획득 조건은 도감에서 확인하세요.";
};
const GEM_PRICE={legendary:1000,rare:340,uncommon:170};
const lackText=members=>{const lack=members.filter(m=>m.state!=="ready"&&!m.mine?.planned);return lack.length?members.length-lack.length+"/"+members.length+"마리 준비됨":"파티가 모두 준비됐어요"};
const plannedParty=members=>members.map(m=>m.mine?.planned?{...m,state:"train",planned:true}:m);
const routeLabel=m=>m.planned?"앞 단계에서 얻음":legendLabel(m);
async function drawTarget(turn){
  $("#starter-field").hidden=true;
  $("#target").value=state.target?dex.name(state.target):"";$("#target-rank").value=String(state.targetRank);
  if(!state.target){hero({id:646,title:"목표 포켓몬을<br>골라 주세요",text:"위에서 포켓몬과 랭크를 고르면, 내 Box에서 거기까지 가는 순서를 보여드려요.",buttons:""});return boxHint()}
  const [snowball,legend,rank,places,mega,raids]=await Promise.all(["snowball","legend-challenges-v2-lite","rank-priority","legendaries","mega-raid-challenges-lite","chapter-raids"].map(load));
  if(turn!==drawing)return null;
  const manual=state.caught.filter(id=>dex.byId.has(id)&&!box?.mons.some(x=>x.id===id)).map(id=>({id,level:100,rank:0,shiny:false,up:{},manual:true})),owned=g.indexBox([...(box?.mons||[]),...manual]);
  const r=targetRoute({target:state.target,goalRank:state.targetRank,owned,dex,snowball,bosses:legend.bosses,megaBosses:mega.bosses,chapterRaids:raids.raids,rankTable:rank.rankTable}),name=esc(dex.name(r.target)),mine=r.mine;
  // 지금 내 Box로 바로 싸울 수 있는 단계만 다시 계산한다.
  const fights=r.steps.filter(s=>s.type==="legend"&&!NO_SIM.has(s.id)&&s.members.every(m=>m.state==="ready"&&!m.mine.planned)&&s.id<10000);
  const rates=await simulateAll(fights.map(s=>({mode:s.kind==="roam"?"roam":"zone",target:s.id,tier:0,team:s.members.map(m=>g.simMember({...g.eliteMember(m.id,owned,dex)}))})));
  fights.forEach((s,i)=>{s.mineRate=rates?.[i]??null});
  for(const s of r.steps)if(s.type==="elite"&&s.row)s.best=await rateElites([s.row]);
  if(turn!==drawing)return null;
  const price=GEM_PRICE[dex.byId.get(r.target).rarity],fight=(s,go)=>'<details'+(s===r.steps[0]?" open":"")+'><summary>파티 보기 · '+lackText(s.members)+'</summary>'+partyHtml(plannedParty(s.members),routeLabel)+'<p class="muted">'+(s.mineRate!=null?"내 Box로 싸우면 승률 "+s.mineRate:"모두 Lv.100이면 승률 "+s.team.winRate)+'%</p></details>';
  const unlock=id=>places.find(l=>l.num===id)?.unlock||"";
  const dexText=n=>n.types.length?(n.to?"도감 "+n.to+"번까지의 ":n.region+" 도감의 ")+n.types.join("·")+" 타입을 모두":n.region+" 도감을 모두";
  // 왜 먼저 잡아야 하는지를 다음 목표의 출현 조건에서 찾는다.
  const reason=s=>{
    const next=esc(josa(dex.name(s.why),"을/를")),text=unlock(s.why),need=dexNeed(text,owned,dex,s.why);
    if(need?.ids.has(s.id))return next+" 만나려면 "+esc(dexText(need))+" 등록해야 하는데, "+esc(dex.name(s.id))+"도 여기에 들어가요.";
    if(dex.byId.get(s.why).num===dex.byId.get(s.id).num)return esc(dex.name(s.why))+" 폼의 바탕이 되는 포켓몬이에요.";
    return next+" 만나려면 먼저 가지고 있어야 해요.";
  };
  const view={
    legend:s=>{
      const text=whereIn(places,s.id),need=dexNeed(text,owned,dex,s.id),spot=text.split(" · ")[0],how=text.split(" · ").slice(1).filter(x=>!x.startsWith("보유:")&&!/도감|퍼즐/.test(x)&&/[.%]/.test(x)).join(" ");
      return [esc(dex.name(s.id))+" 잡기",(s.why?reason(s)+"<br>":"")+esc("장소: "+spot+(how?". "+how.replaceAll("엘리트","정예"):""))+(need?"<br>"+esc(dexText(need))+" 등록해야 나타나요."+(need.missing.length?" 지금 내 Box에 없는 종은 "+need.missing.length+"종이에요. 이미 등록했다면 넘어가세요.":""):/퍼즐/.test(text)?"<br>유적의 퍼즐을 풀어야 나타나요.":""),fight(s)];
    },
    elite:s=>{const e=s.best;return ["정예 "+["","I","II","III","IV","V"][s.elite]+" "+esc(dex.name(s.id))+" 이기기","이겨야 "+esc(dex.name(s.form))+" 폼이 열려요."+(e?(e.now!=null?" 지금 승률은 "+e.now+"%예요.":"")+(e.goal!=null&&!(e.now>=80)?" 전원 Lv.100, 맛 보정, 랭크 1이면 "+e.goal+"%예요.":""):""),e?'<details'+(s===r.steps[0]?" open":"")+'><summary>파티 보기</summary>'+partyHtml(e.members.map(m=>eliteLabel(m)==="준비됨"?m:{...m,state:m.state==="ready"?"train":m.state}),eliteLabel)+'</details>':""]},
    megaRaid:s=>[esc(dex.name(s.id))+" 잡기","화요일에 열리는 전설 메가 레이드에서 이기면 1% 확률로 잡혀요. 이번 주 보스는 홈에서 확인하세요.",fight(s)],
    mega:s=>[esc(josa(dex.name(s.base),"을/를"))+" 메가진화",megaKo(s)+" 랭크를 올리면 메가진화할 수 없으니 랭크업보다 먼저 하세요."],
    wild:s=>[esc(dex.name(s.id))+(s.again?" 한 마리 더 잡기":" 잡기"),(s.again?"가진 개체는 이미 랭크를 올려서 메가진화할 수 없어요. ":"내 Box에 이 계열이 없어요. ")+(s.spots.length?s.spots.slice(0,2).map(x=>esc(place(x))).join(" 또는 "):link(dexLink(s.id),"도감에서 획득 조건 보기"))],
    evolve:s=>[esc(josa(dex.name(s.from),"을/를"))+" "+esc(dex.name(s.id))+"로 진화",(s.mine?"내 Box에 "+esc(dex.name(s.from))+" Lv."+s.mine.level+(s.mine.shiny?" 이로치":"")+" 개체가 있어요. ":"")+esc(evolveKo(s.condition))],
    rank:s=>["랭크 "+s.from+" → "+s.to,"같은 타입 보석 "+s.gems+"개가 필요해요."+(price?" 조각으로 사면 "+(s.gems*price).toLocaleString("ko-KR")+"개예요.":"")+" 보석은 지하 통로에서 모아요.",'<ol class="ladder">'+s.ladder.map(x=>'<li><b>랭크 '+x.rank+'</b>보석 '+x.gems+'개<br>능력치 '+x.stat+'</li>').join("")+'</ol>'],
    level:s=>["Lv.100까지 키우기",s.from?"지금 Lv."+s.from+"이에요.":state.targetRank>(mine?.rank??0)?"랭크를 올릴 때마다 레벨이 "+rank.mechanics.resetLevel+"로 돌아가서 마지막에 다시 키워요.":"잡은 뒤에 레벨을 올려 주세요."],
    taste:s=>[statKo[s.stat]+" 맛 보정 "+s.have+" → "+s.need,"포록을 먹이면 "+statKo[s.stat]+"이 최대 20% 올라요."]
  };
  const html=r.steps.map((s,i)=>{const [title,why,more=""]=view[s.type](s);return '<li class="'+(i?"":"at")+'"><b class="no">'+(i+1)+'</b>'+window.pkImage(s.id,dex.name(s.id),96)+'<div>'+(i?"":'<span class="tag">지금 할 일</span>')+'<h3>'+title+'</h3><p class="why">'+why+'</p>'+more+'</div></li>'}).join("");
  const doneText=r.done.length?'<p class="muted">필요한 '+esc(josa(listNames(r.done,6),"은/는"))+' 이미 내 Box에 있어서 뺐어요.</p>':"";
  hero({id:r.target,title:name+"<br>"+(r.goalRank?"랭크 "+r.goalRank+(r.steps.length?"까지":" 완성"):mine?"키우기":"얻기"),text:mine?"지금 내 Box에 랭크 "+mine.rank+", Lv."+mine.level+(mine.shiny?" 이로치":"")+" 개체가 있어요."+(mine.rank>r.goalRank?" 목표 랭크는 이미 넘었어요.":""):box?"아직 내 Box에 없어요. 얻는 것부터 시작해요.":"Box가 없어서 처음부터 얻는 순서로 보여드려요.",big:r.steps.length?r.steps.length+"단계 남음":"모두 끝났어요",rateLabel:r.gems?"보석 "+r.gems+"개 필요":"목표까지",buttons:link(dexLink(r.target),"도감 보기")});
  simMembers=[];
  return boxHint()+(html?'<section><h2>'+name+' 성장 루트</h2>'+doneText+'<ol class="route">'+html+'</ol></section>':"")+'<p class="source">전설 순서는 게임 v0.6.1, 랭크 비용은 v0.6.01 자료예요. 최신 버전과 다를 수 있어요.</p>';
}
$("#target-list").innerHTML=pokedex.list.map(p=>'<option value="'+esc(dex.name(p.id))+'">').join("");
$("#target-rank").innerHTML=[0,1,2,3,4,5].map(n=>'<option value="'+n+'">랭크 '+n+'</option>').join("");
$("#target").addEventListener("change",e=>{
  const q=e.target.value.trim(),hit=pokedex.list.find(p=>dex.name(p.id)===q)||pokedex.list.find(p=>p.name.toLowerCase()===q.toLowerCase())||(q&&pokedex.list.find(p=>dex.name(p.id).startsWith(q)));
  if(!hit){e.target.setCustomValidity("목록에 있는 포켓몬을 골라 주세요.");e.target.reportValidity();return}
  e.target.setCustomValidity("");state.target=hit.id;save();draw();
});
$("#target").addEventListener("input",e=>e.target.setCustomValidity(""));
$("#target-rank").addEventListener("change",e=>{state.targetRank=Number(e.target.value);save();draw()});

async function draw(){
  const turn=++drawing;
  document.querySelectorAll("[data-phase]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.phase===phase)));
  $("#cleared-field").hidden=phase==="target";document.querySelectorAll(".target-field").forEach(el=>{el.hidden=phase!=="target"});
  const mons=box?.mons||[];
  $("#box-link").textContent=box?"내 Box "+mons.length+"마리":"내 Box 불러오기";
  $("#cleared").value=String(state.cleared??"");
  $("#plan").setAttribute("aria-labelledby","tab-"+phase);
  try{
    const html=await (phase==="story"?drawStory(turn):phase==="target"?drawTarget(turn):drawPost(turn));
    if(html===null||turn!==drawing)return;
    $("#plan").innerHTML=html;
    const at=$("#plan .steps .at");if(at)at.parentElement.scrollLeft=at.offsetLeft-at.parentElement.offsetLeft-20;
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
$("#roadmap").addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  if(b.dataset.clear)setCleared(Number(b.dataset.clear));
  else if(b.dataset.go){phase=b.dataset.go;draw()}
  else if(b.dataset.caught){state.caught=[...new Set([...state.caught,Number(b.dataset.caught)])];save();draw()}
  else if("uncatch" in b.dataset){state.caught=[];save();draw()}
  else if(b.dataset.sim){saveSimTeam(b.dataset.team==="elite"?eliteMembers:simMembers);location.href="./simulator.html?"+b.dataset.sim+"&fromBox=1"}
});
addEventListener("storage",e=>{if(e.key===BOX_KEY){box=readBox();draw()}});
draw();
