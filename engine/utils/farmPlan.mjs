// 방치 효율: 깬 챕터에서 갈 수 있는 경로를 고르고, 내 Box로 바로 돌릴 수 있는 것과 더 키워야 하는 것을 나눈다.
import {FULL_TASTE,LAST_CHAPTER,REGIONS,eliteMember,regionOf} from './growthRoadmap.mjs';

// 지역마다 리그 마지막 챕터. 리그를 깨기 전에는 그 지역에서 얻은 포켓몬만 쓸 수 있다.
export const LEAGUE_END={kanto:14,johto:30,hoenn:48,sinnoh:65,unova:83,kalos:101};
const YIELD={exp:s=>s.partyXp.mean,gold:s=>s.total.mean,soul:s=>s.souls.mean};
export const farmYield=(route,mode)=>YIELD[route.kind](route[mode]);

export function canFarm(route,cleared){
  if(!route.preClear)return cleared>=Math.max(route.end,LEAGUE_END[route.region]);
  const now=regionOf(Math.min(LAST_CHAPTER,cleared+1));
  return now.key===route.region&&cleared>=route.end&&cleared<LEAGUE_END[route.region];
}
// 자료는 랭크 0과 완전히 키운 상태(랭크 5, 맛 보정 최대) 두 가지뿐이라, 그 사이는 랭크 0 기준으로 본다.
export function farmMember(id,route,owned,dex){
  const m=eliteMember(id,owned,dex),full=route.tier==='full',mine=m.state==='evolve'?null:m.mine;
  const fed=Math.max(0,...Object.values(mine?.up||{}));
  const need={level:!mine||mine.level<route.level,rank:full&&(mine?.rank??0)<5,taste:full&&fed<FULL_TASTE};
  return {...m,level:route.level,need,state:mine?(need.level||need.rank||need.taste?'train':'ready'):m.state};
}
const COST={catch:8,evolve:5};
export function farmPlan({routes,kind,mode,cleared,owned,dex}){
  const rows=routes.filter(r=>r.kind===kind&&r[mode]&&canFarm(r,cleared)).map(route=>{
    const members=route.ids.map(id=>farmMember(id,route,owned,dex));
    return {route,members,value:farmYield(route,mode),ready:members.every(m=>m.state==='ready'),
      work:members.reduce((n,m)=>n+(COST[m.state]||0)+(m.need.rank?5-(m.mine?.rank??0):0)+Number(m.need.level)+Number(m.need.taste),0)};
  }).sort((a,b)=>b.value-a.value);
  const now=rows.find(r=>r.ready)||null,hasBox=owned.size>0;
  // 바로 돌릴 파티가 없으면 가장 적게 준비해도 되는 것, Box가 없으면 가장 효율이 좋은 것을 보여준다.
  const main=now||(hasBox?[...rows].sort((a,b)=>a.work-b.work||b.value-a.value)[0]:rows[0])||null;
  const goal=main&&rows[0]!==main&&rows[0].value>main.value?rows[0]:null;
  // 장소마다 가장 좋은 경로 하나. 바로 돌릴 수 있는 것이 있으면 그것만 비교한다.
  const seen=new Set(),places=rows.filter(r=>now?r.ready:true).filter(r=>{const k=r.route.chapter;if(seen.has(k))return false;seen.add(k);return true;});
  return {main,goal,places,count:rows.length};
}
// 키우는 자리에 넣을 포켓몬. 로드맵에서 쓰는 순서대로 Lv.100이 안 된 개체를 고른다.
export function farmTrainees({wanted,owned,mons,carry,slots,limit=100}){
  const out=[],used=new Set(carry);
  const add=m=>{if(m&&out.length<slots&&m.level<limit&&!used.has(m.id)){used.add(m.id);out.push(m);}};
  for(const id of wanted)add(owned.get(id));
  for(const m of [...mons].filter(m=>m.rank>0).sort((a,b)=>b.rank-a.rank||b.level-a.level))add(m);
  return out;
}
export const regionName=key=>REGIONS.find(r=>r.key===key).name;
