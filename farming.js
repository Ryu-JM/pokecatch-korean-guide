import * as g from "./engine/utils/growthRoadmap.mjs";
import {farmPlan,farmTrainees,regionName} from "./engine/utils/farmPlan.mjs";
import {$,BOX_KEY,dex,esc,img,load,partyHtml,read,readBox,tone} from "./site-common.mjs";

const ROADMAP_KEY="pokecatch-roadmap-v1",STATE_KEY="pokecatch-farming-v1",KINDS=["exp","gold","soul"],MODES=["fast","standard","offline"];
const saved=read(STATE_KEY,{});
let box=readBox(),kind=KINDS.includes(saved.kind)?saved.kind:"exp",mode=MODES.includes(saved.mode)?saved.mode:"fast";
// 깬 챕터는 로드맵과 같은 값을 쓴다.
const readCleared=()=>{const n=read(ROADMAP_KEY,{}).cleared;return Number.isInteger(n)&&n>=0&&n<=g.LAST_CHAPTER?n:null};
let cleared=readCleared();
const save=()=>{try{localStorage.setItem(STATE_KEY,JSON.stringify({kind,mode}))}catch{}};
const saveCleared=()=>{try{localStorage.setItem(ROADMAP_KEY,JSON.stringify({...read(ROADMAP_KEY,{}),cleared}))}catch{}};

const [farming,{chapters:story}]=await Promise.all([load("farming-0.6.29"),load("story-chapters")]);
const big=n=>{ // 1억 2,040만처럼 읽기 쉽게
  const man=Math.round(n/1e4),eok=Math.floor(man/1e4),rest=man%1e4;
  return man<1?Math.round(n).toLocaleString("ko-KR"):[eok?eok+"억":"",rest||!eok?rest.toLocaleString("ko-KR")+"만":""].filter(Boolean).join(" ");
};
const amount=v=>kind==="soul"?Math.round(v)+"개":big(v);
const LABEL={exp:"시간당 파티 경험치",gold:"시간당 버는 돈",soul:"시간당 영혼"};
const place=r=>r.end>r.chapter?regionName(r.region)+" 리그":regionName(r.region)+" "+story[r.chapter-1].label;
const chapter=r=>"Ch."+r.chapter+(r.end>r.chapter?"~"+r.end:"");
const night=r=>r.daytime==="night"?"밤":"낮";
const spotText=r=>chapter(r)+(kind==="exp"&&r.end>r.chapter?"":" · "+night(r));
const needText=m=>{
  if(m.state==="ready")return "준비됨";
  if(m.state==="catch")return (box?"미보유 · ":"")+goalText(m);
  if(m.state==="evolve")return "진화 필요 · "+goalText(m);
  return [m.need.level?"Lv."+m.mine.level+" → "+m.level:"",m.need.rank?"랭크 "+m.mine.rank+" → 5":"",m.need.taste?"맛 보정 최대":""].filter(Boolean).join(" · ");
};
const goalText=m=>"Lv."+m.level+(m.need.rank?" · 랭크 5":"")+(m.need.taste?" · 맛 보정":"");
const perMon=r=>kind==="exp"&&r.trainees.length?r[mode].partyXp.mean/r.trainees.length:0;
const lossText=r=>{const loss=r[mode].lossPct;return loss>=.5?" 전투 100번에 "+Math.round(loss)+"번쯤 져요.":""};

// 성장 로드맵에서 쓰는 포켓몬을 키울 순서로 모은다.
async function wantedIds(owned){
  const [caves,rank,plan,snowball,legend]=await Promise.all(["underground-growth-sim","rank-priority","growth-plan","snowball","legend-challenges-v2-lite"].map(load));
  const cave=g.cavePlan(caves,owned,dex,plan.cave.goalRank).members.map(m=>m.id),elite=g.elitePlan(snowball,legend.bosses,owned,dex).next[0]?.options[0].members.map(m=>m.id)||[];
  return [...cave,...elite,...g.rankPlan(rank,owned,dex,plan.rank).next.map(i=>i.mine.id)];
}
const freeSlot='<div class="slot free"><b>빈자리</b><small>키우고 싶은 포켓몬</small></div>';
const section=(title,why,html)=>'<section><h2>'+title+'</h2><p class="muted">'+why+'</p>'+html+'</section>';

