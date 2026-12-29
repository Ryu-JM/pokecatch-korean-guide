// 내 Box와 스토리 진행도로 성장 로드맵의 "지금 할 일"을 정한다. 화면과 저장소를 모르는 순수 계산 모듈.
export const REGIONS=[
  {key:'kanto',name:'관동',first:1,last:14},{key:'johto',name:'성도',first:15,last:31},
  {key:'hoenn',name:'호연',first:32,last:48},{key:'sinnoh',name:'신오',first:49,last:66},
  {key:'unova',name:'하나',first:67,last:84},{key:'kalos',name:'칼로스',first:85,last:102}
];
export const LAST_CHAPTER=102;
export const regionOf=no=>REGIONS.find(r=>no>=r.first&&no<=r.last)||null;
export const chapterOfHabitat=text=>{const m=/^Ch\.(\d+)/.exec(text||'');return m?Number(m[1]):null;};

// 도감의 한국어 이름에는 폼 구분이 없어 추천 화면에서 헷갈리는 폼만 따로 적는다.
const FORM_NAME={38601:'테오키스(어택)',38602:'테오키스(디펜스)',38603:'테오키스(스피드)',47901:'히트로토무',47902:'워시로토무',47903:'프로스트로토무',
  47904:'스핀로토무',47905:'커트로토무',48701:'기라티나(오리진)',49201:'쉐이미(스카이)',64101:'토네로스(영물)',64201:'볼트로스(영물)',64501:'랜드로스(영물)',
  64601:'블랙큐레무',64602:'화이트큐레무',64801:'메로엣타(스텝)',64901:'게노세크트(아쿠아)',64902:'게노세크트(번개)',64903:'게노세크트(블레이즈)',64904:'게노세크트(프리즈)',72001:'후파(굴레를 벗어난)'};
// 도감 목록으로 진화 전 단계를 찾는다. 폼(id가 큰 항목)은 이름이 겹치므로 기본 종만 쓴다.
export function createDex(list){
  const byId=new Map(list.map(p=>[p.id,p])),byName=new Map();
  for(const p of list)if(p.id<1000&&!byName.has(p.name))byName.set(p.name,p);
  function earlier(id){
    const out=[],seen=new Set([id]);
    let p=byId.get(id);
    if(p?.category==='mega'&&byId.has(p.num)){p=byId.get(p.num);seen.add(p.id);out.push(p.id);}
    while(p?.evolvesFrom){
      p=byName.get(p.evolvesFrom);
      if(!p||seen.has(p.id))break;
      seen.add(p.id);out.push(p.id);
    }
    return out;
  }
  const megas=new Map();
  for(const p of list)if(p.category==='mega')megas.set(p.num,[...(megas.get(p.num)||[]),p.id]);
  return {byId,earlier,megas:id=>megas.get(id)||[],name:id=>{
    const p=byId.get(id),side=p?.category==='mega'&&/ [XY]$/.test(p.name)?p.name.slice(-2):'';
    return FORM_NAME[id]||(p?(p.nameKo||p.name)+side:'도감 #'+id);
  }};
}

const better=(a,b)=>!b||a.rank>b.rank||a.rank===b.rank&&(a.level>b.level||a.level===b.level&&a.shiny&&!b.shiny);
export function indexBox(mons=[]){
  const owned=new Map();
  for(const m of mons)if(better(m,owned.get(m.id)))owned.set(m.id,m);
  return owned;
}
// 리그를 깨기 전에는 그 지역에서 얻은 포켓몬만 쓸 수 있다. 지역을 아는 파일만 걸러낸다.
export function regionMons(box,regionKey){
  const mons=box?.mons||[];
  if(mons.length&&mons.every(m=>m.region))return {mons:mons.filter(m=>m.region===regionKey),sure:true};
  if(box?.linkTo===regionKey)return {mons:mons.filter(m=>m.away),sure:true};
  return {mons,sure:!mons.length};
}

