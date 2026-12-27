// 사탕 공장, 월드보스, 포록 보스의 추천 파티를 사이트의 전투 엔진과 게임 규칙으로 다시 찾는다.
// 실행: node scripts/update-content-teams.mjs candy   사탕 공장 파티, 성과, 보상표 (4코어에서 45분쯤)
//       node scripts/update-content-teams.mjs world   월드보스 방어막 파티
//       node scripts/update-content-teams.mjs bloc    포록 보스 파티와 예상 보상 (4코어에서 10분쯤)
// 사탕 공장은 끝난 계산을 임시 폴더에 남겨, 중간에 멈춰도 다시 실행하면 이어서 한다.
// 사탕 공장은 날마다 상대가 바뀌므로 여섯 날의 편성으로 싸워 평균을 낸다.
import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import {availableParallelism,tmpdir} from 'node:os';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {simulate,simulateBatch} from '../engine/utils/winRate.mjs';
import {factoryRewards,candyFloor} from '../engine/utils/winFloors.mjs';
import {partyIssue,beingOf,teamApart} from '../engine/utils/boxTeam/party.mjs';
import box from '../engine/data/box-rules.json' with {type:'json'};
import dex from '../engine/data/pokemon-index.json' with {type:'json'};
import grown from '../data/pokedex.json' with {type:'json'};
import rules from '../engine/data/win-rules.json' with {type:'json'};
import targets from '../engine/data/win-targets.json' with {type:'json'};

const SEED=20261226,SIZE=6;
const legend=id=>dex[id].legendary||dex[id].mythical,mega=id=>beingOf({id})==='mega';
const family=id=>box.forms[id]??box.singles[id]??id;
const ids=Object.keys(dex).map(Number).filter(id=>rules.stats[id]&&family(id)!==493&&id<90000);
const mean=list=>list.reduce((a,b)=>a+b,0)/list.length,round=(x,n=1)=>+x.toFixed(n);

