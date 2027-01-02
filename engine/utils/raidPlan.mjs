// 목표 레이드를 깨기 위한 육성 순서. 전투 엔진으로 승률을 재면서 한 번에 한 가지씩, 들인 노력에 비해 승률이 가장 많이 오르는 일을 고른다.
import {RAID_OWN,raidAllies} from './raidAllies.mjs';
import {counterTeam} from './counterTeam.mjs';
import {simulate,simulateBatch} from './winRate.mjs';
import {arceusForms,modeLimit} from './winModes.mjs';
import {GOAL} from './raidGoal.mjs';
import {partyIssue} from './boxTeam/party.mjs';
import rules from '../data/win-rules.json' with {type:'json'};

const MAX_STEPS=40,SEED=20261222;
const legal=(quest,team)=>!partyIssue(quest.mode,team);
const plain=({have,from,key,...m})=>m;
// 이번 주 아르세우스의 타입을 아직 모를 때는 18가지 타입을 한 번씩 만나는 여섯 주로 나눠 평균을 낸다.
export const WORLD_WEEKS=[['fire','dragon','poison'],['water','psychic','rock'],['grass','steel','ghost'],['electric','dark','normal'],['ice','fairy','fighting'],['ground','flying','bug']];
const weeksOf=quest=>quest.worldTypes?[quest.worldTypes]:WORLD_WEEKS;
export function rateOf(quest,team,runs=100){
  if(quest.mode==='worldElite'&&!quest.worldTypes){
    const plan=team.map(plain),each=Math.ceil(runs/WORLD_WEEKS.length);let wins=0,damage=0;
    for(const [i,worldTypes] of WORLD_WEEKS.entries())for(let at=0;at<each;at+=100){const n=Math.min(100,each-at),r=simulateBatch({night:false,...quest,worldTypes,seed:SEED+i*10000+at,runs:n,team:plan});wins+=r.wins;damage+=r.damage;}
    const n=each*WORLD_WEEKS.length,rate=wins/n;
    return {rate,score:rate+Math.min(.5,damage/n/2e6)};
  }
  if(quest.mode==='raid'){
    // 함께하는 트레이너가 매번 달라 여러 조합의 평균을 낸다.
    const groups=raidAllies(quest.target),each=Math.ceil(runs/groups.length);let wins=0,damage=0;
    for(const [i,allies] of groups.entries()){const r=simulateBatch({night:false,tier:0,...quest,seed:SEED+i*1000,runs:each,team:[...team.map(plain),...allies]});wins+=r.wins;damage+=r.damage;}
    const n=each*groups.length,rate=wins/n;
    return {rate,score:rate+Math.min(.5,damage/n/2e6)};
  }
  const r=simulate({night:false,tier:0,...quest,seed:SEED,runs,team:team.map(plain)});
  return {rate:r.rate,score:r.rate+Math.min(.5,r.avgDamage/2e6)};
}
// 한 마리를 키우는 방법과 노력. 랭크를 올리면 레벨이 처음으로 돌아가므로 다시 키우는 몫도 넣는다.
function upgrades(m){
  const out=[];
  if(m.level<100)out.push({type:'level',cost:1,next:{...m,level:100}});
  if(!m.taste)out.push({type:'taste',cost:1.5,next:{...m,taste:m.best,tastePct:20,penalty:m.best==='spa'?'atk':m.best==='atk'?'spa':m.low,penaltyPct:20}});
  if(m.rank<5&&!m.keep)out.push({type:'rank',cost:1+(m.rank+1)*(m.legend?1.5:1),next:{...m,rank:m.rank+1,level:100}});
  return out;
}
const JOIN={box:0,train:1,evolve:2.5,catch:5};

