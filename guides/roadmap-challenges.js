const challengeTypeKo={normal:"노말",fire:"불꽃",water:"물",electric:"전기",grass:"풀",ice:"얼음",fighting:"격투",poison:"독",ground:"땅",flying:"비행",psychic:"에스퍼",bug:"벌레",rock:"바위",ghost:"고스트",dragon:"드래곤",dark:"악",steel:"강철",fairy:"페어리"};
const trainerKo={lorelei:"칸나",bruno:"시바",agatha:"국화",lance:"목호",blue:"그린",will:"일목","koga-hgss":"독수","bruno-hgss":"시바",karen:"카렌","lance-hgss":"목호",sidney:"혁진",phoebe:"회연",glacia:"미혜",drake:"권수",steven:"성호",aaron:"충호",bertha:"들국화",flint:"대엽",lucian:"오엽",cynthia:"난천",shauntal:"망초",grimsley:"블래리",caitlin:"카틀레야",marshal:"연무",n:"N",ghetsis:"게치스",malva:"파키라",siebold:"즈미",wikstrom:"간피",drasna:"드라세나",diantha:"카르네",korrina:"코르니"};
const chapterStoneKo={Pidgeotite:"피죤투나이트",Slowbronite:"야도란나이트",Gyaradosite:"갸라도스나이트",Manectite:"썬더볼트나이트",Altarianite:"파비코리나이트",Absolite:"앱솔나이트",Glalitite:"얼음귀신나이트",Sharpedonite:"샤크니아나이트",Abomasite:"눈설왕나이트",Lucarionite:"루카리오나이트"};
function challengeWeather(s){return ({gale:"강풍",storm:"폭풍",rain:"비",snow:"눈",blizzard:"눈보라",sunny:"맑음",clear:"맑음",ash:"화산재",breeze:"산들바람",fog:"안개",sandstorm:"모래바람",sand:"모래바람",psyche:"사이코필드"})[s]||weatherKo(s)}
function challengeZone(s){const known={"Cerulean Cave":"블루시티 동굴","Seafoam Islands":"쌍둥이섬","Mt. Silver":"은빛산","Cave of Origin":"각성의 사당","Spear Pillar":"창기둥","Giant Chasm":"자이언트홀","Terminus Cave":"끝의 동굴","Victory Road":"챔피언로드"};const m=String(s||"").match(/^Route (\d+)$/);return known[s]||(m?m[1]+"번 도로":s||"장소 자료 없음")}
function challengePartyCards(teams,label){
 return '<div class="party-grid">'+teams.map((t,i)=>'<article class="party"><h4>'+(label||"추천 파티")+' '+(i+1)+'위 · 승률 '+t.winRate+'%</h4><div class="metrics">평균 '+Number(t.avgTurns||0).toFixed(1)+'턴 · 평균 기절 '+Number(t.avgKo||0).toFixed(2)+'마리</div><div class="team-row">'+t.ids.map(id=>'<div class="mon-card">'+image(id,42)+'<b>'+esc(monName(id))+'</b></div>').join("")+'</div><p class="metrics">'+esc(costKo(t.costSummary))+'</p></article>').join("")+'</div>';
}

