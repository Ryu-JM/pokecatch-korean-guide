// 내 Box와 스토리 진행도로 성장 로드맵의 "지금 할 일"을 정한다. 화면과 저장소를 모르는 순수 계산 모듈.
export const REGIONS=[
  {key:'kanto',name:'관동',first:1,last:14},{key:'johto',name:'성도',first:15,last:31},
  {key:'hoenn',name:'호연',first:32,last:48},{key:'sinnoh',name:'신오',first:49,last:66},
  {key:'unova',name:'하나',first:67,last:84},{key:'kalos',name:'칼로스',first:85,last:102}
];
export const LAST_CHAPTER=102;
// 해당 챕터를 깨면 열리는 성장 콘텐츠. 원본 가이드 스냅샷 기준.
export const UNLOCKS=[
  {after:2,name:'보육원',note:'알을 부화시켜 이로치를 노릴 수 있어요.'},
  {after:48,name:'사탕 공장',note:'하루 1번 도전해 사탕과 경험치를 얻어요.'},
  {after:65,name:'월드 보스',note:'아르세우스에게 피해를 쌓아 보상을 받아요.'},
  {after:83,name:'포록 보스',note:'맛 보정에 쓰는 포록을 얻어요.'},
  {after:101,name:'메가 레이드',note:'챕터 메가 레이드와 전설 메가 레이드가 열려요.'}
];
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
  for(const from of dex.earlier(id))if(owned.has(from))return {id,level,state:'evolve',from,mine:owned.get(from)};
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
    if(!best||score>best.score+1e-9||Math.abs(score-best.score)<1e-9&&
      (team.winRate>best.team.winRate||team.winRate===best.team.winRate&&(team.avgTurns??99)<(best.team.avgTurns??99)))best=row;
  }
  return best;
}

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
export function rankPlan(rank,owned,dex){
  const total=r=>r?rank.rankTable[r-1].totalGems:0,items=[];
  for(const [pool,data] of Object.entries(rank.pools))for(const item of data.items){
    const mine=invested(item.id,owned,dex),now=mine?.rank??0,target=now<item.plan.startRank?item.plan.startRank:item.plan.endRank;
    items.push({id:item.id,tier:item.tier,order:item.rank,pool,mine,now,target,done:!!mine&&now>=item.plan.startRank,
      finished:!!mine&&now>=item.plan.endRank,gems:total(target)-total(now),shards:(total(target)-total(now))*item.shardPrice});
  }
  const byNeed=(a,b)=>Number(a.done)-Number(b.done)||S_FIRST[a.tier]-S_FIRST[b.tier]||a.order-b.order;
  const core=items.filter(i=>i.tier==='S');
  return {next:items.filter(i=>i.mine&&!i.finished).sort(byNeed),missing:core.filter(i=>!i.mine&&i.pool!=='legend').sort(byNeed),
    done:core.filter(i=>i.done).length,total:core.length};
}

const FULL_TASTE=16; // 한 능력치에 포록 16개를 먹이면 +20%
export function tastePlan(taste,owned,dex){
  return [...taste.nonLegendTop,...taste.legendTop].map(i=>({id:i.id,tier:i.tier,order:i.rank,stat:i.flavorKey,mine:invested(i.id,owned,dex)}))
    .filter(i=>i.mine&&(i.mine.up?.[i.stat]??0)<FULL_TASTE).map(i=>({...i,have:i.mine.up?.[i.stat]??0,need:FULL_TASTE}))
    .sort((a,b)=>S_FIRST[a.tier]-S_FIRST[b.tier]||a.order-b.order);
}
export function shinyPlan(shiny,box,dex){
  const have=new Set([...(box?.mons||[]).filter(m=>m.shiny).map(m=>m.id),...(box?.shinyDex||[])]);
  const items=shiny.items.map(i=>{
    const line=dex.earlier(i.id);
    return {id:i.id,tier:i.tier,order:i.rank,kind:i.breedKind,base:line.at(-1)??i.id,have:have.has(i.id),near:line.find(id=>have.has(id))??null};
  });
  return {next:items.filter(i=>!i.have),done:items.filter(i=>i.have).length,total:items.length};
}

