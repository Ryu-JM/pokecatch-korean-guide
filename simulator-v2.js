// UI adapter for all 19 native battle-engine modes.
import {calcTime,lastCalc,saveCalc} from "./calc-store.mjs";
import {track} from "./progress.mjs";
import {caveLabel} from "./cave-names.mjs";
import {available,defaultMember,tastePenalty,modeLimit,challengeStage} from "./engine/utils/winModes.mjs";
import {parseBox} from "./engine/utils/box.mjs";
import {BONUS_MAX as MAX_BONUS,shinyBonusOf} from "./engine/utils/shinyBonus.mjs";
import {pairKey,partyIssue} from "./engine/utils/boxTeam/party.mjs";
import index from "./engine/data/pokemon-index.json" with {type:"json"};
import dex from "./data/pokedex.json" with {type:"json"};
import forms from "./data/pokemon-forms.json" with {type:"json"};
import moveNames from "./data/move-names-ko.json" with {type:"json"};
import {formNames} from "./engine/utils/pokemonNames.mjs";
import {attachPicker} from "./pokemon-picker.mjs";
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])),typeKo={normal:'노말',fire:'불꽃',water:'물',electric:'전기',grass:'풀',ice:'얼음',fighting:'격투',poison:'독',ground:'땅',flying:'비행',psychic:'에스퍼',bug:'벌레',rock:'바위',ghost:'고스트',dragon:'드래곤',dark:'악',steel:'강철',fairy:'페어리'};
const ko=formNames(dex.list,forms.forms),byId=new Map(dex.list.map(p=>[p.id,p.num]));
const mons=Object.keys(index).map(Number).map(id=>({id,num:byId.get(id)??id,name:ko.get(id)||index[id].nameEn||("No."+id),en:index[id].nameEn||""})).sort((a,b)=>a.num-b.num||a.id-b.id);
const defaults=[248,94,212,47,442,130,409,483,486,64601];
function label(row,mode){const regions={kanto:'관동',johto:'성도',hoenn:'호연',sinnoh:'신오',unova:'하나',kalos:'칼로스'};if(mode==='candy')return typeKo[row.id]||row.id;if(mode==='underground')return caveLabel(row.id);if(mode==='worldboss')return '아르세우스';if(mode==='worldCatch')return '아르세우스 월드 포획';if(mode==='worldElite')return '아르세우스';if(mode==='tower')return '일반 배틀타워';if(mode==='league')return (regions[row.id]||row.id)+' 리그';if(mode==='gym')return '체육관 #'+row.id;if(mode==='chapter')return window.pkChapter(row.id);if(mode==='event')return '이벤트 전투 #'+row.id;if(mode==='bloc'||mode==='raid'||mode==='duel')return ko.get(Number(row.id))||index[row.id]?.nameEn||('No.'+row.id);return ko.get(Number(row.id))||index[row.id]?.nameEn||row.nameKo||row.name||('No.'+row.id)}
// 보스는 어느 전투 유형에서 골라도 일반, 엘리트 1~5, 이로치 난이도를 고를 수 있다. 값은 challengeStage의 단계(6은 이로치)와 같다.
const BOSS_MODES=["elite","zone","roam","mega","chroma"],SHINY_STAGE=6,stageName=n=>n===0?"일반":n===SHINY_STAGE?"이로치":"엘리트 "+n+" (R"+n+")";
function stageOptions(fallback){
  const mode=$("#mode").value,tier=$("#tier");if(!BOSS_MODES.includes(mode))return;
  const boss=available[mode].find(x=>String(x.id)===$("#target").value),stages=[0,1,2,3,4,5,SHINY_STAGE].filter(n=>challengeStage(boss,n)),keep=fallback??Number(tier.value);
  tier.innerHTML=stages.map(n=>'<option value="'+n+'">'+stageName(n)+'</option>').join("");
  tier.value=String(stages.includes(keep)?keep:stages[0]);tier.disabled=false;
}
function opts(){const mode=$("#mode").value,rows=available[mode]||[];$("#target").innerHTML=rows.map(x=>'<option value="'+String(x.id)+'">'+label(x,mode)+'</option>').join("");const tier=$("#tier");if(BOSS_MODES.includes(mode))stageOptions(mode==="chroma"?SHINY_STAGE:0);else if(mode==="league"){tier.innerHTML=[1,2,3,4,5].map(n=>'<option value="'+n+'">리그 R'+n+'</option>').join("");tier.disabled=false;}else if(mode==="worldElite"){tier.innerHTML=[1,2,3,4,5,SHINY_STAGE].map(n=>'<option value="'+n+'">'+(n===SHINY_STAGE?"이로치 포획":stageName(n))+'</option>').join("");tier.disabled=false;}else{tier.innerHTML='<option value="0">기본 단계</option>';tier.disabled=true;}specialFields(mode);teamUI();enemyUI();routeLink()}