let drawing=0;
async function draw(){
  const turn=++drawing;
  document.querySelectorAll("[data-kind]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.kind===kind)));
  $("#mode").value=mode;$("#cleared").value=String(cleared??"");$("#plan").setAttribute("aria-labelledby","tab-"+kind);
  $("#box-link").textContent=box?"내 Box "+box.mons.length+"마리":"내 Box 불러오기";
  // 진행도를 고르지 않았으면 스토리를 모두 깬 기준으로 보여준다.
  const upTo=cleared??g.LAST_CHAPTER,owned=g.indexBox(box?.mons),p=farmPlan({routes:farming.routes,kind,mode,cleared:upTo,owned,dex});
  const wanted=box&&kind==="exp"&&p.main?await wantedIds(owned):[];
  if(turn!==drawing)return;
  const notices=(box?"":'<p class="notice">내 Box가 없어서 가장 효율이 좋은 파티를 보여드려요. <a class="text-link" href="./tools/box.html">Box를 불러오면</a> 지금 돌릴 수 있는 파티로 바뀝니다.</p>')+(cleared===null?'<p class="notice">어디까지 깼는지 위에서 골라 주세요. 지금은 스토리를 모두 깬 기준이에요.</p>':"");
  const hero=$("#hero");
  if(!p.main){
    hero.style.setProperty("--c",tone(143));
    hero.innerHTML='<h1>아직은<br>스토리가 먼저예요</h1><p>'+(kind==="soul"?"영혼 자료는 신오 리그를 깬 뒤부터 있어요.":"지금 구간에는 계산된 방치 장소가 없어요. 로드맵을 따라 스토리를 먼저 진행하세요.")+'</p>'+window.pkBig(143,dex.name(143))+'<div class="foot"><div class="actions"><a class="btn main" href="./roadmap.html">로드맵 보기</a></div></div>';
    $("#plan").innerHTML=notices?'<div>'+notices+'</div>':"";return;
  }
  const {route:r,members,value}=p.main,each=perMon(r),lead=r.ids[0],state=p.main.ready?"지금 내 Box로 바로 돌릴 수 있어요.":box?"먼저 아래 파티를 준비해야 해요.":"";
  hero.style.setProperty("--c",tone(lead));
  hero.innerHTML='<h1>'+esc(place(r))+'<br>'+(r.end>r.chapter?"반복":"방치")+'</h1><p>'+spotText(r)+'. '+state+lossText(r)+(mode==="offline"?" 오프라인은 최대 8시간까지 쌓여요.":"")+'</p>'+window.pkBig(lead,dex.name(lead))+
    '<div class="foot"><div class="rate"><span>'+LABEL[kind]+'</span><strong>'+amount(value)+'</strong></div></div>';
  const slots=6-members.length,trainees=kind==="exp"&&box?farmTrainees({wanted,owned,mons:box.mons,carry:r.ids,slots}):[];
  const train=kind==="exp"?'<section><h2>키우는 자리 '+slots+'칸</h2><p class="muted">한 마리가 시간당 약 '+big(each)+'씩 받아요. '+(trainees.length?"내 Box에서 먼저 키우면 좋은 포켓몬을 넣었어요.":"레벨을 올리고 싶은 포켓몬을 넣으세요.")+'</p>'+
    partyHtml(trainees.map(m=>({id:m.id,state:"train",mine:m})),m=>"Lv."+m.mine.level+(m.mine.rank?" · 랭크 "+m.mine.rank:"")).replace(/<\/div>$/,(slots>trainees.length?freeSlot:"")+'</div>')+'</section>':"";
  const party='<section><h2>싸우는 포켓몬 '+members.length+'마리</h2><p class="muted">'+(kind==="exp"?"이 포켓몬이 전투를 맡고, 나머지 자리가 경험치를 받아요.":kind==="gold"?"지갑에 바로 들어오는 돈이 "+big(r[mode].direct.mean)+", 나머지는 얻은 도구를 판 값이에요.":"영혼 "+farming.rules.soul.need+"개를 모으면 "+esc(dex.name(farming.rules.soul.id))+"을 만날 수 있어요."+(owned.has(farming.rules.soul.id)?" 이미 내 Box에 있어요.":""))+'</p>'+partyHtml(members,needText)+'</section>';
  const goal=p.goal&&p.goal.value>=value*1.05?section("키우면 "+(p.goal.value/value).toFixed(1)+"배 빨라져요",esc(place(p.goal.route))+" · "+spotText(p.goal.route)+"에서 시간당 "+amount(p.goal.value)+(kind==="exp"?", 키우는 자리 "+(6-p.goal.members.length)+"칸이에요.":"이에요."),partyHtml(p.goal.members,needText).replace('class="party"','class="party six"')):"";
  const list=p.places.length>1?section("장소별 비교",p.main.ready?"지금 내 Box로 돌릴 수 있는 파티끼리 비교했어요.":"장소마다 가장 좋은 파티끼리 비교했어요.",'<ol class="spots">'+p.places.slice(0,6).map(x=>'<li><div><b>'+esc(place(x.route))+'</b><span class="muted">'+spotText(x.route)+(kind==="exp"?" · 키우는 자리 "+(6-x.members.length)+"칸":"")+'</span></div><div class="mons">'+x.route.ids.map(id=>img(id,52)).join("")+'</div><div class="value">'+amount(x.value)+'</div></li>').join("")+'</ol>'):"";
  $("#plan").innerHTML=(notices?'<div>'+notices+'</div>':"")+(train?'<div class="two">'+party+train+'</div>':party.replace('class="party"','class="party six"'))+goal+list+
    '<p class="source">원본 가이드의 게임 v0.6.29 시뮬레이션 평균이에요.'+(kind==="gold"&&upTo<g.LAST_CHAPTER?" 돈은 스토리를 모두 깬 기준이라 지금은 다를 수 있어요.":"")+' 랭크 1~4는 자료가 없어서 랭크 0 기준으로 계산했어요.</p>';
}
$("#cleared").innerHTML='<option value="" disabled>골라 주세요</option><option value="0">이제 시작해요</option>'+g.REGIONS.map(r=>'<optgroup label="'+r.name+'">'+story.slice(r.first-1,r.last).map(c=>'<option value="'+c.no+'">Ch.'+c.no+' '+esc(c.label)+'</option>').join("")+'</optgroup>').join("");
$("#cleared").addEventListener("change",e=>{cleared=Number(e.target.value);saveCleared();draw()});
$("#mode").addEventListener("change",e=>{mode=e.target.value;save();draw()});
document.querySelector(".setup .seg").addEventListener("click",e=>{const b=e.target.closest("[data-kind]");if(b){kind=b.dataset.kind;save();draw()}});
addEventListener("storage",e=>{if(e.key===BOX_KEY){box=readBox();draw()}else if(e.key===ROADMAP_KEY){cleared=readCleared();draw()}});
draw();
