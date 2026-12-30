import {parseBox} from "./engine/utils/box.mjs";
import targets from "./engine/data/win-targets.json" with {type:"json"};
import {askCalc,lastCalc,saveCalc} from "./calc-store.mjs";
import {caveNames,caveTypes} from "./cave-names.mjs";
import {parisDay,readFriends,saveFriends} from "./friend-mons.mjs";
import {attachPicker,createSearch} from "./pokemon-picker.mjs";
import {track} from "./progress.mjs";
import {TEAM,readUsed,saveUsed} from "./under-used.mjs";
import rules from "./engine/data/win-rules.json" with {type:"json"};
import {$,BOX_KEY,dex,dexLink,esc,pokedex,readBox,tone} from "./site-common.mjs";

const STATE_KEY="pokecatch-underground-v1";
const CAVE_TONE={flooded:"water",volcanic:"fire",crystal:"psychic",dark:"dark",ancient:"fairy",galleries:"normal",lush:"grass",industrial:"steel",frozen:"ice",ossuary:"ground",hideout:"fighting",meteor:"dragon"};
// 재화. 주얼은 같은 등급 원석 하나를 하나로 센다. 가격은 조각으로 살 때 값이다.
const amount=i=>plan=>plan.geodes[i];
const GOALS={eq:["전체 (조각으로 환산)","조각",p=>p.eq],g2:["드문 주얼 (조각 340개)","드문 주얼",amount(2)],g1:["조금 드문 주얼 (조각 170개)","조금 드문 주얼",amount(1)],g0:["흔한 주얼 (조각 100개)","흔한 주얼",amount(0)],g3:["전설의 주얼 (조각 1,000개)","전설의 주얼",amount(3)],g4:["지존의 주얼 (조각 5,000개)","지존의 주얼",amount(4)],shards:["조각","조각",p=>p.shards]};
const saved=(()=>{try{return JSON.parse(localStorage.getItem(STATE_KEY))||{}}catch{return {}}})();
const state={caves:Array.isArray(saved.caves)?saved.caves.filter(k=>caveNames[k]):[],goal:GOALS[saved.goal]?saved.goal:"eq",by:["hour","day"].includes(saved.by)?saved.by:"mix",night:saved.night===true};
const save=()=>{try{localStorage.setItem(STATE_KEY,JSON.stringify(state))}catch{}};

let current=false,raw=readBox(),box=null,rows=[],mons=[],picked=null,run=0,workers=[],busy=false;
try{if(raw)box=parseBox(JSON.stringify(raw))}catch(e){console.error(e)}
const friends=readFriends();friends.mons=friends.mons.filter(m=>dex.byId.has(m.id));
const cave=box?.underground,slots=cave?.slots??4,trips=[0,8,9,10,10][slots];
// 오늘 보낸 포켓몬(gone.mons, 친구는 내 Box 뒤의 번호)과 보낸 횟수. 저장할 때는 Box 파일의 순서로 바꾼다.
const rawIndex=(raw?.mons??[]).flatMap((m,i)=>Object.hasOwn(rules.stats,m.id)?[i]:[]),own=box?.mons.length??0;
const gone=(()=>{const s=readUsed();return {count:cave?Math.min(s.count,trips):0,mons:new Set(cave?[...s.mons.map(i=>rawIndex.indexOf(i)).filter(i=>i>=0),...s.friends.filter(i=>friends.mons[i]).map(i=>own+i)]:[])}})();
const keepGone=()=>saveUsed({count:gone.count,mons:[...gone.mons].filter(i=>i<own).map(i=>rawIndex[i]),friends:[...gone.mons].filter(i=>i>=own).map(i=>i-own)});
const left=()=>Math.max(0,trips-gone.count),need=()=>gone.count?1:slots;
const starts=targets.underground.starts.filter(f=>f<=Math.max(1,cave?.best??1));

// 예전에 가져온 Box에는 최고 층이 0으로 들어 있을 수 있다.
const shallow=starts.length>1?"":'<p class="notice">Box에 적힌 지하통로 최고 기록이 '+(cave?.best??0)+'층이라 1층부터만 계산해요. 25층 이상 가 봤다면 <a href="./tools/box.html">Box를 다시 가져오세요</a>.</p>';

