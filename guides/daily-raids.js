const regions=[["kanto","관동"],["johto","성도"],["hoenn","호연"],["sinnoh","신오"],["unova","하나"],["kalos","칼로스"]],$=s=>document.querySelector(s);
const paris=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Paris"}),typeKo={normal:"노말",fire:"불꽃",water:"물",electric:"전기",grass:"풀",ice:"얼음",fighting:"격투",poison:"독",ground:"땅",flying:"비행",psychic:"에스퍼",bug:"벌레",rock:"바위",ghost:"고스트",dragon:"드래곤",dark:"악",steel:"강철",fairy:"페어리"};
const dex=await fetch("../data/pokedex.json").then(r=>{if(!r.ok)throw Error("도감 데이터를 불러오지 못했습니다.");return r.json()}),byId=new Map(dex.list.map(p=>[p.id,p]));
let archive=null,timer=null,active=false,lastDay="";
const today=()=>paris.format(new Date()),esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function validRow(row){return regions.every(([key])=>Number.isSafeInteger(row?.[key])&&byId.has(row[key]))}
async function loadArchive(){if(archive)return archive;const response=await fetch("../data/daily-raids.json",{cache:"no-store"});if(!response.ok)throw Error("기록 파일 HTTP "+response.status);const data=await response.json();if(data.schemaVersion!==1||!data.days||typeof data.days!=="object")throw Error("기록 파일 형식 오류");archive=data;return archive}
function renderHistory(data){const dates=Object.keys(data.days).filter(date=>date<=today()).sort().reverse().slice(0,14);$("#history-status").textContent="기록 "+Object.keys(data.days).length+"일 · 최신 수록일 "+data.latestDate+" · 파일 갱신 "+new Date(data.updatedAt).toLocaleString("ko-KR");$("#history").innerHTML=dates.map(date=>{const row=data.days[date],entries=regions.flatMap(([key,label])=>{const p=byId.get(row[key]);return p?[{label,p}]:[]});return '<div class="history-row"><b>'+date+'</b><span>'+entries.map(({label,p})=>label+" "+esc(p.nameKo||p.name)).join(" · ")+'</span></div>'}).join("")||"수록된 기록이 없습니다."}
function renderRows(row){const items=regions.map(([key,label])=>({label,p:byId.get(row[key])}));$("#raids").innerHTML=items.map(({label,p})=>'<article class="raid-card">'+window.pkImage(p.id,p.nameKo||p.name,88)+'<div><h2>'+label+'</h2><b>'+esc(p.nameKo||p.name)+'</b><p>#'+p.num+' · '+p.types.map(t=>typeKo[t]||t).join(" / ")+'</p></div></article>').join("")}
async function refresh(){if(active)return;active=true;const day=today();if(lastDay!==day){lastDay=day;$("#date").textContent=day+" · 파리 기준"}let source="live",failure="";
try{
 let row;
 try{const response=await fetch("https://qglircqqrtgdvxawisoz.supabase.co/storage/v1/object/public/day/"+day+".json",{cache:"no-store",credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(9000)});if(!response.ok)throw Error("HTTP "+response.status);const data=await response.json();row=data?.raids?.days?.[day];if(data?.v!==1||data.day!==day||!validRow(row))throw Error("원본 캘린더 데이터 검증 실패")}
 catch(error){failure=error.message;const saved=await loadArchive();row=saved.days[day];if(!validRow(row))throw error;source="archive"}
 renderRows(row);$("#status").textContent=source==="live"?"원본 캘린더에서 오늘의 6개 지역 레이드를 확인했습니다.":"실시간 조회에 실패해 저장된 당일 기록을 표시합니다. ("+failure+")";$("#updated").textContent=(source==="live"?"실시간 확인 ":"보관 기록 ")+new Date().toLocaleTimeString("ko-KR")
}catch(error){$("#raids").innerHTML="";$("#status").textContent="오늘의 레이드 정보를 확인하지 못했습니다. 추정 목록은 표시하지 않습니다. ("+error.message+")";$("#updated").textContent="1분 뒤 재시도"}
finally{active=false;clearTimeout(timer);timer=setTimeout(refresh,source==="live"?600000:60000)}}
try{const saved=await loadArchive();renderHistory(saved)}catch(error){$("#history-status").textContent="과거 기록을 불러오지 못했습니다: "+error.message}
document.addEventListener("visibilitychange",()=>{if(!document.hidden){clearTimeout(timer);refresh()}});
refresh();