const worldTypes=()=>[...document.querySelectorAll(".world-type")].map(el=>el.value);
document.querySelectorAll(".world-type").forEach(el=>el.innerHTML='<option value="">고르기</option>'+Object.entries(typeKo).map(([t,name])=>'<option value="'+t+'">'+name+'</option>').join(""));
document.querySelectorAll(".world-type").forEach(el=>el.addEventListener("change",()=>routeLink()));

// 고른 상대를 목표로 하는 성장 루트는 로드맵에서 보여준다.
function routeLink(){const mode=$("#mode").value,id=Number($("#target").value),name=ko.get(id),tier=Number($("#tier").value)||0,roam=[243,244,245,380,381,481,641,642].includes(id),mega=String(id).length===5&&/^(715|738|771)/.test(id);const kind={zone:"zone",roam:"roam",mega:"mega",chapterRaid:"chapter",worldCatch:"world",worldElite:"world",chroma:mega?"mega":roam?"roam":"zone",elite:mega?"mega":roam?"roam":"zone"}[mode],a=$("#route-link");a.hidden=!kind||!name;if(!a.hidden){a.href="./roadmap.html?raid="+kind+"-"+id+"-"+(mode==="chapterRaid"?$("#shiny-foe").value==="true"?"shiny":"normal":tier===SHINY_STAGE?"shiny":tier||"normal")+(mode==="worldElite"&&worldTypes().every(Boolean)?"&types="+worldTypes().join():"");a.textContent=name+" 깨는 로드맵 보기"}}
function specialFields(mode){const floor=['tower','candy','underground'].includes(mode),date=['tower','candy','underground'].includes(mode);$('#target-field').hidden=mode==='duel';$('#tier-field').hidden=mode!=='league'&&mode!=='worldElite'&&!BOSS_MODES.includes(mode);$('#special-fields').hidden=!(floor||mode==='bloc'||mode==='worldboss'||mode==='worldElite'||mode==='chapterRaid'||mode==='roam');$('#from-floor-field').hidden=!floor;$('#to-floor-field').hidden=!floor;$('#flavor-field').hidden=mode!=='bloc';$('#boost-field').hidden=mode!=='worldboss';$('#target-dmg-field').hidden=mode!=='worldboss';document.querySelectorAll('.world-type-field').forEach(el=>el.hidden=mode!=='worldElite');$('#date-field').hidden=!date;$('#shiny-foe-field').hidden=mode!=='chapterRaid';$('#master-ball-field').hidden=mode!=='roam'}
// 이로치 능력치 보너스. 내 Box가 있으면 이로치 도감에서 계산하고, 없으면 최대치로 둔다.
const boxBonus=(()=>{try{const raw=localStorage.getItem("pokecatch-korean-box-v1");return raw?shinyBonusOf(parseBox(raw)):null}catch{return null}})();
const bonusFor=(id,mine)=>mine&&boxBonus?boxBonus(id):MAX_BONUS;
const shinyFields=key=>'<label>이로치<select '+key+'="shiny"><option value="false">아니오</option><option value="true">예</option></select></label>';
const bonusField=key=>'<label class="shiny-bonus" hidden>이로치 보너스<select '+key+'="shinyBonus">'+Array.from({length:MAX_BONUS/2+1},(_,i)=>'<option value="'+i*2+'">+'+i*2+'%</option>').join("")+'</select></label>';
// 고른 포켓몬이나 이로치 여부가 바뀌면 그림과 보너스를 맞춘다.
function showMon(card,bonus){
  const mine=!card.closest("#enemy-team"),key=mine?"data-k":"data-enemy-k",id=+card.querySelector("["+key+'="id"]').dataset.selectedId,shiny=card.querySelector("["+key+'="shiny"]').value==="true",field=card.querySelector("["+key+'="shinyBonus"]');
  card.querySelector(".member-image").innerHTML=window.pkImage(id,(ko.get(id)||"포켓몬")+(shiny?" 이로치":""),80,shiny);
  field.closest("label").hidden=!shiny;field.value=String(shiny?bonus??bonusFor(id,mine):0);
}
// Box에서 온 포켓몬은 화면에 다 못 적는 정보(정확한 맛 취향, 끈 기술)까지 기억해 둔다. 칸을 바꾸면 화면의 값을 쓴다.
const cardOwned=new WeakMap();
function readCard(card){
  const v=k=>card.querySelector('[data-k="'+k+'"]').value,id=+card.querySelector('[data-k="id"]').dataset.selectedId,taste=v("taste");
  return {...defaultMember(id,+v("level")),rank:+v("rank"),shiny:v("shiny")==="true",shinyBonus:+v("shinyBonus"),taste,tastePct:20,penalty:tastePenalty[taste]||"spa",penaltyPct:20};
}
const sameCard=(a,b)=>["id","level","rank","shiny","shinyBonus","taste"].every(k=>a[k]===b[k]);
function fillCard(card,m){
  const mon=mons.find(x=>x.id===Number(m.id));if(!card||!mon)return;
  const field=k=>card.querySelector('[data-k="'+k+'"]'),id=field("id");
  id.value=mon.name+" · #"+mon.id;id.dataset.selectedId=mon.id;
  field("level").value=String(Math.max(1,Math.min(100,Number(m.level)||1)));
  field("rank").value=String(Math.max(0,Math.min(5,Number(m.rank)||0)));
  field("shiny").value=m.shiny?"true":"false";
  field("taste").value=m.taste||"";
  showMon(card,m.shinyBonus);
  cardOwned.set(card,{shown:readCard(card),extra:{...(m.up?{up:m.up,h:m.h||""}:{}),ban:Array.isArray(m.ban)?m.ban:[]}});
}
function teamUI(){const mode=$("#mode").value,size=modeLimit(mode),names=Array.from({length:size},(_,i)=>mode==='raid'?(i<2?'내 포켓몬 '+(i+1):'함께하는 포켓몬 '+(i-1)):(i+1)+'번 슬롯');$("#team").innerHTML=names.map((n,i)=>{const id=defaults[i%defaults.length],m=mons.find(x=>x.id===id);return '<div class="member"><h3>'+n+'</h3><div class="member-image" id="member-image-'+i+'">'+window.pkImage(id,m?.name||"포켓몬",80)+'</div><label>포켓몬 검색·선택<input data-k="id" data-i="'+i+'" data-selected-id="'+id+'" autocomplete="off" placeholder="이름 또는 번호" value="'+(m?m.name+' · #'+m.id:"")+'"></label><div class="member-fields"><label>레벨<input data-k="level" type="number" min="1" max="100" value="100"></label><label>랭크<select data-k="rank">'+[0,1,2,3,4,5].map(n=>'<option value="'+n+'">R'+n+'</option>').join("")+'</select></label>'+shinyFields("data-k")+'<label>주 맛<select data-k="taste"><option value="">없음</option><option value="atk">매운맛 · 공격</option><option value="spa">떫은맛 · 특공</option><option value="def">신맛 · 방어</option><option value="spd">쓴맛 · 특방</option><option value="spe">단맛 · 스피드</option></select></label>'+bonusField("data-k")+'</div></div>'}).join("");if(new URLSearchParams(location.search).get("fromBox")==="1"){try{const saved=JSON.parse(localStorage.getItem("pokecatch-box-simulator-team-v1")||"[]");const cards=document.querySelectorAll("#team .member");saved.slice(0,cards.length).forEach((m,i)=>fillCard(cards[i],m))}catch{}}}
function enemyUI(){const ids=[6,149,248,130,373,445];$("#enemy-panel").hidden=$("#mode").value!=="duel";$("#enemy-team").innerHTML=ids.slice(0,Number($("#enemy-count").value||6)).map((id,i)=>{const m=mons.find(x=>x.id===id);return '<div class="member"><h3>상대 '+(i+1)+'번</h3><div class="member-image" id="enemy-image-'+i+'">'+window.pkImage(id,m?.name||"포켓몬",80)+'</div><label>포켓몬 검색·선택<input data-enemy-k="id" data-i="'+i+'" data-selected-id="'+id+'" autocomplete="off" placeholder="이름 또는 번호" value="'+(m?m.name+' · #'+m.id:"")+'"></label><div class="member-fields"><label>레벨<input data-enemy-k="level" type="number" min="1" max="100" value="100"></label><label>랭크<select data-enemy-k="rank">'+[0,1,2,3,4,5].map(n=>'<option value="'+n+'">R'+n+'</option>').join("")+'</select></label>'+shinyFields("data-enemy-k")+'<label>주 맛<select data-enemy-k="taste"><option value="">없음</option><option value="atk">매운맛 · 공격</option><option value="spa">떫은맛 · 특공</option><option value="def">신맛 · 방어</option><option value="spd">쓴맛 · 특방</option><option value="spe">단맛 · 스피드</option></select></label>'+bonusField("data-enemy-k")+'</div></div>'}).join("");}
function getEnemies(){return [...document.querySelectorAll("#enemy-team .member")].map(el=>{const v=k=>el.querySelector('[data-enemy-k="'+k+'"]').value,id=+el.querySelector('[data-enemy-k="id"]').dataset.selectedId,taste=v("taste");return{...defaultMember(id,+v("level")),rank:+v("rank"),shiny:v("shiny")==="true",shinyBonus:+v("shinyBonus"),taste,tastePct:20,penalty:tastePenalty[taste]||"spa",penaltyPct:20}})}
function getTeam(){return [...document.querySelectorAll("#team .member")].map(card=>{const m=readCard(card),own=cardOwned.get(card);return own&&sameCard(own.shown,m)?{...m,...own.extra}:m})}
$("#mode").addEventListener("change",opts);$("#target").addEventListener("change",()=>{stageOptions();routeLink()});$("#tier").addEventListener("change",routeLink);$("#enemy-count").addEventListener("change",enemyUI);
for(const [area,key] of [["#team","data-k"],["#enemy-team","data-enemy-k"]])attachPicker($(area),"input["+key+'="id"]',mons,el=>showMon(el.closest(".member")));