/* 사탕 공장 */
const DATES=['2026-12-26','2026-12-27','2026-12-28','2026-12-29','2026-12-30','2026-12-31'];
// 화면의 네 성장 단계. 이로치는 도감 절반을 채운 보너스(+10%)로 보고, 전설·환상은 이로치로 치지 않는다.
const TIERS={r0:{rank:0},t20:{rank:0,taste:true},r2:{rank:2,taste:true,shiny:true},r5:{rank:5,taste:true,shiny:true}};
// 확률에 기대거나 여러 번 싸워야 메가스톤이 나오는 메가진화. 도감의 첫 줄이 스토리에서 받는 방법이면 여기에 넣지 않는다.
const FARMED=/defeat eligible wild|defeat the normal boss|Supreme Geodes|battle at Ch\.|Lumiose Game/;
const places=new Map(grown.list.map(p=>[p.id,(p.habitats||[]).join('\n')])),farmed=id=>mega(id)&&FARMED.test((places.get(id)??'').split('\n')[0]);
const VARIANTS={
  legendTeamNoExtraMega:id=>!(mega(id)&&legend(id))&&!farmed(id),
  legendTeamNoLegMega:id=>!(mega(id)&&legend(id)),
  legendTeamNoFarmedMega:id=>!farmed(id),
  legendTeam:()=>true,
  nonLegendTeamNoFarmedMega:id=>!legend(id)&&!farmed(id),
  nonLegendTeam:id=>!legend(id)
};
// 파티를 고를 때는 약한 상대가 나오는 앞쪽 층을 건너뛴다. 5층마다 모두 회복하므로 그 다음 층부터 싸워도 결과가 같다.
const SKIP={r0:36,t20:36,r2:46,r5:56};
const best=id=>{const {atk,spa}=rules.stats[id].base;return atk>=spa?'atk':'spa'};
const flavor=id=>best(id)==='atk'?'辣':'涩';
function member(id,tier){
  const {rank,taste,shiny}=TIERS[tier],b=best(id),s=!!shiny&&!legend(id);
  return {id,level:100,rank,shiny:s,...(s?{shinyBonus:10}:{}),taste:taste?b:'',tastePct:20,penalty:b==='atk'?'spa':'atk',penaltyPct:20};
}
const legal=team=>!partyIssue('candy',team.map(id=>({id,shiny:false})));
const key=team=>[...team].sort((a,b)=>a-b).join();
// 추천 파티는 100층 언저리에서 끝나므로 상대를 그 위까지만 만든다.
const TOP=160,MEMO_LIMIT=150000,memo=new Map();let calls=0;
// 날짜마다 runs번씩 싸워 마지막으로 깬 층의 분포를 돌려준다.
function floors(team,type,tier,runs,{dates=DATES,from=1}={}){
  // 기억한 상성이 너무 많아지면 비운다.
  if(++calls%50===0&&[...memo.values()].reduce((n,x)=>n+x.size,0)>MEMO_LIMIT)memo.clear();
  const counts={},members=team.map(id=>member(id,tier));
  dates.forEach((date,i)=>{
    const b=simulateBatch({mode:'candy',target:type,fromFloor:from,toFloor:TOP,tier:0,night:false,date,team:members,runs,seed:SEED+i*1000},undefined,team.length>1?memo:undefined);
    for(const [f,n] of Object.entries(b.counts))counts[f]=(counts[f]??0)+n;
  });
  return counts;
}
const depth=counts=>{let n=0,s=0;for(const [f,k] of Object.entries(counts)){n+=k;s+=f*k}return s/n};
const rewards=factoryRewards(),XL=150000,BIG=targets.candy.payout.bigXp;
const paid=floor=>rewards.filter(r=>r[0]<=floor).reduce((a,[,rare,xl,big])=>({rare:a.rare+rare,xl:a.xl+xl,big:a.big+big}),{rare:0,xl:0,big:0});
const worth=({xl,big})=>({totalXp:Math.round(xl*XL+big*BIG),sellGold:Math.round(xl*12000+big*24000)});
function outcome(counts){
  const rows=Object.entries(counts).map(([f,n])=>({f:+f,n,...paid(+f)})),n=rows.reduce((s,r)=>s+r.n,0),avg=k=>rows.reduce((s,r)=>s+r[k]*r.n,0)/n;
  const got={xl:round(avg('xl')),big:round(avg('big')),rare:round(avg('rare'))};
  return {avg:round(avg('f')),min:Math.min(...rows.map(r=>r.f)),max:Math.max(...rows.map(r=>r.f)),pass50Rate:round(100*rows.filter(r=>r.f>=50).reduce((s,r)=>s+r.n,0)/n),...got,...worth(got)};
}
// 한 자리씩 바꿔 가며 더 깊이 가는 파티를 찾는다. 후보를 몇 개 남겨 더 많이 싸워 보고 고른다.
function climb(starts,pool,score,verify,cache=new Map()){
  const seen=new Map(),test=(team,bar=-Infinity)=>{
    const k=key(team);
    // 절반만 싸워 보고 지금 파티보다 뚜렷이 약하면 거기서 그만둔다.
    if(!cache.has(k)){const q=bar>-Infinity?score(team,true):Infinity;cache.set(k,q<bar-1.5?{team,s:q}:{team,s:score(team,false)})}
    seen.set(k,cache.get(k));return cache.get(k);
  };
  for(const start of starts){
    let now=test(start);
    for(let moved=true;moved;){
      moved=false;
      for(let i=0;i<SIZE;i++)for(const id of pool){
        if(now.team.includes(id))continue;
        const next=now.team.map((x,j)=>j===i?id:x);
        if(!legal(next))continue;
        const r=test(next,now.s);if(r.s>now.s+.2){now=r;moved=true}
      }
    }
  }
  const top=[...seen.values()].sort((a,b)=>b.s-a.s).slice(0,5).map(x=>x.team);
  for(const s of starts)if(!top.some(t=>key(t)===key(s)))top.push(s);
  return top.map(team=>({team,s:verify(team)})).sort((a,b)=>b.s-a.s)[0].team;
}
const fill=list=>{const team=[];for(const id of list)if(team.length<SIZE&&legal([...team,id]))team.push(id);return team};
const pools=(order,ok)=>{const list=order.filter(ok);return [...list.filter(id=>!mega(id)).slice(0,18),...list.filter(mega).slice(0,6)]};
// 능력치로 먼저 추린 뒤 혼자 싸운 층수로 줄을 세운다.
const rough=id=>{const s=rules.stats[id].base;return Math.max(s.atk,s.spa)*1.8+s.hp+(s.def+s.spd)/2+s.spe/2};
const byStats=[...ids].sort((a,b)=>rough(b)-rough(a));
const entrants=[...byStats.filter(id=>!legend(id)&&!mega(id)).slice(0,130),...byStats.filter(id=>legend(id)&&!mega(id)),...byStats.filter(mega)];

