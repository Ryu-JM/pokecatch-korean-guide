// 매일 도는 콘텐츠의 팀 키우기. 상대가 날마다 바뀌므로 모든 상대를 고르게 이기는 팀을 찾고, 들인 노력에 비해 가장 많이 좋아지는 일부터 고른다.
import {simulate,simulateBatch} from './winRate.mjs';
import {statsOf,usualPower} from './winStats.mjs';
import {available} from './winModes.mjs';
import {counterTeam} from './counterTeam.mjs';
import {partyIssue} from './boxTeam/party.mjs';
import rules from '../data/win-rules.json' with {type:'json'};
import targets from '../data/win-targets.json' with {type:'json'};

const SEED=20261222,legal=(mode,team)=>!partyIssue(mode,team);
const plain=({key,best,legend,...m})=>m;
const FULL={level:100,tastePct:20,penaltyPct:20};
const fed=m=>m.taste?{...m,level:100}:{...m,...FULL,taste:m.best,penalty:m.best==='spa'?'atk':'spa'};
const total=list=>list.reduce((a,b)=>a+b,0);
// 다른 콘텐츠에서도 쓰는 포켓몬은 한 번 키워 두 번 쓰니 더 싸게 본다.
const cost=(from,to,shared)=>((to.level>from.level||to.rank>from.rank?1:0)+(to.taste&&!from.taste?1.5:0)+total(Array.from({length:to.rank-from.rank},(_,i)=>(from.rank+i+1)*(from.legend?1.5:1))))*(shared.has(from.id)?.6:1);
// 한 번에 할 만한 묶음: 레벨과 맛 취향까지, 거기에 랭크 한두 개 더.
function options(m){
  const base=fed(m),out=[];
  if(m.level<100||!m.taste)out.push(base);
  for(const n of [1,2])if(m.rank+n<=5)out.push({...base,rank:m.rank+n});
  return out;
}