// roster: 내 Box의 포켓몬. extra: 추천 파티에 나오지만 아직 없는 포켓몬(진화하거나 잡으면 Lv.100으로 쓴다).
// 화면의 진행률이 멈춰 보이지 않도록 자주 진행 상황을 내보낸다. 값은 0~1이다.
// goal: 이 승률(%)을 넘기면 깰 수 있다고 본다.
export function* raidPlan({quest,roster,extra=[],teams=[],goal=GOAL}){
  const need=goal/100;
  // 아르세우스는 아르세우스와 싸울 수 없는 것처럼, 혼자서도 나갈 수 없는 포켓몬은 미리 뺀다.
  roster=roster.filter(m=>legal(quest,[m]));
  const size=quest.mode==='raid'?RAID_OWN:modeLimit(quest.mode),test=(team,runs)=>rateOf(quest,team,runs);
  const solo=function*(list,from,to){
    const rows=[];
    for(const [i,m] of list.entries()){rows.push({m,s:test([m]).score});if(i%6===5)yield from+(to-from)*(i+1)/list.length;}
    return rows.sort((a,b)=>b.s-a.s).map(x=>x.m);
  };
  // 1) 지금 가진 그대로 가장 강한 파티
  const pool=roster.length?(yield* solo(roster,0,.15)).slice(0,20):[];yield .15;
  let team=[],now={rate:0,score:-1};
  while(team.length<size){
    let best=null;
    for(const [i,m] of pool.entries()){
      if(i%5===4)yield .15+.25*(team.length+i/pool.length)/size;
      const next=[...team,m];if(team.includes(m)||!legal(quest,next))continue;
      const r=test(next);if(!best||r.score>best.r.score)best={m,r};
    }
    if(!best)break;
    team=[...team,best.m];now=best.r;yield .15+.25*team.length/size;
  }
  const byId=new Map(roster.map(m=>[m.id,m])),known=teams.map(ids=>ids.map(id=>byId.get(id))).filter(t=>t.length===size&&t.every(Boolean)&&legal(quest,t));
  // 게임의 '최적화'처럼 고른 팀도 싸워 본다.
  const foes=quest.mode==='worldElite'?weeksOf(quest).flat().map(t=>arceusForms[t]):[quest.target];
  if(foes.every(id=>rules.stats[id])){const t=counterTeam(quest.mode,roster,foes,size);if(t.length===size&&legal(quest,t))known.push(t);}
  for(const t of known){const r=test(t);if(r.score>now.score){team=t;now=r;}}
  for(let i=0;i<team.length&&now.rate<1;i++)for(const [n,m] of pool.entries()){
    if(n%5===4)yield .4+.1*(i+n/pool.length)/team.length;
    if(team.includes(m))continue;
    const next=team.map((x,j)=>j===i?m:x);if(!legal(quest,next))continue;
    const r=test(next);if(r.score>now.score+.002){team=next;now=r;}
  }
  yield .5;
  // 2) 모자라면 한 단계씩 키운다. 시작할 수 있는 파티가 둘(내 파티, 추천 파티)이면 더 적은 노력으로 깨는 쪽을 쓴다.
  const all=[...roster,...extra],find=id=>all.find(m=>m.id===id);
  const bench=(yield* solo(all.map(m=>({...m,level:100})),.5,.52)).slice(0,14).map(m=>find(m.id));yield .52;
  const strong=(t,r)=>r.rate>=need&&rateOf(quest,t,1000).rate>=need;
  const climb=function*(start,from,span,swap=true){
    let t=start,r=test(t);const steps=[];let cost=0;
    while(!strong(t,r)&&steps.length<MAX_STEPS){
      let best=null;const before=Math.min(1,Math.max(steps.length/12,r.rate)),room=Math.min(1/12,1-before);
      const consider=(next,step)=>{
        if(!legal(quest,next))return;
        const x=test(next),gain=(x.score-r.score)/step.cost;
        // 아직 차이가 안 보이는 구간에서는 이미 파티에 있는 포켓몬을 계속 키운다.
        if(step.type==='join'&&gain<=0)return;
        if(!best||gain>best.gain)best={next,x,gain,step};
      };
      for(const [i,m] of t.entries()){
        for(const u of upgrades(m))consider(t.map((o,j)=>j===i?u.next:o),{type:u.type,id:m.id,cost:u.cost,from:m,to:u.next});
        yield from+span*(before+room*.4*(i+1)/t.length);
      }
      if(swap)for(const [n,m] of bench.filter(m=>!t.some(o=>o.id===m.id)).slice(0,6).entries()){
        t.forEach((o,i)=>{if(o.rank===o.start)consider(t.map((q,j)=>j===i?{...m,level:100}:q),{type:'join',id:m.id,out:o.id,cost:.5+JOIN[m.have==='box'&&m.level<100?'train':m.have],from:m,to:{...m,level:100}});});
        yield from+span*(before+room*(.4+.1*(n+1)));
      }
      if(!best)break;
      t=best.next;r=best.x;cost+=best.step.cost;steps.push({...best.step,rate:r.rate});
      yield from+span*Math.min(1,Math.max(steps.length/12,r.rate));
    }
    return {team:t,rate:rateOf(quest,t,1000).rate,steps,cost,start};
  };
  let plan=null;
  const mine=team.length===size?[team]:[],starts=[...mine,...teams.slice(0,2).map(ids=>ids.map(find)).filter(t=>t.length===size&&t.every(Boolean)&&legal(quest,t))];
  const tryStart=function*(start,known,from,span,swap){
    const joined=known?start.filter(m=>m.have!=='box'||m.level<100):[],c=yield* climb(start.map(m=>known?{...m,level:100}:m),from,span,swap);
    c.cost+=joined.reduce((n,m)=>n+.5+JOIN[m.have==='box'?'train':m.have],0);c.joined=joined;
    if(!plan||(c.rate>=need)>(plan.rate>=need)||(c.rate>=need)===(plan.rate>=need)&&(c.rate>=need?c.cost<plan.cost:c.rate>plan.rate))plan=c;
  };
  if(!team.length||!strong(team,now)){
    for(const [i,start] of starts.entries())yield* tryStart(start,i>=mine.length,.5+.4*i/starts.length,.4/starts.length,true);
    // 아주 어려운 레이드에서는 끝까지 키워야 승률이 보여서, 도중에 다른 포켓몬으로 바꾸다 길을 잃기 쉽다. 그러면 추천 파티를 그대로 끝까지 키워 본다.
    if(plan&&plan.rate<need)for(const start of starts.slice(mine.length))yield* tryStart(start,true,.9,.05,false);
  }
  yield .95;
  const exact=t=>Math.round(rateOf(quest,t,1000).rate*100);
  return {size,team,now:team.length?exact(team):0,plan:plan&&(yield* finish(quest,plan,exact,goal,mine[0],find))};
}
// 같은 포켓몬에게 하는 일을 한 단계로 묶고, 단계마다 승률을 다시 잰다.
// 추천 파티에서 시작한 계획도 지금 내 파티에서 한 마리씩 바꿔 가는 순서로 보여준다. 승률이 많이 오르는 일부터 한다.
function fromMine(quest,mine,team,find){
  const same=(a,b)=>['level','rank','taste'].every(k=>a[k]===b[k]),rows=[];
  let now=mine,todo=team.filter(m=>!mine.some(o=>o.id===m.id&&same(o,m)));
  while(todo.length){
    let best=null;
    for(const m of todo){
      const inside=now.some(o=>o.id===m.id);
      for(const o of inside?now.filter(o=>o.id===m.id):now.filter(o=>!team.some(t=>t.id===o.id))){
        const next=now.map(x=>x===o?m:x);if(!legal(quest,next))continue;
        const s=rateOf(quest,next).score;if(!best||s>best.s)best={s,next,m,out:inside?null:o.id};
      }
    }
    if(!best)return null;
    rows.push({id:best.m.id,before:find(best.m.id),to:best.m,join:best.out!==null,out:best.out});
    now=best.next;todo=todo.filter(m=>m!==best.m);
  }
  return rows;
}
function* finish(quest,{start,joined,steps,team},exact,goal,mine,find){
  const moved=mine&&start.some(m=>!mine.some(o=>o.id===m.id))?fromMine(quest,mine,team,find):null;
  // 나중에 파티에서 빠지는 포켓몬에게 한 일은 필요 없다.
  const stay=new Set(team.map(m=>m.id)),work=new Map();
  const add=(id,part)=>{const w=work.get(id)||{id,parts:[],gain:0};w.parts.push(part);work.set(id,w);};
  const first=new Map(start.map(m=>[m.id,m]));
  for(const m of joined||[])if(stay.has(m.id))add(m.id,{type:'join',from:m});
  let last=0;
  for(const s of steps){if(stay.has(s.id)){add(s.id,s);work.get(s.id).gain+=s.rate-last;}last=s.rate;}
  const goalOf=id=>team.find(m=>m.id===id),leaving=start.filter(m=>!stay.has(m.id)),base=moved?mine:start.map(m=>(joined||[]).find(x=>x.id===m.id&&x.have==='box')||m);
  let rows=moved||[];
  if(!moved)for(const w of work.values()){
    const inside=start.some(m=>m.id===w.id),out=inside?null:leaving.shift();
    if(inside||out)rows.push({id:w.id,before:w.parts[0].from,to:goalOf(w.id),join:w.parts[0].type==='join',out:out?.id??null});
  }
  const build=list=>base.map(m=>{const r=list.find(x=>x.id===m.id||x.out===m.id);return r?r.to:m;});
  // 빼도 깰 수 있는 단계는 뺀다. 아직 없는 포켓몬이 들어 있는 자리는 뺄 수 없다.
  if(exact(build(rows))>=goal)for(const r of [...rows].reverse()){
    if(!r.out&&r.before.have!=='box')continue;
    yield .96;
    const less=rows.filter(x=>x!==r);if(legal(quest,build(less))&&exact(build(less))>=goal)rows=less;
  }
  const ready=t=>t.every(m=>m.have==='box');
  const done=[];
  for(const [i,r] of rows.entries()){
    const t=build(rows.slice(0,i+1)),rest=rows.slice(i+1).filter(x=>!x.out&&x.before.have!=='box').length;
    done.push({...r,rate:rest||!legal(quest,t)?null:exact(t)});yield .97+.03*(i+1)/rows.length;
  }
  return {team:build(rows),rate:exact(build(rows)),steps:done};
}
const factor=(type,types)=>types.reduce((f,t)=>f*(rules.chart[type]?.[t]??1),1);
// 왜 이 포켓몬인지: 가장 잘 듣는 기술의 타입과, 상대가 자기 타입 기술로 때릴 때의 배율.
export function matchup(id,foe,level=100){
  const me=rules.stats[id],you=rules.stats[foe];if(!me||!you)return null;
  let best=null;
  for(const [lv,key] of me.learn){
    const m=rules.moves[key];if(lv>level||!m||m.blacklisted||!m.power)continue;
    const eff=factor(m.type,you.types),phys=m.cat==='phys',score=eff*(me.types.includes(m.type)?1.5:1)*m.power*m.accuracy*(phys?me.base.atk/you.base.def:me.base.spa/you.base.spd);
    if(!best||score>best.score)best={type:m.type,eff,score};
  }
  return best&&{type:best.type,eff:best.eff,taken:you.types.map(type=>({type,eff:factor(type,me.types)}))};
}
