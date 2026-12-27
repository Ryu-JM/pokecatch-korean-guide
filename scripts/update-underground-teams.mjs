// 지하통로 가이드의 추천 자료를 사이트의 전투 엔진과 게임 규칙으로 다시 계산한다.
// 실행: node scripts/update-underground-teams.mjs teams   동굴별 추천 포켓몬과 파티, 장기 원정 계획
//       node scripts/update-underground-teams.mjs daily   일일 원정 10팀, 교체 후보, 전설이 부족할 때의 대체 파티
// daily는 정해 둔 팀과 순서를 그대로 두고 수치만 다시 잰다. 끝난 계산은 임시 폴더에 남겨, 멈춰도 이어서 한다.
import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import {availableParallelism,tmpdir} from 'node:os';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {simulate,simulateBatch} from '../engine/utils/winRate.mjs';
import {lootModel} from '../engine/utils/undergroundBoxLoot.mjs';
import {partyIssue,beingOf} from '../engine/utils/boxTeam/party.mjs';
import box from '../engine/data/box-rules.json' with {type:'json'};
import dex from '../engine/data/pokemon-index.json' with {type:'json'};
import grown from '../data/pokedex.json' with {type:'json'};
import rules from '../engine/data/win-rules.json' with {type:'json'};
import targets from '../engine/data/win-targets.json' with {type:'json'};

const SEED=20261227,SIZE=targets.underground.size,STARTS=targets.underground.starts,DEEP=150;
const legend=id=>!!(dex[id].legendary||dex[id].mythical),mega=id=>beingOf({id})==='mega';
const ids=Object.keys(dex).map(Number).filter(id=>rules.stats[id]&&(box.forms[id]??box.singles[id]??id)!==493&&id<90000);
const mean=list=>list.reduce((a,b)=>a+b,0)/list.length,round=(x,n=1)=>+x.toFixed(n);
const best=id=>{const {atk,spa}=rules.stats[id].base;return atk>=spa?'atk':'spa'},other=s=>s==='atk'?'spa':'atk';
const FLAVOR={atk:'辣',spa:'涩'},TASTE={辣:'atk',涩:'spa',酸:'def',甜:'spe',苦:'spd'};
// R0은 맛과 이로치 없이, R5는 모두 이로치(도감 보너스 +20%)에 공격이나 특수공격 맛 최대로 본다.
const member=(m,rank)=>rank?{id:m.id,level:100,rank,shiny:true,shinyBonus:20,taste:m.taste,tastePct:20,penalty:other(m.taste),penaltyPct:20}:{id:m.id,level:100,rank:0,shiny:false,taste:'',tastePct:20,penalty:'spa',penaltyPct:20};

// 원정 시간. 걷는 시간은 게임의 층별 대기 시간이고, 전투 시간은 v0.6.247에서 잰 67개 파티의 시간에 맞췄다(오차 평균 4.5분).
const WALK={1:45,25:40,50:35,75:30,100:25,150:10};
const value=lootModel();
function report(theme,from,team,runs,seed=SEED,memo){
  const counts={};let turns=0,n=0;
  for(;n<runs;n+=100){
    const size=Math.min(100,runs-n),b=simulateBatch({mode:'underground',target:theme,fromFloor:from,tier:0,night:false,team,runs:size,seed:seed+n},undefined,memo);
    turns+=b.turns;for(const [f,k] of Object.entries(b.counts))counts[f]=(counts[f]??0)+k;
  }
  const rows=Object.entries(counts).map(([f,k])=>[+f,k]).sort((a,b)=>a[0]-b[0]),avg=rows.reduce((s,[f,k])=>s+f*k,0)/runs;
  const {shards,geodeEq,eq}=value(from,{counts,n:runs});
  const minutes=4.5+(avg-from+1)*(WALK[from]+2.33)/60+.095*turns/runs;
  return {avg,eq,shards,geodeEq,minutes,turns:turns/runs,rows,max:rows.at(-1)[0],
    se:Math.sqrt(rows.reduce((s,[f,k])=>s+(f-avg)**2*k,0)/runs/runs)};
}

