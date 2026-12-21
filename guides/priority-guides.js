(() => {
 const $ = s => document.querySelector(s);
 const kind = document.body.dataset.kind || "rank";
 const typeNames = {normal:"노말",fire:"불꽃",water:"물",electric:"전기",grass:"풀",ice:"얼음",fighting:"격투",poison:"독",ground:"땅",flying:"비행",psychic:"에스퍼",bug:"벌레",rock:"바위",ghost:"고스트",dragon:"드래곤",dark:"악",steel:"강철",fairy:"페어리"};
 const zh = value => {
  let s=String(value ?? "");
  const terms=[
   [/传说宝石池/g,"전설 보석"],[/稀有宝石池/g,"희귀 보석"],[/罕见宝石池/g,"일반 보석"],[/传说/g,"전설"],[/稀有/g,"희귀"],[/罕见/g,"일반"],
   [/异色（闪光）/g,"이로치"],[/异色/g,"이로치"],[/满口味性格（Taste）/g,"최대 맛 보정"],[/满口味/g,"최대 맛 보정"],[/地下宝石/g,"지하 보석"],
   [/全属性/g,"모든 능력치"],[/培育屋/g,"보육원"],[/孵蛋/g,"알 부화"],[/抓捕初阶/g,"기본형 포획"],[/放入/g,"맡기고"],[/配异色亲代与靛莓果/g,"이로치 부모와 벨루열매를 사용해"],[/出闪/g,"이로치 부화"],[/靛莓果/g,"벨루열매"],
   [/精英/g,"정예"],[/方块首领/g,"블록 보스"],[/地下通道/g,"지하 통로"],[/糖果工厂/g,"사탕 공장"],[/需闪/g,"이로치 필요"],[/需味/g,"맛 보정 필요"],[/升阶/g,"랭크 상승"],
   [/场/g,"회"],[/次/g,"회"],[/主题/g,"개 테마"],[/冲层/g,"고층 도전"],[/低保/g,"기본 보상"],[/物攻/g,"물리공격"],[/特攻/g,"특수공격"],[/辣/g,"매운맛"],[/涩/g,"떫은맛"],[/甜/g,"단맛"],[/酸/g,"신맛"],[/苦/g,"쓴맛"],
   [/物攻手/g,"물리공격형"],[/特攻手/g,"특수공격형"],[/双刀偏特攻/g,"쌍두형(특수 중심)"],[/直接喂满/g,"최대치까지 급여"],[/颗/g,"개"],[/起步/g,"초기 목표"],[/终局/g,"최종 목표"],[/优先消耗/g,"우선 사용"],[/避开紧缺的/g,"부족한"],[/宝石/g,"보석"],[/对战塔/g,"배틀타워"],[/华蓝道馆/g,"관동 블루체육관"],[/小霞/g,"이슬"],[/蓝色徽章/g,"블루 배지"],[/亲代含异色/g,"이로치 부모 포함"],[/百变怪喂/g,"메타몽에게 급여한"],[/击败/g,"격파"],[/兑换/g,"교환"],[/最多存/g,"최대 보관"],[/每颗作用于下/g,"각각 다음"],[/颗蛋/g,"개 알"],[/无法/g,"불가"],[/最高/g,"최대"],[/碎片/g,"조각"],[/直购/g,"직접 구매"],[/晶洞/g,"수정 동굴"],[/（/g,"("],[/）/g,")"],[/，/g,", "],[/；/g," · "]
  ];
  for(const pair of terms) s=s.replace(pair[0],pair[1]);
  return s;
 };
 const esc=s=>String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const getName=(item,dex)=>{const p=dex.find(x=>x.id===item.id)||dex.find(x=>x.num===item.num);return p?.nameKo||item.nameKo||item.name||("포켓몬 #"+item.id)};
 const fmt=v=>Number.isFinite(Number(v))?Number(v).toFixed(1):"—";
 const category=item=>kind==="rank"?({3:"전설 보석",2:"희귀 보석",1:"일반 보석"})[item.gemTier]||"기타":(item.isLegend?"전설·환상":"일반 포켓몬");
 const breed=item=>item.breedKind==="no-egg"?"알 부화 불가":item.breedKind==="fossil"?"화석 부활 후 보육원 부화":item.breedKind==="breed"?"보육원 부화 가능":"";
 const card=(item,index,dex)=>{
  const name=getName(item,dex),types=(item.types||[]).map(t=>typeNames[t]||t).join(" · ");
  let meta=kind==="rank"?category(item)+" · 교환 조각 "+Number(item.shardPrice||0).toLocaleString()+"개":kind==="shiny"?breed(item):zh(item.tasteMain||"");
  let extra=kind==="rank"?"보석 등급 "+(item.gemTier||"—")+" · "+category(item):kind==="shiny"?"활용처: 정예 "+(item.hits?.elite??0)+"회 · 블록 보스 "+(item.hits?.bloc??0)+"회 · 지하 통로 "+(item.hits?.ug??0)+"회":"주요 활용처: 정예 "+(item.hits?.elite??0)+"회 · 블록 보스 "+(item.hits?.bloc??0)+"회";
  return '<article class="priority-card"><div class="priority-top"><div class="priority-rank">'+(index+1)+'</div>'+window.pkImage(item.spriteId||item.id,name,84)+'<div class="priority-name"><strong>'+esc(name)+'</strong><small>#'+(item.num||item.id)+' · '+esc(types)+'</small><small>'+esc(meta)+'</small></div></div><div class="priority-scores"><span><small>종합</small><b>'+fmt(item.combo)+'</b></span><span><small>최종 콘텐츠</small><b>'+fmt(item.end)+'</b></span><span><small>자원 효율</small><b>'+fmt(item.res)+'</b></span></div><p>'+esc(extra)+'</p></article>';
 };
 Promise.all([
  fetch("../data/priority-2d.json").then(r=>{if(!r.ok)throw Error("우선순위 데이터를 불러오지 못했습니다.");return r.json()}),
  fetch("../data/pokedex.json").then(r=>{if(!r.ok)throw Error("도감 데이터를 불러오지 못했습니다.");return r.json()})
 ]).then(([data,pokedex])=>{
  const payload=data.systems[kind];if(!payload?.items?.length)throw Error("해당 우선순위 데이터가 비어 있습니다.");
  const dex=pokedex.list||[],all=payload.items.slice(),pool=$("#pool"),metric=$("#metric");
  if(kind==="rank")pool.innerHTML='<option value="all">모든 보석</option><option value="3">전설 보석</option><option value="2">희귀 보석</option><option value="1">일반 보석</option>';
  else pool.innerHTML='<option value="all">전체 포켓몬</option><option value="legend">전설·환상</option><option value="regular">일반 포켓몬</option>';
  $("#intro").innerHTML=kind==="rank"?'<h2>랭크 투자 기준</h2><p>원본 랭크 추천 데이터 '+all.length+'종을 표시합니다. 종합 점수뿐 아니라 최종 콘텐츠 성능과 자원 효율을 함께 비교할 수 있습니다.</p>':kind==="shiny"?'<h2>이로치 육성 우선순위</h2><p>원본 추천 데이터 '+all.length+'종을 표시합니다. 종합 점수, 최종 콘텐츠 성능, 자원 효율과 보육원 부화 가능 여부를 비교하세요.</p>':'<h2>맛 보정 우선순위</h2><p>원본 추천 데이터 '+all.length+'종을 표시합니다. 추천 맛과 종합 점수, 최종 콘텐츠 성능, 자원 효율을 함께 확인할 수 있습니다.</p>';
  const render=()=>{
   const q=$("#q").value.trim().toLowerCase();
   let list=all.filter(item=>{
    const p=pool.value;
    if(kind==="rank"&&p!=="all"&&String(item.gemTier)!==p)return false;
    if(kind!=="rank"&&p==="legend"&&!item.isLegend)return false;
    if(kind!=="rank"&&p==="regular"&&item.isLegend)return false;
    if(!q)return true;
    const name=getName(item,dex).toLowerCase(),id=String(item.id),types=(item.types||[]).map(t=>typeNames[t]||t).join(" ").toLowerCase();
    return name.includes(q)||id.includes(q)||types.includes(q)||zh(item.breedLabel||item.tasteMain||item.gemTierZh||"").toLowerCase().includes(q);
   });
   list.sort((a,b)=>Number(b[metric.value]||0)-Number(a[metric.value]||0));
   $("#count").textContent=list.length+" / "+all.length+"종";
   $("#items").innerHTML=list.map((item,i)=>card(item,i,dex)).join("")||'<p class="empty">검색 결과가 없습니다.</p>';
  };
  $("#q").addEventListener("input",render);pool.addEventListener("change",render);metric.addEventListener("change",render);
  $("#version").textContent="원본 데이터 v"+data.gameVersion+" · 생성 "+new Date(data.generatedAt).toLocaleDateString("ko-KR")+" · 원본 데이터 스냅샷이며 현재 게임 밸런스와 다를 수 있습니다.";
  render();
 }).catch(error=>{$("#count").textContent="데이터 로딩 실패";$("#items").innerHTML='<p class="empty">'+esc(error.message)+'</p>'});
})();