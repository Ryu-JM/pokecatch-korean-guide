// Expected drops conditional on a fully cleared floor. lootVersion is the last game build whose weights were compared by scripts/update-win-data.mjs.
// Weights stay in draw order for the offline event parity harness.
import targets from '../data/win-targets.json' with {type:'json'};

export const lootVersion='25df107092';
export const bands=[1,25,50,75,100,150,200,250];
export const shardUnits=[1,1,1,1,2,2,2,2],guardUnits=[1,1,1,1,2,3,3,3];
export const prices=[108.1388,181.388,359.8,1000,5000];
const bonus={1:1,25:1,50:1.05,75:1.1,100:1.15,150:1.3};
const {wall}=targets.underground;
export const weights={
  money:[806,774.8,743.4,720.55,673.3,636.8,636.8,636.8],
  shards:[20,20,20,20,20,20,20,20],
  rare:[2.1,2.2,6.8,6.7,13.9,13.9,13.9,13.9],
  small:[31.9,16.5,5.6,0,0,0,0,0],
  medium:[0,16.5,16.9,11.2,5.8,0,0,0],
  xl:[0,0,11.3,16.8,17.4,17.4,17.4,17.4],
  big:[0,0,0,0,11.6,17.4,17.4,17.4],
  stone:[3,3,1.5,1.5,0.5,0.5,0.5,0.5],
  stone2:[0,2,2,2,0.7,0.7,0.7,0.7],
  evo:[0,0,0.25,0.75,1,1,1,1],
  sinnoh:[0,0.3,1.4,2.6,3,3,3,3],
  geo0:[3.2,2.8,2,2,1,1,1,1],
  geo1:[0.6,2,2.8,3.2,2.8,2.8,2.8,2.8],
  geo2:[0,0,1,1.6,2.8,3.4,3.4,3.4],
  geo3:[0,0,0,0,0.9,2.4,2.4,2.4],
  geo4:[0,0,0,0,0,0.1,0.3,0.45],
  fossil:[0,0,0,2,3,4,4,4],
  plate:[0,0.15,0.6,0.6,1.2,1.2,1.2,1.2]
};
// 수호 포켓몬 보상은 v0.6.40부터 따로 정한 확률을 쓴다. 여기 없으면 벽과 같고, 조각은 나오지 않는다.
const guarded={
  money:[2,3.2,4.4,3.68,6.7,6.55,6.55,6.55],
  rare:[2.3,2.5,8,7.9,17,16.9,16.9,16.9],
  small:[34.9,19,6.6,0,0,0,0,0],
  medium:[0,19,19.9,13.1,7.1,0,0,0],
  xl:[0,0,13.3,19.6,21.3,21.2,21.2,21.2],
  big:[0,0,0,0,14.2,21.2,21.2,21.2],
  geo0:[3.87,3.56,2.62,2.43,1.36,1.27,1.27,1.27],
  geo1:[0.73,2.54,3.67,3.89,3.81,3.56,3.55,3.55],
  geo2:[0,0,1.31,1.95,3.81,4.33,4.31,4.31],
  geo3:[0,0,0,0,1.22,3.06,3.04,3.04],
  geo4:[0,0,0,0,0,0.13,0.38,0.57]
};
export const guardWeights=key=>key==='shards'?null:guarded[key]??weights[key];
export const band=f=>bands.findLastIndex(start=>start<=f);
export const multiplier=start=>1.2*bonus[start];
export const geodeValue=geodes=>geodes.reduce((v,n,i)=>v+n*prices[i],0);
export function poolFor(i,guard,profile){
  const pool=[];
  for(const [key,row] of Object.entries(weights)){
    const weight=(guard?guardWeights(key):row)?.[i];
    if(!weight)continue;
    if(['plate','geo4','fossil','stone','stone2','evo','sinnoh'].includes(key)&&profile[key]===false)continue;
    pool.push([key,weight]);
  }
  return pool;
}
// Digging time of one floor. Deep floors share one short time whatever the start.
export const wallMs=(start,floor)=>floor>=wall.deep.FROM?wall.deep.MS:wall.from[start];
export function digMs(start,end){
  const deep=Math.max(0,end-Math.max(start,wall.deep.FROM)+1);
  return Math.max(0,end-start+1-deep)*wall.from[start]+deep*wall.deep.MS;
}
export const durationMs=(steps,extra)=>(Math.round(steps+extra)+1)*2800;

export function lootModel(profile={}){
  if(targets.build!==lootVersion)throw Error('LOOT_BUILD_MISMATCH');
  // Profile defaults match the published guide. A plate still consumes a
  // draw when the collection is complete. No milestone or plate resale.
  function rates(i,guard){
    const pool=poolFor(i,guard,profile),w=Object.fromEntries(pool);
    const total=pool.reduce((s,[,p])=>s+p,0);
    return [guard?guardUnits[i]:2*w.shards*shardUnits[i]/total,
      ...prices.map((_,j)=>2*(w['geo'+j]??0)/total)];
  }
  const rows=bands.map((_,i)=>[rates(i,false),rates(i,true)]);
  const tables=new Map();
  function prefix(start,floor){
    if(!tables.has(start))tables.set(start,[Array(6).fill(0)]);
    const table=tables.get(start),n=Math.max(0,floor-start+1);
    while(table.length<=n){
      const f=start+table.length-1,[base,guard]=rows[band(f)];
      table.push(table.at(-1).map((v,i)=>v+multiplier(start)*(base[i]+(f%10?0:guard[i]))));
    }
    return table[n];
  }
  return function value(start,stats){
    const amounts=Array(6).fill(0);
    let minutes=0;
    for(const [key,n] of Object.entries(stats.counts)){
      const f=Number(key);
      prefix(start,f).forEach((x,i)=>amounts[i]+=x*n/stats.n);
      minutes+=estimateMinutes(start,f)*n/stats.n;
    }
    const [shards,...geodes]=amounts,geodeEq=geodeValue(geodes);
    return {shards,geodes,geodeEq,eq:shards+geodeEq,minutes};
  };
}

// 우정 보너스는 조각에만 붙고 원석 수는 그대로다. 팀에서 가장 높은 하나만 쓴다.
export const friendLoot=team=>Math.max(0,...team.map(m=>m.loot??0));
export const withFriend=(value,loot)=>!loot?value:(start,stats)=>{
  const v=value(start,stats),shards=v.shards*(1+loot);
  return {...v,shards,eq:shards+v.geodeEq};
};

// Planning estimate only. B1 returns a histogram, not per-floor HP/steps.
export function estimateMinutes(start,end){
  const count=Math.max(0,end-start+1);
  // 36 paired scenarios: allow more battle steps deeper down, a terminal
  // encounter even at zero clears, and a small allowance for injured parties.
  const steps=21+count*(2.4+(start+end)/66);
  return durationMs(steps,(count*.83+digMs(start,end)/2800)*1.015)/60000;
}