/* 동굴별 추천 */
const FARMED=/defeat eligible wild|defeat the normal boss|Supreme Geodes|battle at Ch\.|Lumiose Game/;
const places=new Map(grown.list.map(p=>[p.id,(p.habitats||[])[0]?.split('\n')[0]??''])),farmed=id=>mega(id)&&FARMED.test(places.get(id)??'');
const GROUPS={
  NonLegendNoFarmMega:id=>!legend(id)&&!farmed(id),
  NonLegend:id=>!legend(id),
  NoLegOrFarmMega:id=>!(mega(id)&&legend(id))&&!farmed(id),
  NoFarmRegMega:id=>!farmed(id),
  NoLegMega:id=>!(mega(id)&&legend(id)),
  WithLegend:()=>true
};
const legal=team=>new Set(team.map(m=>m.id)).size===team.length&&!partyIssue('underground',team.map(m=>({id:m.id,shiny:false})));
const key=team=>team.map(m=>m.id+m.taste).join();
const rough=id=>{const s=rules.stats[id].base;return Math.max(s.atk,s.spa)*1.8+s.hp+(s.def+s.spd)/2+s.spe/2};
const byStats=[...ids].sort((a,b)=>rough(b)-rough(a));
const entrants=[...byStats.filter(id=>!legend(id)&&!mega(id)).slice(0,170),...byStats.filter(id=>legend(id)&&!mega(id)),...byStats.filter(mega)];
const MEMO_LIMIT=150000;

