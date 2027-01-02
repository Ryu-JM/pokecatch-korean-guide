import rules from '../../data/box-rules.json' with {type:'json'};
import dex from '../../data/pokemon-index.json' with {type:'json'};
import db from '../../data/win-rules.json' with {type:'json'};

export const boxModes=['underground','bloc','candy','elite'];
// Underground creates a dispatch without the player's switch preference.
export const effectiveSwitch=(mode,setting)=>mode==='underground'||setting!==false;
// 34d9d7d808. The offline parity test checks every form against Game.beingOf
// and Game.speciesOf. Primal forms share the single Mega position.
const mega=new Set([70031,70061,70062,70091,70151,70181,70651,70801,70941,71151,71271,71301,71421,
  71501,71502,71811,72081,72121,72141,72291,72481,72541,72571,72601,72821,73021,73031,73061,73081,
  73101,73191,73231,73341,73541,73591,73621,73731,73761,73801,73811,73821,73831,73841,74281,74451,
  74481,74601,74751,75311,77191]);
const fixed=id=>mega.has(id)?'mega':rules.singles[id];
export const beingOf=m=>fixed(m.id)??(m.shiny?'shiny:':'mon:')+m.id;
export const speciesOf=m=>fixed(m.id)??'sp:'+m.id;
// 리그·첫 클리어·포획 단계와 배틀타워를 빼면 같은 종의 이로치와 일반이 함께 나갈 수 있다. 같은 값이 나오면 중복이다.
const oneColour=['elite','league','chroma','mega','worldElite','tower'];
export const pairKey=(mode,m)=>oneColour.includes(mode)||fixed(m.id)!==undefined?m.id:beingOf(m);
const apart=[[643,64602],[644,64601]];
export const teamApart=(a,b)=>apart.some(([x,y])=>a.id===x&&b.id===y||a.id===y&&b.id===x);

export function partyIssue(mode,team,encounter){
  // Ordinary zones, roaming and chapter raids use the normal two-colour
  // identity. League and first-clear/capture stages use Game.eliteTeam.
  const elite=['elite','league','chroma','mega','worldElite'].includes(mode==='elite'?encounter??mode:mode);
  // v0.6.40: Arceus can no longer be sent against Arceus.
  if(['worldboss','worldCatch','worldElite'].includes(mode)&&team.some(m=>rules.singles[m.id]===493))return 'ARCEUS_FOE';
  const seen=new Set(),individuals=new Set();
  let legends=0,friends=0;
  for(const [i,m] of team.entries()){
    if(m.key!==undefined){
      if(individuals.has(m.key))return 'DUPLICATE_INDIVIDUAL';
      individuals.add(m.key);
    }
    // 팀마다 친구 포켓몬은 하나만 빌릴 수 있다.
    if(m.source==='friend'&&++friends>1)return 'FRIEND_LIMIT';
    const key=elite?speciesOf(m):beingOf(m);
    if(seen.has(key))return key==='mega'?'MEGA_LIMIT':'DUPLICATE_FAMILY';
    seen.add(key);
    if(team.slice(0,i).some(a=>teamApart(a,m)))return 'TEAM_APART';
    if((elite||mode==='raid')&&(dex[m.id].legendary||dex[m.id].mythical)&&++legends>1)return 'LEGEND_LIMIT';
  }
  return null;
}

export function moveOptions(m){
  const learned=new Set(),options=[];
  for(const [level,k] of db.stats[m.id].learn){
    if(learned.has(k))continue;
    learned.add(k);
    const move=db.moves[k];
    if(level<=m.level&&move&&!move.blacklisted&&(move.power>0||move.effect))options.push(k);
  }
  return options;
}

// Each edit describes one transition from the imported state. Hidden moves
// retained from another form stay untouched. Never mutate the imported array.
export function editMoves(m,{disable=[],restore=[]}){
  if(!Array.isArray(disable)||!Array.isArray(restore))return null;
  const learned=moveOptions(m),ban=new Set(m.ban);
  const touched=[...restore,...disable];
  if(!touched.length||new Set(touched).size!==touched.length||touched.some(k=>!learned.includes(k))||
      disable.some(k=>ban.has(k))||restore.some(k=>!ban.has(k)))return null;
  for(const k of restore)ban.delete(k);
  for(const k of disable)ban.add(k);
  if(!learned.some(k=>!ban.has(k)&&db.moves[k].power>0))return null;
  return {...m,ban:[...ban].sort()};
}
