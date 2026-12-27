import {parseBox} from "./engine/utils/box.mjs";
import targets from "./engine/data/win-targets.json" with {type:"json"};
import {askCalc,lastCalc,saveCalc} from "./calc-store.mjs";
import {track} from "./progress.mjs";
import {$,BOX_KEY,dex,dexLink,esc,readBox,tone} from "./site-common.mjs";

const STATE_KEY="pokecatch-underground-v1";
const CAVES={flooded:["침수 동굴","water"],volcanic:["화산 동굴","fire"],crystal:["수정 동굴","ice"],dark:["어둠 동굴","ghost"],ancient:["고대 동굴","dragon"],galleries:["갱도","normal"]};
// 재화. 주얼은 같은 등급 원석 하나를 하나로 센다. 가격은 조각으로 살 때 값이다.
const amount=i=>plan=>plan.geodes[i];
const GOALS={eq:["전체 (조각으로 환산)","조각",p=>p.eq],g2:["드문 주얼 (조각 340개)","드문 주얼",amount(2)],g1:["조금 드문 주얼 (조각 170개)","조금 드문 주얼",amount(1)],g0:["흔한 주얼 (조각 100개)","흔한 주얼",amount(0)],g3:["전설의 주얼 (조각 1,000개)","전설의 주얼",amount(3)],g4:["지존의 주얼 (조각 5,000개)","지존의 주얼",amount(4)],shards:["조각","조각",p=>p.shards]};
const saved=(()=>{try{return JSON.parse(localStorage.getItem(STATE_KEY))||{}}catch{return {}}})();
const state={caves:Array.isArray(saved.caves)?saved.caves.filter(k=>CAVES[k]):[],goal:GOALS[saved.goal]?saved.goal:"eq",by:["hour","day"].includes(saved.by)?saved.by:"mix",night:saved.night===true};
const save=()=>{try{localStorage.setItem(STATE_KEY,JSON.stringify(state))}catch{}};

let raw=readBox(),box=null,rows=[],mons=[],picked=null,run=0,workers=[],busy=false;
try{if(raw)box=parseBox(JSON.stringify(raw))}catch(e){console.error(e)}
const cave=box?.underground,slots=cave?.slots??4,trips=[0,8,9,10,10][slots];
const starts=targets.underground.starts.filter(f=>f<=Math.max(1,cave?.best??1));

// 예전에 가져온 Box에는 최고 층이 0으로 들어 있을 수 있다.
const shallow=starts.length>1?"":'<p class="notice">Box에 적힌 지하통로 최고 기록이 '+(cave?.best??0)+'층이라 1층부터만 계산해요. 25층 이상 가 봤다면 <a href="./tools/box.html">Box를 다시 가져오세요</a>.</p>';

