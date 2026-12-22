const $=s=>document.querySelector(s);
let data,dex;
const ko={normal:"노말",fire:"불꽃",water:"물",electric:"전기",grass:"풀",ice:"얼음",fighting:"격투",poison:"독",ground:"땅",flying:"비행",psychic:"에스퍼",bug:"벌레",rock:"바위",ghost:"고스트",dragon:"드래곤",dark:"악",steel:"강철",fairy:"페어리"};
const tastes={"辣":"매운맛","涩":"떫은맛","甜":"단맛","酸":"신맛","苦":"쓴맛"};
const variantInfo={
 legendTeam:{label:"전설 포함 추천 팀",note:"전설 포켓몬과 허용된 메가진화를 포함한 타입별 최적 파티입니다."},
 legendTeamNoLegMega:{label:"전설 메가진화 제외",note:"전설 포켓몬은 사용할 수 있지만 전설 포켓몬의 메가진화는 제외한 구성입니다."},
 legendTeamNoFarmedMega:{label:"파밍 메가진화 제외",note:"획득을 위해 별도 파밍이 필요한 메가진화를 제외한 전설 중심 구성입니다."},
 legendTeamNoExtraMega:{label:"전설·파밍 메가진화 모두 제외",note:"전설 메가진화와 파밍 메가진화를 모두 제외한 전설 중심 구성입니다."},
 nonLegendTeam:{label:"비전설 팀",note:"전설 포켓몬을 사용하지 않는 타입별 추천 파티입니다."},
 nonLegendTeamNoFarmedMega:{label:"비전설 · 파밍 메가진화 제외",note:"전설 포켓몬 없이 파밍 메가진화도 제외한 구성입니다."}
};
const tierKo={r0:"R0 · 기본",t20:"단일 맛 +20% · R0",r2:"이로치 · 단일 맛 · R2",r5:"이로치 · 단일 맛 · R5"};
const tagKo={"头像框①":"프로필 테두리 ①","头像框②":"프로필 테두리 ②","头像框③":"프로필 테두리 ③","开始掉落特大糖":"특대 경험치 사탕 등장","25 神奇糖满额":"신비 사탕 25개 도달","特大糖×2":"특대 경험치 사탕 보상 2배"};
const candyNames={"exp-candy-s":"경험치 사탕 S","exp-candy-m":"경험치 사탕 M","exp-candy-xl":"경험치 사탕 XL","exp-candy-big":"특대 경험치 사탕"};
function nm(id){return dex.find(p=>p.id===id)?.nameKo||"포켓몬 #"+id}
function fmt(v){return Number(v||0).toLocaleString("ko-KR",{maximumFractionDigits:1})}
function money(v){return fmt(v)+" G"}
function taste(v){return tastes[v]||v||"정보 없음"}
function getSelected(){
 const row=data.types.find(x=>x.type===$("#type").value)||data.types[0];
 const key=$("#variant").value,tier=$("#tier").value,base=row[key];
 const lineup=base.byTier?.[tier]||base;
 const stat=lineup.tiers?.[tier]||base.tiers[tier];
 const subs=base.subsByTier?.[tier]||[];
 return {row,key,tier,base,lineup,stat,subs};
}
function renderMetrics(stat){
 const items=[
 ["평균 도달 층",fmt(stat.avg)+"층"],["도달 범위",stat.min+"–"+stat.max+"층"],
 ["50층 통과율",fmt(stat.pass50Rate)+"%"],["XL 경험치 사탕",fmt(stat.xl)+"개"],
 ["특대 경험치 사탕",fmt(stat.big)+"개"],["신비 사탕",fmt(stat.rare)+"개"],
 ["총 경험치",fmt(stat.totalXp)],["판매 가치",money(stat.sellGold)]
 ];
 $("#metrics").innerHTML=items.map(([label,value])=>'<div class="metric"><span class="muted">'+label+'</span><strong>'+value+'</strong></div>').join("");
}
function renderTeam(lineup){
 $("#team").innerHTML=lineup.ids.map((id,i)=>{
  const flag=lineup.isLegendFlags?.[i]?"전설":"일반";
  return '<div class="mon">'+window.pkImage(id,nm(id),76)+'<b>'+nm(id)+'</b><div class="muted">ID '+id+' · '+flag+'</div><div class="muted">선호 맛: '+taste(lineup.flavors?.[i])+'</div></div>';
 }).join("");
}
function renderSubs(subs){
 $("#subCount").textContent="· "+subs.length+"종";
 $("#subs").innerHTML=subs.length?subs.map(x=>'<div class="mon">'+window.pkImage(x.id,nm(x.id),58)+'<b>'+nm(x.id)+'</b><div class="muted">'+(x.isLegend?"전설":"일반")+' · '+taste(x.flavorZh)+'</div><div class="muted">단독 R2 점수 '+x.soloR2+'</div></div>').join(""):"<p class='muted'>이 단계의 대체 후보 데이터가 없습니다.</p>";
}
function renderEnemy(row){
 const e=row.enemy;
 $("#enemyCount").textContent="상대 풀 "+e.poolSize+"종";
 $("#weaknesses").innerHTML=e.bestOffTypes.map(x=>'<span class="pill">'+(ko[x.key]||x.zh||x.key)+' · 평균 '+x.avgMult.toFixed(2)+'배 · 약점 '+x.superPct+'%</span>').join("")||"자료 없음";
 $("#resistances").innerHTML=e.resistTypes.map(x=>'<span class="pill">'+(ko[x.key]||x.zh||x.key)+' · '+x.mult+'배</span>').join("")||"자료 없음";
 $("#foes").innerHTML=e.topFoes.map(x=>'<div class="enemy">'+window.pkImage(x.id,nm(x.id),58)+'<b>'+nm(x.id)+'</b><span class="muted">#'+x.id+'</span></div>').join("");
}
function renderRanking(key,tier){
 const rows=data.types.map(row=>{
  const lineup=row[key].byTier?.[tier]||row[key],s=lineup.tiers?.[tier]||row[key].tiers[tier];
  return {row,s};
 }).sort((a,b)=>b.s.avg-a.s.avg);
 $("#typeRanking").innerHTML=rows.map(({row,s})=>'<tr class="'+(row.type===$("#type").value?"selected-row":"")+'"><td><span class="type-dot" style="background:'+row.color+'"></span>'+ (ko[row.type]||row.type)+'</td><td><b>'+fmt(s.avg)+'</b></td><td>'+s.min+'–'+s.max+'</td><td>'+fmt(s.pass50Rate)+'%</td><td>'+fmt(s.xl)+'</td><td>'+fmt(s.big)+'</td><td>'+fmt(s.rare)+'</td></tr>').join("");
}
function renderTeamSummary(key,tier){
 const summaryKey=key==="legendTeam"?"specSummary":key==="legendTeamNoLegMega"?"specSummaryNoLegMega":key==="legendTeamNoFarmedMega"?"specSummaryNoFarmedMega":key==="legendTeamNoExtraMega"?"specSummaryNoExtraMega":key==="nonLegendTeam"?"specSummary":"specSummaryNoFarmedMega";
 const s=data[summaryKey]?.[tier];
 if(!s){$("#teamSummary").innerHTML='<tr><td colspan="5">비교 자료가 없습니다.</td></tr>';return}
 const rows=[
  ["전설 포함",s.specLegAvgFloor,s.univLegAvgFloor,s.legFloorGain,s.specLegAvgBig-s.univLegAvgBig],
  ["비전설",s.specNonLegAvgFloor,s.univNonLegAvgFloor,s.nonLegFloorGain,s.specNonLegAvgBig-s.univNonLegAvgBig]
 ];
 $("#teamSummary").innerHTML=rows.map(x=>'<tr><td>'+x[0]+'</td><td>'+fmt(x[1])+'층</td><td>'+fmt(x[2])+'층</td><td>+'+fmt(x[3])+'층</td><td>+'+fmt(x[4])+'</td></tr>').join("");
}
function renderMilestones(){
 $("#milestones").innerHTML=data.milestones.map(x=>'<tr><td>'+x.floor+'</td><td>'+x.enemyLv+'</td><td>R'+x.enemyRank+'</td><td>'+fmt(x.cumXl)+'</td><td>'+fmt(x.cumBig)+'</td><td>'+fmt(x.cumRare)+'</td><td>'+fmt(x.totalXp)+'</td><td>'+money(x.sellGold)+'</td><td>'+(tagKo[x.tag]||x.tag||"")+'</td></tr>').join("");
}
function renderShop(){
 $("#shop").innerHTML=data.candyShop.map(x=>'<tr><td>'+ (candyNames[x.id]||x.nameZh)+'</td><td>'+fmt(x.xp)+'</td><td>'+money(x.price)+'</td><td>'+x.badges+'</td><td>'+x.xpPerGold.toFixed(2)+'</td><td>'+money(x.sellPrice)+'</td></tr>').join("");
}
function render(){
 const {row,key,tier,lineup,stat,subs}=getSelected();
 $("#teamDescription").textContent=variantInfo[key].note+" · "+(tierKo[tier]||tier)+" 기준 파티와 성과";
 renderMetrics(stat);renderTeam(lineup);renderSubs(subs);renderEnemy(row);renderRanking(key,tier);renderTeamSummary(key,tier);
}
async function copyTeam(){
 const {row,tier,lineup}=getSelected();
 const title=(ko[row.type]||row.type)+" 타입 사탕 공장 · "+tier.toUpperCase();
 const text=title+"\n"+lineup.ids.map((id,i)=>nm(id)+" ("+taste(lineup.flavors?.[i])+")").join(" / ");
 const button=$("#copyTeam");
 try{await navigator.clipboard.writeText(text);button.textContent="복사 완료";setTimeout(()=>button.textContent="팀 복사",1600)}
 catch{button.textContent="복사 실패";setTimeout(()=>button.textContent="팀 복사",1600)}
}
Promise.all([fetch("../data/candy-factory.json").then(r=>{if(!r.ok)throw new Error("HTTP "+r.status);return r.json()}),fetch("../data/pokedex.json").then(r=>r.json())])
 .then(([a,b])=>{
  data=a;dex=b.list;
  $("#type").innerHTML=data.types.map(t=>'<option value="'+t.type+'">'+(ko[t.type]||t.type)+'</option>').join("");
  $("#type").value="grass";
  renderMilestones();renderShop();render();
 })
 .catch(e=>{document.querySelector(".page").insertAdjacentHTML("beforeend",'<p class="note">데이터를 불러오지 못했습니다: '+e.message+'</p>')});
["#type","#tier","#variant"].forEach(s=>$(s).addEventListener("change",render));
$("#copyTeam").addEventListener("click",copyTeam);
