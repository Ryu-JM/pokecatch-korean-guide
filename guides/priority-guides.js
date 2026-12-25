(() => {
 const $ = s => document.querySelector(s);
 const kind = document.body.dataset.kind || "rank";
 let model = {};
 const typeNames = {normal:"노말",fire:"불꽃",water:"물",electric:"전기",grass:"풀",ice:"얼음",fighting:"격투",poison:"독",ground:"땅",flying:"비행",psychic:"에스퍼",bug:"벌레",rock:"바위",ghost:"고스트",dragon:"드래곤",dark:"악",steel:"강철",fairy:"페어리"};
 const terms=[
  [/传说宝石池/g,"전설의 주얼"],[/稀有宝石池/g,"드문 주얼"],[/罕见宝石池/g,"조금 드문 주얼"],[/传说/g,"전설"],[/稀有/g,"드묾"],[/罕见/g,"조금 드묾"],
  [/异色（闪光）/g,"이로치"],[/异色/g,"이로치"],[/不可生蛋/g,"알 부화 불가"],[/野生闪/g,"야생 이로치"],[/任务后可孵蛋/g,"퀘스트 완료 후 알 부화 가능"],[/普通/g,"일반"],[/满口味性格（Taste）/g,"최대 맛 취향"],[/满口味/g,"최대 맛 취향"],[/地下宝石/g,"지하 주얼"],
  [/全属性/g,"모든 능력치"],[/培育屋/g,"키우미집"],[/孵蛋/g,"알 부화"],[/抓捕初阶/g,"기본형 포획"],[/放入/g,"맡기고"],[/配异色亲代与靛莓果/g,"이로치 부모와 벨루열매를 사용해"],[/出闪/g,"이로치 부화"],[/靛莓果/g,"벨루열매"],
  [/精英/g,"엘리트"],[/方块首领/g,"포록 보스"],[/地下通道/g,"지하통로"],[/糖果工厂/g,"사탕 공장"],[/需闪/g,"이로치 필요"],[/需味/g,"맛 취향 필요"],[/升阶/g,"랭크 상승"],
  [/场/g,"회"],[/次/g,"회"],[/主题/g,"개 테마"],[/冲层/g,"고층 도전"],[/低保/g,"기본 보상"],[/物攻/g,"물리공격"],[/特攻/g,"특수공격"],
  [/辣/g,"매운맛"],[/涩/g,"떫은맛"],[/甜/g,"단맛"],[/酸/g,"신맛"],[/苦/g,"쓴맛"],[/物攻手/g,"물리공격형"],[/特攻手/g,"특수공격형"],[/双刀偏特攻/g,"쌍두형(특수 중심)"],
  [/直接喂满/g,"최대치까지 급여"],[/颗/g,"개"],[/起步/g,"초기 목표"],[/终局/g,"최종 목표"],[/优先消耗/g,"우선 사용"],[/避开紧缺的/g,"부족한"],[/宝石/g,"주얼"],[/对战塔/g,"배틀타워"],
  [/华蓝道馆/g,"블루체육관"],[/小霞/g,"이슬"],[/蓝色徽章/g,"블루 배지"],[/亲代含异色/g,"이로치 부모 포함"],[/百变怪喂/g,"메타몽에게 급여한"],[/击败/g,"격파"],[/兑换/g,"교환"],
  [/最多存/g,"최대 보관"],[/每颗作用于下/g,"각각 다음"],[/颗蛋/g,"개 알"],[/无法/g,"불가"],[/最高/g,"최대"],[/碎片/g,"조각"],[/直购/g,"직접 구매"],[/晶洞/g,"수정 동굴"],
  [/化石复活后/g,"화석 부활 후"],[/先通过主线或地下挖掘复活/g,"메인 스토리 또는 지하 발굴로 부활"],[/抓捕初阶/g,"기본형 포획"],[/放入培育屋/g,"키우미집에 맡기고"],[/放入保育屋/g,"키우미집에 맡기고"],[/配异色亲代与靛莓果出闪/g,"이로치 부모와 벨루열매를 사용해 이로치 부화"],[/配异色亲代与靛莓果/g,"이로치 부모와 벨루열매를 사용해"],[/完成对应任务后/g,"관련 퀘스트 완료 후"],[/任务后/g,"퀘스트 완료 후"],[/抓捕本体/g,"기본형 포획"],[/刷闪/g,"이로치 파밍"],[/孵蛋/g,"알 부화"],[/化石/g,"화석"],[/复活/g,"부활"],[/主线/g,"메인 스토리"],[/挖掘/g,"발굴"],[/（/g,"("],[/）/g,")"],[/，/g,", "],[/；/g," · "]
 ];
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const fmt=v=>Number.isFinite(Number(v))?Number(v).toFixed(1):"—";
 const getName=(item,dex)=>{const p=dex.find(x=>x.id===item.id)||dex.find(x=>x.num===item.num);return p?.nameKo||item.nameKo||item.name||("포켓몬 #"+item.id)};
 const category=item=>kind==="rank"?({3:"전설의 주얼",2:"드문 주얼",1:"조금 드문 주얼"})[item.gemTier]||"기타":(item.isLegend?"전설·환상":"일반 포켓몬");
 const breed=item=>item.breedKind==="no-egg"?"알 부화 불가":item.breedKind==="fossil"?"화석 부활 후 키우미집 부화":item.breedKind==="breed"?"키우미집 부화 가능":"";
 const card=(item,index,dex,translate,rank)=>{
  const name=getName(item,dex),types=(item.types||[]).map(t=>typeNames[t]||t).join(" · ");
  const meta=kind==="rank"?category(item)+" · 주얼 조각 "+Number(item.shardPrice||0).toLocaleString()+"개":kind==="shiny"?breed(item):translate(item.tasteMain||"");
  const detail=kind==="rank"?"추천 주얼 등급 "+(item.gemTier||"—")+" · "+category(item):kind==="shiny"?(translate(item.breedLabel||"")||breed(item)):"추천 보정: "+translate(item.tasteMain||"");
  const metrics=[["종합",item.combo],["최종 콘텐츠",item.end],["자원 효율",item.res]];
  const bars=metrics.map(([label,value])=>'<div class="priority-bar"><div><small>'+label+'</small><b>'+fmt(value)+'</b></div><span><i style="width:'+Math.max(0,Math.min(100,Number(value)||0))+'%"></i></span></div>').join("");
  const hits=item.hits||{};
  const usage='엘리트 '+(hits.elite??0)+'회 · 포록 보스 '+(hits.bloc??0)+'회 · 사탕 공장 '+(hits.candy??0)+'회 · 지하통로 '+(hits.ug??0)+'회';
  return '<article class="priority-card" data-pokemon-id="'+item.id+'"><div class="priority-top"><div class="priority-rank">'+rank+'</div>'+window.pkImage(item.spriteId||item.id,name,84)+'<div class="priority-name"><strong>'+esc(name)+'</strong><small>#'+(item.num||item.id)+' · '+esc(types)+'</small><small>'+esc(meta)+'</small></div></div><div class="priority-bars">'+bars+'</div><p>'+esc(detail)+'</p><details><summary>활용 지표 자세히 보기</summary><p>'+esc(usage)+'</p><p>최종 콘텐츠 점수: 엘리트 '+fmt(item.endDetail?.elite)+' · 포록 보스 '+fmt(item.endDetail?.bloc)+' · 사탕 공장 '+fmt(item.endDetail?.candy)+' · 지하통로 '+fmt(item.endDetail?.ug)+'</p><p>자원 점수: 지하통로 '+fmt(item.resDetail?.ug)+' · 포록 보스 '+fmt(item.resDetail?.bloc)+' · 사탕 공장 '+fmt(item.resDetail?.candy)+'</p><p>종합 점수 산식: 최종 콘텐츠 '+Math.round((model?.comboWeights?.end??0.5)*100)+'% + 자원 효율 '+Math.round((model?.comboWeights?.res??0.5)*100)+'%. 최종 콘텐츠는 엘리트·포록 보스·사탕 공장·지하통로를 각각 '+Math.round((model?.endWeights?.elite??0.25)*100)+'% 반영합니다. 자원 효율은 획득 효율 60%와 소비 비용 효율 40%를 반영하며, 획득 효율은 지하통로·포록 보스·사탕 공장을 각각 33.3% 반영합니다.</p></details></article>';
 };
 Promise.all([
  fetch("../data/priority-2d.json").then(r=>{if(!r.ok)throw Error("우선순위 데이터를 불러오지 못했습니다.");return r.json()}),
  fetch("../data/pokedex.json").then(r=>{if(!r.ok)throw Error("도감 데이터를 불러오지 못했습니다.");return r.json()}),
  fetch("../data/pokemon-index.json").then(r=>{if(!r.ok)throw Error("포켓몬 이름 데이터를 불러오지 못했습니다.");return r.json()})
 ]).then(([data,pokedex,index])=>{
  model=data.model||{};
  const payload=data.systems[kind];if(!payload?.items?.length)throw Error("해당 우선순위 데이터가 비어 있습니다.");
  const dex=pokedex.list||[],all=payload.items.slice(),pool=$("#pool"),metric=$("#metric"),top=$("#top"),breedFilter=$("#breed");
  const koByEnglish=new Map(dex.map(p=>[p.name,p.nameKo||p.name]));
  const names=Object.values(index).map(p=>[p.nameZh,koByEnglish.get(p.nameEn)]).filter(x=>x[0]&&x[1]).sort((a,b)=>b[0].length-a[0].length);
  const translate=value=>{let s=String(value??"");for(const [cn,ko] of names)s=s.split(cn).join(ko);for(const [re,to] of terms)s=s.replace(re,to);return s;};
  if(kind==="rank")pool.innerHTML='<option value="all">모든 주얼</option><option value="3">전설의 주얼</option><option value="2">드문 주얼</option><option value="1">조금 드문 주얼</option>';
  else if(kind==="shiny")pool.innerHTML='<option value="regular">일반 포켓몬</option>';
  else pool.innerHTML='<option value="all">전체 포켓몬</option><option value="legend">전설·환상</option><option value="regular">일반 포켓몬</option>';
  if(kind==="shiny")pool.value="regular";
  if(kind!=="shiny")breedFilter.hidden=true;
  $("#intro").innerHTML=kind==="rank"?'<h2>랭크 투자 기준</h2><p>원본 추천 모델 데이터 '+all.length+'종을 표시합니다. 주얼 등급과 조각 비용을 확인하고 종합 점수·최종 콘텐츠·자원 효율을 비교하세요.</p>':kind==="shiny"?'<h2>이로치 육성 우선순위</h2><p>원본 추천 모델 데이터 '+all.length+'종을 표시합니다. 키우미집 부화 가능 여부와 주요 활용처를 함께 확인하세요.</p>':'<h2>맛 취향 우선순위</h2><p>원본 추천 모델 데이터 '+all.length+'종을 표시합니다. 추천 맛과 활용 점수를 비교하세요.</p>';
  const render=()=>{
   const q=$("#q").value.trim().toLowerCase(),p=pool.value,b=breedFilter.value;
   let ranked=all.filter(item=>{
    if(kind==="shiny"&&item.isLegend)return false;
    if(kind==="rank"&&p!=="all"&&String(item.gemTier)!==p)return false;
    if(kind!=="rank"&&p==="legend"&&!item.isLegend)return false;
    if(kind!=="rank"&&p==="regular"&&item.isLegend)return false;
    return true;
   }).sort((a,b)=>Number(b[metric.value]||0)-Number(a[metric.value]||0)).map((item,i)=>({...item,position:i+1}));
   let list=ranked.filter(item=>{
    if(kind==="shiny"&&b!=="all"&&item.breedKind!==b)return false;
    if(!q)return true;
    const name=getName(item,dex).toLowerCase(),id=String(item.id),types=(item.types||[]).map(t=>typeNames[t]||t).join(" ").toLowerCase();
    return name.includes(q)||id.includes(q)||types.includes(q)||translate(item.breedLabel||item.tasteMain||item.gemTierZh||"").toLowerCase().includes(q);
   });
   const total=list.length,limit=top.value==="all"?total:Number(top.value),shown=list.slice(0,limit);
   $("#count").textContent=shown.length+" / "+total+"종 표시 · 전체 데이터 "+all.length+"종";
   $("#items").innerHTML=shown.map(item=>card(item,item.position-1,dex,translate,item.position)).join("")||'<p class="empty">검색 결과가 없습니다.</p>';
  };
  [$("#q"),pool,metric,top,breedFilter].forEach(el=>el.addEventListener(el.tagName==="INPUT"?"input":"change",render));
  $("#version").textContent="주의: 추천 모델은 게임 v"+data.gameVersion+" 기준 · "+new Date(data.generatedAt).toLocaleDateString("ko-KR")+" 생성본입니다. 원본 사이트 메타데이터에서 확인한 현재 게임 버전은 v0.6.292(2026-12-21 기준)이며, 추천 점수·육성 조건이 최신 패치와 다를 수 있습니다. 최신 투자 결정 전에는 게임 내 조건을 확인하세요.";
  render();
 }).catch(error=>{$("#count").textContent="데이터 로딩 실패";$("#items").innerHTML='<p class="empty">'+esc(error.message)+'</p>'});
})();