export function memberPlan(id,level,owned,dex){
  const mine=owned.get(id);
  if(mine)return mine.level>=level?{id,level,state:'ready',mine}:{id,level,state:'train',mine};
  // 메가진화는 레벨과 랭크, 맛 취향을 그대로 물려받는다. 그래서 랭크를 올린 개체도 재료가 되고 그 랭크부터 센다.
  const p=dex.byId.get(id);
  for(const from of dex.earlier(id))if(owned.has(from))return {id,level,state:'evolve',from,mine:owned.get(from),...(p?.category==='mega'&&from===p.num?{keeps:true}:{})};
  return {id,level,state:'catch'};
}
const memberScore=m=>m.state==='ready'?1:m.state==='train'?.9-.5*(m.level-m.mine.level)/m.level:m.state==='evolve'?.5:0;

// 후보 파티 가운데 내 Box로 가장 빨리 갖출 수 있는 파티를 고른다. 준비 정도가 같으면 승률, 턴 순.
export function pickTeam(teams,owned,dex){
  let best=null;
  for(const team of teams){
    const members=team.ids.map((id,i)=>memberPlan(id,team.levels?.[i]??team.level??100,owned,dex));
    const score=members.reduce((n,m)=>n+memberScore(m),0)/members.length;
    const row={team,members,score,ready:members.filter(m=>m.state==='ready').length};
    const same=best&&Math.abs(score-best.score)<1e-9,first=Number(!!team.first)-Number(!!best?.team.first);
    if(!best||score>best.score+1e-9||same&&first>0||same&&first===0&&
      (team.winRate>best.team.winRate||team.winRate===best.team.winRate&&(team.avgTurns??99)<(best.team.avgTurns??99)))best=row;
  }
  return best;
}

// 지금 모습 그대로거나 메가진화만 남은 개체. 진화 전 포켓몬은 키운 정도를 치지 않는다.
export const raised=m=>m.state==='evolve'&&!m.keeps?null:m.mine;

export function detectStarter(starters,owned,dex){
  const has=s=>[...owned.keys()].some(id=>id===s||dex.earlier(id).includes(s));
  return starters.find(has)??null;
}
export function chapterBranches(chapter,refs,starter){
  const keys=Object.entries(refs||{}).filter(([key])=>starter==null||key.split(':')[1]===String(starter));
  const picked=[...new Set(keys.map(([,i])=>i))].map(i=>chapter.branches[i]).filter(Boolean);
  return picked.length?picked:chapter.branches;
}
// 지금 갈 수 있는 챕터에서 직접 만날 수 있는 가장 이른 장소. 없으면 진화 전 단계로 찾는다.
export function whereToCatch(id,chapterNo,dex){
  const region=regionOf(chapterNo);
  for(const candidate of [id,...dex.earlier(id)]){
    const spots=(dex.byId.get(candidate)?.habitats||[]).map(text=>({text,chapter:chapterOfHabitat(text)}))
      .filter(h=>h.chapter&&h.chapter<=chapterNo&&h.chapter>=region.first).sort((a,b)=>a.chapter-b.chapter);
    if(spots.length)return {id:candidate,spots:spots.slice(0,2)};
  }
  return null;
}

export function storyPlan({chapter,refs,starter,starters=[],box,dex}){
  const region=regionOf(chapter.chapterNo),pool=regionMons(box,region.key),owned=indexBox(pool.mons);
  const chosen=starter??detectStarter(starters,owned,dex);
  const rows=chapterBranches(chapter,refs,chosen).flatMap(branch=>branch.teams.map(team=>({...team,branch})));
  const strong=rows.filter(t=>t.winRate>=80),pick=pickTeam(strong.length?strong:rows,owned,dex);
  const order={catch:0,evolve:1,train:2};
  const todo=pick.members.filter(m=>m.state!=='ready')
    .map(m=>m.state==='catch'?{...m,where:whereToCatch(m.id,chapter.chapterNo,dex)}:m)
    .sort((a,b)=>order[a.state]-order[b.state]||a.level-b.level);
  return {region,starter:chosen,regionSure:pool.sure,branch:pick.team.branch,...pick,todo};
}

