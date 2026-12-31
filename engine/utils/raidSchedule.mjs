// 메인 화면의 레이드 일정 계산. 게임 하루는 파리 시간 자정에 바뀌고, 화면에는 한국 시간으로 보여준다.
const DAY=86400000,HOUR=3600000,KST=9*HOUR;
const paris=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'});
export const parisDate=now=>paris.format(new Date(now));
const toDay=date=>Date.parse(date+'T00:00:00Z')/DAY;
const toDate=day=>new Date(day*DAY).toISOString().slice(0,10);
// 파리는 UTC+1 또는 +2이므로 전날 22시와 23시 중 날짜가 바뀌는 쪽이 자정이다.
export function parisMidnight(date){
  const base=toDay(date)*DAY;
  return parisDate(base-2*HOUR)===date?base-2*HOUR:base-HOUR;
}
export function legendaryWindow(now){
  const date=parisDate(now),day=toDay(date),wait=(2-new Date(day*DAY).getUTCDay()+7)%7,week=toDate(day+wait);
  const opens=parisMidnight(week),closes=parisMidnight(toDate(day+wait+1));
  return {day:date,week,active:wait===0,opens,closes,resetAt:parisMidnight(toDate(day+1))};
}
// 공개 일정에 적힌 보스만 쓴다. 날짜나 주차가 다르면 추측하지 않고 null.
export function legendaryBoss(file,period,knownIds){
  if(file?.v!==1||file.day!==period.day)return null;
  const entry=period.active?file.mega:file.megaNext;
  if(entry?.week!==period.week)return null;
  const id=typeof entry.boss==='string'&&/^[1-9]\d*$/.test(entry.boss)?Number(entry.boss):entry.boss;
  return Number.isSafeInteger(id)&&knownIds.includes(id)?id:null;
}
// v0.6.40부터 화요일마다 한 묶음이 함께 열려 그중에서 상대를 고른다. 일정에는 묶음의 대표 하나만 적혀 있다.
const GROUPS=[[71501,71502],[77191],[73801,73811],[73821,73831,73841]];
export const legendaryGroup=id=>GROUPS.find(g=>g.includes(id))??(id?[id]:[]);
export const REGION_KEYS=['kanto','johto','hoenn','sinnoh','unova','kalos'];
export function dailyRow(row,isKnown){return row&&REGION_KEYS.every(k=>Number.isSafeInteger(row[k])&&isKnown(row[k]))?row:null;}

function chance(text){
  let h=0x811c9dc5;
  for(const ch of text)h=Math.imul(h^ch.charCodeAt(0),0x01000193);
  h=Math.imul(h^(h>>>16),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);
  return ((h^(h>>>16))>>>0)/0x100000000;
}
// 확률에 연속으로 걸린 시간 수가 홀수일 때만 열린다.
function oddRun(key,slot,threshold,limit){let hits=0;while(hits<limit&&chance(key+'|'+(slot-hits))<threshold)hits++;return hits%2===1;}
// 게임처럼 기기 시간으로 20시~8시가 밤이고, 밤에는 쾌청이 빠진다.
const isNight=slot=>{const h=new Date(slot*HOUR).getHours();return h>=20||h<8;};
export function chapterWeather({key,weights},slot,weatherChance,night=isNight(slot)){
  if(!oddRun(key,slot,weatherChance,64))return null;
  const list=Object.entries(weights).filter(([k])=>!(night&&k==='sun'));
  let left=chance(slot+'|'+key)*list.reduce((sum,[,w])=>sum+w,0);
  for(const [k,w] of list)if((left-=w)<=0)return k;
  return list[0][0];
}
// 레이드 전용 추첨 말고도, 비·눈 레이드(ambient)는 그 챕터에 평소 날씨로 비·눈이 올 때도 열린다.
export function isRaidOpen(raid,slot,{threshold,weatherChance},night){
  return oddRun('mraid:'+raid.key,slot,threshold,16)||!!raid.ambient&&chapterWeather(raid.ambient,slot,weatherChance,night)===raid.ambient.when;
}
export const kstDay=now=>Math.floor((now+KST)/DAY);
// 한국 시간 하루(0시~24시)에 열리는 챕터 메가 레이드 전체. day는 kstDay 값.
export function chapterRaidsOn(data,day,now){
  const first=Math.round((day*DAY-KST)/HOUR),current=Math.floor(now/HOUR),rows=[];
  for(let s=first;s<first+24;s++){
    const open=data.raids.filter(r=>isRaidOpen(r,s,data));
    if(open.length)rows.push({time:s*HOUR,state:s<current?'past':s===current?'active':'later',raids:open});
  }
  return rows;
}
