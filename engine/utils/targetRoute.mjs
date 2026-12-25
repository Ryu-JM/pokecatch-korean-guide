// 목표 포켓몬과 목표 랭크까지 남은 일을 내 Box 기준으로 순서대로 만든다. 화면과 저장소를 모르는 순수 계산 모듈.
import {ELITE_FORM,FULL_TASTE,memberPlan,pickTeam,elitePlan} from './growthRoadmap.mjs';

// 메가스톤을 얻는 방법. 도감의 영문 조건에서 종류만 가려낸다.
export function megaMethod(p){
  const text=(p.habitats||[]).join('\n'),chance=/Base chance: ([\d.]+)%/.exec(text)?.[1];
  const place=/battle at (Ch\.\d+ .+?) with /.exec(text)?.[1],wild=(p.habitats||[]).filter(h=>/^Ch\.\d+/.test(h)&&!/defeat|pick /.test(h)).slice(0,2);
  if(/defeat eligible wild/.test(text))return {kind:'wild',chance,places:wild};
  if(/Rank 5/.test(text))return {kind:'rank5'};
  if(/Battle Tower best floor (\d+)/.test(text))return {kind:'tower',floor:Number(/best floor (\d+)/.exec(text)[1])};
  if(/hatching 25 eggs/.test(text))return {kind:'eggs'};
  if(/hatch a normal/.test(text))return {kind:'hatch'};
  if(/Supreme Geodes/.test(text))return {kind:'geode'};
  if(/Coin Pusher/.test(text))return {kind:'coin'};
  if(place)return {kind:'battle',places:[place]};
  if(/Korrina/.test(text))return {kind:'korrina'};
  return {kind:'other'};
}

// 전설의 출현 조건을 읽어, 먼저 잡아야 하는 이유와 내 Box에 없는 종을 찾는다.
const TYPES={불꽃:'fire',땅:'ground',물:'water',얼음:'ice',강철:'steel',바위:'rock',풀:'grass',벌레:'bug',전기:'electric'};
const DEX_RANGE={관동:[1,151],성도:[152,251],호연:[252,386],신오:[387,493],하나:[494,649],칼로스:[650,721]};
export function dexNeed(unlock,owned,dex,self){
  const text=unlock||'',types=(/타입/.test(text)?Object.keys(TYPES).filter(k=>new RegExp('(^|[ ·])'+k+'(?=[ ·])').test(text)):[]),region=/(\S+) 도감/.exec(text)?.[1],span=/#(\d+)~#(\d+)/.exec(text);
  if(!types.length&&!/도감을 완성/.test(text))return null;
  const [from,to]=span?[Number(span[1]),Number(span[2])]:DEX_RANGE[region]||[1,721],nums=new Set([...owned.keys()].map(id=>dex.byId.get(id)?.num));
  const all=[...dex.byId.values()].filter(p=>p.id===p.num&&p.id!==self&&p.category!=='mythical'&&p.num>=from&&p.num<=to&&(!types.length||types.some(t=>p.types.includes(TYPES[t]))));
  return {types,region:span?null:region,to:span?to:null,ids:new Set(all.map(p=>p.id)),missing:all.filter(p=>!nums.has(p.num)).map(p=>p.id)};
}

