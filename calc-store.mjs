// 오래 걸리는 계산은 버튼을 눌러야 시작한다. 그 전까지는 이 브라우저에 저장해 둔 지난 결과를 보여준다.
const PREFIX="pokecatch-calc-v1:",KEEP=40;
const memory=new Map(); // 저장소를 쓸 수 없는 브라우저에서도 페이지를 닫기 전까지는 결과를 기억한다.
const hash=text=>{ // 계산 조건이 같은지만 비교하면 되므로 짧게 줄여 저장한다.
  let a=0xdeadbeef,b=0x41c6ce57;
  for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
  return (a>>>0).toString(36)+(b>>>0).toString(36);
};
const parse=raw=>{try{const x=JSON.parse(raw);return x&&"value" in x?x:null}catch{return null}};
// 지난 결과를 {at, value, fresh}로 돌려준다. fresh는 Box와 조건이 계산할 때와 같다는 뜻이다.
export function lastCalc(slot,conditions){
  let row=memory.get(slot);
  if(!row)try{row=parse(localStorage.getItem(PREFIX+slot))}catch{}
  return row?{at:row.at,value:row.value,fresh:row.stamp===hash(JSON.stringify(conditions))}:null;
}
export function saveCalc(slot,conditions,value){
  const row={stamp:hash(JSON.stringify(conditions)),at:Date.now(),value};memory.set(slot,row);
  try{
    const old=Object.keys(localStorage).filter(k=>k.startsWith(PREFIX)&&k!==PREFIX+slot).map(k=>[k,parse(localStorage.getItem(k))?.at||0]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);
    while(old.length>=KEEP)localStorage.removeItem(old.shift());
    // 자리가 모자라면 오래된 결과부터 지운다.
    for(;;)try{localStorage.setItem(PREFIX+slot,JSON.stringify(row));return}catch(e){if(!old.length)throw e;localStorage.removeItem(old.shift())}
  }catch{}
}
export const calcTime=at=>new Date(at).toLocaleString("ko-KR",{month:"long",day:"numeric",hour:"numeric",minute:"2-digit"});
// 계산 버튼과 지난 결과 안내. first는 아직 결과가 없을 때, error는 방금 실패했을 때 보여준다.
export function askCalc(el,{last,first,error},start){
  const when=last?.at?calcTime(last.at)+"에 계산한 결과예요.":"지난번에 계산한 결과예요.";
  el.innerHTML='<p role="status"></p><button type="button" class="btn main" data-calc></button>';
  el.firstElementChild.textContent=error||(last?when+(last.fresh?"":last.partial?" 아직 계산하지 않은 부분이 있어요.":" 그 뒤로 Box나 조건이 바뀌었어요."):first);
  el.lastElementChild.textContent=last?"다시 계산하기":"계산하기";
  el.lastElementChild.onclick=start;el.hidden=false;
}