for(const area of ["#team","#enemy-team"])$(area).addEventListener("change",e=>{if(e.target.matches('[data-k="shiny"],[data-enemy-k="shiny"]'))showMon(e.target.closest(".member"))});

const SEARCH_STEPS={solo:"내 포켓몬을 한 마리씩 싸워 보게 하는 중",build:"센 포켓몬부터 파티를 짜는 중",improve:"포켓몬을 바꿔 가며 더 센 파티를 찾는 중",final:"상위 파티끼리 다시 겨루는 중"};
let activeWorker,activeOptimizer,activeLocks;
let set;
function setBusy(busy){$("#status").hidden=busy;$("#live").hidden=!busy;if(!busy)$("#live").innerHTML="";document.querySelectorAll("#mode,#target,#tier,#night,#runs,#seed,#special-fields input,#special-fields select,#team input,#team select,#enemy-count,#enemy-team input,#enemy-team select").forEach(el=>el.disabled=busy);$("#start").disabled=busy;$("#optimize").disabled=busy}
function stop(){if(activeWorker){activeWorker.terminate();activeWorker=undefined}if(activeOptimizer){activeOptimizer.terminate();activeOptimizer=undefined}setBusy(false)}
function stopLocks(){activeLocks?.terminate();activeLocks=undefined;$("#move-locks").hidden=true;$("#move-locks-live").innerHTML=""}
const fmt=(v,d=2)=>Number.isFinite(Number(v))?Number(v).toFixed(d):'—';
const mainTaste=up=>Object.entries(up).sort((a,b)=>b[1]-a[1])[0]?.[0]||"";
function collectInput(){
 const invalid=[...document.querySelectorAll('.member input[data-k="id"]')].find(t=>!mons.some(m=>m.id===+t.dataset.selectedId&&t.value===m.name+" · #"+m.id));
 if(invalid){invalid.setCustomValidity("목록에서 포켓몬을 선택해 주세요.");invalid.reportValidity();invalid.focus();return null}
 const invalidEnemy=[...document.querySelectorAll('#enemy-team input[data-enemy-k="id"]')].find(t=>!mons.some(m=>m.id===+t.dataset.selectedId&&t.value===m.name+" · #"+m.id));
 if(invalidEnemy){invalidEnemy.setCustomValidity("목록에서 포켓몬을 선택해 주세요.");invalidEnemy.reportValidity();invalidEnemy.focus();return null}
 const picked=$("#mode").value,stage=+$("#tier").value,boss=BOSS_MODES.includes(picked),mode=!boss?picked:stage===SHINY_STAGE?"chroma":stage||picked==="chroma"?"elite":picked,tier=boss&&stage===SHINY_STAGE?0:stage,rawTarget=$("#target").value,target=['candy','underground','league','tower'].includes(mode)?rawTarget:Number(rawTarget);
 const input={mode,target,tier,team:getTeam(),night:$("#night").value==="true",runs:+$("#runs").value,seed:+$("#seed").value};if(mode==="elite"&&tier===0){const selected=(available.elite||[]).find(row=>String(row.id)===String(target));if(selected)input.encounter=selected.mega?"mega":selected.roam?"roam":"zone";}try{const raw=localStorage.getItem("pokecatch-korean-box-v1");if(raw){const box=parseBox(raw),profiles={};for(const m of box.mons){if(m.away||!index[m.id]?.id)continue;(profiles[m.id]||=[]).push({id:m.id,level:m.level,rank:m.rank,shiny:m.shiny,shinyBonus:m.shiny?bonusFor(m.id,true):0,taste:mainTaste(m.up),tastePct:20,penalty:m.h||tastePenalty[mainTaste(m.up)]||"spa",penaltyPct:20,up:m.up,h:m.h,ban:m.ban})}input.candidateProfiles=profiles;input.candidateIds=Object.keys(profiles).map(Number);input.boxAutoSwitch=box.autoSwitch!==false}}catch(e){$("#status").textContent="내 Box 정보를 읽지 못했습니다: "+e.message}if(["tower","underground"].includes(mode))input.autoSwitch=input.boxAutoSwitch!==false;
 if(['tower','candy','underground'].includes(mode)){input.fromFloor=+$("#from-floor").value;const to=$("#to-floor").value;if(to)input.toFloor=+to;const date=$("#date").value;if(date)input.date=date}
 if(mode==='bloc')input.flavor=$("#flavor").value;
 if(mode==='worldboss'){input.targetDmg=+$("#target-dmg").value;input.boost=+$("#boost").value}
 if(mode==='worldElite')input.worldTypes=worldTypes();
 if(mode==='chapterRaid')input.shinyFoe=$("#shiny-foe").value==="true";
 if(mode==='roam')input.masterBall=$("#master-ball").value==="true";
 if(mode==='duel')input.enemies=getEnemies();
 const mine=input.mode==='raid'?input.team.slice(0,2):input.team,partyMode=mode==="elite"?input.encounter||mode:mode,twin=mine.find((m,i)=>mine.slice(0,i).some(a=>pairKey(partyMode,a)===pairKey(partyMode,m)));if(twin){$("#status").textContent=mine.filter(m=>m.id===twin.id).some(m=>m.shiny!==twin.shiny)?"이 전투에는 같은 포켓몬의 이로치와 일반을 함께 넣을 수 없습니다.":"같은 포켓몬을 중복 선택할 수 없습니다.";return null}
 if(partyIssue(mode,input.team)==="ARCEUS_FOE"){$("#status").textContent="아르세우스는 아르세우스와 싸울 수 없습니다. 다른 포켓몬으로 바꿔 주세요.";return null}
 const limit=["elite","worldElite"].includes(mode)&&partyIssue(mode,input.team,input.encounter);if(limit){$("#status").textContent=limit==="LEGEND_LIMIT"?"이 전투에는 전설·환상의 포켓몬을 한 마리만 넣을 수 있습니다.":limit==="MEGA_LIMIT"?"메가진화 포켓몬은 한 마리만 넣을 수 있습니다.":"이 전투에 함께 나갈 수 없는 포켓몬이 있습니다. 파티를 바꿔 주세요.";return null}
 if(!Number.isInteger(input.seed)||input.seed<0||input.seed>2147483647){$("#status").textContent="난수 시드는 0~2147483647 정수여야 합니다.";return null}
 if(['tower','candy','underground'].includes(mode)&&(!Number.isInteger(input.fromFloor)||input.fromFloor<1)){$("#status").textContent="시작 층은 1 이상의 정수여야 합니다.";return null}
 if(mode==='worldboss'&&(!Number.isInteger(input.targetDmg)||input.targetDmg<1)){$("#status").textContent="목표 피해량을 1 이상으로 입력해 주세요.";return null}
 if(mode==='worldElite'&&(input.worldTypes.some(t=>!t)||new Set(input.worldTypes).size!==3)){$("#status").textContent="게임의 월드 보스 화면에 나온 이번 주 타입 세 가지를 서로 다르게 골라 주세요.";return null}
 return input;
}
function showResult(r,input,prefix=''){
 $("#output").hidden=false;$("#rate").textContent=(r.rate*100).toFixed(2)+"%";$("#damage").textContent=Math.round(r.avgDamage).toLocaleString();$("#stage").textContent=fmt(r.avgStage);$("#turns").textContent=fmt(r.avgTurns);$("#cleared").textContent=fmt(r.avgCleared);$("#catch").textContent=Number.isFinite(r.catchChance)?(r.catchChance*100).toFixed(3)+"%":"—";$("#ci").textContent="95% 신뢰구간: "+(r.interval[0]*100).toFixed(2)+"% ~ "+(r.interval[1]*100).toFixed(2)+"%";
 let extra=prefix+"표본 "+r.n.toLocaleString()+"회 · 시드 "+input.seed;if(r.depth)extra+=" · 평균 도달 층 "+fmt(r.depth.mean,1)+" · 중앙값 "+fmt(r.depth.median,1)+" · 범위 "+r.depth.low+"–"+r.depth.high;if(r.bloc)extra+=" · 평균 단계 "+fmt(r.bloc.avgStage,2);if(r.underground)extra+=" · 지하통로 리포트 생성 완료";$("#result-extra").textContent=extra;$("#status").textContent="완료";
}
function showCandidates(list){$("#optimizer-candidates").innerHTML=list.map((x,i)=>{const mon=mons.find(m=>m.id===x.id),name=mon?.name||("No."+x.id);return '<div class="optimizer-candidate">'+window.pkImage(x.id,name,42,x.shiny)+'<div><b>'+(i+1)+'. '+name+(x.shiny?' 이로치':'')+'</b><small>탐색 성과 '+Math.round(x.score).toLocaleString()+'</small></div></div>'}).join('');$("#optimizer-rank").hidden=false}
// 잠그면 좋은 기술. 결과가 나온 뒤 같은 파티로 이어서 찾고, 그동안에도 결과는 볼 수 있다.
const moveName=key=>{const [,base,type]=/^(judgment|techno-blast)-(\w+)$/.exec(key)||[];return base?moveNames[base]+"("+typeKo[type]+")":moveNames[key]||key};
const share=x=>x<.01?"1% 미만":Math.round(x*100)+"%";
// 차이가 작아도 같은 숫자로 보이지 않게 소수 첫째 자리까지 적는다.
function lockSummary(l){
  if(!l.metric)return "월드보스 방패 전투는 기술과 상관없이 피해량이 정해져서 잠글 기술이 없어요.";
  const {before:a,after:b}=l,changed=l.members.some(m=>m.lock.length||m.unlock.length),pct=x=>(x*100).toFixed(1)+"%";
  if(!changed)return "잠가서 확실히 나아지는 기술은 없어요. 지금 그대로 싸우면 돼요.";
  const only=!l.members.some(m=>m.lock.length),how=only?"아래 기술의 잠금을 풀면 ":"아래처럼 바꾸면 ";
  if(l.metric==="depth")return how+"평균 도달 층이 "+a.depth.toFixed(1)+"층에서 "+b.depth.toFixed(1)+"층으로 올라요.";
  if(l.metric==="turns")return how+"평균 턴이 "+a.avgTurns.toFixed(1)+"턴에서 "+b.avgTurns.toFixed(1)+"턴으로 줄어요. 승률은 지금도 거의 100%예요.";
  if(l.metric==="damage")return how+"평균 피해량이 "+Math.round((b.avgDamage/a.avgDamage-1)*100)+"% 늘어요."+(b.stage===undefined?" 그래도 승률은 "+pct(b.rate)+"라서 파티를 더 키워야 해요.":"");
  return how+"승률이 "+pct(a.rate)+"에서 "+pct(b.rate)+"로 올라요.";
}
function showLocks(l){
  $("#move-locks").hidden=false;$("#move-locks-live").innerHTML="";$("#move-locks-summary").textContent=lockSummary(l);
  const line=(title,body,cls="")=>'<dt>'+title+'</dt><dd'+(cls&&' class="'+cls+'"')+'>'+body+'</dd>';
  $("#move-locks-list").innerHTML=l.members.map(m=>{
    const name=ko.get(m.id)||"No."+m.id,lock=m.lock.map(x=>"<b>"+esc(moveName(x.key))+"</b>").join(""),open=m.unlock.map(k=>"<b>"+esc(moveName(k))+"</b>").join("");
    const use=m.use.map(x=>esc(moveName(x.key))+" "+share(x.share)).join(", ");
    return '<article class="move-lock">'+window.pkImage(m.id,name,60,m.shiny)+'<div><h4>'+esc(name)+(m.shiny?" 이로치":"")+'</h4><dl>'+(lock?line("잠그기",lock,"lock"):"")+(open?line("잠금 풀기",open,"unlock"):"")+line(lock||open?"바꾼 뒤 쓰는 기술":"주로 쓰는 기술",use||"싸울 차례가 거의 없어요")+'</dl></div></article>';
  }).join("")+(l.members.some(m=>m.lock.length||m.unlock.length)?'<p class="move-locks-how">게임에서 포켓몬 정보의 기술을 열고 기술을 누르면 잠기고, 한 번 더 누르면 풀려요.</p>':"");
}
function searchLocks(input,done){
  stopLocks();$("#move-locks").hidden=false;$("#move-locks-summary").textContent="";$("#move-locks-list").innerHTML="";
  const set=track($("#move-locks-live"),[[.8,"기술을 하나씩 잠가 가며 싸워 보는 중"],[.9,"꼭 필요한 잠금만 남기는 중"],[1,"찾은 잠금으로 다시 싸워 보는 중"]]);
  const fail=text=>{stopLocks();$("#move-locks").hidden=false;$("#move-locks-list").innerHTML="";$("#move-locks-summary").textContent="잠글 기술을 찾지 못했어요: "+text};
  try{
    const worker=new Worker(new URL("./move-locks.worker.mjs",import.meta.url),{type:"module"});activeLocks=worker;
    worker.onmessage=({data})=>{
      if(activeLocks!==worker)return;
      if(data.progress)set(data.progress.share);
      else if(data.locks){stopLocks();showLocks(data.locks);done(data.locks)}
      else fail(data.error||"알 수 없는 오류");
    };
    worker.onerror=e=>{if(activeLocks===worker)fail(e.message||"계산 실패")};
    worker.postMessage(input);
  }catch(e){fail(e.message)}
}
// 마지막 결과 하나를 저장해 두고, 새로고침하면 어떤 전투의 결과인지와 함께 다시 보여준다.
const picked=id=>$(id).selectedOptions[0]?.textContent||"";
function keepResult(r,input,prefix="",candidates=null){
  const {rate,avgDamage,avgStage,avgTurns,avgCleared,catchChance,interval,n,depth,bloc}=r,mode=$("#mode").value,tier=$("#tier").value;
  const battle=[picked("#mode"),mode==="duel"?"":picked("#target"),$("#tier-field").hidden?"":picked("#tier"),mode==="worldElite"?worldTypes().map(t=>typeKo[t]).join("·"):""].filter(Boolean).join(" · ");
  const value={r:{rate,avgDamage,avgStage,avgTurns,avgCleared,catchChance,interval,n,depth,bloc:bloc&&{avgStage:bloc.avgStage}},seed:input.seed,mode,tier,target:String(input.target),prefix,candidates,battle,team:input.team.map(m=>(m.shiny?"이로치 ":"")+(ko.get(m.id)||"No."+m.id))};
  saveCalc("simulator",null,value);
  searchLocks(input,locks=>saveCalc("simulator",null,{...value,locks}));
}
function showLast(params){
  const last=lastCalc("simulator",null),v=last?.value;if(!v)return;
  // 다른 화면에서 고른 전투로 들어왔으면 그 전투의 결과일 때만 보여준다.
  if(params.has("mode")&&(params.get("mode")!==v.mode||["target","tier"].some(k=>params.has(k)&&params.get(k)!==v[k])))return;
  const status=$("#status").textContent;
  showResult(v.r,{seed:v.seed},calcTime(last.at)+"에 계산한 지난 결과 · "+v.battle+" · 파티: "+v.team.join(", ")+" · "+v.prefix);
  if(v.candidates)showCandidates(v.candidates);
  if(v.locks)showLocks(v.locks);
  $("#status").textContent=status;
}
$("#start").addEventListener("click",()=>{const input=collectInput();if(!input)return;stop();stopLocks();$("#output").hidden=true;$("#optimizer-rank").hidden=true;setBusy(true);set=track($("#live"),[[1,"전투를 준비하는 중"]]);
 try{const worker=new Worker(new URL("./engine/utils/winRate.worker.mjs",import.meta.url),{type:"module"});activeWorker=worker;worker.onmessage=({data})=>{if(activeWorker!==worker)return;if(data.progress){const p=data.progress;set(p.done/input.runs,p.done.toLocaleString()+" / "+input.runs.toLocaleString()+"번째 싸움")}else if(data.result){showResult(data.result,input);keepResult(data.result,input);stop()}else{$("#status").textContent="계산 오류: "+(data.error||"알 수 없는 오류");stop()}};worker.onerror=e=>{$("#status").textContent="Worker 오류: "+(e.message||"계산 실패");stop()};worker.postMessage(input)}catch(e){$("#status").textContent="Worker 시작 오류: "+e.message;stop()}});