/* 사탕 공장: 여섯 마리로 열여덟 타입을 모두 상대한다. */
export const CANDY_GOALS=[50,70,90]; // 이상한사탕이 나오는 마지막 구간들
const types=available.candy.map(t=>t.id);
function candyDepth(team,runs,over=types){
  return over.map(target=>{
    const b=simulateBatch({mode:'candy',target,fromFloor:1,tier:0,night:false,team:team.map(plain),runs,seed:SEED});
    return Object.entries(b.counts).reduce((s,[f,k])=>s+f*k,0)/b.n;
  });
}
const mean=list=>total(list)/list.length,worst=list=>Math.min(...list),blend=d=>(worst(d)+mean(d))/2;
// 싸워 보기 전에 능력치로 추린다.
const sum=m=>total(Object.values(statsOf(m)));
const rough=m=>{const s=rules.stats[m.id].base,r=rules.rank**m.rank*m.level/100*(m.shiny?1+(m.shinyBonus||0)/100:1);return (Math.max(s.atk,s.spa)*(m.taste?1.2:1)*1.5+s.hp+(s.def+s.spd)/2+s.spe/2)*r;};
export function* candyPlan({roster,shared=new Set(),steps:max=6}){
  if(roster.length<6)return null;
  const some=types.filter((_,i)=>i%2===0);
  let pool=[];
  const solo=[...roster].sort((a,b)=>rough(b)-rough(a)).slice(0,30);
  for(const [i,m] of solo.entries()){pool.push({m,s:blend(candyDepth([m],1,some))});yield .15*(i+1)/solo.length;}
  pool=pool.sort((a,b)=>b.s-a.s).slice(0,12).map(x=>x.m);
  const line=list=>{const team=[];for(const m of list)if(team.length<6&&legal('candy',[...team,m]))team.push(m);return team;};
  // 능력치 합이 높은 여섯 마리에서도 출발해 본다. 한 마리씩 잰 순서만 믿으면 이 팀보다 약해질 때가 있다.
  const byStats=line([...roster].sort((a,b)=>sum(b)-sum(a)));
  let team=line(pool);
  if(team.length<6)return null;
  const quick=t=>blend(candyDepth(t,2,some));let score=quick(team);
  const other=quick(byStats);if(other>score){team=byStats;score=other;}
  for(const m of byStats)if(!pool.includes(m))pool.push(m);
  for(let i=0;i<6;i++){
    for(const [n,m] of pool.entries()){
      if(team.includes(m))continue;
      const next=team.map((x,j)=>j===i?m:x);if(!legal('candy',next))continue;
      const s=quick(next);if(s>score+.2){team=next;score=s;}
      yield .15+.4*(i+(n+1)/pool.length)/6;
    }
  }
  let now=candyDepth(team,40);
  if(team!==byStats){const d=candyDepth(byStats,40);if(blend(d)>blend(now)){team=byStats;now=d;}}
  const first=team,goal=CANDY_GOALS.find(f=>worst(now)<f)??null,steps=[];let at=now;
  while(goal&&steps.length<max&&worst(at)<goal+.7){
    // 가장 약한 타입들에서 얼마나 좋아지는지 본다.
    const hard=types.map((t,i)=>[t,at[i]]).sort((a,b)=>a[1]-b[1]).slice(0,4).map(x=>x[0]),try6=t=>blend(candyDepth(t,4,hard)),base=try6(team);
    let best=null;
    for(const [i,m] of team.entries()){
      for(const to of options(m)){
        const next=team.map((x,j)=>j===i?to:x),gain=(try6(next)-base)/cost(m,to,shared);
        if(!best||gain>best.gain)best={gain,next,m,to};
      }
      yield .55+.25*Math.min(1,(steps.length+(i+1)/6)/max);
    }
    if(!best||best.gain<=0)break;
    team=best.next;at=candyDepth(team,10);
    const same=steps.find(s=>s.key===best.m.key);
    if(same)same.to=best.to;else steps.push({key:best.m.key,id:best.m.id,from:best.m,to:best.to});
  }
  const build=list=>first.map(m=>list.find(s=>s.key===m.key)?.to??m),stat=d=>({worst:worst(d),mean:mean(d),hard:types[d.indexOf(worst(d))]});
  // 빼도 목표를 넘는 일은 뺀다.
  yield .8;
  let keep=steps,end=candyDepth(build(keep),40);yield .82;
  if(worst(end)>=goal)for(const [i,s] of [...steps].reverse().entries()){const less=keep.filter(x=>x!==s),d=candyDepth(build(less),40);if(less.length&&worst(d)>=goal){keep=less;end=d;}yield .82+.1*(i+1)/steps.length;}
  const values=[];
  for(const i of keep.keys()){values.push(i===keep.length-1?worst(end):worst(candyDepth(build(keep.slice(0,i+1)),40)));yield .92+.08*(i+1)/keep.length;}
  return {team:build(keep),first,goal,now:stat(now),after:stat(end),steps:keep.map((s,i)=>({...s,value:values[i]}))};
}

