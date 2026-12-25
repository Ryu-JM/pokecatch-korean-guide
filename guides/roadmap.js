const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const regions=[
 {key:"kanto",name:"관동",file:"progression-kanto.json",chapters:14,first:1,last:14},
 {key:"johto",name:"성도",file:"progression-johto.json",chapters:17,first:15,last:31},
 {key:"hoenn",name:"호연",file:"progression-hoenn.json",chapters:17,first:32,last:48},
 {key:"sinnoh",name:"신오",file:"progression-sinnoh.json",chapters:18,first:49,last:66},
 {key:"unova",name:"하나",file:"progression-unova.json",chapters:18,first:67,last:84},
 {key:"kalos",name:"칼로스",file:null,chapters:18,first:85,last:102}
];
const leaders={"Angry Gyarados":"분노의 갸라도스","Team Aqua Admin":"아쿠아단 간부","Rocket Executive":"로켓단 간부","Mawile (Mega)":"메가입치트","Tyranitar (Mega)":"메가마기라스","Prof. Sycamore":"플라타느박사",AZ:"AZ",Aaron:"충호",Agatha:"국화",Alder:"노간주",Archie:"아강",Barry:"용식",Bianca:"벨",Blue:"그린",Bruno:"시바",Caitlin:"카틀레야",Charon:"플루토",Chili:"팟",Cilan:"덴트",Cress:"콘",Cynthia:"난천",Cyrus:"태홍",Diantha:"카르네",Drake:"권수",Drasna:"드라세나",Flint:"대엽",Ghetsis:"게치스",Glacia:"미혜",Grimsley:"블래리",Karen:"카렌",Lance:"목호",Lenora:"알로에",Lorelei:"칸나",Lucian:"오엽",Lysandre:"플라드리",Malva:"파키라",Mars:"마스",Marshal:"렌부",Maxie:"마적",N:"N",Phoebe:"회연",Red:"레드",Saturn:"새턴",Shauntal:"시키미",Sidney:"혁진",Siebold:"즈미",Silver:"실버",Steven:"성호",Wally:"민진",Wikstrom:"간피",Will:"일목",Brock:"웅",Misty:"이슬","Lt. Surge":"마티스",Erika:"민화",Koga:"독수",Sabrina:"초련",Blaine:"강연",Giovanni:"비주기",Falkner:"비상",Bugsy:"호일",Whitney:"꼭두",Morty:"유빈",Chuck:"사도",Jasmine:"규리",Pryce:"류옹",Clair:"이향",Roxanne:"원규",Brawly:"철구",Wattson:"암페어",Flannery:"민지",Norman:"종길",Winona:"은송","Tate & Liza":"풍과 란",Juan:"윤진",Roark:"강석",Gardenia:"유채",Maylene:"자두","Crasher Wake":"맥실러",Fantina:"멜리사",Byron:"동관",Candice:"무청",Volkner:"전진",Cheren:"체렌",Roxie:"보미",Burgh:"아티",Elesa:"카밀레",Clay:"야콘",Skyla:"풍란",Brycen:"담죽",Drayden:"사간",Marlon:"시즈",Viola:"비올라",Grant:"자크로",Korrina:"코르니",Ramos:"후쿠지",Clemont:"시트론",Valerie:"마슈",Olympia:"고지카",Wulfric:"우르프","Tate":"풍","Liza":"란","Crasher":"맥실러","Mawile":"입치트","Tyranitar":"마기라스"};
const typeKo={normal:"노말",fire:"불꽃",water:"물",electric:"전기",grass:"풀",ice:"얼음",fighting:"격투",poison:"독",ground:"땅",flying:"비행",psychic:"에스퍼",bug:"벌레",rock:"바위",ghost:"고스트",dragon:"드래곤",dark:"악",steel:"강철",fairy:"페어리"};
const condKo={"Day only":"낮에만","Night only":"밤에만","Rain":"비","Storm":"폭풍","Snow":"눈","Sandstorm":"모래바람","Sunny":"맑은 날","Game Corner":"게임 코너","Spring only":"봄에만","Summer only":"여름에만","Autumn only":"가을에만","Winter only":"겨울에만","暴风雨":"폭풍","浓雾进化":"안개 속 진화"};
let dex=[],byId=new Map(),storyCache=new Map(),searchText="",progressionSetup=null,buddyOrders={};
const monName=id=>byId.get(Number(id))?.nameKo||byId.get(Number(id))?.name||("포켓몬 #"+id);
const image=(id,size=52)=>window.pkImage?window.pkImage(Number(id),monName(id),size):"";
const fmt=n=>Math.round(Number(n)||0).toLocaleString("ko-KR");
function leaderName(s){return leaders[s]||s||"스토리 전투"}
const badgeKo={Boulder:"회색",Cascade:"블루",Thunder:"오렌지",Rainbow:"무지개",Soul:"핑크",Marsh:"골드",Volcano:"크림슨",Earth:"그린",Zephyr:"윙",Hive:"인섹트",Plain:"레귤러",Fog:"팬텀",Storm:"쇼크",Mineral:"스틸",Rising:"라이징",Stone:"스톤",Knuckle:"너클",Dynamo:"다이나모",Heat:"히트",Balance:"밸런스",Feather:"페더",Mind:"마인드",Rain:"레인",Coal:"콜",Forest:"포레스트",Relic:"레릭",Cobble:"코블",Fen:"펜",Mine:"마인",Glacier:"아이스",Beacon:"비콘",Trio:"트리오",Basic:"베이직","The basics":"베이직",Insect:"인섹트",Bolt:"볼트",Quake:"퀘이크",Jet:"제트",Freeze:"프리즈",Legend:"레전드",Bug:"버그",Cliff:"클리프",Rumble:"럼블",Plant:"플랜트",Voltage:"볼티지",Fairy:"페어리",Psychic:"사이킥",Iceberg:"아이스버그"};
const chapterNames={"Victory Road":"챔피언로드","League Champion":"리그 챔피언","After the League":"리그 이후","The Crisis":"위기 사건","The Lakes":"호수의 사건","Lake of Rage":"분노의 호수","Radio Tower":"라디오타워","Mt. Silver":"은빛산","Mt. Chimney":"굴뚝산","Mt. Pyre":"피나무산","Relic Castle":"고대의 성","Galactic HQ":"갤럭시단 본부","Distortion":"깨어진 세계","Dragonspiral Tower":"용나선탑","N's Castle":"N의 성","Giant Chasm":"자이언트홀","Lumiose City":"미르시티","Parfum Palace":"파르팽 궁전","Team Flare":"플레어단"}; 
function chapterLabel(ch){if(ch.name?.startsWith("Elite Four: "))return "사천왕 · "+leaderName(ch.name.split(": ")[1]);if(ch.badge&&badgeKo[ch.badge])return badgeKo[ch.badge]+"배지";if(ch.badge?.includes("Champion"))return "리그 챔피언";return chapterNames[ch.name]||leaderName(ch.name)||"스토리 챕터"}
function restriction(s){const ix=s.lastIndexOf(" (");if(ix<0)return s;const mon=s.slice(0,ix),raw=s.slice(ix+2,-1);return mon+" · "+raw.split(" / ").map(x=>condKo[x]||x).join(" · ")}
function teamChanges(base,alt){if(!base)return"";const changed=[];alt.ids.forEach((id,i)=>{if(base.ids[i]!==id)changed.push((i+1)+"번 "+monName(base.ids[i])+" → "+monName(id))});return changed.length?changed.join(" / "):"기준 파티와 동일"}
const habitatNames={"Kanto":"관동","Johto":"성도","Hoenn":"호연","Sinnoh":"신오","Unova":"하나","Kalos":"칼로스","Viridian Forest":"상록숲","Pokémon Mansion":"포켓몬저택","Route 3":"3번도로","Route 9":"9번도로","Terra Cave":"대지의 동굴","Marine Cave":"해저 동굴","Sky Pillar":"하늘기둥","Cave of Origin":"각성의 사당","Friend Safari":"친구 사파리","Mt. Pyre":"피아나산","Fiery Path":"불꽃샛길","Mirage Tower":"환영의 탑","Route 113":"113번도로","Route 111 Desert":"111번도로 사막","Terminus Cave":"끝의 동굴","Pokémon Tower":"포켓몬타워","Route 1":"1번도로","Route 2":"2번도로","Route 4":"4번도로","Route 7":"7번도로","Route 8":"8번도로","Route 10":"10번도로","Route 11":"11번도로","Route 12":"12번도로","Route 13":"13번도로","Route 14":"14번도로","Route 15":"15번도로","Route 16":"16번도로","Route 17":"17번도로","Route 18":"18번도로","Route 19":"19번도로","Route 20":"20번도로","Route 21":"21번도로","Route 22":"22번도로","Route 23":"23번도로","Route 24":"24번도로","Route 25":"25번도로","Route 26":"26번도로","Route 27":"27번도로","Route 28":"28번도로","Route 29":"29번도로","Route 30":"30번도로","Route 31":"31번도로","Route 32":"32번도로","Route 33":"33번도로","Route 34":"34번도로","Route 35":"35번도로","Route 36":"36번도로","Route 37":"37번도로","Route 38":"38번도로","Route 39":"39번도로","Route 40":"40번도로","Route 41":"41번도로","Route 42":"42번도로","Route 43":"43번도로","Route 44":"44번도로","Route 45":"45번도로","Route 46":"46번도로","Route 47":"47번도로","Route 48":"48번도로","Route 49":"49번도로","Route 50":"50번도로","Route 51":"51번도로","Route 52":"52번도로","Route 53":"53번도로","Route 54":"54번도로","Route 55":"55번도로","Route 56":"56번도로","Route 57":"57번도로","Route 58":"58번도로","Route 59":"59번도로","Route 60":"60번도로","Route 61":"61번도로","Route 62":"62번도로","Route 63":"63번도로","Route 64":"64번도로","Route 65":"65번도로","Route 66":"66번도로","Route 67":"67번도로","Route 68":"68번도로","Route 69":"69번도로","Route 70":"70번도로","Route 71":"71번도로","Route 72":"72번도로","Route 73":"73번도로","Route 74":"74번도로","Route 75":"75번도로","Route 76":"76번도로","Route 77":"77번도로","Route 78":"78번도로","Route 79":"79번도로","Route 80":"80번도로","Route 81":"81번도로","Route 82":"82번도로","Route 83":"83번도로","Route 84":"84번도로","Route 85":"85번도로","Route 86":"86번도로","Route 87":"87번도로","Route 88":"88번도로","Route 89":"89번도로","Route 90":"90번도로","Route 91":"91번도로","Route 92":"92번도로","Route 93":"93번도로","Route 94":"94번도로","Route 95":"95번도로","Route 96":"96번도로","Route 97":"97번도로","Route 98":"98번도로","Route 99":"99번도로","Route 100":"100번도로","Route 101":"101번도로","Route 102":"102번도로","Route 103":"103번도로","Route 104":"104번도로","Route 105":"105번도로","Route 106":"106번도로","Route 107":"107번도로","Route 108":"108번도로","Route 109":"109번도로","Route 110":"110번도로","Route 111":"111번도로","Route 112":"112번도로","Route 114":"114번도로","Route 115":"115번도로","Route 116":"116번도로","Route 117":"117번도로","Route 118":"118번도로","Route 119":"119번도로","Route 120":"120번도로","Route 121":"121번도로","Route 122":"122번도로","Route 123":"123번도로","Route 124":"124번도로","Route 125":"125번도로","Route 126":"126번도로","Route 127":"127번도로","Route 128":"128번도로","Route 129":"129번도로","Route 130":"130번도로","Route 131":"131번도로","Route 132":"132번도로","Route 133":"133번도로","Route 134":"134번도로"};
function habitatLabel(value){
 let out=window.pkChapterText(value);
 for(const [en,ko] of Object.entries(habitatNames).sort((a,b)=>b[0].length-a[0].length))out=out.split(en).join(ko);
 return out;
}
function acquisitionInfo(id){
 const p=byId.get(Number(id));if(!p)return "";
 const legend=p.legendInfo;
 if(legend){
  const place=legend.placeEn||legend.place||"전설의 구역";
  const env=legend.envEn||legend.env||"";
  const cond=legend.condEn||legend.cond||"";
  return '<details class="mon-acquisition"><summary>획득 위치·해금 조건</summary><p>위치: '+esc(habitatLabel(place))+'</p>'+(env?'<p>환경: '+esc(env)+'</p>':'')+(cond?'<p>해금: '+esc(cond)+'</p>':'')+'</details>';
 }
 const habitats=p.habitats||[];
 const lines=habitats.slice(0,6).map(h=>'<li>'+esc(habitatLabel(h))+'</li>').join("");
 const evolution=p.evolvesFrom?'<p>진화로 획득: '+esc(p.evolvesFromKo||p.evolvesFrom)+'</p>':"";
 return '<details class="mon-acquisition"><summary>획득 위치·조건</summary>'+(lines?'<ul>'+lines+'</ul>':evolution||'<p>현재 도감 데이터에 직접 획득 위치가 없습니다. 진화·스토리 보상 여부를 확인하세요.</p>')+(habitats.length>6?'<p>외 '+(habitats.length-6)+'개 위치</p>':'')+evolution+'</details>';
}
function buddyOrderFor(chapterNo,t){
 const levels=(t.levels||t.ids.map(()=>t.level||0)).join(",");
 return buddyOrders[chapterNo+"|"+t.ids.join(",")+"|"+levels]||[];
}
function renderParty(t,index,base,chapterNo){
 const buddy=buddyOrderFor(chapterNo,t),first=buddy.indexOf(1);
 const changes=index===0?"기준 추천 파티":teamChanges(base,t);
 const mons=t.ids.map((id,i)=>'<div class="mon-card">'+image(id,44)+'<b>'+esc(monName(id))+'</b><small>Lv.'+(t.levels?.[i]??t.level??"?")+'</small>'+(buddy[i]?'<small>♥ 파트너 '+buddy[i]+'순위</small>':"")+acquisitionInfo(id)+'</div>').join("");
 const restrictions=(t.restrictedTagsEn||[]).map(restriction).join(" · ");
 return '<article class="party"><div class="row" style="align-items:center;justify-content:space-between"><h4>추천 파티 '+(t.displayRank||t.rank||index+1)+(t.isTied?"위 공동":"위")+(t.isEasyObtain?" · 획득 쉬움":"")+'</h4><button type="button" class="copy-team" data-team-ids="'+t.ids.join(",")+'" data-team-levels="'+(t.levels||[]).join(",")+'">파티 복사</button></div><div class="metrics">승률 '+fmt(t.winRate)+'% · 평균 '+Number(t.avgTurns||0).toFixed(1)+'턴 · 파티 최고 Lv.'+t.level+' · 필요 경험치 '+fmt(t.totalXp)+'</div>'+(first>=0?'<p class="metrics">첫 파트너 추천: '+esc(monName(t.ids[first]))+' · 실측 파트너 순위 기준</p>':'')+'<div class="team-row">'+mons+'</div><p class="metrics">교체 정보: '+esc(changes)+'</p>'+(restrictions?'<details><summary class="muted">획득 조건 '+(t.restrictedTagsEn||[]).length+'개 확인</summary><p class="muted">'+esc(restrictions)+'</p></details>':'<p class="muted">별도 시간·날씨 제한 없음으로 표기된 후보</p>')+'</article>';
}
function availableAt(chapterNo){
 const pattern=new RegExp("(^|\\b)Ch\\.?\\s*"+chapterNo+"(\\b|\\s|$)","i");
 return dex.filter(p=>(p.habitats||[]).some(h=>pattern.test(h)));
}
function setupKeyFor(regionKey,meta,panel=null){
 const starter=panel?.querySelector(".setup-starter")?.value||meta?.starters?.[0]?.id;
 const fossil=panel?.querySelector(".setup-fossil")?.value||(meta?.fossil?.choices?.[0]?.item)||"none";
 const second=panel?.querySelector(".setup-second-starter")?.value||(meta?.secondStarter?.choices?.[0]?.id);
 const mode=panel?.querySelector(".setup-hard-pool")?.checked?"full":"easy";
 return mode+":"+starter+":"+fossil+(meta?.secondStarter?":"+second:"");
}
function renderRegionSetup(regionKey,meta){
 const starters=(meta?.starters||[]).map(x=>'<option value="'+x.id+'">'+esc(monName(x.id))+'</option>').join("");
 const fossil=meta?.fossil?'<label>화석 선택<select class="setup-fossil">'+meta.fossil.choices.map(x=>'<option value="'+esc(x.item)+'">'+esc(monName(x.finalId))+'</option>').join("")+'</select></label>':"";
 const second=meta?.secondStarter?'<label>두 번째 스타터<select class="setup-second-starter">'+meta.secondStarter.choices.map(x=>'<option value="'+x.id+'">'+esc(monName(x.id))+'</option>').join("")+'</select></label>':"";
 return '<div class="rm-tile progression-setup"><b>추천 파티 기준 설정</b><div class="branch-tools"><label>스타터<select class="setup-starter">'+starters+'</select></label>'+fossil+second+'<label class="rm-check"><input class="setup-hard-pool" type="checkbox"> 희귀·고난도 획득 후보 포함</label></div><p class="muted">선택한 스타터·화석·획득 범위에 맞는 원본 추천 파티로 모든 챕터를 갱신합니다. 칼로스는 두 번째 스타터도 반영합니다.</p></div>';
}
function branchFor(ch,regionKey,panel){
 const meta=progressionSetup?.regionMeta?.[regionKey];
 const key=setupKeyFor(regionKey,meta,panel);
 const index=progressionSetup?.branchRef?.[String(ch.chapterNo)]?.[key];
 if(Number.isInteger(index)&&ch.branches?.[index])return {branch:ch.branches[index],index,key};
 if(meta?.secondStarter)return {branch:null,index:null,key};
 return ch.branches?.[0]?{branch:ch.branches[0],index:0,key}:{branch:null,index:null,key};
}
function renderChapter(ch,regionKey,meta,panel){
 const selected=branchFor(ch,regionKey,panel);
 const branch=selected.branch||{};
 const regionLabel=regions.find(r=>r.key===regionKey)?.name||"";
 const label=chapterLabel(ch);
 const route=ch.route||"";
 const obtainable=availableAt(ch.chapterNo);
 const unlockNote={2:"이슬의 블루체육관 클리어 · 키우미집 해금",48:"호연 리그 챔피언 클리어 · 사탕 공장 1회/일 해금",65:"신오 리그 챔피언 클리어 · 월드보스 해금",83:"하나 리그 챔피언 클리어 · 포록 보스 해금",101:"칼로스 리그 챔피언 클리어 · 사탕 공장 2회/일 이용 및 챕터 메가 레이드 해금"}[ch.chapterNo];
 const entryRequirement=ch.chapterNo===1?"스타터 선택 후 첫 챕터 진입":window.pkChapter(ch.chapterNo-1)+" 클리어";
 const nextMilestone=ch.chapterNo===102?"메인 스토리 6개 지방 완료":([14,31,48,66,84].includes(ch.chapterNo)?"다음 지방 "+window.pkChapter(ch.chapterNo+1)+" 진입":"다음 "+window.pkChapter(ch.chapterNo+1)+" 진행");
 const clearRequirement=ch.isPostLeague?"표시된 리그 이후 스토리 전투 격파":ch.isLeague?(ch.badge?"해당 지역 리그 챔피언 격파":"표시된 리그 상대 격파"):"표시된 챕터 보스 파티 전원 격파";
 const stageGate='<div class="rm-grid stage-gate"><div class="rm-tile"><b>진입 조건</b><span class="muted">'+entryRequirement+'</span></div><div class="rm-tile"><b>이번 단계 클리어</b><span class="muted">'+clearRequirement+' · 권장 레벨은 필수 제한이 아닌 시뮬레이션 기준</span></div><div class="rm-tile"><b>다음 진행 기준</b><span class="muted">'+nextMilestone+'</span></div></div>';
 const content=selected.branch?renderBranch(branch,ch.chapterNo):'<div class="rm-note">선택한 스타터·화석 조합에 해당하는 원본 추천 파티 데이터가 없습니다. 설정을 바꾸거나 원본 공략을 확인하세요.</div>';
 return '<details id="chapter-'+ch.chapterNo+'" class="chapter" data-chapter-no="'+ch.chapterNo+'" data-search="'+esc((window.pkChapter(ch.chapterNo)+" "+label+" "+route+" "+(ch.branches||[]).map(b=>leaderName(b.leader)).join(" ")+" "+regionLabel).toLowerCase())+'"><summary><span class="chapter-no">챕터 '+window.pkChapterNo(ch.chapterNo)+'</span><span class="chapter-title">'+esc(label)+(ch.isLeague?" · 리그":ch.isPostLeague?" · 리그 이후":"")+'</span><span class="chapter-route">'+esc(route)+'</span></summary><div class="chapter-body">'+stageGate+'<div class="branch-tools"><label class="rm-check"><input class="easy-filter" type="checkbox"> 시간·날씨 제한 없는 파티만</label><span class="muted">선택한 스타터 설정에 맞춘 추천 파티</span></div><div class="branch-content" data-branch-index="'+(selected.index??"")+'" data-branch-key="'+esc(selected.key)+'">'+content+'</div>'+(unlockNote?'<div class="rm-note" style="margin-top:10px"><b>클리어 후 해금 콘텐츠:</b> '+unlockNote+'</div>':'')+'<div class="rm-tile" style="margin-top:10px"><b>이 챕터에서 획득 가능한 포켓몬 · '+obtainable.length+'종</b><div class="pokemon-list">'+(obtainable.length?obtainable.slice(0,40).map(p=>'<span class="pokemon-pill">'+image(p.id,28)+'<span>'+esc(p.nameKo||p.name)+'</span></span>').join(""):'<span class="muted">도감 habitat 데이터에서 해당 챕터 번호를 찾지 못했습니다. 획득 가능 대상이 없다는 뜻은 아닙니다.</span>')+'</div>'+(obtainable.length>40?'<p class="muted">상위 40종 표시 · 전체 '+obtainable.length+'종</p>':'')+'</div></div></details>';
}
function bindExtraTeam(content,branch,chapterNo){
 const select=content?.querySelector(".extra-team-select"),result=content?.querySelector(".extra-team-result");
 if(!select||!result)return;
 const qualified=(branch.teams||[]).filter(t=>Number(t.winRate)>=80);
 select.addEventListener("change",()=>{
  if(select.value===""){result.innerHTML="";return;}
  const index=Number(select.value),team=qualified[index];
  result.innerHTML=team?'<div class="party-grid">'+renderParty(team,index,qualified[0],chapterNo)+'</div>':"";
 });
}
function refreshChapter(details,ch,regionKey,panel){
 const selected=branchFor(ch,regionKey,panel),content=details.querySelector(".branch-content");
 if(!content)return;
 content.dataset.branchIndex=selected.index??"";
 content.dataset.branchKey=selected.key;
 if(!selected.branch){content.innerHTML='<div class="rm-note">선택한 스타터·화석 조합에 해당하는 원본 추천 파티 데이터가 없습니다. 설정을 바꾸거나 원본 공략을 확인하세요.</div>';return;}
 const easy=details.querySelector(".easy-filter")?.checked;
 const teams=easy?(selected.branch.teams||[]).filter(t=>!t.hasSeasonOrWeather):(selected.branch.teams||[]);
 const rendered={...selected.branch,teams};
 content.innerHTML=renderBranch(rendered,ch.chapterNo);
 bindExtraTeam(content,rendered,ch.chapterNo);
}
function bindChapter(details,ch,regionKey,panel){
 const easy=details.querySelector(".easy-filter");
 easy?.addEventListener("change",()=>refreshChapter(details,ch,regionKey,panel));
 const selected=branchFor(ch,regionKey,panel);
 if(selected.branch)bindExtraTeam(details.querySelector(".branch-content"),selected.branch,ch.chapterNo);
}
function bindRegionSetup(panel,region,d){
 const controls=panel.querySelectorAll(".setup-starter,.setup-fossil,.setup-second-starter,.setup-hard-pool");
 const refresh=()=>panel.querySelectorAll(".chapter").forEach(el=>{
  const ch=d.chapters.find(x=>x.chapterNo===Number(el.dataset.chapterNo));
  if(ch)refreshChapter(el,ch,region.key,panel);
 });
 controls.forEach(el=>el.addEventListener("change",refresh));
}
function renderBranch(b,chapterNo){
 const weaknessRows=b.weaknesses||[];
 const weak=weaknessRows.map(w=>(typeKo[w.type]||w.type)+(w.quad?" · 4배 약점":"")).join(" / ");
 const strategy=weaknessRows.length
  ? "공략 순서: "+(weaknessRows.some(w=>w.quad)?"4배 약점 타입을 우선 편성하고, ":"")+"표시된 약점("+weak+")에 맞는 공격기를 준비하세요. 추천 파티는 해당 분기의 시뮬레이션 순위이며, 획득 조건이 맞는 상위 파티부터 선택하면 됩니다."
  : "공략 순서: 원본 데이터에 별도 약점이 기록되지 않았습니다. 추천 파티의 승률과 평균 턴을 비교하고, 상대 파티의 타입이 겹치지 않도록 공격 범위를 확보하세요.";
 const enemies=(b.enemy||[]).map(x=>'<div class="mon-card">'+image(x.id,54)+'<b>'+esc(monName(x.id))+'</b><small>Lv.'+x.level+'</small></div>').join("");
 const teams=(b.teams||[]).filter(t=>Number(t.winRate)>=80).slice(0,10);
 const excluded=(b.teams||[]).filter(t=>Number(t.winRate)<80).length;
 const chosen=teams.slice(0,3);
 const parties=chosen.map((t,i)=>renderParty(t,i,chosen[0],chapterNo)).join("");
 const extraOptions=teams.slice(3).map((t,i)=>'<option value="'+(i+3)+'">추천 파티 '+(t.displayRank||t.rank||i+4)+'위 · 승률 '+fmt(t.winRate)+'%</option>').join("");
 const extraTeams=extraOptions?'<details class="rm-extra-teams"><summary>추가 추천 파티 '+(teams.length-3)+'개 더 보기</summary><div class="branch-tools"><label>추가 파티 선택<select class="extra-team-select"><option value="">파티를 선택하세요</option>'+extraOptions+'</select></label></div><div class="extra-team-result"></div></details>':"";
 const excludedNote=excluded?'<p class="rm-note">승률 80% 미만 후보 '+excluded+'개는 추천 파티에서 제외했습니다. 아래 파티는 원본 시뮬레이션에서 최소 통과 기준을 충족한 조합입니다.</p>':"";
 return '<div class="rm-tile"><b>공략 요점</b><span class="muted">'+esc(strategy)+'</span></div><div class="rm-grid"><div class="rm-tile"><b>상대 정보</b><span class="muted">타입 '+esc(typeKo[b.type]||b.type||"자료 없음")+' · 최대 레벨 '+(b.enemyMaxLv||"?")+' · 추천 레벨 '+(b.recommendedLevel||"?")+'</span></div><div class="rm-tile"><b>육성 기준</b><span class="muted">최소 총 경험치 '+fmt(b.minTotalXp)+' · 합법 후보 '+(b.legalPoolSize||"?")+'종 · 추천 파티 '+teams.length+'개(승률 80% 이상)</span></div><div class="rm-tile"><b>상대 약점</b><span class="muted">'+esc(weak||"원본 약점 자료 없음")+'</span></div></div><h4>상대 파티</h4><div class="enemy-row">'+(enemies||'<span class="muted">상대 파티 자료 없음</span>')+'</div><h4>추천 파티와 교체 후보</h4><div class="party-grid">'+(parties||'<span class="muted">승률 80% 이상 추천 파티 자료가 없습니다.</span>')+'</div>'+extraTeams+excludedNote+'<p class="muted">추천 파티는 원본 v0.6.21 시뮬레이션의 승률·턴·경험치 순위입니다. 상위 3개를 먼저 표시하며, 나머지 80% 이상 후보도 선택해 비교할 수 있습니다. 각 파티의 획득 조건을 펼쳐 확인하세요.</p>';
}
async function loadRegion(region){
 if(storyCache.has(region.key))return storyCache.get(region.key);
 if(!progressionSetup)progressionSetup=await fetch("../data/progression-setup.json").then(r=>{if(!r.ok)throw Error(r.status);return r.json()});
 let d;
 if(region.key==="kalos"){
  const [a,b]=await Promise.all(["progression-kalos-a.json","progression-kalos-b.json"].map(f=>fetch("../data/"+f).then(r=>{if(!r.ok)throw Error(r.status);return r.json()})));
  d={...a,chapters:[...a.chapters,...b.chapters]};
 }else d=await fetch("../data/"+region.file).then(r=>{if(!r.ok)throw Error(r.status);return r.json()});
 d.regionMeta=progressionSetup.regionMeta[region.key];
 d.chapters.forEach(ch=>{ch.branchRef=progressionSetup.branchRef[String(ch.chapterNo)]||{};});
 storyCache.set(region.key,d);return d;
}
function renderRegionRouteMap(d,region){
 const stops=d.chapters.map(ch=>'<a class="rm-route-stop" href="#chapter-'+ch.chapterNo+'" data-jump-chapter="'+ch.chapterNo+'"><b>'+window.pkChapter(ch.chapterNo)+'</b><span>'+esc(chapterLabel(ch))+'</span><small>'+esc(ch.route||"")+'</small></a>').join("");
 return '<section class="rm-route-overview"><div class="row" style="justify-content:space-between;align-items:center"><b>'+esc(region?.name||"지역")+' 진행 경로</b><span class="muted">'+d.chapters.length+'개 챕터 · 항목을 누르면 상세 공략으로 이동</span></div><div class="rm-route-map">'+stops+'</div></section>';
}
async function openRegion(region,details){
 const box=details.querySelector(".region-content");
 if(details.dataset.loaded==="1")return;
 box.innerHTML='<p class="muted">챕터 데이터를 구성하는 중입니다.</p>';
 try{
  const d=await loadRegion(region),meta=d.regionMeta;
  box.innerHTML='<div class="rm-note" style="margin:8px 0 12px">파티 데이터 v'+esc(d.gameVersion)+' · 게임 v0.6.292 · 원본 공략 갱신 '+esc(progressionSetup.sourceUpdatedAt)+' · '+(d.chapters.length)+'개 챕터. 스타터·화석 설정에 따라 원본의 서로 다른 추천 파티가 표시됩니다.</div>'+renderRegionSetup(region.key,meta)+renderRegionRouteMap(d,region)+'<div class="chapter-list">'+d.chapters.map(ch=>renderChapter(ch,region.key,meta,details)).join("")+'</div>';
  box.onclick=async event=>{
   const jump=event.target.closest("[data-jump-chapter]");
   if(jump){event.preventDefault();const target=box.querySelector('#chapter-'+jump.dataset.jumpChapter);if(target){target.open=true;target.scrollIntoView({behavior:"smooth",block:"start"})}return;}
   const copy=event.target.closest(".copy-team");
   if(copy){const ids=copy.dataset.teamIds.split(",").map(Number),levels=copy.dataset.teamLevels.split(",");const value=ids.map((id,i)=>monName(id)+(levels[i]?" Lv."+levels[i]:"")).join("\\n");try{await navigator.clipboard.writeText(value);copy.textContent="복사 완료";setTimeout(()=>copy.textContent="파티 복사",1400)}catch{copy.textContent="복사 실패";setTimeout(()=>copy.textContent="파티 복사",1400)}}
  };
  box.querySelectorAll(".chapter").forEach(el=>{const ch=d.chapters.find(x=>x.chapterNo===Number(el.dataset.chapterNo));if(ch)bindChapter(el,ch,region.key,details)});
  bindRegionSetup(details,region,d);
  details.dataset.loaded="1";
  applySearch();
 }catch(e){box.innerHTML='<div class="rm-note">지역 데이터를 불러오지 못했습니다: '+esc(e.message)+'</div>'}
}
function applySearch(){
 const q=searchText.trim().toLowerCase();let visible=0;
 document.querySelectorAll(".region-panel").forEach(panel=>{
  let regionMatches=0;
  panel.querySelectorAll(".chapter").forEach(ch=>{const match=!q||ch.dataset.search.includes(q);ch.hidden=!match;if(match){visible++;regionMatches++}});
  panel.hidden=!!q&&panel.dataset.regionSearch&&!panel.dataset.regionSearch.includes(q)&&regionMatches===0;
 });
 $("#story-status").textContent=q?("검색 결과 "+visible+"개 챕터"):("전체 102개 챕터 · 지역을 펼쳐 확인");
}
function mountRegions(){
 const groudonGoal='<section class="rm-note groudon-goal"><b>목표 포켓몬: 원시그란돈</b><p>① 일반 그란돈을 먼저 보유해야 합니다. 원본 v0.6.292 도감 기준 호연 · 대지의 동굴(Terra Cave), 해금 조건은 전국도감 #1~#386의 땅·불꽃 타입 포켓몬 수집입니다.</p><p>② 대지의 동굴은 레벨 100 전설의 구역입니다. 그란돈의 기본 포획률은 도감 기준 약 1.18%이므로 포획 시도와 볼을 준비하세요.</p><p>③ 일반 그란돈을 보유하면 화요일 전설 메가 레이드에서 원시그란돈에 도전할 수 있습니다. 파리 시간 화요일 00:00~수요일 00:00은 한국 시간 화요일 08:00~수요일 08:00이며, 메가스톤은 필요하지 않습니다.</p><p class="muted">주간 대상과 실제 시작·종료 시각은 게임 내 이벤트 화면을 최종 기준으로 확인하세요.</p></section>';
 $("#region-list").innerHTML=groudonGoal+regions.map((r,i)=>'<details class="rm-panel region-panel" data-region-search="'+esc(r.name.toLowerCase())+'" '+(i===0?"open":"")+'><summary><span class="chapter-no">0'+(i+1)+'</span><span>'+r.name+' 지방</span><span class="rm-count">'+r.chapters+'개 챕터</span></summary><div class="rm-body region-content"><p class="muted">지역을 펼치면 챕터 데이터가 표시됩니다.</p></div></details>').join("");
 document.querySelectorAll(".region-panel").forEach((el,i)=>{const r=regions[i];el.addEventListener("toggle",()=>{if(el.open)openRegion(r,el)})});
 const first=document.querySelector(".region-panel");if(first?.open)openRegion(regions[0],first);
}
function renderUnderground(data,dexData,sim){
 const root=$("#underground-roadmap"),names={flooded:"침수 동굴",ancient:"고대 동굴",crystal:"수정 동굴",dark:"어둠 동굴",volcanic:"화산 동굴",galleries:"갱도"};
 const typeNames={water:"물",grass:"풀",electric:"전기",fire:"불꽃",rock:"바위",ground:"땅",ice:"얼음",psychic:"에스퍼",steel:"강철",ghost:"고스트",dark:"악",poison:"독",dragon:"드래곤",fighting:"격투",fairy:"페어리",normal:"노말",bug:"벌레",flying:"비행"};
 const ranks=[0,1,2,3,4,5],starts=sim?.starts||[1,25,50,75,100,150];
 const verified=sim?.schema==="pokecatch-underground-conquest-v4";
 const simRuns=sim?.assumptions?.runsPerScenario||1000,screenRuns=sim?.assumptions?.candidateScreeningRuns||100;
 const selection=verified?"동굴·랭크별 비전설 후보를 예비 선별한 뒤 최고 중앙값 주력 파티와 같은 날 사용 가능한 0중복 대체 파티를 선정":"검증된 동일일 출발 파티 데이터가 아직 준비되지 않음";
 root.innerHTML='<p>동굴마다 최소 2개의 추천 파티를 제공하며, 2회차는 1회차와 겹치지 않는 별도 개체로 구성합니다. 랭크와 출발 층수를 바꾸면 각 조합의 층수 분포가 갱신됩니다. R0부터 R5까지는 성장 단계별 비교 기준이며, 아래 수치는 해당 조건의 시뮬레이션 결과이지 게임 내 보장 층수가 아닙니다.</p><div class="rm-grid"><div class="rm-tile"><b>진입·일일 진행</b><span class="muted">지하통로가 개방된 뒤 이용합니다. 일일 출발 횟수는 빈 슬롯 1~4개 기준 8 / 9 / 10 / 10회이며, 추가 슬롯 비용은 150 / 500 / 1,000 샤드입니다. 한 번 출발할 때 서로 다른 포켓몬 3마리를 사용하고, 같은 개체는 하루 한 번만 출발할 수 있습니다.</span></div><div class="rm-tile"><b>고층 일일 파견 기준</b><span class="muted">원본 v0.6.292 가이드의 고수익 10회 파견 계획은 빈 슬롯 4개, 당일 출발 10회, Lv.100 R5 파티, 150F 출발을 전제로 합니다. 이 조건은 일반 입장 해금 조건이 아니라 해당 고층 파견 계획의 전제입니다.</span></div><div class="rm-tile"><b>랭크별 권장 목표</b><span class="muted">R0: 100F 첫 돌파 시도 · R1–R2: 100F 이후 안정화와 150F 접근 · R3: 150F 중앙값 돌파 · R4: 200F 중앙값 돌파 · R5: 주력 파티의 10백분위 200F 이상을 노리는 심층 단계</span></div></div><div class="branch-tools"><label>동굴<select id="rm-cave">'+data.themes.map(t=>'<option value="'+t.key+'">'+names[t.key]+'</option>').join("")+'</select></label><label>랭크<select id="rm-rank">'+ranks.map(r=>'<option value="r'+r+'">R'+r+(r===0?" · 첫 돌파":r===5?" · 심층 도전":" · 성장 단계")+'</option>').join("")+'</select></label><label>출발 층수<select id="rm-start-floor">'+starts.map(f=>'<option value="'+f+'">'+f+'F에서 출발</option>').join("")+'</select></label></div><div id="rm-cave-teams"></div><p class="muted">파티 시뮬레이션 v'+(sim?.gameVersion||"자료 없음")+' · 후보 원천 v0.6.21 · '+screenRuns+'회 예비 선별 후 파티·출발 층 조합별 '+simRuns+'회 재검증. 조건: 3마리, Lv.100, 동일 랭크, 비이로치, 맛 취향 없음, 낮 시간. '+esc(selection)+'.</p><div class="rm-note">2회차 파티는 1회차와 포켓몬 ID 중복 0마리로 구성해 같은 날 연속 출발해도 같은 개체를 재사용하지 않습니다. 주력 중앙값의 80% 이상을 우선하며, 80% 미만인 대체 파티는 그 비율을 카드에 표시합니다. 후보 풀은 과거 v0.6.21 비전설 파티에서 가져왔고, 모든 결과는 현재 엔진 v0.6.292로 다시 시뮬레이션했습니다. 고대 동굴은 현재 페어리 타입이 추가됐지만, 후보 풀 자체는 과거 스냅샷입니다. 원본 가이드 v1.6.1의 최종 고수익 파견 예시는 침수 2팀·화산 2팀·수정 3팀·어둠 1팀·갱도 2팀(총 10회·서로 다른 포켓몬 30마리)이며, 고대 동굴은 해당 편성에서 제외됩니다. 이 화면은 각 동굴의 비전설 진행용 2파티 비교이며, 그 10팀 최종 편성을 그대로 재현한 것은 아닙니다.</div>';
 const render=()=>{
  const t=data.themes.find(x=>x.key===$("#rm-cave").value),rank=Number($("#rm-rank").value.slice(1)),start=Number($("#rm-start-floor").value);
  const pool=rank===0?(t.pushNonLegendTeams||[]):(t.maxPushNonLegendTeams||[]);
  const simTheme=verified?sim.themes.find(x=>x.key===t.key):null;
  const stage=simTheme?.stages?.find(x=>x.rank===rank);
  let cards=[];
  if(stage?.parties?.length)cards=stage.parties.map(p=>{const result=p.floors.find(f=>f.fromFloor===start)||p.floors[0];return {ids:p.teamIds,median:result?.medianFloor,mean:result?.meanFloor,low:result?.lowFloor,high:result?.highFloor,samples:result?.samples,overlap:p.overlapWithPrimary,retentionPct:p.retentionPct,label:p.slot===1?"1회차 · 주력 파티":"2회차 · 대체 파티",reason:p.selectionReason,screening:p.screening};});
  if(!cards.length)cards=pool.slice(0,2).map((p,i)=>({ids:p.ids,median:rank===0?p.r0?.avgFloor:p.r5?.avgFloor,label:i===0?"1회차 추천 후보":"2회차 대체 후보"}));
  const types=(t.types||[]).map(x=>typeNames[x]||x);
  if(t.key==="ancient")types.push("페어리*");
  const goal=["100F 첫 돌파를 시도합니다. 결과가 100F에 못 미치면 R1 투자 전에 해당 동굴의 두 파티 평균과 하위 범위를 비교하세요.","100F 이후 구간의 변동을 줄이는 단계입니다. 주력 파티를 먼저 쓰고, 2회차에는 대체 파티로 별도 개체를 운용하세요.","150F 접근 단계입니다. 중앙값이 150F에 못 미치면 R3 승급을 서두르기보다 맛·이로치·랭크 조건을 확인하세요.","150F를 중앙값 기준으로 넘기는 단계입니다. 이 구간부터 150F 이후 출발 시뮬레이션도 함께 비교하세요.","200F 중앙값을 노리는 단계입니다. 10백분위가 200F 아래인 대체 파티는 안정 파밍보다 보조 시도로 취급하세요.","심층 파밍 단계입니다. 주력 파티의 10백분위와 2회차 파티의 중복률을 함께 확인하고, 150F 출발은 별도 수치로 판단하세요."][rank];
  $("#rm-cave-teams").innerHTML='<div class="rm-grid"><div class="rm-tile"><b>'+names[t.key]+' · 출현 타입 풀</b><span class="muted">'+types.join(" · ")+'</span><p class="muted">'+(t.key==="ancient"?"* 페어리는 원본 v0.6.292의 현재 타입 풀 안내. 후보 원천 데이터는 과거 스냅샷입니다.":"동굴 테마의 출현 타입 분류이며, 이 목록만으로 각 전투의 약점을 단정하지 마세요.")+'</p></div><div class="rm-tile"><b>이번 랭크의 공략 목표</b><span class="muted">'+goal+'</span></div><div class="rm-tile"><b>파티 운용 순서</b><span class="muted">1회차는 중앙값이 가장 높은 주력 조합, 2회차는 포켓몬 중복을 줄인 대체 조합으로 운용합니다. 같은 개체를 같은 날 두 번 출발시키지 마세요.</span></div></div><div class="party-grid">'+cards.map((p,i)=>'<article class="party"><h4>'+p.label+'</h4><div class="team-row">'+p.ids.map(id=>'<div class="mon-card">'+image(id,48)+'<b>'+esc(monName(id))+'</b></div>').join("")+'</div><div class="metrics">'+(p.median!=null?"출발 "+start+"F 기준 중앙값 "+fmt(p.median)+"F":"층수 시뮬레이션 자료 없음")+(p.mean!=null?" · 평균 "+fmt(p.mean)+"F":"")+(p.low!=null?" · 10–90백분위 "+fmt(p.low)+"–"+fmt(p.high)+"F":"")+'</div><p class="muted">'+(p.samples?p.samples+"회 재검증 · ":"")+(p.screening?"예비 선별 중앙값 "+fmt(p.screening.median)+"F · ":"")+(i===1&&p.overlap!=null?"1회차와 중복 "+p.overlap+"마리 · ":"")+(i===1&&p.retentionPct!=null?"주력 대비 "+p.retentionPct+"%"+(p.retentionPct<80?" · 80% 미만":" · 80% 이상"):"해당 랭크의 최고 중앙값 주력 조합")+'</p></article>').join("")+'</div>';
 };
 ["#rm-cave","#rm-rank","#rm-start-floor"].forEach(s=>$(s).addEventListener("change",render));render();
}
function renderBloc(data){
 const root=$("#bloc-roadmap"),boss=data.bosses[0];
 root.innerHTML='<p>하나 리그 클리어 후 해금되는 10마리 출전 콘텐츠입니다. 보스의 약점과 기술을 확인하고 R0 기본 파티에서 R5 파티로 교체합니다.</p><div class="branch-tools"><label>보스<select id="rm-bloc-boss">'+data.bosses.map(b=>'<option value="'+b.bossId+'">'+esc(monName(b.bossId))+'</option>').join("")+'</select></label><label>파티 랭크<select id="rm-bloc-rank"><option value="r0">R0</option><option value="r5">R5</option></select></label></div><div id="rm-bloc-result"></div><div class="rm-grid"><div class="rm-tile"><b>해금 조건</b><span class="muted">하나 리그 클리어</span></div><div class="rm-tile"><b>전투 규칙</b><span class="muted">'+data.mechanics.teamSize+'마리 · '+data.mechanics.durationSec+'초 · 메가진화 최대 '+data.mechanics.megaLimit+'마리</span></div><div class="rm-tile"><b>보상 상한</b><span class="muted">평일 '+data.mechanics.weekdaySteps+'단계 / 주말 '+data.mechanics.weekendSteps+'단계 · 무지개 블록 평일 '+data.mechanics.weekdayMaxRainbow+'개 / 주말 '+data.mechanics.weekendMaxRainbow+'개</span></div></div><p class="muted">데이터 v'+data.gameVersion+' · 보스별 10마리 추천 파티와 평일·주말 보상 추정치</p>';
 const render=()=>{const b=data.bosses.find(x=>x.bossId===+$("#rm-bloc-boss").value)||boss,p=b.plans[$("#rm-bloc-rank").value];const mons=p.ids.map(id=>'<div class="mon-card">'+image(id,44)+'<b>'+esc(monName(id))+'</b></div>').join("");$("#rm-bloc-result").innerHTML='<div class="rm-tile"><b>'+esc(monName(b.bossId))+' · 약점 '+esc([...(b.weak4x||[]).map(x=>typeKo[x]+" 4배"),...(b.weak2x||[]).map(x=>typeKo[x]+" 2배")].join(" / ")||"없음")+'</b><span class="muted">보스 기술: '+((b.moves||[]).length+"종 · "+(b.hasSpread?"전체 공격 포함":"단일 공격 중심"))+'</span><div class="team-row" style="margin-top:10px">'+mons+'</div></div><div class="rm-grid" style="margin-top:8px"><div class="rm-tile"><b>평일 평균</b><span class="muted">'+p.weekday.step+'단계 · 블록 '+p.weekday.got+' · 무지개 '+p.weekday.rb+' · 피해 '+fmt(p.weekday.dmg)+'</span></div><div class="rm-tile"><b>주말 평균</b><span class="muted">'+p.weekend.step+'단계 · 블록 '+p.weekend.got+' · 무지개 '+p.weekend.rb+' · 피해 '+fmt(p.weekend.dmg)+'</span></div></div>'};
 $("#rm-bloc-boss").addEventListener("change",render);$("#rm-bloc-rank").addEventListener("change",render);render();
}
function renderCandy(data){
 const root=$("#candy-roadmap"),types=data.types,ko=typeKo;
 root.innerHTML='<p>호연 리그 챔피언 클리어 후 해금됩니다. 경험치 사탕 수급을 통해 핵심 포켓몬을 먼저 레벨업하고, 타입별로 부족한 파티를 보완합니다.</p><div class="branch-tools"><label>상대 타입<select id="rm-candy-type">'+types.map(t=>'<option value="'+t.type+'">'+(ko[t.type]||t.type)+'</option>').join("")+'</select></label><label>파티 유형<select id="rm-candy-team"><option value="nonLegendTeam">비전설 파티</option><option value="legendTeam">전설 포함 파티</option></select></label><label>성장 단계<select id="rm-candy-tier"><option value="r0">R0</option><option value="t20">단일 맛 +20%</option><option value="r2">이로치 + 맛 + R2</option><option value="r5">이로치 + 맛 + R5</option></select></label></div><div id="rm-candy-result"></div><div class="rm-grid"><div class="rm-tile"><b>해금 조건</b><span class="muted">호연 리그 챔피언 클리어</span></div><div class="rm-tile"><b>콘텐츠 규칙</b><span class="muted">6마리 · 5층마다 캠프 · 10층마다 레어 캔디 · 레어 캔디 일일 최대 '+data.mechanics.rareCandyDailyCap+'개</span></div><div class="rm-tile"><b>사탕 보상</b><span class="muted">30층부터 특대 경험치 사탕 · 60층부터 랭크 보상 · 최대 R5</span></div></div><p class="muted">데이터 v'+data.gameVersion+' 스냅샷 · 타입별 파티의 평균 층수와 경험치 보상</p>';
 const render=()=>{const row=types.find(t=>t.type===$("#rm-candy-type").value),key=$("#rm-candy-team").value,tier=$("#rm-candy-tier").value,base=row[key]||row.nonLegendTeam,line=base.byTier?.[tier]||base,stat=line.tiers?.[tier]||base.tiers?.[tier];const mons=(line.ids||[]).map((id,i)=>'<div class="mon-card">'+image(id,44)+'<b>'+esc(monName(id))+'</b><small>'+esc(({"辣":"매운맛","涩":"떫은맛","甜":"단맛","酸":"신맛","苦":"쓴맛"})[line.flavors?.[i]]||line.flavors?.[i]||"")+'</small></div>').join("");$("#rm-candy-result").innerHTML='<div class="rm-tile"><b>'+(ko[row.type]||row.type)+' 타입 대응 파티</b><div class="team-row" style="margin-top:8px">'+mons+'</div><div class="rm-grid" style="margin-top:10px"><div class="rm-tile"><b>평균 도달</b><span class="muted">'+stat.avg+'층 · 범위 '+stat.min+'–'+stat.max+'층</span></div><div class="rm-tile"><b>50층 통과율</b><span class="muted">'+stat.pass50Rate+'%</span></div><div class="rm-tile"><b>경험치 보상</b><span class="muted">'+fmt(stat.totalXp)+' XP · XL '+fmt(stat.xl)+'개 · 특대 '+fmt(stat.big)+'개</span></div></div></div>'};
 ["#rm-candy-type","#rm-candy-team","#rm-candy-tier"].forEach(s=>$(s).addEventListener("change",render));render();
}
function renderCore(data){
 const m=data.pension||data.pensionMechanics,root=$("#core-roadmap");
 const labels=["이로치","맛 취향","지하 주얼 R1","지하 주얼 R2","지하 주얼 R3","지하 주얼 R4","지하 주얼 R5"];
 const statKo=["전체 능력치 ×1.10(+10%)","주력 공격 또는 스피드 단일 능력치 최대 ×1.20(+20%)","전체 능력치 ×1.15(+15%)","전체 능력치 ×1.32(+32.3%)","전체 능력치 ×1.52(+52.1%)","전체 능력치 ×1.75(+74.9%)","전체 능력치 ×2.01(+101.1%)"];
 const extraKo=[
  "키우미집 사탕 생산 효율 ×10 · 일반 포켓몬은 알 부화로 획득 가능",
  "배틀타워 상점에서 20 BP로 맛 사탕 교환 · 효율이 높은 투자",
  "엘리트 I 기라티나·제크로무 공략의 핵심 성장 단계",
  "엘리트 III·IV 게노세크트 공략의 핵심 조건 · 모든 카세트 해금",
  "최종 단계 배틀타워 고층 및 지하 대동굴 심층 도전",
  "고난도 엘리트 IV·V 반복 공략 및 월드보스 점수 경쟁",
  "전체 능력치 2배 · 랭크 단계마다 레벨업 경험치 요구량 ×1.5"
 ];
 root.innerHTML='<p>성장 우선순위는 이로치와 맛 취향으로 기본 능력치를 강화하고, 지하 주얼 랭크를 올려 엘리트와 엔드게임의 요구 전력을 맞추는 순서로 잡습니다.</p><div class="rm-grid">'+data.growthTable.map((x,i)=>'<div class="rm-tile"><b>'+labels[i]+'</b><span>'+statKo[i]+'</span><p class="muted">'+extraKo[i]+'</p></div>').join("")+'</div><div class="rm-grid" style="margin-top:10px"><div class="rm-tile"><b>키우미집 해금</b><span class="muted">관동 블루체육관(이슬) 클리어</span></div><div class="rm-tile"><b>알 생성·부화</b><span class="muted">생성 '+m.eggTimeHours+'시간 · 부화 '+m.hatchTimeHours+'시간</span></div><div class="rm-tile"><b>이로치 알 확률</b><span class="muted">기본 1/512 · 이로치 부모 1/16 · 이로치 부모 + 벨루열매 1/8</span></div><div class="rm-tile"><b>벨루열매 획득</b><span class="muted">배틀타워 75층 이상 상점에서 250 BP로 교환. 메타몽은 최대 4개까지 보관할 수 있습니다.</span></div></div><p class="muted">성장 자료 v'+esc(data.gameVersion)+' · 야생 이로치 '+esc(m.wildShinyRate)+' · 알 생성·부화 시간은 해당 데이터 스냅샷 기준</p>';
}
async function loadGrowth(){
 try{
  const [und,bloc,candy,priority,sim]=await Promise.all([
   fetch("../data/underground-full.json").then(r=>r.json()),
   fetch("../data/bloc-boss.json").then(r=>r.json()),
   fetch("../data/candy-factory.json").then(r=>r.json()),
   fetch("../data/priority.json").then(r=>r.json()),
   fetch("../data/underground-conquest-parties.json").then(r=>r.ok?r.json():null).catch(()=>null)
  ]);
  renderUnderground(und,dex,sim);renderBloc(bloc);renderCandy(candy);renderCore(priority);
 }catch(e){["#underground-roadmap","#bloc-roadmap","#candy-roadmap","#core-roadmap"].forEach(s=>$(s).innerHTML='<p class="rm-note">성장 데이터 오류: '+esc(e.message)+'</p>')}
}
$("#chapter-search").addEventListener("input",async e=>{searchText=e.target.value;if(searchText.trim()){const panels=[...document.querySelectorAll(".region-panel")];await Promise.all(panels.map((panel,i)=>openRegion(regions[i],panel)));}applySearch()});
async function init(){
 try{
  const [p,b]=await Promise.all([fetch("../data-v2/pokedex.json").then(r=>{if(!r.ok)throw Error(r.status);return r.json()}),fetch("../data/buddy-orders.json").then(r=>r.ok?r.json():null).catch(()=>null)]);dex=p.list||[];byId=new Map(dex.map(x=>[Number(x.id),x]));buddyOrders=b?.orders||{};
  mountRegions();loadGrowth();window.__roadmapDexReady=true;window.dispatchEvent(new Event("roadmap:dex-ready"));
 }catch(e){$("#region-list").innerHTML='<div class="rm-note">도감 데이터를 불러오지 못했습니다: '+esc(e.message)+'</div>'}
}
init();