function renderBossAuraReference(){
 const root=$("#elite-roadmap");
 root.insertAdjacentHTML("beforeend",'<details class="rm-panel" id="rm-boss-aura-panel"><summary>보스 오라 · 적용 전투와 계산 규칙</summary><div class="rm-body"><div class="rm-grid"><div class="rm-tile"><b>오라 적용</b><span class="muted">일반 전설의 구역 보스(엘리트 제외) · 챕터 메가 레이드(일반/이로치) · 월드보스 아르세우스 포획 단계</span></div><div class="rm-tile"><b>오라 미적용</b><span class="muted">표준 전설 엘리트 I~V · 화요일 전설 메가 레이드(일반 포획 단계/엘리트) · 월드보스 실드 단계 · 엘리트 V 이후 이로치 도전</span></div><div class="rm-tile"><b>계산 기준</b><span class="muted">일반 포켓몬 기여도 C = max(1, 레벨/100 × 1.15^랭크). 이로치 기여도 C = 1. 팀 오라 A는 전투 참가 포켓몬 C의 평균입니다.</span></div><div class="rm-tile"><b>보스 보정</b><span class="muted">보스 HP 배율 A · 보스 피해 배율 A². 보유함 전체가 아니라 실제 전투 참가 파티만 계산합니다.</span></div></div><div class="rm-note">전략: 오라가 적용되는 전투의 추천 파티는 오라 미적용 엘리트 파티와 그대로 비교하면 안 됩니다. 이로치는 랭크와 무관하게 기여도 1로 계산되며, 일반 포켓몬의 랭크 상승은 보스 HP와 피해도 함께 키우므로 승률·클리어 시간을 기준으로 판단하세요. (Boss Aura 가이드 v1.0.1 · 게임 v0.6.292)</div></div></details>');
}
function renderLeagueEliteChallenges(data){
 const root=$("#elite-roadmap");
 root.insertAdjacentHTML("beforeend",'<details class="rm-panel" id="rm-league-elite-panel"><summary>지역 엘리트 리그 · 6개 지방</summary><div class="rm-body"><p>각 지방의 엘리트 리그는 해당 지역의 5~6명 상대를 순서대로 상대하는 도전입니다. 이 자료는 리그 전체를 통과하는 6마리 파티를 1,000회 시뮬레이션해, 승률 80%가 되는 가장 낮은 육성 단계의 조합을 골랐습니다.</p><div class="branch-tools"><label>지역<select id="rm-league-region">'+data.leagues.map(l=>'<option value="'+l.region+'">'+esc(regionKo[l.region]||l.regionEn)+'</option>').join("")+'</select></label><label>난이도<select id="rm-league-tier"><option value="1">엘리트 I</option><option value="2">엘리트 II</option><option value="3">엘리트 III</option><option value="4">엘리트 IV</option><option value="5">엘리트 V</option></select></label></div><div id="rm-league-result"></div><p class="muted">추천 파티 자료 v'+esc(data.gameVersion)+' · '+esc(data.build)+' · 지역 '+data.totalRegions+'개 · 팀별 1,000회 검증. 최초 해금 챕터는 원본 데이터에 명시되지 않아 임의로 단정하지 않았습니다.</p></div></details>');
 const render=()=>{
  const l=data.leagues.find(x=>x.region===$("#rm-league-region").value),tier=$("#rm-league-tier").value,block=l?.elites?.[tier];
  if(!l||!block){$("#rm-league-result").innerHTML='<div class="rm-note">선택한 지역·난이도의 자료가 없습니다.</div>';return}
  const members=l.members.map((m,i)=>'<span class="chip">'+(i+1)+'. '+esc(trainerKo[m.sprite]||m.leader)+' · '+esc(challengeTypeKo[m.type]||m.type)+(m.champion?" · 챔피언":"")+'</span>').join(" ");
  $("#rm-league-result").innerHTML='<div class="rm-grid"><div class="rm-tile"><b>'+esc(regionKo[l.region]||l.regionEn)+' 리그 상대</b><span class="muted">'+l.battleCount+'연전 · '+l.members.length+'명</span><p>'+members+'</p></div><div class="rm-tile"><b>최소 추천 육성</b><span class="muted">'+esc(costKo(block.minCostSummary||block.minTierLabel))+'</span></div><div class="rm-tile"><b>진행·완료 기준</b><span class="muted">선택한 등급은 해당 지역의 5~6명 연속 전투를 기준으로 한 도전입니다. I → V는 권장 난이도 순서이며, 실제 등급별 해금·보상 조건은 원본 데이터에 명시되지 않아 단정하지 않습니다.</span></div></div>'+challengePartyCards(block.top3,"리그 파티");
 };
 $("#rm-league-region").addEventListener("change",render);$("#rm-league-tier").addEventListener("change",render);render();
}
function renderLegendaryMegaRaidChallenges(data){
 const root=$("#elite-roadmap");
 root.insertAdjacentHTML("beforeend",'<details class="rm-panel" id="rm-mega-raid-panel"><summary>전설 메가 레이드 · '+data.bosses.length+'종</summary><div class="rm-body"><p>전설 메가 레이드는 칼로스 리그 클리어 후 매주 화요일(파리 시간) 열립니다. 이 콘텐츠에는 보스 오라가 적용되지 않습니다. 일반 포획 단계에서 승리할 때마다 기본 1% 포획 시도가 발생하고, 포획 성공 후 엘리트 I가 해금됩니다. 엘리트 V를 완료하면 해당 전설 메가의 이로치 포획 단계가 열립니다.</p><div class="branch-tools"><label>보스<select id="rm-mega-raid-boss">'+data.bosses.map(b=>'<option value="'+b.foeId+'">'+esc(monName(b.foeId))+'</option>').join("")+'</select></label><label>난이도<select id="rm-mega-raid-tier"><option value="capture">일반 포획 단계</option><option value="1">엘리트 I</option><option value="2">엘리트 II</option><option value="3">엘리트 III</option><option value="4">엘리트 IV</option><option value="5">엘리트 V</option></select></label></div><div id="rm-mega-raid-result"></div><p class="muted">전설 메가 레이드 파티 자료 v'+esc(data.gameVersion)+' · '+esc(data.build)+' · 보스 '+data.totalBosses+'종. 게임 버전 스냅샷이므로 현재 게임 내 등장 일정과 대조하세요.</p></div></details>');
 const render=()=>{
  const b=data.bosses.find(x=>x.foeId===Number($("#rm-mega-raid-boss").value)),tier=$("#rm-mega-raid-tier").value,block=tier==="capture"?b?.capture:b?.elites?.[tier];
  if(!b||!block){$("#rm-mega-raid-result").innerHTML='<div class="rm-note">선택한 난이도의 추천 파티 자료가 없습니다.</div>';return}
  const types=(b.types||[]).map(x=>challengeTypeKo[x]||x).join(" · "),reward=tier==="capture"?"포획 성공 시 엘리트 I 해금":tier==="3"?"첫 승리 보상: 테두리":tier==="5"?"첫 승리 보상: 이로치 포획 단계 해금":b.eliteReward?.type?((challengeTypeKo[b.eliteReward.type]||b.eliteReward.type)+" 타입 최상급 주얼"):"자료 없음";
  $("#rm-mega-raid-result").innerHTML='<div class="rm-grid"><div class="rm-tile"><div class="row" style="align-items:center;gap:8px">'+image(b.foeId,48)+'<b>'+esc(monName(b.foeId))+'</b></div><span class="muted">'+esc(regionKo[b.region]||b.region)+' · '+esc(challengeZone(b.zoneEn))+' · '+esc(challengeWeather(b.weather))+' · '+esc(types)+'</span></div><div class="rm-tile"><b>최소 추천 육성</b><span class="muted">'+esc(costKo(block.minCostSummary||block.minTierLabel))+'</span></div><div class="rm-tile"><b>첫 승리 보상</b><span class="muted">'+esc(reward)+'</span></div></div>'+challengePartyCards(block.top3,"추천 파티");
 };
 $("#rm-mega-raid-boss").addEventListener("change",render);$("#rm-mega-raid-tier").addEventListener("change",render);render();
}
function renderChapterMegaRaidChallenges(data){
 const root=$("#rm-legend-extra");
 root.insertAdjacentHTML("beforeend",'<details class="rm-panel" id="rm-chapter-mega-panel"><summary>챕터 메가 레이드 · '+data.bosses.length+'종</summary><div class="rm-body"><p>칼로스 리그 클리어 후, 해당 스토리 챕터의 지정 날씨에서 메가 레이드 보스가 출현합니다. 이 챕터 메가 레이드에는 보스 오라가 적용됩니다. 보스를 쓰러뜨리면 메가스톤 획득을 시도할 수 있습니다. 이 데이터는 일반·이로치 조우별 추천 파티를 구분합니다.</p><div class="branch-tools"><label>레이드<select id="rm-chapter-mega-boss">'+data.bosses.map(b=>'<option value="'+b.foeId+'">'+window.pkChapter(b.chapterNum)+' · '+esc(monName(b.foeId))+'</option>').join("")+'</select></label><label>조우 유형<select id="rm-chapter-mega-mode"><option value="normal">일반 조우</option><option value="shiny">이로치 조우</option></select></label></div><div id="rm-chapter-mega-result"></div><p class="muted">챕터 레이드 파티 자료 v'+esc(data.gameVersion)+' · '+esc(data.build)+' · '+data.totalBosses+'종. 일부 레이드는 이로치 조우만 가능합니다.</p></div></details>');
 const render=()=>{
  const b=data.bosses.find(x=>x.foeId===Number($("#rm-chapter-mega-boss").value));
  if(!b)return;
  const mode=$("#rm-chapter-mega-mode"),shinyOnly=!!b.shinyOnly;
  if(shinyOnly){mode.value="shiny";mode.disabled=true}else mode.disabled=false;
  const key=mode.value,block=b.encounters?.[key];
  if(!block){$("#rm-chapter-mega-result").innerHTML='<div class="rm-note">선택한 조우 유형의 추천 파티 자료가 없습니다.</div>';return}
  const drop=Number(b.dropRate||0),shiny=Number(b.shinyEncounterRate||0),types=(b.types||[]).map(x=>challengeTypeKo[x]||x).join(" · "),trainer=b.trainerEn?(trainerKo[String(b.trainerEn).toLowerCase()]||b.trainerEn):"없음";
  $("#rm-chapter-mega-result").innerHTML='<div class="rm-grid"><div class="rm-tile"><div class="row" style="align-items:center;gap:8px">'+image(b.foeId,48)+'<b>'+esc(monName(b.foeId))+'</b></div><span class="muted">'+window.pkChapter(b.chapterNum)+' · '+esc(b.zoneEn||"")+' · '+esc(challengeWeather(b.weather))+'</span></div><div class="rm-tile"><b>해금·출현 조건</b><span class="muted">칼로스 리그 클리어 · 지정 챕터/날씨 · '+(shinyOnly?"이로치 조우 전용":"일반 또는 이로치 조우")+'</span><p class="muted">출현 트레이너: '+esc(trainer)+' · 타입: '+esc(types)+'</p></div><div class="rm-tile"><b>메가스톤 획득</b><span class="muted">'+esc(chapterStoneKo[b.stoneEn]||b.stoneEn||"메가스톤")+' · 승리 후 드랍 '+(drop*100).toFixed(1)+'% · 이로치 조우율 '+(shiny*100).toFixed(1)+'%</span></div></div><div class="rm-tile"><b>최소 추천 육성</b><span class="muted">'+esc(costKo(block.minCostSummary||block.minTierLabel))+'</span></div>'+challengePartyCards(block.top3,"레이드 파티");
 };
 $("#rm-chapter-mega-boss").addEventListener("change",render);$("#rm-chapter-mega-mode").addEventListener("change",render);render();
}
async function loadRoadmapChallenges(){
 try{
  const [league,mega,chapter]=await Promise.all([
   fetch("../data/league-challenges-lite.json").then(r=>r.json()),
   fetch("../data/mega-raid-challenges-lite.json").then(r=>r.json()),
   fetch("../data/chapter-mega-raids-lite.json").then(r=>r.json())
  ]);
  renderLeagueEliteChallenges(league);renderLegendaryMegaRaidChallenges(mega);renderChapterMegaRaidChallenges(chapter);renderBossAuraReference();
 }catch(e){
  $("#elite-roadmap").insertAdjacentHTML("beforeend",'<div class="rm-note">지역 리그·메가 레이드 자료 오류: '+esc(e.message)+'</div>');
 }
}
window.addEventListener("roadmap:endgame-ready",loadRoadmapChallenges,{once:true});
if(window.__roadmapEndgameReady)loadRoadmapChallenges();