const S_FIRST={S:0,A:1,B:2,C:3};
// 랭크업: 표의 "시작 랭크"를 먼저 채우고, 그다음 최종 랭크를 목표로 한다.
// 메가진화한 개체에 이미 투자했으면 그 종은 투자한 것으로 본다.
const invested=(id,owned,dex)=>[id,...(dex?.megas(id)||[])].map(x=>owned.get(x)).filter(Boolean).reduce((a,m)=>better(m,a)?m:a,null);
// first: 먼저 투자할 포켓몬, normalMax: 이로치가 아닌 개체에 권하는 최대 랭크, skip: 다른 목표에서 이미 다루는 포켓몬
export function rankPlan(rank,owned,dex,{first=[],normalMax=5,skip=new Set()}={}){
  const total=r=>r?rank.rankTable[r-1].totalGems:0,items=[];
  for(const [pool,data] of Object.entries(rank.pools))for(const item of data.items){
    const mine=invested(item.id,owned,dex),now=mine?.rank??0,target=now<item.plan.startRank?item.plan.startRank:Math.min(now+1,item.plan.endRank);
    items.push({id:item.id,tier:item.tier,order:item.rank,pool,mine,now,target,done:!!mine&&now>=item.plan.startRank,
      finished:!!mine&&(now>=item.plan.endRank||!mine.shiny&&now>=normalMax),gems:total(target)-total(now),shards:(total(target)-total(now))*item.shardPrice});
  }
  const early=i=>first.includes(i.id)?first.indexOf(i.id):first.length;
  const byNeed=(a,b)=>Number(a.done)-Number(b.done)||early(a)-early(b)||S_FIRST[a.tier]-S_FIRST[b.tier]||a.order-b.order;
  const core=items.filter(i=>i.tier==='S');
  return {next:items.filter(i=>i.mine&&!i.finished&&!skip.has(i.id)).sort(byNeed),missing:core.filter(i=>!i.mine&&i.pool!=='legend').sort(byNeed),
    done:core.filter(i=>i.done).length,total:core.length};
}

export const FULL_TASTE=16; // 한 능력치에 포록 16개를 먹이면 +20%
export function tastePlan(taste,owned,dex){
  return [...taste.nonLegendTop,...taste.legendTop].map(i=>({id:i.id,tier:i.tier,order:i.rank,stat:i.flavorKey,mine:invested(i.id,owned,dex)}))
    .filter(i=>i.mine&&(i.mine.up?.[i.stat]??0)<FULL_TASTE).map(i=>({...i,have:i.mine.up?.[i.stat]??0,need:FULL_TASTE}))
    .sort((a,b)=>S_FIRST[a.tier]-S_FIRST[b.tier]||a.order-b.order);
}
export function shinyPlan(shiny,box,dex){
  const have=new Set([...(box?.mons||[]).filter(m=>m.shiny).map(m=>m.id),...(box?.shinyDex||[])]);
  const root=id=>dex.earlier(id).at(-1)??id,families=new Set((box?.mons||[]).filter(m=>m.shiny).map(m=>root(m.id)));
  const items=shiny.items.map(i=>{
    const line=dex.earlier(i.id);
    return {id:i.id,tier:i.tier,order:i.rank,kind:i.breedKind,base:line.at(-1)??i.id,have:have.has(i.id),near:line.find(id=>have.has(id))??null};
  });
  // 같은 계열의 다른 갈래 이로치가 이미 있으면(가디안이 있을 때의 엘레이드) 새로 구하라고 하지 않는다. 진화만 시키면 되는 것은 남긴다.
  return {next:items.filter(i=>!i.have&&(i.near||!families.has(root(i.id)))),done:items.filter(i=>i.have).length,total:items.length};
}

