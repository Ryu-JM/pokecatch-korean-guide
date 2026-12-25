// 방치 효율 시뮬레이션. 챕터를 처음부터 끝까지 반복했을 때의 시간당 수치를 전투 엔진으로 계산한다.
// 엔진에 없는 경험치 배율과 이동 시간은 원본 가이드 자료와 비교해 챕터마다 보정한다(data/farming-calibration.json).
import {prepare} from './winRate.mjs';
import {fight} from './winCombat.mjs';
import {randomStream} from './winFloors.mjs';

export const STEP_MS={fast:650,standard:1120,offline:1120};
const CAPTURE_MS=3360,GYM_XP=.7;
// spot: {chapter,end,night}. baseExp: 포켓몬 id → 기초 경험치
export function lapRate({team,spot,offline=false,laps=48,baseExp}){
  let xp=0,ms=0,losses=0,done=0;
  const models=new Map();
  for(let j=0;j<laps;j++){
    const rand=randomStream(1000+j);
    let lost=false;
    for(let c=spot.chapter;c<=spot.end&&!lost;c++){
      const variant=(j*7+c)%12,key=c+'-'+variant;
      if(!models.has(key))models.set(key,prepare({mode:'chapter',target:c,team,night:!!spot.night,tier:0},variant));
      const model=models.get(key),groups=offline?model.groups.filter(g=>g.kind!=='gym'):model.groups; // 오프라인은 보스전을 건너뛴다
      fight(model,rand,groups,(group,result,review)=>{
        ms+=(result.steps+1)*STEP_MS.standard;
        group.team.forEach((foe,i)=>{
          if(result.loss&&review.enemies[i].hp>0)return;
          xp+=baseExp(foe.id)*foe.level*(group.kind==='gym'?GYM_XP:1);
          if(offline&&group.kind==='wild')ms+=CAPTURE_MS;
        });
        if(result.loss)lost=true;
      });
    }
    if(lost)losses++;else done++;
  }
  const hours=ms/3600000;
  return {xp:xp/hours,laps:done/hours,loss:losses/laps};
}
const speedUp=mode=>STEP_MS.standard/STEP_MS[mode];
export function estimate({kind,mode,spot,team,trainees,laps,baseExp,calibration}){
  const offline=mode==='offline',k=calibration[kind]?.[spot.chapter]?.[offline?'offline':'standard'];
  if(!k)return null;
  const r=lapRate({team,spot,offline,laps,baseExp});
  return {value:(kind==='exp'?r.xp*trainees:r.laps)*k*speedUp(mode),loss:r.loss};
}

// 내 Box에서 가장 좋은 파티를 찾는다. 한 자리씩 늘리며 앞 단계의 상위 조합만 이어서 본다.
export function* searchParty({kind,mode,spots,mons,trainees,baseExp,calibration}){
  const slots=kind==='exp'?3:4,base={kind,mode,baseExp,calibration};
  const fill=team=>kind==='exp'?[...team,...trainees.filter(t=>!team.some(m=>m.id===t.id)).slice(0,6-team.length)]:team;
  const run=(team,spot,laps)=>{const e=estimate({...base,spot,team:fill(team),trainees:6-team.length,laps});return e&&{team,spot,...e};};
  const top=(rows,n)=>rows.filter(Boolean).sort((a,b)=>b.value-a.value).slice(0,n);
  // 능력치와 랭크로 먼저 추리고, 한 마리로 돌린 결과가 좋은 순서로 조합한다.
  const power=m=>m.power*1.15**m.rank*(m.taste?1.1:1),picked=[...mons].sort((a,b)=>power(b)-power(a)).slice(0,48);
  const width=kind==='exp'?6:4,found=[],ones=[];
  for(const [i,m] of picked.entries()){ones.push(run([m],spots[0],3));if(i%2)yield .5*(i+1)/picked.length;}
  const solo=top(ones,16),pool=solo.map(r=>r.team[0]);
  let layer=solo.slice(0,width);found.push(...solo.slice(0,8));
  for(let n=2;n<=slots;n++){
    const seen=new Set(),rows=[];
    for(const [i,r] of layer.entries())for(const [j,m] of pool.entries()){
      if(j%6===5)yield .5+.25*(n-2+(i+j/pool.length)/layer.length)/(slots-1);
      if(r.team.some(x=>x.num===m.num))continue;
      const team=[...r.team,m],key=team.map(x=>x.id).sort((a,b)=>a-b).join();
      if(!seen.has(key)){seen.add(key);rows.push(run(team,spots[0],3));}
    }
    layer=top(rows,width);found.push(...layer);yield .5+.25*(n-1)/(slots-1);
  }
  // 후보를 모든 장소에서 다시 계산한 뒤, 상위 조합만 길게 돌려 확정한다.
  const short=top(found,8),all=[];
  for(const [i,s] of spots.entries()){all.push(...top(short.map(r=>run(r.team,s,12)),2));yield .75+.15*(i+1)/spots.length;}
  const last=top(all,12),long=[];
  for(const [i,r] of last.entries()){long.push(run(r.team,r.spot,96));yield .9+.1*(i+1)/last.length;}
  const sure=top(long,12),seen=new Set();
  return sure.filter(r=>{const k=r.spot.chapter;return !seen.has(k)&&seen.add(k);});
}