// before: 지금 사이트에 있는 추천 파티. 여기서도 이어서 바꿔 보므로 새 추천이 예전 파티보다 약해지지 않는다.
function candyType(type,before){
  const alone=Object.fromEntries(Object.keys(TIERS).map(t=>[t,new Map(entrants.map(id=>[id,depth(floors([id],type,t,2))]))]));
  // 구성 조건이 달라도 같은 파티는 한 번만 싸운다.
  const caches=Object.fromEntries(Object.keys(TIERS).map(t=>[t,new Map()])),verified=new Map();
  const out={},soloOrder=t=>[...entrants].sort((a,b)=>alone[t].get(b)-alone[t].get(a));
  for(const [name,ok] of Object.entries(VARIANTS)){
    const byTier={},subsByTier={};
    for(const t of Object.keys(TIERS)){
      const order=soloOrder(t),was=before[name]?.[t]??[],pool=[...new Set([...pools(order,ok),...was])];
      // 조건이 더 좁은 구성에서 찾은 파티도 출발점으로 쓴다.
      const known=Object.entries(out).filter(([k])=>k.startsWith('non')===name.startsWith('non')).map(([,v])=>v.byTier[t].ids);
      const team=climb([fill(pool),...(was.length?[was]:[]),...known.slice(-2)],pool,(x,quick)=>depth(floors(x,type,t,quick?1:2,{from:SKIP[t]})),x=>{const k=t+key(x);if(!verified.has(k))verified.set(k,depth(floors(x,type,t,20,{from:SKIP[t]})));return verified.get(k)},caches[t]);
      byTier[t]={ids:team,flavors:team.map(flavor),isLegendFlags:team.map(legend),tiers:{[t]:outcome(floors(team,type,t,100))}};
      subsByTier[t]=soloOrder('r2').filter(id=>ok(id)&&!team.includes(id)).slice(0,6).map(id=>({id,flavorZh:flavor(id),isLegend:legend(id),soloR2:round(alone.r2.get(id),0)}));
    }
    const {ids:base,flavors,isLegendFlags}=byTier.r2;
    out[name]={ids:base,flavors,isLegendFlags,tiers:Object.fromEntries(Object.keys(TIERS).map(t=>[t,key(byTier[t].ids)===key(base)?byTier[t].tiers[t]:outcome(floors(base,type,t,100))])),byTier,subsByTier};
  }
  return {out,alone:Object.fromEntries(Object.entries(alone).map(([t,m])=>[t,[...m]]))};
}
// 열여덟 타입을 모두 상대하는 범용 파티. 고를 때는 타입을 번갈아 절반씩, 마지막에는 모두와 싸워 본다.
function candyAll({names,tier,order,before}){
  const types=targets.types,half=n=>types.filter((_,i)=>i%2===n),cache=new Map(),verified=new Map(),out={};
  const score=(over,runs,dates)=>team=>mean(over.map(type=>depth(floors(team,type,tier,runs,{dates,from:SKIP[tier]}))));
  const first=score(half(0),1,DATES.slice(0,3)),second=score(half(1),1,DATES.slice(3)),full=score(types,10);
  for(const name of names){
    const ok=VARIANTS[name],pool=pools(order,ok),starts=[fill(pool),...before.filter(team=>team.every(ok)&&legal(team)),...Object.values(out).slice(-2).map(x=>x.ids)];
    const team=climb(starts,pool,(x,quick)=>quick?first(x):(first(x)+second(x))/2,x=>{const k=key(x);if(!verified.has(k))verified.set(k,full(x));return verified.get(k)},cache);
    const rows=types.map(type=>outcome(floors(team,type,tier,50)));
    out[name]={ids:team,flavors:team.map(flavor),avg:round(mean(rows.map(r=>r.avg))),big:round(mean(rows.map(r=>r.big)))};
  }
  return out;
}