/* 포록 보스: 열 마리로 150초 동안 피해를 준다. 보스 열여섯 마리가 돌아가며 나온다. */
const bosses=targets.bloc.bosses;
const factor=(type,foe)=>foe.reduce((f,t)=>f*(rules.chart[type]?.[t]??1),1);
// 한 번 때릴 때의 세기. 엔진과 같이 원래 능력치로 고른 가장 센 기술을 쓴다.
function power(m,boss){
  const me=rules.stats[m.id],foe=rules.stats[boss].types;let best=0,stat='atk';
  for(const [lv,key] of me.learn){
    const k=rules.moves[key];if(lv>m.level||!k||k.blacklisted||!k.power||m.ban?.includes(key))continue;
    const own=k.cat==='spec'?'spa':'atk',v=usualPower(k)*k.accuracy*(me.types.includes(k.type)?1.5:1)*factor(k.type,foe)*me.base[own];
    if(v>best){best=v;stat=own;}
  }
  const bulk=(me.base.hp+me.base.def+me.base.spd)/300;
  return best*(m.level/100)*rules.rank**m.rank*(m.taste===stat?1.2:1)*(m.shiny?1+(m.shinyBonus||0)/100:1)*Math.min(1.15,.7+.3*bulk);
}
// 실제 능력치로 때리는 세기에 버티는 힘을 함께 본 값
function sturdy(m,boss){
  const s=statsOf(m),me=rules.stats[m.id],foe=rules.stats[boss].types;let best=0;
  for(const [lv,key] of me.learn){
    const k=rules.moves[key];if(lv>m.level||!k||k.blacklisted||!k.power||m.ban?.includes(key))continue;
    best=Math.max(best,usualPower(k)*k.accuracy*(me.types.includes(k.type)?1.5:1)*factor(k.type,foe)*(k.cat==='spec'?s.spa:s.atk));
  }
  return best*Math.sqrt(total(Object.values(s)));
}
const lineup=(list,boss,score=power)=>{
  const team=[];
  for(const m of list.map(m=>({m,p:score(m,boss)})).sort((a,b)=>b.p-a.p))if(team.length<10&&legal('bloc',[...team.map(x=>x.m),m.m]))team.push(m);
  return team;
};
function* blocRun(list,from,to){
  const rows=[];
  for(const [i,boss] of bosses.entries()){
    // 한 방의 세기만 본 팀, 능력치 합까지 본 팀, 게임의 '최적화'처럼 고른 팀을 모두 싸워 보고 더 많이 버는 쪽을 쓴다.
    const run=team=>({team,r:simulate({mode:'bloc',target:boss,flavor:'def',tier:0,night:false,team:team.map(plain),runs:100,seed:SEED})});
    const tried=[lineup(list,boss).map(x=>x.m),lineup(list,boss,sturdy).map(x=>x.m),counterTeam('bloc',list,boss,10)].map(run),{team,r}=tried.reduce((a,b)=>b.r.bloc.blocks>a.r.bloc.blocks?b:a);
    rows.push({boss,team:team.map(m=>m.key),stage:r.bloc.rows.reduce((s,x)=>s+x.stage*x.ended,0)/r.n,blocks:r.bloc.blocks,rainbow:r.bloc.rainbow});
    yield from+(to-from)*(i+1)/bosses.length;
  }
  return rows;
}
const ROUNDS=14;
const summary=rows=>({blocks:total(rows.map(r=>r.blocks))/rows.length,rainbow:rows.filter(r=>r.rainbow>=2.4).length,of:rows.length});
export function* blocPlan({roster,shared=new Set(),steps:max=6}){
  if(roster.length<10)return null;
  const rows=yield* blocRun(roster,0,.3);
  const force=list=>total(bosses.map(b=>total(lineup(list,b).map(x=>x.p))));
  // 상위권에 드는 포켓몬만 후보로 둔다.
  const reach=new Map();
  for(const b of bosses)for(const {m} of roster.map(m=>({m,p:power(fed(m),b)})).sort((a,b)=>b.p-a.p).slice(0,14))reach.set(m,(reach.get(m)??0)+1);
  const pool=[...reach].sort((a,b)=>b[1]-a[1]).slice(0,32).map(x=>x[0]);
  let list=pool,base=force(list);const steps=[];
  // 여섯 마리에 모아 키운다. 한 마리에 여러 번 투자할 수 있다.
  for(let round=0;round<ROUNDS;round++){
    let best=null;
    for(const m of list)for(const to of options(m)){
      if(steps.length>=max&&!steps.some(s=>s.key===m.key))continue;
      const next=list.map(x=>x===m?to:x),gain=(force(next)-base)/cost(m,to,shared);
      if(!best||gain>best.gain)best={gain,next,m,to};
    }
    if(!best||best.gain<=0)break;
    list=best.next;base=force(list);
    const same=steps.find(s=>s.key===best.m.key);
    if(same)same.to=best.to;else steps.push({key:best.m.key,id:best.m.id,from:best.m,to:best.to});
    yield .3+.5*round/ROUNDS;
  }
  const rest=roster.filter(m=>!pool.includes(m));
  const after=yield* blocRun([...list,...rest],.8,1),use=new Map();
  for(const r of after)for(const id of r.team)use.set(id,(use.get(id)??0)+1);
  return {now:summary(rows),after:summary(after),rows,use:[...use].sort((a,b)=>b[1]-a[1]),steps:steps.map(s=>({...s,use:use.get(s.key)??0}))};
}
