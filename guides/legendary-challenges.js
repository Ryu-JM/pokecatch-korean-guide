const $=s=>document.querySelector(s);
let d,dex=[],selectedId=null;
const reg={kanto:"관동",johto:"성도",hoenn:"호연",sinnoh:"신오",unova:"하나",kalos:"칼로스"};
const roman={1:"I",2:"II",3:"III",4:"IV",5:"V"};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ko=s=>String(s||"").replace(/站点统一以普通形态 \(#386\) 展示精英参考（原版按每周轮换）/g,"이 사이트에서는 엘리트 참고 자료를 기본 형태(#386)로 통일해 표시합니다. 원본 게임에서는 매주 교체됩니다.").replace(/卡带形态无独立精英模式（需先通本体精英解锁）/g,"카세트 폼에는 별도의 엘리트 모드가 없습니다. 기본 게노세크트의 엘리트 모드를 먼저 클리어해야 합니다.").replace(/全员裸面板 R0/g,"전원 기본 상태 R0").replace(/裸面板 R0/g,"기본 능력치 R0").replace(/共 (\d+) 阶\/(\d+) 颗宝石\(含传说(\d+)阶\)/g,"총 $1단계/$2개 주얼(전설의 주얼 $3단계 포함)").replace(/共 (\d+) 阶\/(\d+) 颗宝石\((\d+)传说阶\)/g,"총 $1단계/$2개 주얼(전설의 주얼 $3단계)").replace(/(\d+) 宝石/g,"$1개 주얼").replace(/(\d+) 闪/g,"$1마리 이로치").replace(/(\d+) 口味\(共(\d+)颗\)/g,"$1마리 맛 취향(총 $2개)").replace(/裸R0/g,"기본 R0").replace(/1 Mega/g,"메가 1마리").replace(/关都闪图/g,"관동 이로치 도감 ").replace(/城都闪图/g,"성도 이로치 도감 ").replace(/丰缘闪图/g,"호연 이로치 도감 ").replace(/神奥闪图/g,"신오 이로치 도감 ").replace(/合众闪图/g,"하나 이로치 도감 ").replace(/卡洛斯闪图/g,"칼로스 이로치 도감 ").replace(/天然味/g,"기본 맛").replace(/口味/g,"맛 취향").replace(/颗/g,"개").replace(/全天/g,"종일").replace(/白天/g,"낮").replace(/day/g,"낮").replace(/夜晚/g,"밤").replace(/night/g,"밤").replace(/clear\(动态\)/g,"맑음(동적)").replace(/storm/g,"폭풍").replace(/snow/g,"눈").replace(/ash/g,"화산재").replace(/sun/g,"햇살").replace(/rain/g,"비").replace(/breeze/g,"산들바람").replace(/gale/g,"강풍").replace(/clear/g,"맑음");
function pokemon(id){return dex.find(p=>p.id===id)}
function nm(id){return pokemon(id)?.nameKo||"ID "+id}
function tierLabel(t){return t==="normal"?"일반":"엘리트 "+roman[t]}
function noEliteReason(b){if(String(b.foeId).startsWith("386"))return "엘리트 추천은 기본 테오키스(#386) 기준으로 통합 제공됩니다. 원본 게임에서는 주간 로테이션 형태입니다.";if(String(b.foeId).startsWith("649"))return "카세트 폼은 별도 엘리트 모드가 없습니다. 기본 게노세크트의 엘리트 모드를 먼저 클리어해야 합니다.";return ko(b.noEliteReason||"선택한 난이도의 추천 자료가 없습니다.");}
function filteredBosses(){
 const q=$("#q").value.trim().toLocaleLowerCase(),region=$("#region").value;
 return d.bosses.filter(b=>{
  if(region!=="all"&&b.region!==region)return false;
  if(!q)return true;
  const names=[nm(b.foeId),b.nameZh,b.foeId,b.region,reg[b.region],...(b.normal?.top5||[]).flatMap(t=>t.ids.map(nm)),...Object.values(b.elites||{}).flatMap(x=>(x.top5||[]).flatMap(t=>t.ids.map(nm)))];
  return names.some(x=>String(x).toLocaleLowerCase().includes(q));
 });
}
function renderList(){
 const list=filteredBosses();
 $("#boss-count").textContent=list.length+" / "+d.bosses.length;
 $("#boss-list").innerHTML=list.map(b=>'<button type="button" class="boss-item '+(b.foeId===selectedId?"active":"")+'" data-id="'+b.foeId+'"><span><b>'+esc(nm(b.foeId))+'</b><small>'+esc(reg[b.region]||b.region)+' · #'+b.foeId+'</small></span><span class="tag">'+(b.hasElite?"엘리트":"일반")+'</span></button>').join("")||'<p class="empty">검색 결과가 없습니다.</p>';
}
function teamSort(teams){
 const sort=$("#sort").value,arr=[...(teams||[])];
 if(sort==="win")arr.sort((a,b)=>b.winRate-a.winRate||a.rank-b.rank);
 else if(sort==="turns")arr.sort((a,b)=>a.avgTurns-b.avgTurns||b.winRate-a.winRate);
 else if(sort==="ko")arr.sort((a,b)=>a.avgKo-b.avgKo||b.winRate-a.winRate);
 else arr.sort((a,b)=>a.rank-b.rank);
 return arr;
}
function statProfile(id){
 const p=pokemon(id),s=p?.stats||{};
 const atk=Number(s.atk||0),spa=Number(s.spa||0);
 return {types:p?.types||[],bst:Number(p?.bst||0),role:spa>atk?"특수":"물리"};
}
function replacementCandidates(id,team,allTeams){
 const base=statProfile(id),used=new Set(team.ids),pool=new Map();
 for(const other of allTeams||[])if(other!==team)for(const candidate of other.ids||[]){
  if(candidate===id||used.has(candidate))continue;
  const profile=statProfile(candidate);if(!profile.bst)continue;
  const overlap=profile.types.filter(t=>base.types.includes(t)).length;
  const role=profile.role===base.role?1:0,distance=Math.abs(profile.bst-base.bst);
  const score=role*4+overlap*3-Math.min(3,distance/35),old=pool.get(candidate);
  if(!old||score>old.score)pool.set(candidate,{id:candidate,score,distance});
 }
 return [...pool.values()].sort((a,b)=>b.score-a.score||a.distance-b.distance).slice(0,3);
}
function replacementMarkup(team,allTeams){
 const rows=team.ids.map(id=>{
  const options=replacementCandidates(id,team,allTeams);if(!options.length)return '';
  return '<div class="replacement-row"><b>'+esc(nm(id))+' 대신</b><div class="replacement-options">'+options.map(x=>'<span>'+window.pkImage(x.id,nm(x.id),34)+' '+esc(nm(x.id))+' <small>#'+x.id+'</small></span>').join('')+'</div></div>';
 }).join('');
 return rows?'<details class="replacement-box"><summary>보유하지 않은 포켓몬 대체 후보</summary><p class="muted">같은 보스의 다른 추천 파티에 등장한 포켓몬 중 타입·공격 역할·종족값이 가까운 후보입니다. 개별 교체만으로 원래 승률이 유지된다는 보장은 없으므로 전투 결과를 확인하세요.</p>'+rows+'</details>':'';
}
function render(){
 const b=d.bosses.find(x=>x.foeId===selectedId);
 if(!b){$("#title").textContent="검색 결과 없음";$("#meta").textContent="조건에 맞는 보스가 없습니다.";$("#metrics").innerHTML="";$("#teams").innerHTML='<p class="empty">지역 또는 검색어를 변경해 주세요.</p>';return;}
 const tier=$("#tier").value,block=tier==="normal"?b.normal:b.elites?.[tier];
 $("#title").textContent=nm(b.foeId)+" (#"+b.foeId+")";
 $("#meta").textContent=(reg[b.region]||b.region)+" · "+ko(b.weather)+" · "+ko(b.when||"")+(b.kind==="zone"?" · 지역 보스":"")+" · "+tierLabel(tier);
 if(!block){
  $("#metrics").innerHTML="";
  $("#teams").innerHTML='<p class="empty">'+esc(noEliteReason(b))+'</p>';
  return;
 }
 const teams=teamSort(block.top5);
 const best=teams.reduce((x,y)=>!x||y.winRate>x.winRate?y:x,null);
 $("#metrics").innerHTML=[["보스 HP",Number(block.bossHp||0).toLocaleString()],["최소 추천 조건",ko(block.minCostSummary||block.minTierLabel||"자료 없음")],["추천 팀",teams.length+"개"],["최고 승률",best?best.winRate+"%":"—"]].map(([k,v])=>'<div class="metric"><span class="muted">'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>').join("");
 $("#teams").innerHTML=teams.map(x=>'<article class="card"><div class="card-head"><b>추천 팀 '+x.rank+'</b><button class="copy" type="button" data-copy="'+esc(x.ids.join(", "))+'">ID 복사</button></div><h3>'+x.winRate+'% 승률</h3><div class="pk-team">'+x.ids.map(id=>'<div>'+window.pkImage(id,nm(id),58)+'<small>'+esc(nm(id))+'</small><small class="muted">#'+id+'</small></div>').join("")+'</div><p class="muted">'+esc(ko(x.costSummary))+'</p><p class="muted">평균 기절 '+x.avgKo+' · 평균 턴 '+x.avgTurns+'</p>'+replacementMarkup(x,block.top5)+'</article>').join("")||'<p class="empty">추천 팀 데이터가 없습니다.</p>';
}
function selectBoss(id){selectedId=Number(id);renderList();render();}
$("#boss-list").addEventListener("click",e=>{const btn=e.target.closest("[data-id]");if(btn)selectBoss(btn.dataset.id);});
$("#teams").addEventListener("click",async e=>{const btn=e.target.closest("[data-copy]");if(!btn)return;try{await navigator.clipboard.writeText(btn.dataset.copy);btn.textContent="복사 완료";}catch{btn.textContent="복사 실패";}});
$("#q").addEventListener("input",()=>{const list=filteredBosses();if(!list.some(b=>b.foeId===selectedId)&&list[0])selectedId=list[0].foeId;renderList();render();});
$("#region").addEventListener("change",()=>{const list=filteredBosses();if(!list.some(b=>b.foeId===selectedId)&&list[0])selectedId=list[0].foeId;renderList();render();});
$("#tier").addEventListener("change",render);
$("#sort").addEventListener("change",render);
Promise.all([fetch("../data/legend-challenges-lite.json").then(r=>{if(!r.ok)throw Error("challenge data");return r.json()}),fetch("../data/pokedex.json").then(r=>{if(!r.ok)throw Error("pokedex");return r.json()})]).then(([a,b])=>{
 d=a;if(!Array.isArray(d?.bosses)||!d.bosses.length)throw Error("보스 데이터 형식이 올바르지 않습니다.");dex=b.list||[];selectedId=d.bosses[0]?.foeId??null;
 $("#q").placeholder="예: 프리저, 뮤츠, 144, 한카리아스";
 renderList();render();
}).catch(err=>{
 $("#boss-count").textContent="오류";
 $("#boss-list").innerHTML='<p class="empty">보스 데이터를 불러오지 못했습니다.</p>';
 $("#title").textContent="데이터 로딩 실패";
 $("#meta").textContent=String(err?.message||err);
 $("#teams").innerHTML='<p class="empty">네트워크 연결과 데이터 파일 경로를 확인한 뒤 새로고침해 주세요.</p>';
 console.error("Boss guide loading failed:",err);
});