// 끝난 일은 임시 폴더에 남긴다. 게임 버전이나 물어본 내용이 다르면 새로 계산한다.
const CACHE=new URL('file://'+tmpdir()+'/pokecatch-candy-'+targets.build+'/');
async function pooled(jobs,onDone){
  await mkdir(CACHE,{recursive:true});
  const queue=[];
  for(const job of jobs){
    const saved=await readFile(new URL(job.name+'.json',CACHE),'utf8').then(JSON.parse,()=>null);
    if(saved&&JSON.stringify(saved.job)===JSON.stringify(job))onDone(job,saved.result);else queue.push(job);
  }
  if(!queue.length)return;
  await Promise.all(Array.from({length:Math.min(queue.length,availableParallelism())},()=>new Promise((ok,fail)=>{
    const worker=new Worker(new URL(import.meta.url)),next=()=>{const job=queue.shift();if(job)worker.postMessage(job);else{worker.terminate();ok()}};
    worker.on('error',fail);worker.on('message',async({job,result})=>{await writeFile(new URL(job.name+'.json',CACHE),JSON.stringify({job,result}));onDone(job,result);next()});next();
  })));
}
const file=f=>new URL('../data/'+f+'.json',import.meta.url),read=async f=>JSON.parse(await readFile(file(f),'utf8')),save=(f,d)=>writeFile(file(f),JSON.stringify(d)+'\n');
const stamp=()=>({generatedAt:new Date().toISOString(),gameVersion:targets.version,build:targets.build});

async function candy(){
  const old=await read('candy-factory'),found=new Map();
  await pooled(old.types.map(t=>({kind:'type',name:'type-'+t.type,type:t.type,before:Object.fromEntries(Object.keys(VARIANTS).map(k=>[k,Object.fromEntries(Object.keys(TIERS).map(x=>[x,(t[k]?.byTier?.[x]??t[k])?.ids?.filter(id=>VARIANTS[k](id))]).filter(([,v])=>v?.length===SIZE&&legal(v)))]))})),(job,result)=>{found.set(job.type,result);console.log(found.size+'/18',job.type,Object.entries(result.out).map(([k,v])=>k+' '+Object.keys(TIERS).map(t=>v.byTier[t].tiers[t].avg).join('/')).join(' | '))});
  // 조건이 더 좁은 구성에서 찾은 파티가 더 깊이 갔으면 넓은 구성에도 그 파티를 쓴다.
  const INSIDE={legendTeamNoLegMega:['legendTeamNoExtraMega'],legendTeamNoFarmedMega:['legendTeamNoExtraMega'],nonLegendTeam:['nonLegendTeamNoFarmedMega'],legendTeam:['legendTeamNoLegMega','legendTeamNoFarmedMega','nonLegendTeam']};
  for(const {out} of found.values())for(const [name,inner] of Object.entries(INSIDE))for(const t of Object.keys(TIERS))for(const from of inner){
    const mine=out[name],other=out[from].byTier[t];
    if(other.tiers[t].avg<=mine.byTier[t].tiers[t].avg)continue;
    mine.byTier[t]=other;mine.subsByTier[t]=mine.subsByTier[t].filter(x=>!other.ids.includes(x.id));
    if(t==='r2'){const {ids,flavors,isLegendFlags,tiers}=out[from];Object.assign(mine,{ids,flavors,isLegendFlags,tiers})}
  }
  const order=t=>{const sum=new Map(entrants.map(id=>[id,0]));for(const {type} of old.types)for(const [id,d] of found.get(type).alone[t])sum.set(id,sum.get(id)+d);return [...sum].sort((a,b)=>b[1]-a[1]||a[0]-b[0]).map(x=>x[0])};
  const universal=Object.fromEntries(Object.keys(VARIANTS).map(k=>[k,{}])),jobs=[];
  const before=['legend','nonLegend'].map(k=>old.universalHigh?.[k]?.ids).concat(Object.values(old.universal??{}).flatMap(v=>Object.values(v).map(x=>x.ids))).filter(Boolean);
  const leg=Object.keys(VARIANTS).filter(k=>!k.startsWith('non')),non=Object.keys(VARIANTS).filter(k=>k.startsWith('non'));
  for(const names of [leg,non])for(const tier of Object.keys(TIERS))jobs.push({kind:'all',name:'all-'+names.at(-1)+'-'+tier,names,tier,order:order(tier),before});
  await pooled(jobs,({tier},result)=>{for(const [name,r] of Object.entries(result)){universal[name][tier]=r;console.log('범용',name,tier,r.avg,r.ids.join())}});
  const summary=(leg,non)=>Object.fromEntries(Object.keys(TIERS).map(t=>{
    const spec=k=>{const rows=[...found.values()].map(f=>f.out[k].byTier[t].tiers[t]);return {avg:round(mean(rows.map(r=>r.avg))),big:round(mean(rows.map(r=>r.big)))}};
    const a=spec(leg),b=spec(non),u=universal[leg][t],v=universal[non][t];
    return [t,{specLegAvgFloor:a.avg,univLegAvgFloor:u.avg,legFloorGain:round(a.avg-u.avg),specLegAvgBig:a.big,univLegAvgBig:u.big,specNonLegAvgFloor:b.avg,univNonLegAvgFloor:v.avg,nonLegFloorGain:round(b.avg-v.avg),specNonLegAvgBig:b.big,univNonLegAvgBig:v.big}];
  }));
  const at=Object.fromEntries(rewards.map(r=>[r[0],r]));
  const milestones=old.milestones.map(({floor,tag})=>{
    const total=paid(floor),[,,xl,big]=at[floor],foe=candyFloor(floor+1,DATES[0],'normal')[0],below=candyFloor(floor-1,DATES[0],'normal')[0];
    return {floor,enemyLv:below.level,enemyRank:foe.rank,enemyMult:round(foe.statMult,2),stepCandyId:big?'exp-candy-big':'exp-candy-xl',stepCandyQty:big||xl,cumXl:total.xl,cumBig:total.big,cumRare:total.rare,...worth(total),tag:/头像框|开始掉落/.test(tag)?tag:''};
  });
  const enemies=new Map(old.types.map(t=>[t.type,t]));
  await save('candy-factory',{...stamp(),
    mechanics:{unlock:old.mechanics.unlock,teamSize:targets.candy.size,campEvery:targets.candy.camp,rewardEvery:targets.candy.reward,rankFromFloor:targets.candy.rankFrom,rankEvery:targets.candy.every,rankMax:5,overStatPctPerFloor:targets.candy.over*100,firstEnemyLv:targets.candy.curve[0][1],xlXp:XL,bigXp:BIG,xlSell:12000,bigSell:24000},
    method:{dates:DATES,runsPerDate:100,shinyBonus:10,script:'scripts/update-content-teams.mjs'},
    tierLabels:old.tierLabels,milestones,universal,
    specSummary:summary('legendTeam','nonLegendTeam'),specSummaryNoLegMega:summary('legendTeamNoLegMega','nonLegendTeam'),
    specSummaryNoFarmedMega:summary('legendTeamNoFarmedMega','nonLegendTeamNoFarmedMega'),specSummaryNoExtraMega:summary('legendTeamNoExtraMega','nonLegendTeamNoFarmedMega'),
    types:old.types.map(({type,typeZh,color})=>({type,typeZh,color,enemy:{...enemies.get(type).enemy,poolSize:targets.candy.pools[type].length},...found.get(type).out})),
    candyShop:old.candyShop});
}