export function targetRoute({target,goalRank=0,owned,dex,snowball,bosses,megaBosses=[],chapterRaids=[],rankTable}){
  const steps=[],done=[],seen=new Set();
  const plans=[snowball.mainSteps,...snowball.plans.map(p=>p.mainSteps)],normal=new Map(bosses.map(b=>[b.foeId,b.normal?.top5||[]]));
  const main=new Map(snowball.mainSteps.map(s=>[s.foeId,s])),special=new Map(snowball.specialSteps.map(s=>[s.foeId,s]));
  const elites=elitePlan(snowball,bosses,owned,dex).all;
  // 앞 단계에서 얻을 포켓몬은 뒤 단계 파티에서 보유한 것으로 본다.
  const later=new Map(owned);later.unranked=new Map(owned.unranked);
  const gain=id=>{const m={id,level:100,rank:0,shiny:false,up:{},planned:true};if(!later.has(id))later.set(id,m);if(!later.unranked.has(id))later.unranked.set(id,m);};
  const pick=teams=>pickTeam(teams,later,dex);

  function obtain(id,{unranked=false,why=null}={}){
    const have=(unranked?owned.unranked:owned).has(id);
    if(have){if(id!==target&&!done.includes(id))done.push(id);return;}
    const key=id+(unranked?'u':'');if(seen.has(key))return;seen.add(key);
    const p=dex.byId.get(id),form=Object.entries(ELITE_FORM).find(([,f])=>f===id);
    if(form){
      const [,zid,elite]=form[0].split('_').map(Number);
      obtain(p.num,{why:id});if(zid!==p.num)obtain(zid,{why:id});
      const row=elites.find(r=>r.form===id);
      steps.push({type:'elite',id:zid,elite,form:id,row});
      const s=special.get(id);
      if(s)steps.push({type:'legend',id,kind:'zone',...pick([{ids:s.teamIds,winRate:s.winRate,avgTurns:s.avgTurns}])});
    }else if(main.has(id)){
      const s=main.get(id);
      for(const pre of s.prereqs)obtain(pre.id,{why:id});
      const teams=[...plans.map(rows=>rows.find(x=>x.foeId===id)).filter(Boolean).map(x=>({ids:x.teamIds,winRate:x.winRate,avgTurns:x.avgTurns})),...(normal.get(id)||[]).filter(t=>t.winRate>=80)];
      steps.push({type:'legend',id,why,kind:s.kind,...pick(teams)});
    }else if(p.category==='mega'){
      const boss=megaBosses.find(b=>b.foeId===id),raid=chapterRaids.find(r=>r.megaId===id);
      obtain(p.num,{unranked:!boss,why:id});
      if(boss)steps.push({type:'megaRaid',id,base:p.num,...pick(boss.capture?.top3||[])});
      else steps.push({type:'mega',id,base:p.num,raid:raid||null,method:megaMethod(p)});
    }else{
      const line=[id,...dex.earlier(id)],pool=unranked?owned.unranked:owned;
      let at=line.findIndex(x=>pool.has(x));
      const from=at>=0?pool.get(line[at]):null;
      if(at<0){
        at=line.findIndex(x=>dex.byId.get(x)?.habitats?.length);
        const wild=at<0?null:line[at];
        steps.push({type:'wild',id:wild??line.at(-1),again:unranked&&owned.has(wild??line.at(-1)),spots:wild?dex.byId.get(wild).habitats:[]});
        if(at<0)at=line.length-1;
      }
      for(let i=at;i>0;i--){
        const next=dex.byId.get(line[i-1]),how=dex.byId.get(line[i]).evolvesTo?.find(e=>e.name===next.name)?.condition||'';
        steps.push({type:'evolve',id:line[i-1],from:line[i],condition:how,mine:i===at?from:null});
      }
    }
    gain(id);
  }
  obtain(target);

  const mine=owned.get(target)||null,rank=mine?.rank??0,total=r=>r?rankTable[r-1].totalGems:0;
  if(goalRank>rank)steps.push({type:'rank',id:target,from:rank,to:goalRank,gems:total(goalRank)-total(rank),ladder:rankTable.slice(rank,goalRank).map(r=>({rank:r.rank,gems:r.stepGems,stat:r.statPct}))});
  if(goalRank>rank||(mine?.level??0)<100)steps.push({type:'level',id:target,from:goalRank>rank?null:mine?.level??null});
  const stats=dex.byId.get(target)?.stats||{},stat=(stats.atk??0)>=(stats.spa??0)?'atk':'spa',fed=Math.max(0,...Object.values(mine?.up||{}));
  if(fed<FULL_TASTE)steps.push({type:'taste',id:target,stat:fed?Object.entries(mine.up).sort((a,b)=>b[1]-a[1])[0][0]:stat,have:fed,need:FULL_TASTE});
  return {target,goalRank,mine,done,steps,gems:Math.max(0,total(goalRank)-total(rank))};
}