const num=n=>n>=100?Math.round(n).toLocaleString("ko-KR"):n>=10?n.toFixed(1).replace(/\.0$/,""):n.toFixed(2).replace(/\.?0+$/,"")||"0";
const span=min=>{const m=Math.max(1,Math.round(min)),h=Math.floor(m/60);return (h?h+"시간 ":"")+(m%60||!h?m%60+"분":"")};
const [,unit,of]=[0,()=>GOALS[state.goal][1],p=>GOALS[state.goal][2](p)];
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
  $("#caves").innerHTML=Object.entries(CAVES).map(([k,[name,type]])=>'<button type="button" class="cave" data-cave="'+k+'" aria-pressed="'+state.caves.includes(k)+'" style="--c:'+window.pkTone([type])+'">'+name+"</button>").join("");
  $("#cave-count").textContent=state.caves.length+"/"+slots;
}
function draw(){
  if(busy||!rows.length)return;
  const top=recommend(),shown=rows.find(r=>r.start===picked)||top,plan=shown.plan,day=mostDay(),hour=mostHour();
  const lead=[...plan.trips].sort((a,b)=>b.eq-a.eq)[0],id=mons[Number(lead.order[0].split(":")[1])].id;
  const against=state.by==="mix"&&shown===top&&day!==shown?" 하루 최대량("+day.start+"층부터 "+num(of(day.plan))+"개)보다 적지만 훨씬 빨리 끝나요.":state.by==="hour"&&day!==shown?" 하루에 버는 양은 "+day.start+"층부터가 "+num(of(day.plan))+"개로 가장 많아요.":state.by==="day"&&hour!==shown?" 시간당으로는 "+hour.start+"층부터가 가장 많아요.":"";
  hero(id,shown.start+"층부터<br>"+(shown===top?"시작하세요":"시작하면"),"하루 "+plan.count+"번을 모두 보내면 "+unit()+" "+num(of(plan))+"개를 벌어요."+against,"한 팀이 1시간에 "+unit(),num(hourly(plan))+"개");
  const score=r=>state.by==="day"?of(r.plan):hourly(r.plan),max=Math.max(...rows.map(score));
  const table='<section><h2>시작 층 비교</h2><p class="muted">하루에 보낼 수 있는 횟수가 정해져 있어서, 깊은 층부터 시작하면 시간당은 많아도 하루 양은 줄 수 있어요. 층을 누르면 그 층에서 시작하는 팀을 보여줘요.</p><div class="floor-table"><div class="floor-head"><span>시작</span><span>도착</span><span>한 팀 시간</span><span>1시간에</span><span>하루 전체</span></div>'+rows.map(r=>{
    const p=r.plan,mean=p.trips.reduce((s,t)=>s+t.meanFloor,0)/p.count;
    return '<button type="button" data-start="'+r.start+'" aria-pressed="'+(r===shown)+'"><b>'+r.start+"층"+(r===top?' <em>추천</em>':"")+"</b><span>"+Math.round(mean)+"층</span><span>"+span(teamHours(p)*60/p.count)+"</span><strong>"+num(hourly(p))+"</strong><strong>"+num(of(p))+'</strong><i style="width:'+Math.max(2,score(r)/max*100)+'%"></i></button>';
  }).join("")+"</div></section>";
  const waves=[];for(const t of plan.trips)(waves[t.wave]??=[]).push(t);
  const member=k=>{const m=mons[Number(k.split(":")[1])];return '<a class="slot" href="'+dexLink(m.id)+'">'+window.pkImage(m.id,dex.name(m.id),84,m.shiny)+"<b>"+esc(dex.name(m.id))+"</b><small>Lv."+m.level+" · 랭크 "+m.rank+"</small></a>"};
  const order='<section><h2>오늘 보낼 순서</h2><p class="muted">'+shown.start+"층에서 시작해요. 한 번에 보낸 팀이 모두 돌아오면 다음 팀들을 보내세요. 같은 포켓몬은 하루에 한 번만 써요.</p>"+waves.filter(Boolean).map((w,i)=>'<div class="wave"><h3>'+(i+1)+"번째 <small>"+(i?"시작하고 약 "+span(w[0].start)+" 뒤":"지금")+'</small></h3><div class="trips">'+w.map(t=>'<article class="trip" style="--c:'+window.pkTone([CAVES[t.theme][1]])+'"><h4>'+CAVES[t.theme][0]+"</h4><p>약 "+Math.round(t.meanFloor)+"층까지 · "+span(t.minutes)+'</p><div class="party three">'+t.order.map(member).join("")+"</div></article>").join("")+"</div></div>").join("")+"</section>";
  $("#plan").innerHTML=shallow+(plan.count<trips?'<p class="notice">보낼 수 있는 포켓몬이 모자라 하루 '+trips+"번 중 "+plan.count+"번만 짰어요.</p>":"")+table+order+'<p class="source">게임 v'+targets.version+" 규칙과 보상 확률로 내 Box의 팀을 싸워 보게 한 결과예요. 걸리는 시간은 어림값이고, 주얼은 같은 등급 원석 하나를 하나로 셌어요. 게임에서 직접 재 본 값은 아니에요.</p>";
}
function stop(){for(const w of workers)w.terminate();workers=[];busy=false}
// 동굴 조합과 시간대마다 마지막 결과를 따로 저장한다.
const slot=()=>"under-"+[...state.caves].sort().join("-")+(state.night?"-night":"");
const conditions=()=>[targets.version,targets.build,box];
const ask=(last,error)=>askCalc($("#calc"),{last,error,first:"동굴을 다 골랐으면 계산하기를 누르세요. 시작할 수 있는 "+starts.length+"개 층을 비교해요."},compute);
// 저장해 둔 지난 결과를 보여준다. 계산은 버튼을 눌러야 시작한다.
function show(error){
  stop();run++;rows=[];picked=null;$("#calc").hidden=true;
  if(!cave)return;
  $("#plan").innerHTML=shallow;
  if(state.caves.length!==slots)return hero(462,"동굴을<br>골라 주세요","게임의 지하통로에 지금 보이는 동굴 "+slots+"개를 위에서 누르세요.");
  const last=lastCalc(slot(),conditions());ask(last,error);
  if(!last)return hero(462,"시작 층을<br>비교해 보세요","내 Box로 시작할 수 있는 "+starts.length+"개 층에서 하루 원정을 미리 돌려 봐요.");
  ({rows,mons}=last.value);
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
    w.postMessage({id:start,input:{box,target:{slots,maxTrips:trips,starts:[start],themes:state.caves},context:{unlocked:true,snapshot:"new-day",returnedBeforeStart:true,factoryRunning:false},mode:"underground",night:state.night,quality:"quick",windowMinutes:1440,themeSeed:7027,seeds:{screen:13001,verify:23001},profile:{}}});
  };
  const finish=()=>{
    if(--left)return;
    stop();rows.sort((a,b)=>a.start-b.start);
    // 나중에 Box가 바뀌어도 그대로 보여줄 수 있게 팀에 든 포켓몬도 함께 저장한다.
    const used={};for(const r of rows)for(const t of r.plan.trips)for(const k of t.order){const i=Number(k.split(":")[1]),{id,level,rank,shiny}=box.mons[i];used[i]={id,level,rank,shiny}}
    saveCalc(slot(),conditions(),{mons:used,rows:rows.map(({start,plan:p})=>({start,plan:{eq:p.eq,shards:p.shards,geodes:p.geodes,count:p.count,trips:p.trips.map(({theme,wave,start,minutes,meanFloor,eq,order})=>({theme,wave,start,minutes,meanFloor,eq,order}))}}))});
    show();
  };
  for(let i=0;i<Math.min(starts.length,3,Math.max(1,(navigator.hardwareConcurrency||2)-1));i++){
    const w=new Worker(new URL("./underground-plan.worker.mjs",import.meta.url),{type:"module"});workers.push(w);
    w.onmessage=({data})=>{
      if(turn!==run)return;
      if(data.progress!==undefined)return paint(data.id,Math.min(.99,data.progress));
      const ok=data.plan?.count;if(ok)rows.push({start:data.id,plan:data.plan});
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
$("#goal").innerHTML=Object.entries(GOALS).map(([k,[name]])=>'<option value="'+k+'">'+name+"</option>").join("");
$("#goal").value=state.goal;$("#by").value=state.by;
$("#goal").addEventListener("change",e=>{state.goal=e.target.value;picked=null;save();draw()});
$("#by").addEventListener("change",e=>{state.by=e.target.value;picked=null;save();draw()});
$("#night").value=String(state.night);
$("#night").addEventListener("change",e=>{state.night=e.target.value==="true";save();show()});
$("#plan").addEventListener("click",e=>{const b=e.target.closest("[data-start]");if(b){picked=Number(b.dataset.start);const y=scrollY;draw();scrollTo(0,y)}});
addEventListener("storage",e=>{if(e.key===BOX_KEY)location.reload()});

$("#box-link").textContent=raw?"내 Box "+raw.mons.length+"마리":"내 Box 불러오기";
state.caves=state.caves.slice(0,slots);
drawCaves();
if(cave)show();
else{
  $("#cave-field").hidden=true;
  hero(462,"내 Box가<br>필요해요",box?"가져온 Box에 지하통로 정보가 없어요. 지하통로를 연 뒤 Box를 다시 가져오세요.":"지하통로는 가진 포켓몬으로 팀을 짜요. Box를 가져오면 몇 층부터 누구를 보낼지 계산해요.");
  $("#plan").innerHTML='<p><a class="btn main" href="./tools/box.html">Box 가져오기</a></p>';
}