const num=n=>n>=100?Math.round(n).toLocaleString("ko-KR"):n>=10?n.toFixed(1).replace(/\.0$/,""):n.toFixed(2).replace(/\.?0+$/,"")||"0";
const span=min=>{const m=Math.max(1,Math.round(min)),h=Math.floor(m/60);return (h?h+"시간 ":"")+(m%60||!h?m%60+"분":"")};
const [,unit,of]=[0,()=>GOALS[state.goal][1],p=>GOALS[state.goal][2](p)];
const total=list=>({trips:list,count:list.length,eq:list.reduce((s,t)=>s+t.eq,0),shards:list.reduce((s,t)=>s+t.shards,0),geodes:[0,1,2,3,4].map(i=>list.reduce((s,t)=>s+t.geodes[i],0))});
const teamHours=p=>p.trips.reduce((s,t)=>s+t.minutes,0)/60;
const hourly=p=>of(p)/teamHours(p);
// 하루 횟수가 정해져 있어 시간당만 보면 금방 쓰러지는 깊은 층이 뽑힌다. 균형은 하루 최대량의 70%를 지키는 층 가운데 시간당이 가장 높은 곳이다.
const KEEP=.7,by=(list,key)=>list.reduce((a,b)=>key(b)>key(a)?b:a);
const mostHour=(list=rows)=>by(list,r=>hourly(r.plan)),mostDay=()=>by(rows,r=>of(r.plan));
const recommend=()=>state.by==="hour"?mostHour():state.by==="day"?mostDay():mostHour(rows.filter(r=>of(r.plan)>=KEEP*of(mostDay().plan)));