function cave({theme,rank,before}){
  const from=rank?DEEP:1,memo=new Map(),cache=new Map();let calls=0;
  const run=(team,runs)=>{
    if(++calls%50===0&&[...memo.values()].reduce((n,x)=>n+x.size,0)>MEMO_LIMIT)memo.clear();
    const k=runs+key(team);if(!cache.has(k))cache.set(k,report(theme,from,team.map(m=>member(m,rank)),runs,SEED,memo).avg);return cache.get(k);
  };
  // 혼자 싸운 층수로 후보를 추린다.
  const solo=new Map(entrants.map(id=>[id,simulate({mode:'underground',target:theme,fromFloor:1,tier:0,night:false,team:[member({id,taste:best(id)},rank)],runs:100,seed:SEED}).depth.mean]));
  const order=[...solo].sort((a,b)=>b[1]-a[1]||a[0]-b[0]).map(x=>x[0]),out={};
  for(const [name,ok] of Object.entries(GROUPS)){
    const list=order.filter(ok),pool=[...new Set([...list.filter(id=>!mega(id)).slice(0,30),...list.filter(mega).slice(0,12),...(before[name]??[]).flat()])].map(id=>({id,taste:best(id)}));
    const fill=[];for(const m of pool)if(fill.length<SIZE&&legal([...fill,m]))fill.push(m);
    // 조건이 더 좁은 구성에서 찾은 파티도 출발점으로 쓴다.
    const starts=[fill,...(before[name]??[]).map(t=>t.map(id=>({id,taste:best(id)}))),...Object.values(out).flatMap(t=>t.slice(0,1))].filter(t=>legal(t)&&t.every(m=>ok(m.id)));
    const seen=new Map(),test=(team,bar=-Infinity)=>{
      // 조금만 싸워 보고 뚜렷이 약하면 거기서 그만둔다.
      const quick=run(team,10);if(quick<bar-(rank?16:8))return quick;
      const s=run(team,40);seen.set(key(team),{team,s});return s;
    };
    for(let team of starts){
      let now=test(team);
      for(let moved=true;moved;){
        moved=false;
        const tries=[];
        for(let i=0;i<SIZE;i++)for(const m of pool)tries.push(team.map((x,j)=>j===i?m:x));
        for(let i=0;i<SIZE;i++)for(let j=i+1;j<SIZE;j++){const t=[...team];[t[i],t[j]]=[t[j],t[i]];tries.push(t)}
        if(rank)for(let i=0;i<SIZE;i++)tries.push(team.map((x,j)=>j===i?{...x,taste:other(x.taste)}:x));
        let top=null;
        for(const t of tries){if(!legal(t)||key(t)===key(team))continue;const s=test(t,now);if(s>(top?.s??now+1))top={t,s}}
        if(top&&run(top.t,200)>run(team,200)+.5){team=top.t;now=top.s;moved=true}
      }
    }
    // 앞선 파티들을 충분히 싸워 보고, 순서만 다른 파티는 하나로 친다.
    const same=t=>t.map(m=>m.id).sort((a,b)=>a-b).join(),got=new Set(),ranked=[...seen.values()].sort((a,b)=>b.s-a.s).slice(0,60).map(x=>({team:x.team,s:run(x.team,200)})).sort((a,b)=>b.s-a.s).slice(0,12)
      .map(x=>({team:x.team,s:run(x.team,1000)})).sort((a,b)=>b.s-a.s).filter(x=>!got.has(same(x.team))&&got.add(same(x.team)));
    out[name]=ranked.map(x=>x.team);
    if(name==='NonLegend'){
      // 같은 날 두 번째로 보낼 수 있도록, 앞 파티와 한 마리도 겹치지 않는 파티도 찾는다.
      const spare=[];
      for(let used=new Set(out[name][0].map(m=>m.id)),i=0;i<3;i++){
        const free=pool.filter(m=>!used.has(m.id));let team=[];
        for(const m of free)if(team.length<SIZE&&legal([...team,m]))team.push(m);
        let now=run(team,40);
        for(let moved=true;moved;){moved=false;for(let k=0;k<SIZE;k++)for(const m of free){const t=team.map((x,j)=>j===k?m:x);if(!legal(t)||run(t,10)<now-16)continue;const s=run(t,40);if(s>now+1){team=t;now=s;moved=true}}}
        spare.push(team);team.forEach(m=>used.add(m.id));
      }
      out.spare=spare;
    }
  }
  return {solo:[...solo],teams:out};
}

function measure({theme,rank,team}){
  const starts=rank?STARTS:STARTS.filter(f=>f<=75),byFromFloor=starts.map(from=>{
    const r=report(theme,from,team.map(m=>member(m,rank)),1000);
    return {fromFloor:from,avgFloor:Math.round(r.avg),avgFloorExact:round(r.avg),seFloor:round(r.se),runs:1000,maxFloor:r.max,durationMin:Math.round(r.minutes),shardEq:Math.round(r.eq),shardEqPerHour:Math.round(r.eq/r.minutes*60),directShards:round(r.shards),geodeShards:Math.round(r.geodeEq)};
  });
  const top=byFromFloor.reduce((a,b)=>b.avgFloorExact>a.avgFloorExact?b:a),main=byFromFloor.find(x=>x.fromFloor===(rank?DEEP:1));
  return {...main,bestFromFloor:top.fromFloor,byFromFloor};
}
const card=(team,i,rank,r)=>({tierNo:i+1,ids:team.map(m=>m.id),flavors:team.map(m=>FLAVOR[m.taste]),hateFlavors:team.map(m=>FLAVOR[other(m.taste)]),isLegends:team.map(m=>legend(m.id)),isMegas:team.map(m=>mega(m.id)),
  legendCount:team.filter(m=>legend(m.id)).length,megaCount:team.filter(m=>mega(m.id)).length,...(rank?{avgFloor:r.avgFloor,avgFloorExact:r.avgFloorExact,seFloor:r.seFloor,sampleRuns:r.runs,maxFloor:r.maxFloor,shardEq:r.shardEq,durationMin:r.durationMin,r5:r}:{r0:r})});