// 교환으로 영입할 이로치. 하루 교환 한도만큼 등급별로 고른다. 진화 전 단계는 등급이 낮을 때가 많아 한도가 넉넉한 등급으로 받는다.
export const TRADE_LIMITS={rare:1,uncommon:2,common:5};
export function tradePlan({shiny,market,grid,box,dex,limits=TRADE_LIMITS}){
  const byName=new Map([...dex.byId.values()].filter(p=>p.category==='regular').map(p=>[p.name,p]));
  const mine=new Set((box?.mons||[]).filter(m=>m.shiny).flatMap(m=>[m.id,grid.baseById[m.id]??m.id])),known=new Set([...mine,...(box?.shinyDex||[])].map(id=>grid.baseById[id]??id));
  const banned=new Set([...market.noShiny,...market.quest]),tradable=p=>p?.category==='regular'&&p.rarity in limits&&!banned.has(p.id);
  const regions=grid.regions.map(r=>({key:r.key,ids:new Set(r.baseIds.filter(id=>dex.byId.get(id)?.rarity in limits&&!market.quest.includes(id)))})),regionOf=id=>regions.find(r=>r.ids.has(id));
  const count=r=>[...r.ids].filter(id=>known.has(id)).length,step=(r,n)=>Math.floor(n*10/r.ids.size);
  // 통신교환 진화는 받는 순간 일어나서 진화 전 모습은 도감에 남지 않는다.
  const paths=(p,arrival=true)=>[[p.id],...(p.evolvesTo||[]).flatMap(e=>{const to=byName.get(e.name);return to&&tradable(to)?paths(to,false).map(rest=>arrival&&/Link Cable/i.test(e.condition)?rest:[p.id,...rest]):[];})];
  const priority=new Map(shiny.items.map(i=>[i.id,i])),roots=[...dex.byId.values()].filter(tradable),picks=[],left={...limits};
  const family=id=>dex.earlier(id).at(-1)??id,used=new Set(),owned=new Set([...mine].map(family));
  const add=(p,path,item)=>{
    const added=path.filter(id=>regionOf(id)&&!known.has(id));
    left[p.rarity]--;used.add(family(p.id));
    const r=regionOf(added[0]??p.id),before=r?step(r,count(r)):0;
    for(const id of added)known.add(id);
    const now=r?count(r):0,after=r?step(r,now):0;
    picks.push({id:p.id,rarity:p.rarity,goal:path.at(-1),added,item:item??null,region:r?.key??null,bonus:after*2,up:(after-before)*2,need:r&&after<10?Math.ceil((after+1)*r.ids.size/10)-now:0});
  };
  // 1) 여러 콘텐츠에 쓰이는 이로치부터. 가디안이 있는데 엘레이드를 노리고 랄토스를 권하는 일이 없게, 이미 이로치가 있는 계열은 갈래가 달라도 넘어간다.
  const order=['common','uncommon','rare'];
  for(const item of [...priority.values()].sort((a,b)=>b.score-a.score)){
    if(owned.has(family(item.id))||used.has(family(item.id)))continue;
    const ways=roots.filter(p=>left[p.rarity]>0).map(p=>({p,path:paths(p).find(x=>x.at(-1)===item.id)})).filter(w=>w.path)
      .sort((a,b)=>order.indexOf(a.p.rarity)-order.indexOf(b.p.rarity)||b.path.length-a.path.length);
    if(ways[0])add(ways[0].p,ways[0].path,item);
  }
  // 2) 남은 자리는 이로치 도감을 가장 많이 채우는 포켓몬으로. 같으면 다음 보너스가 가까운 지방부터. 이로치가 있는 계열은 다른 후보가 없을 때만 고른다.
  for(const rarity of ['rare','uncommon','common'])while(left[rarity]>0){
    let best=null;
    for(const again of [false,true])if(!best)for(const p of roots){
      if(p.rarity!==rarity||used.has(family(p.id))||owned.has(family(p.id))!==again)continue;
      for(const path of paths(p)){
        const gain=path.filter(id=>regionOf(id)&&!known.has(id)).length;if(!gain)continue;
        const r=regionOf(path.find(id=>regionOf(id)&&!known.has(id))),n=count(r),s=step(r,n),need=s>=10?999:Math.ceil((s+1)*r.ids.size/10)-n;
        if(!best||gain>best.gain||gain===best.gain&&(need<best.need||need===best.need&&path.length<best.path.length))best={p,path,gain,need};
      }
    }
    if(!best)break;
    add(best.p,best.path,null);
  }
  return ['common','uncommon','rare'].map(rarity=>({rarity,limit:limits[rarity],picks:picks.filter(p=>p.rarity===rarity)}));
}