function hero(id,title,text,label="",big=""){
  const el=$("#hero");el.style.setProperty("--c",tone(id));
  el.innerHTML="<h1>"+title+"</h1><p>"+text+"</p>"+window.pkBig(id,dex.name(id),false)+(big?'<div class="foot"><div class="rate"><span>'+label+"</span><strong>"+big+"</strong></div></div>":"");
}
function drawCaves(){
  $("#caves").innerHTML=Object.entries(caveNames).map(([k,name])=>'<button type="button" class="cave" data-cave="'+k+'" aria-pressed="'+state.caves.includes(k)+'" style="--c:'+window.pkTone([CAVE_TONE[k]])+'"><b>'+name+"</b><small>"+caveTypes[k]+"</small></button>").join("");
  $("#cave-count").textContent=state.caves.length+"/"+slots;
  $("#sent").innerHTML=gone.count||gone.mons.size?"<span>"+(gone.count?"오늘 "+gone.count+"번 보냈어요. ":"")+(left()?left()+"번 남았고, 보낸 포켓몬은 빼고 짜요.":"")+'</span><button type="button" class="btn">처음부터 다시</button>':"";
}
// 오늘 보낸 포켓몬. 찾기 칸이 비었으면 보낸 포켓몬과 랭크가 높은 포켓몬을, 이름을 적으면 그 포켓몬을 보여준다.
const FIND_MAX=24,strong=(a,b)=>box.mons[b].rank-box.mons[a].rank||box.mons[b].level-box.mons[a].level||a-b;
const findMon=createSearch(pokedex.list.map(m=>({id:m.id,num:m.num,name:dex.name(m.id),en:m.name})));
function drawUsed(){
  const q=$("#used-q").value.trim(),mine=[...gone.mons].filter(i=>i<own),order=q?new Map(findMon(q).map((m,i)=>[m.id,i])):null;
  const rest=box.mons.map((_,i)=>i).filter(i=>(q||!gone.mons.has(i))&&(!order||order.has(box.mons[i].id))).sort((a,b)=>(order?order.get(box.mons[a].id)-order.get(box.mons[b].id):0)||strong(a,b));
  const shown=[...(q?[]:mine),...rest.slice(0,q?FIND_MAX:8)];
  $("#used-count").textContent=(mine.length?mine.length+"마리":"없어요")+(gone.count?" · "+gone.count+"번":"");
  $("#used-trips").innerHTML=Array.from({length:trips+1},(_,n)=>'<option value="'+n+'"'+(n===gone.count?" selected":"")+">"+n+"번</option>").join("");
  $("#used-list").innerHTML=shown.map(i=>{const m=box.mons[i],on=gone.mons.has(i);return '<button type="button" data-used="'+i+'" aria-pressed="'+on+'">'+window.pkImage(m.id,"",44,m.shiny)+"<span><b>"+esc(dex.name(m.id))+"</b><small>"+(on?"보냄 · ":"")+"랭크 "+m.rank+" · Lv."+m.level+(m.shiny?" · 이로치":"")+"</small></span></button>"}).join("");
  $("#used-more").textContent=q&&!rest.length?"내 Box에 그 포켓몬이 없어요.":rest.length>(q?FIND_MAX:8)?"더 있어요. 이름을 적어 찾아 보세요.":"";
}
const goneChanged=()=>{keepGone();drawCaves();drawFriends();drawUsed();show()};
// 한 번에 세 마리씩 보내므로, 고른 수에 맞춰 횟수도 함께 바꾼다. 횟수를 따로 고쳐 두었으면 모자랄 때만 늘린다.
function markGone(i){
  const trip=()=>Math.min(trips,Math.ceil(gone.mons.size/TEAM)),before=trip();
  gone.mons.has(i)?gone.mons.delete(i):gone.mons.add(i);
  gone.count=gone.count===before?trip():Math.max(gone.count,trip());goneChanged();
}
// 친구 포켓몬 목록. 누르면 이번 계산에서 빼거나 다시 넣는다.
const sentFriends=()=>new Set([...gone.mons].filter(i=>i>=own).map(i=>i-own));
function drawFriends(open=$("#friend-field").open){
  const el=$("#friend-field"),list=friends.mons,away=sentFriends(),free=list.filter((m,i)=>!m.off&&!away.has(i)).length,old=friends.at!==friends.day;
  const chip=(m,i)=>'<button type="button" data-friend="'+i+'" aria-pressed="'+!m.off+'"'+(away.has(i)?" disabled":"")+">"+window.pkImage(m.id,"",44,m.shiny)+"<span><b>"+esc(dex.name(m.id))+"</b><small>"+(away.has(i)?"오늘 보냄":m.off?"뺌":"랭크 "+m.rank+(m.level<100?" · Lv."+m.level:"")+(m.name?" · "+esc(m.name):""))+"</small></span></button>";
  el.innerHTML="<summary>친구 포켓몬 <span>"+(list.length?"빌릴 수 있는 "+free+"마리":"아직 없어요")+"</span></summary>"+
    (friends.hidden?'<p class="notice">친구 포켓몬 '+friends.hidden+"마리가 빠졌어요. 게임의 그 화면에서 검색이나 필터를 끄고 다시 가져오세요.</p>":"")+(list.length&&old?'<p class="notice">'+friends.at.slice(5).replace("-","월 ")+"일에 가져온 목록이에요. 오늘 목록으로 바꾸려면 게임에서 친구 포켓몬 화면을 연 채 다시 가져오세요.</p>":"")+(list.length?'<p class="muted">누구를 빌리면 좋을지 함께 계산해요. 오늘 이미 빌렸거나 쓰고 싶지 않은 포켓몬은 눌러서 빼세요.'+'</p><div class="friend-list">'+list.map(chip).join("")+"</div>":'<p class="muted">친구창의 포켓몬을 가져오면 누구를 어느 동굴에 데려갈지까지 골라요.</p>')+
    '<p class="muted">게임에서 지하통로 팀 고르기의 "친구가 빌려준 포켓몬"을 연 채 "Box 추출"을 누르면 한 번에 가져와요. <a href="./tools/box.html#friends">가져오는 방법</a></p>'+
    '<form id="friend-add"><label class="wide"><span>직접 추가</span><input id="friend-mon" type="text" placeholder="포켓몬 이름" autocomplete="off"></label><label><span>랭크</span><select id="friend-rank">'+[5,4,3,2,1,0].map(r=>"<option>"+r+"</option>").join("")+'</select></label><label><span>모습</span><select id="friend-shiny"><option value="">일반</option><option value="1">이로치</option></select></label><button class="btn">추가</button></form>'+
    (list.length&&!away.size?'<button type="button" class="btn" data-friend-clear>목록 비우기</button>':"");
  el.open=open;
}
const keepFriends=()=>{saveFriends(friends);drawFriends();show()};
// 지금 보낼 팀에 넣을 친구 포켓몬
function borrowList(lent,saved){
  if(!friends.mons.length)return "";
  const rest=saved?(lent.length?" 다른":"")+" 친구 포켓몬 "+saved+"마리는 다음에 나올 동굴에 쓰려고 남겨 뒀어요.":"";
  const row=([t,m])=>'<li style="--c:'+window.pkTone([CAVE_TONE[t.theme]])+'">'+window.pkImage(m.id,"",64,m.shiny)+"<span><b>"+esc(dex.name(m.id))+"</b><small>"+(m.friend?esc(m.friend)+"에게 빌려요":"친구에게 빌려요")+(m.loot?" · 조각 +"+Math.round(m.loot*100)+"%":"")+"</small></span><strong>"+caveNames[t.theme]+"</strong></li>";
  return '<section><h2>친구창에서 데려갈 포켓몬</h2>'+(lent.length?'<ul class="borrow">'+lent.map(row).join("")+'</ul><p class="muted">팀마다 친구 포켓몬은 한 마리만 넣을 수 있어요. 같은 포켓몬은 하루에 한 번만 빌려요.'+rest+'</p>':'<p class="muted">지금 보낼 팀은 내 포켓몬만으로 가는 편이 나아요.'+rest+'</p>')+"</section>";
}
function draw(){
  if(busy||!rows.length)return;
  const top=recommend(),shown=rows.find(r=>r.start===picked)||top,plan=shown.plan,day=mostDay(),hour=mostHour();
  const now=plan.trips.filter(t=>!t.conditional),lead=[...now].sort((a,b)=>b.eq-a.eq)[0],id=mons[Number(lead.order[0].split(":")[1])].id;
  const against=state.by==="mix"&&shown===top&&day!==shown?" 하루 최대량("+day.start+"층부터 "+num(of(day.plan))+"개)보다 적지만 훨씬 빨리 끝나요.":state.by==="hour"&&day!==shown?" 모두 합친 양은 "+day.start+"층부터가 "+num(of(day.plan))+"개로 가장 많아요.":state.by==="day"&&hour!==shown?" 시간당으로는 "+hour.start+"층부터가 가장 많아요.":"";
  hero(id,shown.start+"층부터<br>"+(shown===top?"시작하세요":"시작하면"),(gone.count?"남은 ":"하루 ")+plan.count+"번을 모두 보내면 "+unit()+" "+"약 "+num(of(plan))+"개를 벌어요."+against,"한 팀이 1시간에 "+unit(),num(hourly(plan))+"개");
  const score=r=>state.by==="day"?of(r.plan):hourly(r.plan),max=Math.max(...rows.map(score));
  const table='<section><h2>시작 층 비교</h2><p class="muted">하루에 보낼 수 있는 횟수가 정해져 있어서, 깊은 층부터 시작하면 시간당은 많아도 하루 양은 줄 수 있어요. 층을 누르면 그 층에서 시작하는 팀을 보여줘요.</p><div class="floor-table"><div class="floor-head"><span>시작</span><span>도착</span><span>한 팀 시간</span><span>1시간에</span><span>'+(gone.count?"남은 원정":"하루 전체")+'</span></div>'+rows.map(r=>{
    const p=r.plan,mean=p.trips.reduce((s,t)=>s+t.meanFloor,0)/p.count;
    return '<button type="button" data-start="'+r.start+'" aria-pressed="'+(r===shown)+'"><b>'+r.start+"층"+(r===top?' <em>추천</em>':"")+"</b><span>"+Math.round(mean)+"층</span><span>"+span(teamHours(p)*60/p.count)+"</span><strong>"+num(hourly(p))+"</strong><strong>"+num(of(p))+'</strong><i style="width:'+Math.max(2,score(r)/max*100)+'%"></i></button>';
  }).join("")+"</div></section>";
  const later=plan.count-now.length;
  const member=k=>{const m=mons[Number(k.split(":")[1])];return '<a class="slot" href="'+dexLink(m.id)+'">'+window.pkImage(m.id,dex.name(m.id),84,m.shiny)+"<b>"+esc(dex.name(m.id))+"</b><small>Lv."+m.level+" · 랭크 "+m.rank+"</small>"+(m.friend===undefined?"":'<em class="lent">친구'+(m.friend?" · "+esc(m.friend):"")+"</em>")+"</a>"};
  const borrowed=plan.trips.flatMap(t=>t.order.map(k=>[t,mons[Number(k.split(":")[1])]])).filter(([,m])=>m.friend!==undefined),lent=borrowed.filter(([t])=>!t.conditional);
  const order='<section><h2>지금 보낼 팀</h2><p class="muted">'+shown.start+'층에서 시작해요. 같은 포켓몬은 하루에 한 번만 써요.</p><div class="trips">'+now.map(t=>'<article class="trip" style="--c:'+window.pkTone([CAVE_TONE[t.theme]])+'"><h4>'+caveNames[t.theme]+" <small>"+caveTypes[t.theme]+"</small></h4><p>약 "+Math.round(t.meanFloor)+"층까지 · "+span(t.minutes)+'</p><div class="party three">'+t.order.map(member).join("")+"</div></article>").join("")+'</div><div class="send">'+(current?'<button type="button" class="btn main" data-send>이 팀들을 보냈어요</button>':"")+'<p class="muted">'+(!current?"Box나 조건이 바뀐 뒤라 다시 계산해야 보낸 팀을 적어 둘 수 있어요.":later?"팀이 돌아오면 그 자리에 새 동굴이 무작위로 나와요. 보낸 뒤 버튼을 누르면 새로 보이는 동굴로 남은 "+(left()-now.length)+"번을 이어서 짤 수 있어요.":"오늘 보낼 마지막 팀이에요.")+"</p></div></section>";
  $("#plan").innerHTML=shallow+(plan.count<left()?'<p class="notice">보낼 수 있는 포켓몬이 모자라 남은 '+left()+"번 중 "+plan.count+"번만 짰어요.</p>":"")+table+borrowList(lent,borrowed.length-lent.length)+order+'<p class="source">게임 v'+targets.version+" 규칙과 보상 확률로 내 Box의 팀을 싸워 보게 한 결과예요. 하루 전체는 다음에 나올 동굴을 아무 동굴이나 넣어 어림한 값이에요. 걸리는 시간도 어림값이고, 주얼은 같은 등급 원석 하나를 하나로 셌어요. 게임에서 직접 재 본 값은 아니에요."+(lent.length?" 친구 포켓몬은 맛 취향을 알 수 없어 없는 것으로 보고, 이로치 보너스는 10%로 어림했어요.":"")+"</p>";
}
function stop(){for(const w of workers)w.terminate();workers=[];busy=false}
// 동굴 조합과 시간대마다 마지막 결과를 따로 저장한다.
const slot=()=>"under2-"+[...state.caves].sort().join("-")+(state.night?"-night":"");
const conditions=()=>[targets.version,targets.build,box,...(friends.mons.some(m=>!m.off)?[friends.mons]:[]),...(gone.count||gone.mons.size?[[gone.count,...[...gone.mons].sort((a,b)=>a-b)]]:[])];
const ask=(last,error)=>askCalc($("#calc"),{last,error,first:"동굴을 다 골랐으면 계산하기를 누르세요. 시작할 수 있는 "+starts.length+"개 층을 비교해요."},compute);
// 저장해 둔 지난 결과를 보여준다. 계산은 버튼을 눌러야 시작한다.
function show(error){
  stop();run++;rows=[];picked=null;$("#calc").hidden=true;
  if(!cave)return;
  $("#plan").innerHTML=shallow;
  if(!left())return hero(462,"오늘 원정을<br>다 보냈어요","내일 다시 새로 보이는 동굴을 골라 주세요.");
  if(state.caves.length<need())return hero(462,"동굴을<br>골라 주세요",gone.count?"새로 보이는 동굴을 위에서 누르세요. 한 자리만 비었으면 하나만 골라도 돼요.":"게임의 지하통로에 지금 보이는 동굴 "+slots+"개를 위에서 누르세요.");
  const last=lastCalc(slot(),conditions());ask(last,error);
  if(!last)return hero(462,"시작 층을<br>비교해 보세요","내 Box로 시작할 수 있는 "+starts.length+"개 층에서 하루 원정을 미리 돌려 봐요.");
  ({rows,mons}=last.value);current=last.fresh;
  if(rows.length)draw();else hero(462,"보낼 팀이<br>없어요","포켓몬을 더 모은 뒤 Box를 다시 가져오세요.");
}
function compute(){
  stop();rows=[];picked=null;const turn=++run;$("#calc").hidden=true;
  hero(462,"시작 층을<br>비교하는 중","내 Box로 시작할 수 있는 "+starts.length+"개 층에서 하루 원정을 미리 돌려 봐요.");
  // 얕은 층에서 시작할수록 싸우는 층이 많아 오래 걸린다. 그만큼 크게 쳐서 전체 진행률을 낸다.
  const work=start=>Math.max(20,cave.best+40-start),all=starts.reduce((n,s)=>n+work(s),0),lanes=new Map(starts.map(s=>[s,0]));
  const foot=$("#hero").appendChild(Object.assign(document.createElement("div"),{className:"foot"})),set=track(foot,[[1,"팀을 싸워 보게 하는 중"]]);
  $("#plan").innerHTML='<section><h2>층마다 계산 상황</h2><ul class="lanes">'+starts.map(s=>'<li data-lane="'+s+'"><b>'+s+'층</b><span class="calc-bar"><i style="width:0"></i></span><small>기다리는 중</small></li>').join("")+"</ul></section>";
  const paint=(start,value,text)=>{
    lanes.set(start,value);
    const li=$('[data-lane="'+start+'"]');
    if(li){li.className=value>=1?"done":value>0||text?"now":"";li.querySelector("i").style.width=value*100+"%";li.querySelector("small").textContent=text||Math.floor(value*100)+"%"}
    const now=starts.filter(s=>li&&$('[data-lane="'+s+'"]').className==="now");
    set([...lanes].reduce((n,[s,v])=>n+v*work(s),0)/all,now.length?now.join("층, ")+"층에서 시작하는 팀을 싸워 보게 하는 중":"");
  };
  const queue=[...starts].reverse();let left=starts.length;busy=true;
  const next=w=>{
    const start=queue.shift();if(start===undefined)return;
    paint(start,0,"시작");
    w.postMessage({id:start,input:{box,friends:friends.mons,target:{slots,maxTrips:trips,starts:[start],themes:state.caves},context:{unlocked:true,snapshot:"new-day",returnedBeforeStart:true,factoryRunning:false,...(gone.count||gone.mons.size?{undergroundResume:{revision:0,now:0,trips:[],sent:gone.count,used:[...gone.mons].map(i=>"0:"+i)}}:{})},mode:"underground",night:state.night,quality:"quick",windowMinutes:1440,themeSeed:7027,seeds:{screen:13001,verify:23001},profile:{}}});
  };
  const finish=()=>{
    if(--left)return;
    stop();rows.sort((a,b)=>a.start-b.start);
    // 나중에 Box가 바뀌어도 그대로 보여줄 수 있게 팀에 든 포켓몬도 함께 저장한다.
    const used={};for(const r of rows)for(const t of r.plan.trips)for(const k of t.order){const i=Number(k.split(":")[1]),friend=friends.mons[i-box.mons.length],{id,level,rank,shiny}=friend??box.mons[i];used[i]={id,level,rank,shiny,...(friend?{friend:friend.name,loot:friend.loot}:{})}}
    saveCalc(slot(),conditions(),{mons:used,rows});
    show();
  };
  for(let i=0;i<Math.min(starts.length,3,Math.max(1,(navigator.hardwareConcurrency||2)-1));i++){
    const w=new Worker(new URL("./underground-plan.worker.mjs",import.meta.url),{type:"module"});workers.push(w);
    w.onmessage=({data})=>{
      if(turn!==run)return;
      if(data.progress!==undefined)return paint(data.id,Math.min(.99,data.progress));
      // 이미 보낸 팀은 빼고, 이번에 새로 짠 팀만 남긴다.
      const fresh=(data.plan?.trips??[]).filter(t=>!t.protected),ok=fresh.length;
      if(ok)rows.push({start:data.id,plan:total(fresh.map(({theme,fromFloor,wave,slot,minutes,meanFloor,eq,shards,geodeEq,geodes,order,changes,conditional})=>({theme,fromFloor,wave,slot,minutes,meanFloor,eq,shards,geodeEq,geodes,order,changes,conditional})))});
      paint(data.id,1,ok?"끝":"팀 없음");next(w);finish();
    };
    w.onerror=()=>{if(turn!==run)return;show("계산하지 못했어요. 다시 눌러 주세요.")};
    next(w);
  }
}
$("#caves").addEventListener("click",e=>{
  const key=e.target.closest("[data-cave]")?.dataset.cave;if(!key)return;
  if(state.caves.includes(key))state.caves=state.caves.filter(k=>k!==key);
  else state.caves=[...state.caves,key].slice(-slots);
  save();drawCaves();show();
});
$("#sent").addEventListener("click",e=>{if(e.target.closest("button")){gone.count=0;gone.mons.clear();goneChanged()}});
$("#goal").innerHTML=Object.entries(GOALS).map(([k,[name]])=>'<option value="'+k+'">'+name+"</option>").join("");
$("#goal").value=state.goal;$("#by").value=state.by;
$("#goal").addEventListener("change",e=>{state.goal=e.target.value;picked=null;save();draw()});
$("#by").addEventListener("change",e=>{state.by=e.target.value;picked=null;save();draw()});
$("#night").value=String(state.night);
$("#night").addEventListener("change",e=>{state.night=e.target.value==="true";save();show()});
$("#plan").addEventListener("click",e=>{
  if(!e.target.closest("[data-send]"))return;
  const shown=rows.find(r=>r.start===picked)||recommend();
  const teams=shown.plan.trips.filter(t=>!t.conditional);
  for(const t of teams)for(const k of t.order)gone.mons.add(Number(k.split(":")[1]));
  gone.count=Math.min(trips,gone.count+teams.length);
  state.caves=[];save();goneChanged();scrollTo(0,0);
});
$("#plan").addEventListener("click",e=>{const b=e.target.closest("[data-start]");if(b){picked=Number(b.dataset.start);const y=scrollY;draw();scrollTo(0,y)}});
$("#used-q").addEventListener("input",drawUsed);
$("#used-list").addEventListener("click",e=>{const b=e.target.closest("[data-used]");if(!b)return;const i=b.dataset.used;markGone(Number(i));$('[data-used="'+i+'"]')?.focus()});
$("#used-trips").addEventListener("change",e=>{gone.count=Number(e.target.value);goneChanged()});
$("#friend-field").addEventListener("click",e=>{
  if(e.target.closest("[data-friend-clear]")){friends.mons=[];friends.hidden=0;return keepFriends()}
  const m=friends.mons[e.target.closest("[data-friend]")?.dataset.friend];if(m){m.off=!m.off;keepFriends()}
});
$("#friend-field").addEventListener("submit",e=>{
  e.preventDefault();const id=Number($("#friend-mon").dataset.selectedId);if(!id)return $("#friend-mon").focus();
  if(!friends.mons.length)friends.at=friends.day;
  friends.mons.push({id,level:100,rank:Number($("#friend-rank").value),shiny:!!$("#friend-shiny").value,loot:0,name:"",from:-1,off:false});keepFriends();
});
// 전설과 환상은 친구에게 빌려줄 수 없다.
attachPicker($("#friend-field"),"#friend-mon",pokedex.list.filter(m=>!m.legendary&&!m.mythical).map(m=>({id:m.id,num:m.num,name:dex.name(m.id),en:m.name})),()=>{});
addEventListener("storage",e=>{if(e.key===BOX_KEY)location.reload()});

$("#box-link").textContent=raw?"내 Box "+raw.mons.length+"마리":"내 Box 불러오기";
state.caves=state.caves.slice(0,slots);
drawCaves();if(cave){drawFriends(false);drawUsed()}
if(cave)show();
else{
  $("#cave-field").hidden=$("#friend-field").hidden=$("#used-field").hidden=true;
  hero(462,"내 Box가<br>필요해요",box?"가져온 Box에 지하통로 정보가 없어요. 지하통로를 연 뒤 Box를 다시 가져오세요.":"지하통로는 가진 포켓몬으로 팀을 짜요. Box를 가져오면 몇 층부터 누구를 보낼지 계산해요.");
  $("#plan").innerHTML='<p><a class="btn main" href="./tools/box.html">Box 가져오기</a></p>';
}