export function legendPlan({snowball,bosses,owned,dex}){
  const plans=[snowball.mainSteps,...snowball.plans.map(p=>p.mainSteps)],normal=new Map(bosses.map(b=>[b.foeId,b.normal?.top5||[]]));
  const steps=snowball.mainSteps.map(s=>({...s,owned:owned.has(s.foeId),blockedBy:s.prereqs.map(p=>p.id).filter(id=>!owned.has(id))}));
  const open=steps.filter(s=>!s.owned).map(s=>{
    const teams=[...plans.map(p=>p.find(x=>x.foeId===s.foeId)).filter(Boolean).map(x=>({ids:x.teamIds,winRate:x.winRate,avgTurns:x.avgTurns})),
      ...(normal.get(s.foeId)||[]).filter(t=>t.winRate>=80)];
    return {...s,...pickTeam(teams,owned,dex)};
  });
  const free=open.filter(s=>!s.blockedBy.length).sort((a,b)=>b.ready/b.members.length-a.ready/a.members.length||a.step-b.step);
  return {steps,next:free,blocked:open.filter(s=>s.blockedBy.length),done:steps.filter(s=>s.owned).length,total:steps.length};
}
// 정예 승리로 얻는 폼은 보유 여부로 완료를 알 수 있다.
const ELITE_FORM={elite_487_1:48701,elite_644_1:64601,elite_643_1:64602,elite_649_1:64903,elite_649_2:64901,elite_649_3:64902,elite_649_4:64904,elite_720_1:72001};
// 추천 파티 자료는 예전 버전에서 계산한 것이라 승률은 쓰지 않는다. 후보 파티만 가져와 현재 엔진으로 다시 계산한다.
export const ELITE_GOAL_RANK=1;
export function eliteMember(id,owned,dex){
  const m=memberPlan(id,100,owned,dex),stats=dex.byId.get(id)?.stats||{},stat=(stats.atk??0)>=(stats.spa??0)?'atk':'spa',mine=m.state==='evolve'?null:m.mine;
  const fed=Object.entries(mine?.up||{}).sort((a,b)=>b[1]-a[1])[0];
  return {...m,stat:fed&&fed[1]>=FULL_TASTE?fed[0]:stat,need:{level:m.state!=='ready',taste:!(fed&&fed[1]>=FULL_TASTE),rank:(mine?.rank??0)<ELITE_GOAL_RANK}};
}
// 시뮬레이터 입력. goal이면 Lv.100, 맛 보정, 랭크 1까지 키운 상태로 만든다.
export function simMember(m,goal=false){
  const mine=m.state==='evolve'?null:m.mine,taste=m.need?.taste===false||goal?m.stat:'',penalty=mine?.h&&mine.h!==taste?mine.h:taste==='spa'?'atk':'spa';
  return {id:m.id,level:goal?100:mine?.level??100,rank:goal?Math.max(ELITE_GOAL_RANK,mine?.rank??0):mine?.rank??0,shiny:!!mine?.shiny,shinyBonus:0,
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
  return {next,done:rows.filter(r=>r.done).length,total:rows.length};
}
// 계산한 승률로 도전할 정예를 고른다. 지금 이길 수 있으면 그 파티, 아니면 가장 적게 키워서 이길 수 있는 파티.
export function pickElite(rows,min=80){
  const all=rows.flatMap(r=>r.options.map(o=>({...r,...o})));
  const rank=o=>o.hasBoss?(o.now??0)>=min?0:o.goal>=min?1:2:3;
  return all.sort((a,b)=>rank(a)-rank(b)||(rank(a)===0?b.now-a.now:rank(a)===2?b.goal-a.goal:0)||a.work-b.work||b.goal-a.goal)[0]||null;
}