// 이로치 교환의 수요. 내 이로치의 인기를 받을 이로치의 인기로 나눈 값으로 막대 0~3칸이 정해지고, 세 칸이면 반드시 성사된다.
// 인기는 고정값이고, 가장 최근 지방의 포켓몬만 공개일부터 줄어드는 덤이 붙는다.
const DAY=864e5,NO_EGG=new Set([137,132,442,479,556,707]);
export function createDemand(data,now=Date.now()){
  const latest=REGIONS_DEX[data.latest.region],since=Date.parse(data.latest.since),bonus=day=>1+(data.latest.bonus-1)*.5**(Math.max(0,day)/data.latest.halfDays),today=Math.floor((now-since)/DAY);
  const isLatest=id=>id>=latest[0]&&id<=latest[1],score=(id,day=today)=>data.score[id]*(isLatest(id)?bonus(day):1);
  const level=(give,want,day=today)=>{const r=score(give,day)/score(want,day);return data.demand.filter(x=>r>=x).length;};
  // 세 칸이 끝나는 시각. 덤이 다 빠져도 세 칸이면 null.
  const until=(give,want)=>{
    if(level(give,want)<3||level(give,want,1e6)===3)return null;
    let day=today;while(level(give,want,day)===3)day++;
    return since+day*DAY;
  };
  return {has:id=>data.score[id]>0,score,level,until,seen:id=>data.seen[id]||0};
}
const REGIONS_DEX={kalos:[650,721]};

// 교환 추천마다 내놓을 만한 내 이로치와, 등급마다 미리 구해 두면 여러 추천에 통하는 이로치를 고른다.
export function tradeOffers({plan,demand,market,grid,shiny,box,dex}){
  const banned=new Set([...market.noShiny,...market.quest]),core=new Set(shiny.items.map(i=>i.id)),family=id=>dex.earlier(id).at(-1)??id;
  const base=id=>grid.baseById[id]??id,ok=(id,rarity)=>{const p=dex.byId.get(id);return p?.category==='regular'&&p.rarity===rarity&&!banned.has(id)&&demand.has(id);};
  const shinies=(box?.mons||[]).filter(m=>m.shiny&&dex.byId.get(m.id)?.category!=='mega').map(m=>({...m,base:base(m.id)})),counts=new Map();
  for(const m of shinies)counts.set(m.base,(counts.get(m.base)||0)+1);
  // 랭크나 맛 취향을 올린 개체는 내놓으라고 하지 않는다.
  const spare=[...new Set(shinies.filter(m=>!m.rank&&!m.away&&!Object.values(m.up||{}).some(Boolean)).map(m=>m.base))];
  const parents=new Map();for(const m of shinies)if(!NO_EGG.has(m.base)&&!banned.has(m.base)&&!parents.has(family(m.base)))parents.set(family(m.base),m.base);
  return plan.map(t=>{
    const used=new Map(),keep=id=>(core.has(id)||dex.megas(id).length>0)&&counts.get(id)===1;
    const picks=t.picks.map(p=>{
      const all=spare.filter(id=>ok(id,t.rarity)&&family(id)!==family(p.id)).map(id=>({id,level:demand.level(id,p.id),until:demand.until(id,p.id)}));
      const best=all.some(x=>x.level===3)?3:2;
      // 여러 콘텐츠에 쓰거나 메가진화할 수 있는 이로치가 한 마리뿐이면 다른 것이 없을 때만 보여 준다. 세 칸이면 확실하므로 인기가 덜한 것부터 내놓아 인기 있는 이로치를 아낀다.
      const fit=all.filter(x=>x.level===best),free=fit.filter(x=>!keep(x.id)),mine=(free.length?free:fit).sort((a,b)=>(used.get(a.id)||0)-(used.get(b.id)||0)||(best===3?-1:1)*(demand.score(b.id)-demand.score(a.id))).slice(0,3);
      if(mine[0])used.set(mine[0].id,(used.get(mine[0].id)||0)+1);
      return {...p,mine,sure:best===3&&mine.length>0};
    });
    const wanted=new Set(t.picks.map(p=>family(p.id))),seenFamily=new Set();
    const find=need=>[...dex.byId.values()].filter(p=>ok(p.id,t.rarity)&&!counts.has(p.id)&&!wanted.has(family(p.id))).map(p=>{
      const parent=parents.get(family(p.id))??null;
      return {id:p.id,parent,egg:family(p.id),covers:picks.filter(x=>(need===3||!x.mine.length)&&demand.level(p.id,x.id)>=need).length,seen:demand.seen(p.id)};
    }).filter(x=>x.covers&&(x.parent||x.seen&&dex.byId.get(x.id).habitats?.length))
      .sort((a,b)=>b.covers-a.covers||!!b.parent-!!a.parent||b.seen-a.seen||a.id-b.id).filter(x=>!seenFamily.has(family(x.id))&&seenFamily.add(family(x.id)));
    // 받을 이로치의 인기가 아주 높으면 세 칸이 되는 것이 없어서, 그때만 내놓을 것이 없는 추천에 맞춰 두 칸짜리를 고른다.
    const strong=find(3),level=strong.length?3:2,prepare=strong.length?strong:find(2);
    // 이미 가진 이로치의 알로 얻는 쪽이 훨씬 빨라서 두 자리까지 먼저 준다.
    const eggs=prepare.filter(x=>x.parent).slice(0,2),rest=prepare.filter(x=>!eggs.includes(x));
    return {...t,picks,prepareLevel:level,prepare:[...eggs,...rest].slice(0,3)};
  });
}

