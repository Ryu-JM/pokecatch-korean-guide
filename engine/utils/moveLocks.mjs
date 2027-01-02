// 잠그면 좋은 기술 찾기. 게임에서 잠근 기술(ban)은 싸울 때 고르지 않는다.
// 포켓몬은 늘 눈앞의 기대 피해가 가장 큰 기술을 고르고 가끔 상태 이상 기술을 쓰기 때문에, 몇 개를 잠그면 더 잘 싸울 때가 있다.
// 1) 실제로 쓰는 기술을 세고 2) 하나씩 잠가(또는 풀어) 싸워 보고 3) 도움이 안 된 잠금은 빼고 4) 찾을 때와 다른 난수로 확인한다.
import {simulate} from './winRate.mjs';
import {RAID_OWN} from './raidAllies.mjs';
import {climbing} from './winModes.mjs';
import {moveOptions} from './boxTeam/party.mjs';
import rules from '../data/win-rules.json' with {type:'json'};

const SEARCH_SEED=41000000,CHECK_SEED=1300000000,BATCH=100;
const mean=list=>list.reduce((a,b)=>a+b,0)/list.length;
const attack=key=>rules.moves[key].power>0;

// 무엇이 좋아져야 하는지는 지금 결과로 정한다. 거의 늘 이기면 턴, 거의 늘 지면 피해량, 그 사이면 승률을 본다.
// least는 알려 줄 만한 차이의 크기다.
const METRICS={
  depth:{value:r=>r.depth.mean,least:()=>.5},
  rate:{value:r=>r.rate,least:()=>.01},
  // 빨리 이기더라도 지는 일이 늘면 안 된다.
  turns:{value:r=>-r.avgTurns-200*(1-r.rate),least:base=>Math.abs(base)*.03},
  damage:{value:r=>r.avgDamage,least:base=>base*.02}
};
function metricOf(input,rate){
  const {mode}=input;
  // 종료 층을 정했으면 그 층까지 가는 비율이 승률이다.
  if(climbing.includes(mode)&&input.toFloor===undefined)return 'depth';
  // 포록 보스의 단계는 끝까지 가면 더 오르지 않아서 피해량으로 견준다.
  if(mode==='bloc')return 'damage';
  return rate>=.995?'turns':rate<=.02?'damage':'rate';
}