/* 월드보스 방어막: 세 번의 공격에 서로 다른 여섯 마리씩. 피해량은 공격과 특수공격 중 높은 쪽과 전투 시간으로 정해진다. */
async function world(){
  const old=await read('world-boss'),c=targets.world,TEAMS=old.mechanics.perDay;
  const STAGE={r0:[0,false],s0:[0,true],r1:[1,true],r2:[2,true],r5:[5,true]};
  const power=(id,t)=>{const {atk,spa}=rules.stats[id].base,[rank,shiny]=STAGE[t];return Math.floor((Math.floor(2*Math.max(atk,spa))+5)*(shiny&&!legend(id)?1+rules.shinyFoe:1)*rules.rank**rank)};
  const seconds=sum=>Math.min(c.max,Math.max(c.min,c.seconds*(sum/c.base)**c.exp));
  const region={kanto:1,johto:2,hoenn:3,sinnoh:4};
  const POOLS={legend:()=>true,nonLegend:id=>!legend(id),sinnohNonLegend:id=>!legend(id)&&!mega(id)&&!!region[grown.list.find(p=>p.id===id)?.region]};
  // 게임의 자동 편성처럼 메가진화는 공격 한 번에 하나만 넣는다. 같은 종의 다른 폼은 하루에 하나만 쓴다.
  const pools={};
  for(const [name,ok] of Object.entries(POOLS)){
    pools[name]={};
    for(const t of Object.keys(STAGE)){
      const pw=new Map(ids.filter(ok).map(id=>[id,power(id,t)])),order=[...pw.keys()].sort((a,b)=>pw.get(b)-pw.get(a)||a-b),used=new Set(),picked=[];let megas=0;
      for(const id of order){
        const kind=dex[id].num??id;
        if(picked.length===TEAMS*SIZE)break;
        if(used.has(kind)||mega(id)&&megas===TEAMS)continue;
        used.add(kind);if(mega(id))megas++;picked.push(id);
      }
      const teams=Array.from({length:TEAMS},(_,i)=>{const m=picked.filter(mega)[i];return m?[m]:[]});
      for(const id of picked.filter(id=>!mega(id)))teams.find(x=>x.length<SIZE).push(id);
      const sum=team=>team.reduce((s,id)=>s+pw.get(id),0),dmg=team=>sum(team)*seconds(sum(team)),fine=team=>team.filter(mega).length<=1&&!team.some((a,i)=>team.slice(i+1).some(b=>teamApart({id:a},{id:b})));
      // 전투 시간은 80초에서 멈추므로, 넘치는 전투력을 다른 파티로 옮길 수 있는지 하나씩 바꿔 본다.
      for(let moved=true;moved;){
        moved=false;
        for(let a=0;a<TEAMS;a++)for(let b=a+1;b<TEAMS;b++)for(let i=0;i<SIZE;i++)for(let j=0;j<SIZE;j++){
          const x=[...teams[a]],y=[...teams[b]];[x[i],y[j]]=[y[j],x[i]];
          if(fine(x)&&fine(y)&&(dmg(x)+dmg(y)>dmg(teams[a])+dmg(teams[b])+1e-6||!fine(teams[a])||!fine(teams[b]))){teams[a]=x;teams[b]=y;moved=true}
        }
      }
      const rows=teams.map(team=>team.sort((a,b)=>pw.get(b)-pw.get(a))).sort((a,b)=>sum(b)-sum(a)).map((team,i)=>{
        const durSec=seconds(sum(team)),of=k=>team.reduce((s,id)=>s+Math.round(pw.get(id)*c.dps*durSec*k),0);
        return {teamNo:i+1,ids:team,isLegendFlags:team.map(legend),powers:team.map(id=>pw.get(id)),offStats:team.map(best),sumPower:sum(team),durSec,expectedDmg:of(1),minDmg:of(1-c.spread),maxDmg:of(1+c.spread),boost15Dmg:of(1.5),boost20Dmg:of(2)};
      });
      const all=k=>rows.reduce((s,r)=>s+r[k],0);
      pools[name][t]={totalExpectedDmg:all('expectedDmg'),totalMinDmg:all('minDmg'),totalMaxDmg:all('maxDmg'),totalBoost15Dmg:all('boost15Dmg'),totalBoost20Dmg:all('boost20Dmg'),teams:rows};
      console.log(name,t,old.shield.pools[name][t].totalExpectedDmg,'→',all('expectedDmg'),rows.map(r=>r.ids.join()+'='+r.sumPower).join(' | '));
    }
  }
  const {mechanics,shield,capture}=old;
  await save('world-boss',{...stamp(),mechanics,shield:{tierLabels:shield.tierLabels,pools},capture:{boss:capture.boss}});
}