export function legendPlan({snowball,bosses,owned,dex,firstTeam=null}){
  const plans=[snowball.mainSteps,...snowball.plans.map(p=>p.mainSteps)],normal=new Map(bosses.map(b=>[b.foeId,b.normal?.top5||[]]));
  const steps=snowball.mainSteps.map(s=>({...s,owned:owned.has(s.foeId),blockedBy:s.prereqs.map(p=>p.id).filter(id=>!owned.has(id))}));
  const open=steps.filter(s=>!s.owned).map(s=>{
    const early=firstTeam?.winRate[s.foeId],teams=[...(early?[{ids:firstTeam.ids,winRate:early,first:true}]:[]),...plans.map(p=>p.find(x=>x.foeId===s.foeId)).filter(Boolean).map(x=>({ids:x.teamIds,winRate:x.winRate,avgTurns:x.avgTurns})),
      ...(normal.get(s.foeId)||[]).filter(t=>t.winRate>=80)];
    return {...s,...pickTeam(teams,owned,dex)};
  });
  const free=open.filter(s=>!s.blockedBy.length).sort((a,b)=>b.ready/b.members.length-a.ready/a.members.length||a.step-b.step);
  return {steps,next:free,blocked:open.filter(s=>s.blockedBy.length),done:steps.filter(s=>s.owned).length,total:steps.length};
}
// 지하통로는 한 팀에 주얼을 몰아준다. 랭크를 가장 많이 올려 둔 팀을 이어서 키우고, 같으면 더 깊이 가는 팀을 고른다.
export function cavePlan(sim,owned,dex,goalRank=4){
  const rows=sim.themes.flatMap(t=>t.stages.filter(s=>s.rank>=goalRank).map(s=>{
    const members=s.teamIds.map(id=>{const m=memberPlan(id,100,owned,dex),rank=raised(m)?.rank??0;return {...m,rank,done:rank>=goalRank&&m.state!=='evolve'};});
    const score=members.reduce((n,m)=>n+Math.min(m.rank,goalRank)+(m.state==='catch'?0:m.state==='evolve'?.5:1),0);
    return {theme:t.key,rank:s.rank,floor:Math.round((s.floors.find(f=>f.fromFloor===1)||s.floors[0]).meanFloor),members,score,done:members.filter(m=>m.done).length,total:members.length};
  }));
  return rows.sort((a,b)=>b.score-a.score||b.floor-a.floor)[0];
}
// 엘리트 승리로 얻는 폼은 보유 여부로 완료를 알 수 있다.
export const ELITE_FORM={elite_487_1:48701,elite_644_1:64601,elite_643_1:64602,elite_649_1:64903,elite_649_2:64901,elite_649_3:64902,elite_649_4:64904,elite_720_1:72001};
// 추천 파티 자료는 예전 버전에서 계산한 것이라 승률은 쓰지 않는다. 후보 파티만 가져와 현재 엔진으로 다시 계산한다.
export const ELITE_GOAL_RANK=1;
export function eliteMember(id,owned,dex){
  const m=memberPlan(id,100,owned,dex),stats=dex.byId.get(id)?.stats||{},stat=(stats.atk??0)>=(stats.spa??0)?'atk':'spa',mine=raised(m);
  const fed=Object.entries(mine?.up||{}).sort((a,b)=>b[1]-a[1])[0];
  return {...m,stat:fed&&fed[1]>=FULL_TASTE?fed[0]:stat,need:{level:(mine?.level??0)<100,taste:!(fed&&fed[1]>=FULL_TASTE),rank:(mine?.rank??0)<ELITE_GOAL_RANK}};
}
// 시뮬레이터 입력. goal이면 Lv.100, 맛 취향, 랭크 1까지 키운 상태로 만든다.
export function simMember(m,goal=false){
  const mine=raised(m),taste=m.need?.taste===false||goal?m.stat:'',penalty=mine?.h&&mine.h!==taste?mine.h:taste==='spa'?'atk':'spa';
  return {id:m.id,level:goal?100:mine?.level??100,rank:goal?Math.max(ELITE_GOAL_RANK,mine?.rank??0):mine?.rank??0,shiny:!!mine?.shiny,shinyBonus:mine?.shinyBonus??0,
    taste,tastePct:20,penalty,penaltyPct:20,...(mine?.ban?.length?{ban:mine.ban}:{})};
}
export function elitePlan(snowball,bosses,owned,dex){
  const byId=new Map(bosses.map(b=>[b.foeId,b]));
  const rows=snowball.elitePrereqs.filter(e=>ELITE_FORM[e.key]).map(e=>{
    const teams=[...(byId.get(e.zid)?.elites?.[e.elite]?.top5||[]).map(t=>t.ids),e.team];
    const options=teams.map(ids=>{
      const members=ids.map(id=>eliteMember(id,owned,dex));
      const work=members.reduce((n,m)=>n+(m.state==='catch'?4:m.state==='evolve'?2:0)+Number(m.need.level)+Number(m.need.taste)+Number(m.need.rank),0);
      return {members,work,owned:members.every(m=>m.state==='ready'||m.state==='train')};
    }).sort((a,b)=>a.work-b.work).slice(0,2);
    return {id:e.zid,elite:e.elite,form:ELITE_FORM[e.key],options,work:options[0].work,done:owned.has(ELITE_FORM[e.key]),hasBoss:owned.has(e.zid)};
  });
  // 같은 보스는 낮은 단계부터 도전한다.
  const open=rows.filter(r=>!r.done),next=open.filter(r=>!open.some(x=>x.id===r.id&&x.elite<r.elite));
  next.sort((a,b)=>Number(b.hasBoss)-Number(a.hasBoss)||a.work-b.work||a.elite-b.elite);
  return {next,all:rows,done:rows.filter(r=>r.done).length,total:rows.length};
}
// 계산한 승률로 도전할 엘리트를 고른다. 지금 이길 수 있으면 그 파티, 아니면 가장 적게 키워서 이길 수 있는 파티.
export function pickElite(rows,min=80){
  const all=rows.flatMap(r=>r.options.map(o=>({...r,...o})));
  const rank=o=>o.hasBoss?(o.now??0)>=min?0:o.goal>=min?1:2:3;
  return all.sort((a,b)=>rank(a)-rank(b)||(rank(a)===0?b.now-a.now:rank(a)===2?b.goal-a.goal:0)||a.work-b.work||b.goal-a.goal)[0]||null;
}