const CACHE=new URL('file://'+tmpdir()+'/pokecatch-underground-'+targets.build+'/');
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

// 하루 열 번 보낼 겹치지 않는 열 팀. 일일 원정의 열 팀에서 쓸 수 없는 포켓몬을 바꾸고, 한 마리씩 바꾸거나 팀끼리 맞바꿔 수익을 올린다.
function plan({variant,starts,order}){
  return starts.map(start=>improve(variant,start,order)).sort((a,b)=>earned(b)-earned(a))[0];
}
const earned=rows=>rows.reduce((s,r)=>s+r.eq,0);
function improve(variant,start,order){
  const ok=GROUPS[variant],memo=new Map(),cache=new Map();let calls=0;
  const run=(theme,team,runs)=>{
    if(++calls%50===0&&[...memo.values()].reduce((n,x)=>n+x.size,0)>MEMO_LIMIT/2)memo.clear();
    const k=theme+runs+key(team);if(!cache.has(k))cache.set(k,report(theme,DEEP,team.map(m=>member(m,5)),runs,SEED,memo).eq);return cache.get(k);
  };
  const form=id=>({id,taste:best(id)}),rows=start.map(t=>({theme:t.theme,team:t.ids.filter(ok).map(form)})),used=()=>new Set(rows.flatMap(r=>r.team.map(m=>m.id)));
  const free=theme=>{const u=used(),list=order[theme].filter(id=>ok(id)&&!u.has(id));return [...list.filter(id=>!mega(id)).slice(0,22),...list.filter(mega).slice(0,8)].map(form)};
  for(const r of rows)while(r.team.length<SIZE)r.team.push(free(r.theme).find(m=>legal([...r.team,m])));
  for(let moved=true,round=0;moved&&round<6;round++){
    moved=false;
    for(const r of rows)for(let i=0;i<SIZE;i++){
      const now=run(r.theme,r.team,30);let top=null;
      for(const m of free(r.theme)){
        const t=r.team.map((x,j)=>j===i?m:x);if(!legal(t)||run(r.theme,t,8)<now-900)continue;
        const s=run(r.theme,t,30);if(s>(top?.s??now+40))top={t,s};
      }
      if(top&&run(r.theme,top.t,200)>run(r.theme,r.team,200)+20){r.team=top.t;moved=true}
    }
    for(const [n,a] of rows.entries())for(const b of rows.slice(n+1))for(let i=0;i<SIZE;i++)for(let j=0;j<SIZE;j++){
      const x=a.team.map((m,k)=>k===i?b.team[j]:m),y=b.team.map((m,k)=>k===j?a.team[i]:m);if(!legal(x)||!legal(y))continue;
      const gain=runs=>run(a.theme,x,runs)+run(b.theme,y,runs)-run(a.theme,a.team,runs)-run(b.theme,b.team,runs);
      if(gain(8)>-300&&gain(30)>60&&gain(200)>30){a.team=x;b.team=y;moved=true}
    }
  }
  return rows.map(({theme,team})=>{const r=report(theme,DEEP,team.map(m=>member(m,5)),1000);return {theme,ids:team.map(m=>m.id),eq:Math.round(r.eq),min:Math.round(r.minutes),floor:Math.round(r.avg)}});
}
function schedule(picked){
  const slots=Array.from({length:4},(_,i)=>({slotNo:i+1,totalMin:0,totalShardEq:0,trips:[]}));
  // 오래 걸리는 팀부터 가장 빨리 비는 자리에 넣는다. 같은 자리에서 같은 동굴을 되풀이하지 않는다.
  for(const r of [...picked].sort((a,b)=>b.min-a.min)){
    const byTime=[...slots].sort((a,b)=>a.totalMin-b.totalMin),s=byTime.find(s=>s.trips.length<3&&!s.trips.some(t=>t.themeKey===r.theme))??byTime[0];
    s.totalMin+=r.min;s.totalShardEq+=r.eq;s.trips.push({themeKey:r.theme,ids:r.ids,fromFloor:DEEP,avgFloor:r.floor,shardEq:r.eq,durationMin:r.min});
  }
  const all=k=>picked.reduce((s,r)=>s+r[k],0);
  return {feasible:true,tripCount:picked.length,totalShardEq:all('eq'),totalDurationMin:all('min'),maxSingleMin:Math.max(...picked.map(r=>r.min)),maxSlotMin:Math.max(...slots.map(s=>s.totalMin)),slots};
}

