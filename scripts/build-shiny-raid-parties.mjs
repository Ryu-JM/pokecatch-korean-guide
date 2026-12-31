// 전설 이로치 난이도마다 가장 센 파티를 찾아 data/shiny-raid-parties.json에 적는다.
// 모두 Lv.100, 랭크 5, 맛 취향 최대이고 이로치가 아닌 포켓몬 기준이다. 전투 규칙이 바뀌면 다시 돌린다.
// 사용법: node scripts/build-shiny-raid-parties.mjs [보스마다 찾는 초=60] [보스 번호,...]
// 이미 적힌 파티에서 이어서 찾으므로, 여러 번 돌릴수록 더 센 파티를 찾을 수 있다.
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {rateOf} from '../engine/utils/raidPlan.mjs';
import {counterTeam} from '../engine/utils/counterTeam.mjs';
import {partyIssue} from '../engine/utils/boxTeam/party.mjs';

const at=path=>new URL('../'+path,import.meta.url),json=path=>JSON.parse(readFileSync(at(path)));
const FILE='data/shiny-raid-parties.json',rules=json('engine/data/win-rules.json'),targets=json('engine/data/win-targets.json'),index=json('engine/data/pokemon-index.json');
const known=new Set(json('data/pokedex.json').list.map(p=>p.id)),ids=Object.keys(rules.stats).map(Number).filter(id=>known.has(id)&&index[id]);
const seconds=Number(process.argv[2]||60),only=process.argv[3]?.split(',').map(Number),STATS=['atk','spa','def','spd','spe'];
const best=id=>rules.stats[id].base.atk>=rules.stats[id].base.spa?'atk':'spa',other=s=>s==='spa'?'atk':'spa';
const member=(id,taste=best(id))=>({id,level:100,rank:5,shiny:false,shinyBonus:0,taste,tastePct:20,penalty:other(taste==='atk'||taste==='spa'?taste:best(id)),penaltyPct:20});
let seed=20261226;const pick=n=>{seed=(Math.imul(seed,1103515245)+12345)&0x7fffffff;return seed%n;};

export function search(target,start,ms){
  const quest={mode:'chroma',target},legal=t=>!partyIssue('chroma',t),score=(t,runs=100)=>rateOf(quest,t,runs).score,end=Date.now()+ms;
  let top=start?.length===6&&legal(start)?start:counterTeam('chroma',ids.map(id=>member(id)),target,6),topScore=score(top,1000);
  // 혼자서는 약해도 파티에 도움이 되는 포켓몬이 있어, 파티의 한 자리에 넣어 보고 후보를 고른다.
  const pool=ids.map(id=>({id,s:Math.max(...[0,5].map(i=>{const t=top.map((m,j)=>j===i?member(id):m);return new Set(t.map(m=>m.id)).size===6&&legal(t)?score(t):-1;}))})).sort((a,b)=>b.s-a.s).slice(0,60).map(x=>x.id);
  let team=top,now=topScore;
  while(Date.now()<end){
    for(let better=true;better&&Date.now()<end;){
      better=false;
      for(let i=0;i<6;i++){
        const swap=m=>team.map((o,j)=>j===i?m:o),tries=[];
        for(const id of pool)if(!team.some(m=>m.id===id)&&legal(swap(member(id))))tries.push(swap(member(id)));
        for(const taste of STATS)if(taste!==team[i].taste)tries.push(swap(member(team[i].id,taste)));
        for(let j=0;j<6;j++)if(j!==i){const t=[...team];[t[i],t[j]]=[t[j],t[i]];tries.push(t);}
        for(const {t} of tries.map(t=>({t,s:score(t)})).sort((a,b)=>b.s-a.s).slice(0,12)){const s=score(t,1000);if(s>now+.004){team=t;now=s;better=true;}}
      }
    }
    if(now>topScore){top=team;topScore=now;}
    // 두 자리를 바꾼 파티에서 다시 시작한다.
    for(let n=0;n<30;n++){const a=pick(6),b=pick(6),t=top.map((m,j)=>j===a||j===b?member(pool[pick(pool.length)]):m);if(new Set(t.map(m=>m.id)).size===6&&legal(t)){team=t;break;}}
    now=score(team,1000);
  }
  return {team:top,rate:rateOf(quest,top,10000).rate};
}
const elites=new Map([...json('data/legend-challenges-v2-lite.json').bosses,...json('data/mega-raid-challenges-lite.json').bosses].map(b=>[b.foeId,(b.elites?.[5]?.top5??b.elites?.[5]?.top3)??[]]));
const old=existsSync(at(FILE))?json(FILE).raids:{},raids={};
for(const target of targets.shinyTargets){
  const saved=old[target];if(only&&!only.includes(target)){if(saved)raids[target]=saved;continue;}
  // 적힌 파티와 엘리트 V 추천 파티 가운데 가장 센 파티에서 시작한다.
  const first=saved?.teams[0],starts=[first?.ids.map((id,i)=>member(id,first.taste[i])),...(elites.get(target)??[]).map(t=>t.ids.map(id=>member(id)))].filter(t=>t?.length===6&&!partyIssue('chroma',t));
  const start=starts.map(t=>({t,s:rateOf({mode:'chroma',target},t,1000).score})).sort((a,b)=>b.s-a.s)[0]?.t,{team,rate}=search(target,start,seconds*1000);
  raids[target]={max:Math.round(rate*100),teams:[{ids:team.map(m=>m.id),taste:team.map(m=>m.taste)}]};
  console.log(target,raids[target].max+'%');
}
writeFileSync(at(FILE),JSON.stringify({version:targets.version,raids})+'\n');
