import {randomStream} from './winFloors.mjs';
import {available} from './winModes.mjs';
import {orderedTeam,validateDay} from './boxTeam/request.mjs';
import {bestRoster} from './undergroundBoxRosters.mjs';

export const themes=available.underground.map(x=>x.id);
const sum=(xs,f)=>xs.reduce((s,x)=>s+f(x),0);

export function checkDay(scope,trips){
  if(trips.length>scope.target.maxTrips)return 'TRIP_COUNT';
  // B1 refuses partial days at the count guard. Keep the real target and
  // validate all other constraints here until the shared contract accepts them.
  const used=new Set(),busy=new Map(),waves=new Set();
  let lastWave=-1,lastStart=0;
  // Teams already sent may have started from another floor than the one being planned.
  const target={...scope.target,starts:[...scope.target.starts,...trips.filter(t=>t.protected).map(t=>t.fromFloor)]};
  for(const t of trips){
    const r=orderedTeam({...scope,target},t);
    if(r.status!=='ready')return r.reason;
    if(!Number.isInteger(t.wave)||t.wave<0||!Number.isInteger(t.slot)||t.slot<0||
      t.slot>=scope.target.slots||waves.has(t.wave+':'+t.slot))return 'INVALID_SLOT';
    if(![t.start,t.end,t.claim].every(Number.isFinite)||t.start<(busy.get(t.slot)??0)||
      t.end<t.start||t.claim<t.end)return 'SLOT_TIME';
    if(t.start<lastStart||t.wave<lastWave||(t.wave===lastWave&&t.start!==lastStart))return 'WAVE_TIME';
    lastStart=t.start;lastWave=t.wave;
    busy.set(t.slot,t.claim);waves.add(t.wave+':'+t.slot);
    for(const k of t.order){
      if(used.has(k))return 'REUSED_TODAY';
      used.add(k);
    }
  }
  if(trips.length===scope.target.maxTrips){
    const checked=validateDay({...scope,target},trips);
    if(checked.status!=='ready')return checked.reason;
  }
  return null;
}

// Resume from teams already sent and collected today, on the same Box. A caller that
// does not know the exact teams gives the members already used and the number of trips.
export function initialState(scope,visible,resume){
  const trips=Array.isArray(resume?.trips??[])?(resume?.trips??[]).map(t=>({...t,protected:true})):null,now=resume?.now??0,gone=resume?.used??[],spent=resume?.sent??0;
  if(resume&&(resume.revision!==scope.stock.revision||!trips||
    !Number.isFinite(now)||now<0||trips.some(t=>!(t.claim<=now)||!Number.isFinite(t.eq))||
    !Array.isArray(gone)||gone.some(k=>!scope.stock.byKey.has(k))||
    !Number.isInteger(spent)||spent<0||spent+trips.length>scope.target.maxTrips||
    checkDay(scope,trips)))throw new RangeError('INVALID_PREFIX');
  if(new Set(visible).size!==visible.length)throw new RangeError('CONFLICTING_THEMES');
  return {now,visible,trips,spent,
    wave:trips.length?Math.max(...trips.map(t=>t.wave+1)):0,
    used:new Set([...gone,...trips.flatMap(t=>t.order)])};
}

// The game rolls the next cave among those that are not shown, so only the
// caves on screen are certain. The rest of the day is one fixed scenario of
// other caves, shared by every starting floor so that floors stay comparable.
export function caveSequence(visible,count,seed){
  const roll=randomStream(seed),rest=themes.filter(k=>!visible.includes(k));
  for(let i=rest.length-1;i>0;i--){const j=Math.floor(roll()*(i+1));[rest[i],rest[j]]=[rest[j],rest[i]];}
  return [...visible,...rest].slice(0,Math.max(count,visible.length));
}

export function finish(trips){
  const returns=[...new Set(trips.map(t=>t.claim))].sort((a,b)=>a-b);
  return {trips,count:trips.length,returns,visits:returns.length,minutes:Math.max(0,...trips.map(t=>t.end)),
    eq:sum(trips,t=>t.eq),shards:sum(trips,t=>t.shards),geodeEq:sum(trips,t=>t.geodeEq),
    geodes:Array.from({length:5},(_,i)=>sum(trips,t=>t.geodes[i])),
    changes:sum(trips,t=>t.changes?.length??0),conditional:trips.some(t=>t.conditional)};
}

// One team per cave of the sequence, no member twice. Caves are dispatched in
// waves of all slots; a wave starts when the slowest team of the last is back.
// With fewer teams than caves on screen, the best of those caves are taken.
export function planDay(initial,rows,{sequence,left,slots,window,budget}){
  let expanded=0,pruned=0,limited=false;
  for(let count=Math.min(left,sequence.length);count>0;count--){
    const caves=sequence.slice(0,Math.max(count,initial.visible.length)),pool=caves.flatMap(k=>rows.get(k)??[])
      .filter(t=>!t.order.some(k=>initial.used.has(k)));
    const found=bestRoster(pool,count,Object.fromEntries(caves.map(k=>[k,1])),budget,team=>{
      const trips=[...initial.trips];
      let now=initial.now;
      const order=caves.map(k=>team.find(t=>t.theme===k)).filter(Boolean);
      for(let i=0;i<count;i+=slots){
        const batch=order.slice(i,i+slots),claim=now+Math.max(...batch.map(t=>t.minutes));
        batch.forEach((t,slot)=>trips.push({...t,wave:initial.wave+i/slots,slot,start:now,end:now+t.minutes,claim,
          conditional:!initial.visible.includes(t.theme)}));
        now=claim;
      }
      return now<=window&&finish(trips);
    });
    expanded+=found.expanded;pruned+=found.pruned;limited||=found.limited;
    if(found.best)return {...found.best,expanded,pruned,limited};
  }
  return {...finish(initial.trips),expanded,pruned,limited};
}