async function teams(){
  const old=await read('underground-full'),found={};
  const was=(t,rank,name)=>(t[(rank?'maxPush':'push')+name+'Teams']??[]).map(x=>x.ids).filter(x=>x.every(GROUPS[name]));
  await pooled(targets.underground.themes.flatMap(({key:theme})=>[0,5].map(rank=>{const t=old.themes.find(x=>x.key===theme);return {kind:'cave',name:'cave-'+theme+'-r'+rank,theme,rank,before:Object.fromEntries(Object.keys(GROUPS).map(n=>[n,was(t,rank,n)]))}})),({theme,rank},result)=>{found[theme+rank]=result;console.log('동굴',theme,'R'+rank,Object.entries(result.teams).map(([k,v])=>k+' '+v[0].map(m=>m.id).join()).join(' | '))});
  // 화면에 쓰는 파티와, 장기 계획에 쓸 후보 파티를 1,000번씩 싸워 본다.
  const jobs=new Map(),add=(theme,rank,team)=>{const name=['team',theme,rank,key(team)].join('-');jobs.set(name,{kind:'measure',name,theme,rank,team});return name};
  const shown={};
  for(const {key:theme} of targets.underground.themes)for(const rank of [0,5]){
    const {teams:got}=found[theme+rank];
    for(const name of Object.keys(GROUPS))shown[theme+rank+name]=got[name].map(t=>add(theme,rank,t));
    shown[theme+rank+'spare']=got.spare.map(t=>add(theme,rank,t));
  }
  const done=new Map();await pooled([...jobs.values()],(job,result)=>{done.set(job.name,result);if(done.size%100===0)console.log('측정',done.size+'/'+jobs.size)});
  const sorted=(list,rank)=>[...new Set(list)].map(n=>({team:jobs.get(n).team,r:done.get(n)})).sort((a,b)=>b.r.avgFloorExact-a.r.avgFloorExact);
  // 조건이 더 좁은 구성에서 찾은 파티가 더 깊이 갔으면 넓은 구성에도 그 파티를 쓴다.
  const lists=(theme,rank,name)=>Object.keys(GROUPS).flatMap(k=>shown[theme+rank+k]).filter(n=>jobs.get(n).team.every(m=>GROUPS[name](m.id)));
  const themes=targets.underground.themes.map(({key:theme,types})=>{
    const t=old.themes.find(x=>x.key===theme),row={key:theme,types,zh:t.zh,shortZh:t.shortZh};
    const solo=[0,5].map(r=>new Map(found[theme+r].solo)),pool=(ok,n)=>[...solo[1]].filter(([id])=>ok(id)).sort((a,b)=>b[1]-a[1]||a[0]-b[0]).slice(0,n)
      .map(([id,d])=>({id,types:rules.stats[id].types,flavorZh:FLAVOR[best(id)],hateZh:FLAVOR[other(best(id))],isLegend:legend(id),isMega:mega(id),soloR0:Math.round(solo[0].get(id)),soloR5:Math.round(d)}));
    Object.assign(row,{legPool:pool(legend,12),legPoolNoLegMega:pool(id=>legend(id)&&!mega(id),12),nonLegPool:pool(id=>!legend(id),24)});
    for(const name of Object.keys(GROUPS)){
      row['push'+name+'Teams']=sorted(lists(theme,0,name)).slice(0,2).map((x,i)=>card(x.team,i,0,x.r));
      row['maxPush'+name+'Teams']=sorted(lists(theme,5,name)).slice(0,3).map((x,i)=>card(x.team,i,5,x.r));
    }
    // 성장 시뮬레이션이 랭크마다 골라 쓰는 비전설 후보. 새로 찾은 파티와 예전 파티를 함께 남긴다.
    const seen=new Set(),was=[...Object.keys(GROUPS).flatMap(k=>[...(t['push'+k+'Teams']??[]),...(t['maxPush'+k+'Teams']??[])]),...(t.nonLegendTeams??[])].map(x=>x.ids);
    row.nonLegendTeams=[...[0,5].flatMap(r=>shown[theme+r+'spare']).map(n=>jobs.get(n).team.map(m=>m.id)),...was]
      .filter(x=>!x.some(legend)&&!seen.has(x.join())&&seen.add(x.join())).slice(0,40).map(x=>({ids:x,isLegends:x.map(legend),isMegas:x.map(mega),legendCount:0}));
    return row;
  });
  const base=await read('underground-daily-batches-0.6.232'),start=base.profiles.allRobust.teams.map(t=>({theme:t.key,ids:t.ids})),pushSchedules={},label=name=>name[0].toLowerCase()+name.slice(1);
  const before=name=>old.pushSchedules[label(name)].slots.flatMap(s=>s.trips).map(t=>({theme:t.themeKey,ids:t.ids}));
  const order=Object.fromEntries(targets.underground.themes.map(({key:theme})=>[theme,[...found[theme+5].solo].sort((a,b)=>b[1]-a[1]||a[0]-b[0]).map(x=>x[0])])),plans=new Map();
  await pooled(Object.keys(GROUPS).map(variant=>({kind:'plan',name:'plan-'+variant,variant,starts:[start,before(variant)],order})),({variant},rows)=>plans.set(variant,rows));
  // 조건이 더 좁은 계획이 더 벌면 넓은 계획에도 그 열 팀을 쓴다.
  for(const name of Object.keys(GROUPS)){
    const rows=[...plans.values()].filter(rows=>rows.every(r=>r.ids.every(GROUPS[name]))).sort((a,b)=>earned(b)-earned(a))[0],was=old.pushSchedules[label(name)];
    pushSchedules[label(name)]=schedule(rows);console.log('계획',name,was.totalShardEq,'→',earned(rows),rows.map(r=>r.theme+' '+r.ids.join()).join(' | '));
  }
  for(const t of themes)for(const n of ['NonLegend','WithLegend']){const o=old.themes.find(x=>x.key===t.key);console.log(t.key,n,'R0',o['push'+n+'Teams'][0]?.r0.avgFloor,'→',t['push'+n+'Teams'][0].r0.avgFloor,'R5',o['maxPush'+n+'Teams'][0]?.avgFloor,'→',t['maxPush'+n+'Teams'][0].avgFloor,t['maxPush'+n+'Teams'][0].ids.join())}
  await save('underground-full',{generatedAt:new Date().toISOString(),gameVersion:targets.version,build:targets.build,method:{runs:1000,shinyBonus:20,script:'scripts/update-underground-teams.mjs'},stamina:old.stamina,pushSchedules,themes});
}

