(() => {
 const $=s=>document.querySelector(s);
 const TIERS=["common","uncommon","rare"];
 const TIER_NAMES={common:"흔함",uncommon:"조금 드묾",rare:"드묾"};
 const REGION_NAMES={kanto:"관동",johto:"성도",hoenn:"호연",sinnoh:"신오",unova:"하나",kalos:"칼로스"};
 const QUEST_IDS=new Set([442,479,610,611,612,636,637]);
 const DAY_ITEMS=new Set([113,196,315,448]);
 const NIGHT_ITEMS=new Set([197,358,461,472]);
 const STORAGE_KEY="pc-shiny-trade-dex";
 const TERMS={common:{fee:"75,000",quota:"2–5회"},uncommon:{fee:"300,000",quota:"2회"},rare:{fee:"1,125,000",quota:"1회"}};
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const baseId=(id,grid)=>grid.baseById[id]??id;
 const compare=(a,b)=>b.gain-a.gain||a.extra-b.extra||a.steps.length-b.steps.length||a.level-b.level||a.id-b.id;
 const condition=(edge,arrival)=>{
  if(arrival)return {label:"교환 직후 진화",extra:0,level:0};
  const day=DAY_ITEMS.has(edge.id),night=NIGHT_ITEMS.has(edge.id);
  const level=/^Lv\.(\d+)/.exec(edge.cond);
  return {label:edge.cond.replace(/^道具：/,"")+(day?" · 낮":night?" · 밤":""),extra:Number(!level)+Number(day||night||edge.cond.includes(" · ")),level:level?Number(level[1]):0};
 };
 function makeTradeDex(dex,grid,evolutions){
  const byId=new Map(dex.map(m=>[m.id,m]));
  const byNum=new Map(dex.filter(m=>m.id===m.num).map(m=>[m.num,m]));
  for(const m of byId.values())m.evoTo=[];
  for(const edge of Object.values(evolutions)){
   const from=byNum.get(edge.fromNum);if(!from)continue;
   const special={
    "아이템: Shed Shell":"아이템: 아름다운껍질",
    "아이템: Prism Scale (Hoenn Ch.9 Ice Room drop, 10%)":"아이템: 고운비늘 (호연 챕터 9 얼음 방 드롭, 10%)",
    "아이템: Reaper Cloth":"아이템: 영계의천",
    "아이템: Deep Sea Tooth (Hoenn Ch.3 Abandoned Ship drop, 10%)":"아이템: 심해의이빨 (호연 챕터 3 버려진 배 드롭, 10%)",
    "아이템: Deep Sea Scale (Hoenn Ch.10 Underwater drop, 10%)":"아이템: 심해의비늘 (호연 챕터 10 해저 드롭, 10%)",
    "아이템: Oval Stone":"아이템: 동글동글돌",
    "아이템: Sachet (Kalos Ch.3 drop, 10%, or ₽500,000 in shop)":"아이템: 향기주머니 (칼로스 챕터 3 드롭 10% 또는 상점 500,000 게임 머니)",
    "아이템: Whipped Dream (Kalos Ch.2 drop, 10%, or ₽500,000 in shop)":"아이템: 휘핑팝 (칼로스 챕터 2 드롭 10% 또는 상점 500,000 게임 머니)",
    "Level up with Remoraid in party":"총어와 함께 레벨업",
    "Level up with Shelmet in party":"쪼마리와 함께 레벨업",
    "Level up with Karrablast in party":"딱정곤과 함께 레벨업",
    "Lv.30 · Turn device upside down":"Lv.30 · 기기를 거꾸로 뒤집기",
    "Lv.50 · Rain or Storm or Fog":"Lv.50 · 비·폭풍·안개 날씨"
   };
   const level=/(?:레벨|Lv\.|Level)\s*(\d+)/i.exec(edge.condition)||/(?:Level)\s*(\d+)/i.exec(edge.conditionEn||"");
   const cond=level&&edge.condition.startsWith("Lv.")? "Lv."+level[1]+(special[edge.condition]?" · "+special[edge.condition].split(" · ").slice(1).join(" · "):""):level?"Lv."+level[1]:"道具："+(special[edge.condition]||edge.condition);
   const condEn=level?"Level "+level[1]:"Item: "+(edge.conditionEn||edge.condition);
   const itemSource=/통신 케이블|Link Cable/i.test(edge.condition+" "+edge.conditionEn)?{id:"link-cable"}:undefined;
   from.evoTo.push({id:edge.toNum,cond,condEn,itemSource});
  }
  const regions=grid.regions.map(r=>{
   const ids=r.baseIds.filter(id=>TIERS.includes(byId.get(id)?.rarity)&&!QUEST_IDS.has(id));
   if(ids.length!==r.shinyCount)throw Error(REGION_NAMES[r.key]+" 이로치 도감 데이터 수가 일치하지 않습니다.");
   return {key:r.key,ids,total:r.shinyCount};
  });
  const species=new Set(regions.flatMap(r=>r.ids));
  function readShinies(raw){if(!raw)return new Set();try{const ids=JSON.parse(raw);return Array.isArray(ids)?new Set(ids.filter(Number.isInteger).map(id=>baseId(id,grid)).filter(id=>species.has(id))):new Set()}catch{return new Set()}}
  function routes(mon,steps,extra,level){
   const out=[];
   const arrival=steps.length===1&&mon.evoTo.some(e=>e.itemSource?.id==="link-cable");
   if(!arrival)out.push({id:steps[0].id,steps,extra,level});
   for(const edge of mon.evoTo){
    const id=baseId(edge.id,grid);
    if(edge.id!==id||!species.has(id))continue;
    const via=condition(edge,arrival);
    out.push(...routes(byId.get(id),[...steps,{id,via,arrival}],extra+via.extra,level+via.level));
   }
   return out;
  }
  const targets=[...species].filter(id=>id!==132).map(id=>({tier:byId.get(id).rarity,paths:routes(byId.get(id),[{id}],0,0)}));
  function rank(region,tier,known){
   const picks=[];
   for(const target of targets){
    if(target.tier!==tier)continue;
    let best;
    for(const path of target.paths){
     const added=path.steps.slice(path.steps[1]?.arrival?1:0).map(s=>s.id).filter(id=>byId.get(id)?.region===region&&!known.has(id));
     if(!added.length)continue;
     const option={...path,added,gain:added.length};
     if(!best||compare(option,best)<0)best=option;
    }
    if(best)picks.push(best);
   }
   return picks.sort(compare);
  }
  return {byId,regions,readShinies,rank};
 }
 const bonus=(count,total)=>{const step=Math.floor(count*10/total);return {bonus:step*2,next:step===10?null:Math.ceil((step+1)*total/10)}};
 let model,regionIndex=0,tier="common",known=new Set(),editing=false,page=1,pageSize=12,query="";
 function region(){return model.regions[regionIndex]}
 function name(id){return model.byId.get(id)?.nameKo||model.byId.get(id)?.name||("포켓몬 #"+id)}
 function getPicks(){
  return model.rank(region().key,tier,known).filter(p=>{
   if(!query)return true;
   return (name(p.id)+" "+p.id+" "+p.steps.map(s=>name(s.id)).join(" ")).toLowerCase().includes(query.toLowerCase());
  });
 }
 function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify([...known]));$("#save-status").textContent="이 브라우저에 저장됨";}catch{$("#save-status").textContent="저장 실패: 브라우저 저장소를 허용해 주세요."}}
 function renderEditor(){
  const q=$("#dex-search").value.trim().toLowerCase();
  const ids=region().ids.filter(id=>!q||(name(id)+" "+id).toLowerCase().includes(q));
  $("#dex-list").innerHTML=ids.map(id=>'<label class="dex-option"><input type="checkbox" data-id="'+id+'" '+(known.has(id)?"checked":"")+'><span>'+window.pkImage(id,name(id),40)+'</span><span><b>'+esc(name(id))+'</b><small>#'+id+'</small></span></label>').join("")||'<p class="muted">검색 결과가 없습니다.</p>';
  $("#dex-list").querySelectorAll("input").forEach(input=>input.addEventListener("change",()=>{
   const id=Number(input.dataset.id);if(input.checked)known.add(id);else known.delete(id);
   save();render();
  }));
 }
 function renderPicks(){
  const picks=getPicks(),start=(page-1)*pageSize,shown=picks.slice(start,start+pageSize);
  $("#pick-count").textContent=picks.length+"개 교환 후보 · "+TIER_NAMES[tier]+" 등급";
  $("#picks").innerHTML=shown.map((pick,i)=>{
   const path=pick.steps.map((step,j)=>(j?'<span class="route-arrow"><span>'+esc(step.via?.label||"진화")+'</span> → </span>':"")+window.pkImage(step.id,name(step.id),56)+'<b>'+esc(name(step.id))+'</b>').join("");
   const added=pick.added.map(id=>name(id)).join(", ");
   return '<article class="trade-card"><div class="trade-card-head"><span class="trade-rank">'+(start+i+1)+'</span>'+window.pkImage(pick.id,name(pick.id),70)+'<div><b>'+esc(name(pick.id))+'</b><small>#'+pick.id+' · '+TIER_NAMES[tier]+'</small></div><strong class="gain">+'+pick.gain+'</strong></div><div class="trade-route">'+path+'</div><p class="muted">새로 등록될 '+pick.gain+'종: '+esc(added)+'</p></article>';
  }).join("")||'<p class="muted">현재 조건에서 추천할 교환 대상이 없습니다.</p>';
  const pages=Math.max(1,Math.ceil(picks.length/pageSize));
  $("#page-info").textContent=page+" / "+pages;
  $("#prev").disabled=page<=1;$("#next").disabled=page>=pages;
 }
 function render(){
  $("#trade-terms").innerHTML="기본 등록 수수료 <b>"+TERMS[tier].fee+" 게임 머니</b> · 일일 거래 제한 <b>"+TERMS[tier].quota+"</b> (지역별 배수 미적용)";
  const r=region(),count=r.ids.filter(id=>known.has(id)).length,progress=bonus(count,r.total);
  $("#progress").innerHTML='<div class="progress-main"><b>'+REGION_NAMES[r.key]+' 이로치 도감</b><strong>'+count+' / '+r.total+'</strong></div><div class="progress-track"><i style="width:'+(count/r.total*100)+'%"></i></div><div class="progress-foot"><span>현재 능력치 보너스 <b>+'+progress.bonus+'%</b></span><span>'+(progress.next===null?"최대 보너스 달성": "다음 +"+(progress.bonus+2)+"%까지 "+(progress.next-count)+"종")+'</span></div>';
  $("#editor").hidden=!editing;$("#edit-toggle").textContent=editing?"도감 편집 닫기":"보유 이로치 체크";
  if(editing)renderEditor();
  renderPicks();
 }
 function load(){
  Promise.all([
   fetch("../data/pokedex.json").then(r=>{if(!r.ok)throw Error("도감 데이터 로드 실패");return r.json()}),
   fetch("../data/pokedex-grid.json").then(r=>{if(!r.ok)throw Error("지역 도감 데이터 로드 실패");return r.json()}),
   fetch("../data/evolutions.json").then(r=>{if(!r.ok)throw Error("진화 데이터 로드 실패");return r.json()})
  ]).then(([p,g,e])=>{
   model=makeTradeDex(p.list,g,e);
   $("#region").innerHTML=model.regions.map((r,i)=>'<option value="'+i+'">'+REGION_NAMES[r.key]+'</option>').join("");
   try{known=model.readShinies(localStorage.getItem(STORAGE_KEY));}catch{known=new Set()}
   $("#loading").hidden=true;$("#app").hidden=false;render();
  }).catch(error=>{$("#loading").textContent=error.message;});
 }
 $("#region").addEventListener("change",()=>{regionIndex=Number($("#region").value);page=1;render()});
 $("#tier").addEventListener("change",()=>{tier=$("#tier").value;page=1;render()});
 $("#edit-toggle").addEventListener("click",()=>{editing=!editing;render()});
 $("#dex-search").addEventListener("input",renderEditor);
 $("#search").addEventListener("input",()=>{query=$("#search").value.trim();page=1;renderPicks()});
 $("#prev").addEventListener("click",()=>{page=Math.max(1,page-1);renderPicks()});
 $("#next").addEventListener("click",()=>{page++;renderPicks()});
 load();
})();