$("#optimize").addEventListener("click",()=>{const input=collectInput();if(!input)return;stop();stopLocks();$("#output").hidden=true;$("#optimizer-rank").hidden=true;setBusy(true);set=track($("#live"),[[1,"내 Box에서 후보를 고르는 중"]]);
 try{const worker=new Worker(new URL("./team-optimizer.worker.mjs",import.meta.url),{type:"module"});activeOptimizer=worker;worker.onmessage=({data})=>{if(activeOptimizer!==worker)return;if(data.progress){const p=data.progress;set(p.share,p.phase==="verify"?"찾은 파티로 확인하는 중 · "+p.done.toLocaleString()+" / "+p.total.toLocaleString()+"번째 싸움":SEARCH_STEPS[p.phase]+" · 지금까지 파티 "+p.done.toLocaleString()+"개")}else if(data.optimized){const result=data.optimized;result.team.forEach((member,i)=>{fillCard(document.querySelectorAll("#team .member")[i],member)});const prefix="후보 "+result.candidateCount.toLocaleString()+"마리 · 싸워 본 파티 "+result.evaluations.toLocaleString()+"개 · 최종 검증 ";showResult(result.result,input,prefix);showCandidates(result.rankedCandidates);keepResult(result.result,{...input,team:result.team},prefix,result.rankedCandidates.map(({id,shiny,score})=>({id,shiny,score})));stop()}else{$("#status").textContent="자동 탐색 오류: "+(data.error||"알 수 없는 오류");stop()}};worker.onerror=e=>{$("#status").textContent="탐색 Worker 오류: "+(e.message||"계산 실패");stop()};worker.postMessage(input)}catch(e){$("#status").textContent="탐색 시작 오류: "+e.message;stop()}});