/* 일일 원정: 열 팀과 출발 순서는 정해 둔 그대로 두고, 층수와 수익, 시간을 다시 잰다. */
const CHECK=100;
function trio({theme,list,members,runs}){
  return list.map(codes=>{
    const team=codes.map(code=>{const {flavor,hate}=members[code],shiny=code>0;return {id:Math.abs(code),level:100,rank:5,shiny,shinyBonus:shiny?20:0,taste:TASTE[flavor],tastePct:20,penalty:TASTE[hate],penaltyPct:20}});
    const {avg,eq,minutes,turns,rows}=report(theme,DEEP,team,runs);
    // 층마다 걸린 시간은 그 파티의 평균 전투 시간에서 어림한다.
    const time=f=>4.5+(f-DEEP+1)*((WALK[DEEP]+2.33)/60+.095*turns/Math.max(1,avg-DEEP+1));
    return {floor:round(avg,2),eq:round(eq,2),min:round(minutes,2),...(runs>CHECK?{times:rows.map(([f,k])=>[round(time(f),2),k])}:{})};
  });
}
// 함께 보낸 팀 가운데 가장 늦은 팀을 기다린다. 수령 5분과 출발 1분을 더한다.
function wallMinutes(waves,times){
  let seed=SEED;const next=()=>(seed=seed*48271%2147483647)/2147483647;
  const draw=rows=>{let left=next()*rows.reduce((s,[,k])=>s+k,0);for(const [t,k] of rows)if((left-=k)<0)return t;return rows.at(-1)[0]};
  const all=Array.from({length:2000},()=>waves.reduce((s,wave)=>s+6+Math.max(...wave.map(id=>draw(times[id]))),0));
  return {holdoutWallMin:round(mean(all),2),observedMaxWallMin:round(Math.max(...all),2)};
}
async function daily(){
  const [base,review,alt,options,reserves]=await Promise.all(['underground-daily-batches-0.6.232','underground-review','underground-daily-alternatives','underground-party-options','underground-reserves'].map(read));
  // 시간 절약 계획에만 나오는 포켓몬도 맛 취향을 적어 둔다.
  const members={...options.members};
  for(const p of Object.values(base.profiles))for(const t of p.teams)t.ids.forEach((id,i)=>{members[id]??={unit:t.bodyIds[i],pool:'1A',flavor:FLAVOR[best(id)],hate:FLAVOR[other(best(id))],mega:mega(id),legend:legend(id),single:0}});
  const need=new Map(),got=new Map(),name=(theme,runs,codes)=>[theme,runs,codes].join('/');
  const add=(theme,runs,codes)=>need.set(name(theme,runs,codes),{theme,runs,codes});
  const swap=(ids,pos,code)=>ids.map((x,i)=>i===pos?code:x);
  for(const p of Object.values(base.profiles))for(const t of p.teams)add(t.key,1000,t.ids);
  for(const [id,t] of Object.entries(alt.teams)){
    add(t.cave,CHECK,t.ids);for(const c of t.choices)add(t.cave,CHECK,swap(t.ids,c.pos,c.code));
    for(const k of Object.keys(options.extra[id]??{}))add(t.cave,CHECK,k.split(',').map(Number));
  }
  for(const t of reserves.teams)add(t.cave,1000,t.ids);
  for(const s of reserves.slots)for(const c of s.choices)add(reserves.teams[s.team].cave,1000,swap(reserves.teams[s.team].ids,s.position,c.id));
  for(const p of reserves.plans)p.ids.forEach((codes,i)=>add(reserves.teams[i].cave,1000,codes));
  const groups=new Map();for(const x of need.values()){const k=x.theme+'-'+x.runs;groups.set(k,[...(groups.get(k)??[]),x.codes])}
  const jobs=[];
  for(const [k,list] of groups){const [theme,runs]=k.split('-'),step=+runs>CHECK?10:100;for(let i=0;i<list.length;i+=step){const part=list.slice(i,i+step);jobs.push({kind:'trio',name:'trio-'+k+'-'+i,theme,runs:+runs,list:part,members:Object.fromEntries(part.flat().map(c=>[c,members[c]]))})}}
  await pooled(jobs,(job,rows)=>{job.list.forEach((codes,i)=>got.set(name(job.theme,job.runs,codes),rows[i]));console.log('측정',got.size+'/'+need.size)});
  const at=(theme,runs,codes)=>got.get(name(theme,runs,codes)),metric=r=>({floor:r.floor,min:r.min,eq:r.eq});
  const version={gameVersion:targets.version,build:targets.build},sum=(list,f)=>round(list.reduce((s,x)=>s+f(x),0),2);
  const profiles=Object.fromEntries(Object.entries(base.profiles).map(([key,p])=>{
    const rows=Object.fromEntries(p.teams.map(t=>[t.id,at(t.key,1000,t.ids)])),times=Object.fromEntries(Object.entries(rows).map(([id,r])=>[id,r.times]));
    const routes=p.routes.map(r=>({missing:r.missing,...wallMinutes(r.waves,times)})),was=review.profiles[key].holdout;
    const holdout={meanEq:sum(Object.values(rows),r=>r.eq),runs:1000,meanWallMin:round(mean(routes.map(r=>r.holdoutWallMin)),2),maxWallMin:Math.max(...routes.map(r=>r.observedMaxWallMin))};
    console.log(key,'하루',was.meanEq,'→',holdout.meanEq,'시간',was.meanWallMin,'→',holdout.meanWallMin);
    return [key,{teams:Object.fromEntries(p.teams.map(t=>{const r=rows[t.id];return [t.id,{ids:t.ids,key:t.key,meanFloor:round(r.floor),meanEq:r.eq,meanMin:r.min,maxMin:Math.max(...r.times.map(x=>x[0])),runs:1000}]})),routes,holdout}];
  }));
  await save('underground-review',{...version,sourceBuild:review.sourceBuild,rosterHash:review.rosterHash,method:{runs:1000,script:'scripts/update-underground-teams.mjs'},profiles});
  await save('underground-daily-alternatives',{...version,rosterHash:alt.rosterHash,runs:CHECK,members:alt.members,teams:Object.fromEntries(Object.entries(alt.teams).map(([id,t])=>[id,{cave:t.cave,ids:t.ids,...metric(at(t.cave,CHECK,t.ids)),choices:t.choices.map(c=>({pos:c.pos,code:c.code,...metric(at(t.cave,CHECK,swap(t.ids,c.pos,c.code)))}))}]))});
  await save('underground-party-options',{...options,...version,runs:CHECK,members,extra:Object.fromEntries(Object.entries(options.extra).map(([id,rows])=>[id,Object.fromEntries(Object.keys(rows).map(k=>[k,metric(at(alt.teams[id].cave,CHECK,k.split(',').map(Number)))]))]))});
  const eq=(i,codes)=>at(reserves.teams[i].cave,1000,codes).eq,total=sum(reserves.teams.map((t,i)=>eq(i,t.ids)),x=>x);
  await save('underground-reserves',{...version,rosterHash:reserves.rosterHash,runs:1000,counts:reserves.counts,pools:reserves.pools,
    teams:reserves.teams.map((t,i)=>({...t,eq:eq(i,t.ids)})),
    slots:reserves.slots.map(s=>({...s,choices:s.choices.map(c=>{const e=eq(s.team,swap(reserves.teams[s.team].ids,s.position,c.id));return {id:c.id,eq:e,delta:round(e-eq(s.team,reserves.teams[s.team].ids),2)}}).sort((a,b)=>b.eq-a.eq)})),
    plans:reserves.plans.map(p=>{const e=sum(p.ids.map((codes,i)=>eq(i,codes)),x=>x);console.log('대체',p.tag,p.eq,'→',e);return {tag:p.tag,ids:p.ids,normal:p.normal,shiny:p.shiny,eq:e,delta:round(e-total,2)}}),eq:total});
}

if(!isMainThread)parentPort.on('message',job=>parentPort.postMessage({job,result:{cave,measure,plan,trio}[job.kind](job)}));
else{
  const run={teams,daily}[process.argv[2]];
  if(!run)throw Error('teams 또는 daily를 붙여 실행하세요');
  await run();
}