/* 포록 보스: 열 마리가 150초 동안 보스를 때린다. 평일에는 보스가 좋아하는 맛의 능력치가 오르므로 다섯 맛의 평균을 낸다. */
const BLOC=targets.bloc.size,WEEKDAY=['atk','def','spa','spd','spe'];
const FLAVOR={atk:'辣',spa:'涩'},HATE={atk:'spa',spa:'atk'};
const blocLegal=team=>!partyIssue('bloc',team.map(m=>({id:m.id,shiny:false})));
// R0은 맛과 이로치 없이, R5는 모두 이로치에 공격이나 특수공격 맛 최대로 본다.
const blocMember=(m,tier)=>tier==='r5'?{id:m.id,level:100,rank:5,shiny:true,shinyBonus:20,taste:m.taste,tastePct:20,penalty:HATE[m.taste],penaltyPct:20}:{id:m.id,level:100,rank:0,shiny:false,taste:'',tastePct:20,penalty:'spa',penaltyPct:20};
const blocInput=(boss,tier,team,flavor,runs)=>({mode:'bloc',target:boss,tier:0,night:false,flavor,team:team.map(m=>blocMember(m,tier)),runs,seed:SEED});
function blocBoss({boss,before}){
  const out={};
  for(const tier of ['r0','r5']){
    // 보스 한 단계를 넘기는 데 드는 피해가 12만쯤이라, 단계와 피해량을 같은 무게로 더한다.
    const part=(team,flavor,runs)=>{const b=simulateBatch(blocInput(boss,tier,team,flavor,runs));return depth(b.counts)+b.damage/runs/120000};
    const score=(team,runs)=>mean(WEEKDAY.map(f=>part(team,f,runs)))+part(team,'all',runs*2);
    const code=m=>m.id+m.taste,cache=new Map(),test=(team,runs=4)=>{const k=runs+team.map(code).sort().join();if(!cache.has(k))cache.set(k,score(team,runs));return cache.get(k)};
    const start=before[tier].map(id=>({id,taste:best(id)}));
    // 한 자리에 넣어 보고 도움이 되는 순서로 후보를 추린다. 공격과 특수공격 맛을 모두 시험한다.
    const forms=ids.flatMap(id=>tier==='r5'?[{id,taste:'atk'},{id,taste:'spa'}]:[{id,taste:best(id)}]),plain=start.findIndex(m=>!mega(m.id)),spot=start.findIndex(m=>mega(m.id));
    const rows=forms.map(m=>{
      const at=start.findIndex(x=>x.id===m.id),i=at>=0?at:mega(m.id)&&spot>=0?spot:plain,team=start.map((x,j)=>j===i?m:x);
      return {m,s:blocLegal(team)?score(team,2):-Infinity};
    }).filter(r=>r.s>-Infinity).sort((a,b)=>b.s-a.s);
    const pool=[...rows.filter(r=>!mega(r.m.id)).slice(0,34),...rows.filter(r=>mega(r.m.id)).slice(0,10)].map(r=>r.m);
    const fresh=[];for(const m of pool)if(fresh.length<BLOC&&!fresh.some(x=>x.id===m.id)&&blocLegal([...fresh,m]))fresh.push(m);
    const found=[start,fresh].filter(t=>t.length===BLOC).map(team=>{
      let now=test(team);
      for(let moved=true;moved;){
        moved=false;
        for(let i=0;i<BLOC;i++)for(const m of pool){
          const next=team.map((x,j)=>j===i?m:x);
          if(new Set(next.map(x=>x.id)).size<BLOC||!blocLegal(next))continue;
          const s=test(next);if(s>now+.02){team=next;now=s;moved=true}
        }
      }
      return team;
    });
    const {team}=[start,...found].map(team=>({team,s:score(team,50)})).sort((a,b)=>b.s-a.s)[0];
    const day=flavors=>{
      const all=flavors.map(f=>simulate(blocInput(boss,tier,team,f,1000))),avg=k=>mean(all.map(k));
      return {step:round(avg(r=>r.avgStage)),dmg:Math.round(avg(r=>r.avgDamage)),got:round(avg(r=>r.bloc.blocks)),rb:round(avg(r=>r.bloc.rainbow)),allKoRate:round(avg(r=>100*r.bloc.knockouts/r.n))};
    };
    out[tier]={ids:team.map(m=>m.id),...(tier==='r5'?{flavors:team.map(m=>FLAVOR[m.taste])}:{}),weekday:day(WEEKDAY),weekend:day(['all'])};
  }
  return out;
}
async function bloc(){
  const old=await read('bloc-boss'),found=new Map();
  await pooled(old.bosses.map(b=>({kind:'bloc',name:'bloc-'+b.bossId,boss:b.bossId,before:{r0:b.plans.r0.ids,r5:b.plans.r5.ids}})),({boss},result)=>{
    found.set(boss,result);const was=old.bosses.find(b=>b.bossId===boss).plans;
    console.log(boss,['r0','r5'].map(t=>t+' '+['weekday','weekend'].map(d=>was[t][d].step+'→'+result[t][d].step).join(' ')+' '+result[t].ids.join()).join(' | '));
  });
  await save('bloc-boss',{...stamp(),mechanics:old.mechanics,method:{runs:1000,shinyBonus:20,script:'scripts/update-content-teams.mjs'},tierLabels:old.tierLabels,bosses:old.bosses.map(b=>({...b,plans:found.get(b.bossId)}))});
}

if(!isMainThread)parentPort.on('message',job=>parentPort.postMessage({job,result:{type:()=>candyType(job.type,job.before),all:()=>candyAll(job),bloc:()=>blocBoss(job)}[job.kind]()}));
else{
  const run={candy,world,bloc}[process.argv[2]];
  if(!run)throw Error('candy, world, bloc 가운데 하나를 붙여 실행하세요');
  await run();
}