teamUI();opts();
// A local Box party is passed explicitly from tools/box.html; no Box data is uploaded.
if(new URLSearchParams(window.location.search).get("fromBox")==="1"){
  try{
    const saved=JSON.parse(localStorage.getItem("pokecatch-box-simulator-team-v1")||"[]");
    if(Array.isArray(saved)&&saved.length){
      const cards=document.querySelectorAll("#team .member");saved.slice(0,cards.length).forEach((m,i)=>fillCard(cards[i],m));
      $("#status").textContent="내 Box에서 파티를 가져왔습니다. 전투 조건을 확인한 뒤 실행하세요.";
    }
  }catch(e){$("#status").textContent="Box 파티를 불러오지 못했습니다: "+e.message}
}
const params=new URLSearchParams(window.location.search),requestedMode=params.get('mode');
if(requestedMode&&Object.hasOwn(available,requestedMode)&&[...$("#mode").options].some(o=>o.value===requestedMode)){
  $("#mode").value=requestedMode;opts();
  const requestedTarget=params.get('target');if(requestedTarget&&[...$("#target").options].some(o=>o.value===requestedTarget))$("#target").value=requestedTarget;
  stageOptions(requestedMode==="chroma"?SHINY_STAGE:0);
  const requestedTier=['elite','league','worldElite'].includes(requestedMode)?params.get('tier'):null;if(requestedTier&&[...$("#tier").options].some(o=>o.value===requestedTier))$("#tier").value=requestedTier;
  if(requestedMode==='worldElite'){const types=params.get('types')?.split(',')||[];document.querySelectorAll('.world-type').forEach((el,i)=>{if([...el.options].some(o=>o.value===types[i]))el.value=types[i]})}
  for(const [param,selector] of [['fromFloor','#from-floor'],['toFloor','#to-floor'],['flavor','#flavor'],['boost','#boost'],['shinyFoe','#shiny-foe'],['targetDmg','#target-dmg'],['date','#date']]){const value=params.get(param);if(value!==null&&$(selector))$(selector).value=value}
}
routeLink();
showLast(params);
$("#shiny-foe").addEventListener("change",routeLink);