export function findLocks(input,onProgress=()=>{}){
  const {mode}=input;
  // 월드보스 방패 전투의 피해량은 기술과 상관없이 정해진다.
  if(mode==='worldboss')return {metric:null,members:[]};
  const slow=climbing.includes(mode),own=mode==='raid'?RAID_OWN:input.team.length;
  const options=input.team.slice(0,own).map(moveOptions);
  const start=options.map((keys,i)=>new Set((input.team[i].ban??[]).filter(k=>keys.includes(k))));
  // 다른 폼에서 잠근 기술은 여기서 바꿀 수 없으므로 그대로 둔다.
  const hidden=options.map((keys,i)=>(input.team[i].ban??[]).filter(k=>!keys.includes(k)));
  const sameBans=(a,b)=>a.every((set,i)=>set.size===b[i].size&&[...set].every(k=>b[i].has(k)));

  // 100번씩 묶어 싸운다. from은 몇 번째 묶음부터 쓸지다.
  const play=(bans,seed,from,count)=>{
    const team=input.team.map((m,i)=>i<own?{...m,ban:[...hidden[i],...bans[i]]}:m);
    return Array.from({length:count},(_,k)=>simulate({...input,team,seed:seed+(from+k)*BATCH,runs:BATCH,countMoves:true}));
  };
  const summary=list=>({rate:mean(list.map(r=>r.rate)),avgTurns:mean(list.map(r=>r.avgTurns)),avgDamage:mean(list.map(r=>r.avgDamage)),
    depth:list[0].depth?mean(list.map(r=>r.depth.mean)):undefined,stage:mode==='bloc'?mean(list.map(r=>r.bloc?.avgStage??r.avgStage)):undefined});
  const usageOf=list=>options.map((_,i)=>{
    const sum={};
    for(const r of list)for(const [key,n] of Object.entries(r.usage[i]))sum[key]=(sum[key]??0)+n;
    const all=Object.values(sum).reduce((a,b)=>a+b,0)||1;
    return Object.entries(sum).map(([key,n])=>({key,share:n/all})).sort((a,b)=>b.share-a.share);
  });

  // 한 번 싸우는 데 오래 걸리는 전투일수록 적게 싸워 본다.
  const [first,second,finalCount,rounds]=slow?[1,4,6,3]:['league','chapter'].includes(mode)?[2,10,40,8]:[5,20,60,8];
  const opening=play(start,SEARCH_SEED,0,second);
  const metric=metricOf(input,mean(opening.map(r=>r.rate))),{value,least}=METRICS[metric];
  const score=list=>mean(list.map(value));
  const spread=(a,b)=>{ // 두 결과 차이의 표준 오차
    const v=list=>{const m=score(list);return list.reduce((s,r)=>s+(value(r)-m)**2,0)/Math.max(1,list.length-1)/list.length;};
    return Math.sqrt(v(a)+v(b))||1e-9;
  };

  // 지금 쓰는 기술을 바탕으로 한 번에 바꿔 볼 잠금을 만든다.
  const trials=(bans,usage)=>{
    const out=[],seen=new Set();
    const add=(rows,weight)=>{
      const next=bans.map((set,i)=>rows[i]??set);
      if(next.some((set,i)=>!options[i].some(k=>attack(k)&&!set.has(k)))||sameBans(next,bans))return;
      const key=next.map(set=>[...set].sort().join()).join('/');
      if(!seen.has(key)){seen.add(key);out.push({bans:next,weight});}
    };
    const quiet={};
    options.forEach((keys,i)=>{
      const used=usage[i].filter(x=>x.share>=.01&&keys.includes(x.key)),hits=used.filter(x=>attack(x.key)),effects=used.filter(x=>!attack(x.key));
      for(const x of used)add({[i]:new Set([...bans[i],x.key])},x.share);
      // 가장 센 기술 하나만 잠그면 비슷한 기술로 바뀔 뿐일 때가 있어 둘을 함께도 잠가 본다.
      if(hits.length>1)add({[i]:new Set([...bans[i],hits[0].key,hits[1].key])},hits[0].share+hits[1].share);
      if(effects.length){
        // 상태 이상 기술은 나중에 배운 것부터 쓴다. 하나만 남기거나 모두 잠가 본다.
        const all=keys.filter(k=>!attack(k));
        quiet[i]=new Set([...bans[i],...all]);
        add({[i]:quiet[i]},mean(effects.map(x=>x.share))*effects.length);
        for(const keep of all)add({[i]:new Set([...quiet[i]].filter(k=>k!==keep))},effects[0].share);
      }
      for(const key of bans[i])add({[i]:new Set([...bans[i]].filter(k=>k!==key))},.5);
    });
    // 한 마리로는 티가 안 나는 차이도 파티 전체로는 드러난다.
    add(quiet,2);
    return out.sort((a,b)=>b.weight-a.weight).slice(0,slow?16:80);
  };

  let now=start,current=opening,done=0;
  const report=(round,part)=>onProgress({phase:'search',share:.8*(round+part)/rounds,done});
  for(let round=0;round<rounds;round++){
    const seed=SEARCH_SEED+(round+1)*100000;
    if(round)current=play(now,seed,0,second);
    const list=trials(now,usageOf(current));
    const tried=list.map((t,i)=>{
      const games=play(t.bans,seed,0,first);done++;
      report(round,.7*(i+1)/list.length);
      return {...t,games};
    }).sort((a,b)=>score(b.games)-score(a.games)).slice(0,6);
    let best=null;
    tried.forEach((t,i)=>{
      const games=[...t.games,...play(t.bans,seed,first,second-first)];
      report(round,.7+.3*(i+1)/tried.length);
      if(score(games)-score(current)>1.5*spread(games,current)&&!(best&&score(best.games)>=score(games)))best={bans:t.bans,games};
    });
    if(!best)break;
    now=best.bans;
  }

  // 바꾼 것마다 되돌려 보고, 되돌려도 나빠지지 않으면 뺀다.
  const changes=(from,to)=>from.flatMap((set,i)=>[...new Set([...set,...to[i]])].filter(k=>set.has(k)!==to[i].has(k)).map(key=>({i,key})));
  if(!sameBans(start,now)){
    const seed=SEARCH_SEED+90000000,list=changes(start,now);
    let games=play(now,seed,0,second);
    list.forEach(({i,key},n)=>{
      const back=now.map((set,j)=>j!==i?set:start[i].has(key)?new Set([...set,key]):new Set([...set].filter(k=>k!==key)));
      if(!options[i].some(k=>attack(k)&&!back[i].has(k)))return;
      const other=play(back,seed,0,second);
      if(score(other)>=score(games)){now=back;games=other;}
      onProgress({phase:'trim',share:.8+.1*(n+1)/list.length,done});
    });
  }

  onProgress({phase:'check',share:.9,done});
  const before=play(start,CHECK_SEED,0,finalCount);
  let after=before;
  if(!sameBans(start,now)){
    after=play(now,CHECK_SEED,0,finalCount);
    const gain=score(after)-score(before);
    if(gain<least(score(before))||gain<2.5*spread(after,before)){now=start;after=before;}
  }
  const used=usageOf(before),settled=usageOf(after);
  return {metric,runs:finalCount*BATCH,before:summary(before),after:summary(after),
    members:options.map((_,i)=>({id:input.team[i].id,shiny:!!input.team[i].shiny,
      lock:[...now[i]].filter(k=>!start[i].has(k)).map(key=>({key,share:used[i].find(x=>x.key===key)?.share??0})).sort((a,b)=>b.share-a.share),
      unlock:[...start[i]].filter(k=>!now[i].has(k)),use:settled[i].filter(x=>x.share>=.05).slice(0,4)}))};
}
