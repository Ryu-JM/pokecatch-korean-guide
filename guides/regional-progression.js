const $=s=>document.querySelector(s);
let data,dex;
const regions={kanto:"관동",johto:"성도",hoenn:"호연",sinnoh:"신오",unova:"하나",kalos:"칼로스"};
const types={normal:"노말",fire:"불꽃",water:"물",electric:"전기",grass:"풀",ice:"얼음",fighting:"격투",poison:"독",ground:"땅",flying:"비행",psychic:"에스퍼",bug:"벌레",rock:"바위",ghost:"고스트",dragon:"드래곤",dark:"악",steel:"강철",fairy:"페어리"};
const leaders={"Angry Gyarados":"분노의 갸라도스","Team Aqua Admin":"아쿠아단 간부","Rocket Executive":"로켓단 간부","Mawile (Mega)":"메가입치트","Tyranitar (Mega)":"메가마기라스","Prof. Sycamore":"플라타느박사",AZ:"AZ",Aaron:"충호",Agatha:"국화",Alder:"노간주",Archie:"아강",Barry:"용식",Bianca:"벨",Blue:"그린",Bruno:"시바",Caitlin:"카틀레야",Charon:"플루토",Chili:"팟",Cilan:"덴트",Cress:"콘",Cynthia:"난천",Cyrus:"태홍",Diantha:"카르네",Drake:"권수",Drasna:"드라세나",Flint:"대엽",Ghetsis:"게치스",Glacia:"미혜",Grimsley:"블래리",Karen:"카렌",Lance:"목호",Lenora:"알로에",Lorelei:"칸나",Lucian:"오엽",Lysandre:"플라드리",Malva:"파키라",Mars:"마스",Marshal:"렌부",Maxie:"마적",N:"N",Phoebe:"회연",Red:"레드",Saturn:"새턴",Shauntal:"시키미",Sidney:"혁진",Siebold:"즈미",Silver:"실버",Steven:"성호",Wally:"민진",Wikstrom:"간피",Will:"일목",Brock:"웅",Misty:"이슬","Lt. Surge":"마티스",Erika:"민화",Koga:"독수",Sabrina:"초련",Blaine:"강연",Giovanni:"비주기",Falkner:"비상",Bugsy:"호일",Whitney:"꼭두",Morty:"유빈",Chuck:"사도",Jasmine:"규리",Pryce:"류옹",Clair:"이향",Roxanne:"원규",Brawly:"철구",Wattson:"암페어",Flannery:"민지",Norman:"종길",Winona:"은송","Tate & Liza":"풍과 란",Juan:"윤진",Roark:"강석",Gardenia:"유채",Maylene:"자두","Crasher Wake":"맥실러",Fantina:"멜리사",Byron:"동관",Candice:"무청",Volkner:"전진",Cheren:"체렌",Roxie:"보미",Burgh:"아티",Elesa:"카밀레",Clay:"야콘",Skyla:"풍란",Brycen:"담죽",Drayden:"사간",Marlon:"시즈",Viola:"비올라",Grant:"자크로",Korrina:"코르니",Ramos:"후쿠지",Clemont:"시트론",Valerie:"마슈",Olympia:"고지카",Wulfric:"우르프"};
const conditions={"Day only":"낮에만","Night only":"밤에만","Rain":"비","Storm":"폭풍","Snow":"눈","Sandstorm":"모래바람","Sunny":"맑은 날","Game Corner":"게임 코너","Spring only":"봄에만","Summer only":"여름에만","Autumn only":"가을에만","Winter only":"겨울에만","暴风雨":"폭풍","浓雾进化":"안개 속 진화"};
const formKo={"Fan Form":"선풍기폼","Wash Form":"워시폼","Heat Form":"히트폼","Frost Form":"프로스트폼","Mow Form":"커트폼","Zen Mode":"달마모드","Blue-Striped Form":"청색 줄무늬"};
function nm(id){const p=dex.find(x=>x.id===id);return p?.nameKo||p?.name||"포켓몬 #"+id}
function restrictionKo(tag){
 const ix=tag.lastIndexOf(" (");
 if(ix<0)return tag;
 const mon=tag.slice(0,ix),raw=tag.slice(ix+2,-1);
 const form=mon.match(/ \(([^()]*)\)$/);
 const base=form?mon.slice(0,form.index):mon;
 const p=dex.find(x=>x.name===base);
 const name=p?.nameKo||base;
 const formName=form?(" ("+(formKo[form[1]]||form[1])+")"):"";
 return name+formName+" · "+raw.split(" / ").map(x=>conditions[x]||x).join(" · ");
}
function currentChapter(){return data?.chapters.find(x=>x.chapterNo===+$("#chapter").value)}
function branches(){return currentChapter()?.branches||[]}
function fillBranches(){
 $("#branch").innerHTML=branches().map((x,i)=>'<option value="'+i+'">'+(leaders[x.leader]||x.leader||"관장")+" · 분기 "+(i+1)+'</option>').join("");
}
function render(){
 const b=branches()[+$("#branch").value],ch=currentChapter();
 if(!b||!ch)return;
 const teams=(b.teams||[]).filter(x=>!$("#easyOnly").checked||x.isEasyObtain);
 $("#title").textContent=window.pkChapter(ch.chapterNo)+" · "+(leaders[b.leader]||b.leader||"체육관 관장");
 const weak=(b.weaknesses||[]).map(w=>(types[w.type]||w.type)+(w.quad?" · "+w.quad+"배 약점":""));
 $("#summary").innerHTML=[
  ["관장 타입",types[b.type]||b.type],["상대 최고 레벨",b.enemyMaxLv],
  ["권장 레벨",b.recommendedLevel],["최소 총 경험치",Math.round(b.minTotalXp||0).toLocaleString()],
  ["상대 파티",b.enemy?.length+"마리"],["추천 파티",teams.length+"개 / 전체 "+(b.teams||[]).length+"개"],
  ["약점",weak.join(" / ")||"자료 없음"]
 ].map(x=>'<div class="tile">'+x[0]+'<b>'+x[1]+'</b></div>').join("");
 $("#enemy").innerHTML=(b.enemy||[]).map(x=>'<div class="mon">'+window.pkImage(x.id,nm(x.id),64)+'<b>'+nm(x.id)+'</b><div class="muted">Lv.'+x.level+'</div></div>').join("");
 $("#teams").innerHTML=teams.map(x=>{
  const rank=x.displayRank||x.rank;
  const rankText="추천 "+rank+(x.isTied?"위 공동":"위");
  const restrictions=(x.restrictedTagsEn||[]).map(restrictionKo);
  const tags=[x.isEasyObtain?"획득 쉬움":"획득 조건 있음",x.hasSeasonOrWeather?"시간·날씨 조건 포함":"조건 부담 낮음"];
  return '<article class="tile"><h3>'+rankText+'</h3><p><b>'+x.winRate+'%</b> 승률 · 평균 '+x.avgTurns+'턴 · 총 경험치 '+Math.round(x.totalXp||0).toLocaleString()+'</p><div class="team">'+x.ids.map((id,i)=>'<div class="mon">'+window.pkImage(id,nm(id),58)+'<b>'+nm(id)+'</b><div class="muted">Lv.'+x.levels[i]+'</div></div>').join("")+'</div><p class="muted">'+tags.join(" · ")+'</p>'+(restrictions.length?'<details><summary>획득 조건 '+restrictions.length+'개 보기</summary><p class="muted">'+restrictions.join(" / ")+'</p></details>':'<p class="muted">별도 시간·날씨 제한 없음</p>')+'</article>';
 }).join("")||"<p>선택한 조건에 맞는 추천 파티가 없습니다. 획득 조건 필터를 해제해 보세요.</p>";
}
async function load(){
 const region=$("#region").value;
 try{
  if(region==="kalos"){
   const [a,b]=await Promise.all([fetch("../data/progression-kalos-a.json").then(r=>r.json()),fetch("../data/progression-kalos-b.json").then(r=>r.json())]);
   data={...a,chapters:[...a.chapters,...b.chapters]};
  }else{
   data=await fetch("../data/progression-"+region+".json").then(r=>{if(!r.ok)throw new Error("HTTP "+r.status);return r.json()});
  }
  const chs=data.chapters.map(x=>x.chapterNo);
  $("#chapter").innerHTML=chs.map(x=>'<option value="'+x+'">챕터 '+window.pkChapterNo(x)+'</option>').join("");
  fillBranches();render();
 }catch(e){$("#title").textContent="지역 데이터를 불러오지 못했습니다: "+e.message}
}
Promise.all([fetch("../data/pokedex.json").then(r=>r.json())])
 .then(([p])=>{
  dex=p.list;
  $("#region").innerHTML=Object.entries(regions).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join("");
  const requestedRegion=new URLSearchParams(location.search).get("region");
  if(requestedRegion && regions[requestedRegion]) $("#region").value=requestedRegion;
  $("#region").addEventListener("change",load);
  $("#chapter").addEventListener("change",()=>{fillBranches();render()});
  $("#branch").addEventListener("change",render);
  $("#easyOnly").addEventListener("change",render);
  load();
 }).catch(e=>$("#title").textContent="도감 데이터를 불러오지 못했습니다: "+e.message);
