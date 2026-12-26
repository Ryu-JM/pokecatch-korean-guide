import dex from '../data/pokemon-index.json' with {type:'json'};
import rules from '../data/box-rules.json' with {type:'json'};
import targets from '../data/win-targets.json' with {type:'json'};
import db from '../data/win-rules.json' with {type:'json'};

export const boxKey='pokecatch-guide:box:v1';

// Also runs inside the user's game tab as a bookmark. Keep it self-contained.
// A game save never leaves that tab when using the bookmark.
export function pickBox(s){
  const mons=[];
  const stats=['atk','spa','def','spd','spe'];
  const run=s.candy?.run;
  const factoryUids=new Set(run?.mons?.map(entry=>entry.src)??[]);
  const factoryIndices=[];
  function add(m,source){
    // Borrowed expedition copies are never part of the player's owned Box.
    if(!m||m.lent)return;
    const reg=m.reg==='kanto2'?'johto':m.reg||'kanto';
    const up={};
    for(const k of stats)if(m.taste?.up?.[k])up[k]=Number(m.taste.up[k]);
    const index=mons.length;
    mons.push({id:Number(m.id),level:Number(m.level),rank:Number(m.rank??0),shiny:!!m.shiny,
      source,away:reg===s.link?.to,up,h:stats.includes(m.taste?.h)?m.taste.h:'',
      ban:(m.ban??[]).filter(k=>/^[a-z0-9-]+$/.test(k)&&typeof k==='string')});
    if(source==='box'&&m.uid!=null&&factoryUids.has(m.uid))factoryIndices.push(index);
  }
  for(const m of s.mons)add(m,'box');
  for(const slot of s.under?.slots??[])for(const m of slot.mons??[])add(m,'under');
  for(const item of s.pension?.mons??[])add(item.mon,'daycare');
  const shinyDex=Object.keys(s.dex??{}).filter(id=>s.dex[id]?.shiny).map(Number);
  // Retain capacity and progression only. A fresh day never needs the send log.
  const under=s.under;
  const underground=under&&{
    extra:under.extra??0,slots:Math.max(1+(under.extra??0),under.slots?.length??0),
    best:under.best??0
  };
  // Factory offsets refer to the filtered owned Box array, not raw save slots.
  const rawLink=s.link?.to;
  const linkTo=typeof rawLink==='string'&&Object.hasOwn(rules.pools,rawLink)?rawLink:null;
  return {format:'pc-box-1',ownedOnly:true,mons,shinyDex,autoSwitch:s.autoSwitch!==false,
    linkTo,...underground&&{underground},...run&&{factoryIndices}};
}

function downloadBox(select){
  if(location.origin!=='https://pokecatch-online.app')return alert('请在游戏页使用 / Open the game first');
  const raw=localStorage.getItem('gachamon-save-v1');
  if(!raw)return alert('未找到本机存档 / No local save');
  const file=new Blob([JSON.stringify(select(JSON.parse(raw)))],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(file);
  a.download='pokecatch-box.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
export const bookmark='javascript:'+encodeURIComponent('('+downloadBox.toString()+')('+pickBox.toString()+')');

const check=ok=>{if(!ok)throw new RangeError('Invalid Box file');};
const stat=k=>['atk','spa','def','spd','spe'].includes(k);
const int=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
export function parseBox(text){
  const input=JSON.parse(text);
  check(input && Array.isArray(input.mons) && (input.mons.length||input.under?.slots?.length||input.pension?.mons?.length));
  if(input.format===undefined){
    // Project raw saves only. A truncated export would lose its source and away flags.
    check(!('shinyDex' in input)&&input.mons.every(m=>m&&typeof m==='object'&&!('source' in m||'away' in m)));
  }
  const box=input.format===undefined?pickBox(input):input;
  check(box.format==='pc-box-1'&&Array.isArray(box.shinyDex)&&box.shinyDex.every(Number.isInteger)&&
    typeof box.autoSwitch==='boolean'&&box.mons.length);
  const shinyDex=[...new Set(box.shinyDex.filter(id=>Object.hasOwn(db.stats,id)))];
  // A species newer than the engine data must not make the whole Box unusable.
  const kept=new Map();
  box.mons.forEach((m,i)=>{if(!Number.isInteger(m?.id)||Object.hasOwn(db.stats,m.id))kept.set(i,kept.size);});
  check(kept.size);
  const mons=[...kept.keys()].map(i=>box.mons[i]).map(({id,level,rank,shiny,source,away,up,h,ban})=>{
    check(Number.isInteger(id)&&Object.hasOwn(db.stats,id)&&int(level,100)&&level>0&&int(rank,db.maxRank)&&
      typeof shiny==='boolean'&&typeof away==='boolean'&&['box','under','daycare'].includes(source)&&
      (h===''||stat(h))&&up&&typeof up==='object'&&!Array.isArray(up)&&
      Object.keys(up).length<=rules.taste.raised&&
      Object.entries(up).every(([k,v])=>stat(k)&&k!==h&&Number.isFinite(v)&&v>0&&v<=rules.taste.max)&&
      Array.isArray(ban)&&ban.every(k=>typeof k==='string'&&Object.hasOwn(db.moves,k)));
    return {id,level,rank,shiny,source,away,up,h,ban:[...new Set(ban)]};
  });
  const result={format:box.format,autoSwitch:box.autoSwitch,shinyDex,mons};
  if(box.factoryIndices!==undefined){
    check(Array.isArray(box.factoryIndices)&&box.factoryIndices.every(i=>
      Number.isInteger(i)&&box.mons[i]?.source==='box'));
    result.factoryIndices=[...new Set(box.factoryIndices)].filter(i=>kept.has(i)).map(i=>kept.get(i));
  }
  // Region-link metadata is optional and can vary between game-save versions.
  // Keep only recognized pool keys; never reject an otherwise valid Box for this field.
  const rawLink=box.linkTo;
  result.linkTo=typeof rawLink==='string'&&Object.hasOwn(rules.pools,rawLink)?rawLink:null;
  if(box.underground!==undefined){
    const {extra,slots,best}=box.underground??{};
    check(int(extra,3)&&int(slots,4)&&slots>=1+extra&&int(best,targets.underground.cap));
    result.underground={extra,slots,best};
  }
  return result;
}

// 이로치 도감을 채운 만큼 그 지방 이로치의 능력치가 오른다. 포켓몬 id를 받아 보너스(%)를 돌려준다.
export function shinyBonusOf(box){
  const got=new Set(box.shinyDex.flatMap(id=>[id,dex[id]?.num===201?201:rules.forms[id]]));
  const bonuses={};
  for(const [region,pool] of Object.entries(rules.pools)){
    const n=pool.filter(id=>got.has(id)).length;
    bonuses[region]=Math.floor(n*targets.dexSteps/pool.length)*(targets.dexMax/targets.dexSteps);
  }
  return id=>bonuses[rules.regions[id]]??0;
}

export function boxMembers(box){
  const bonus=shinyBonusOf(box);
  return box.mons.map(m=>({...m,taste:'',shinyBonus:m.shiny?bonus(m.id):0}));
}

export function readBox(){
  const text=localStorage.getItem(boxKey);
  return text===null?null:parseBox(text);
}
