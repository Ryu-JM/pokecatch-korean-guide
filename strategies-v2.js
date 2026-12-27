// Strategy data explorer. Source versions are shown per content family; no cross-version equivalence is assumed.
const $=s=>document.querySelector(s),typeKo={normal:'노말',fire:'불꽃',water:'물',electric:'전기',grass:'풀',ice:'얼음',fighting:'격투',poison:'독',ground:'땅',flying:'비행',psychic:'에스퍼',bug:'벌레',rock:'바위',ghost:'고스트',dragon:'드래곤',dark:'악',steel:'강철',fairy:'페어리'},rarityKo={common:'흔함',uncommon:'조금 드묾',rare:'드묾',legendary:'전설',unique:'고유',supreme:'지존'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const weatherKo={storm:'폭풍',snow:'눈',ash:'화산재','clear(动态)':'변화형 맑음',sun:'강한 햇빛',rain:'비',breeze:'산들바람',gale:'강풍',clear:'맑음',sand:'모래바람',psyche:'사이코필드'};
const whenKo={全天:'하루 종일',day:'낮',night:'밤',白天:'낮',夜晚:'밤'};
const tierLabelKo={'裸面板 R0':'기본 능력치 R0','口味·R0':'맛 설정 R0',R1:'R1',R2:'R2',R3:'R3',R4:'R4',R5:'R5'};

let dex=[],byId=new Map(),bossData,candyData,blocData,ugData,worldData,chapterData,megaData,chapterTeams,shinyTargets=[];
function name(id){return byId.get(Number(id))?.nameKo||byId.get(Number(id))?.name||('No.'+id)}
const formNameKo={"Attack Forme":"어택폼","Defense Forme":"디펜스폼","Speed Forme":"스피드폼","Origin Forme":"오리진폼","Sky Forme":"스카이폼","Therian Forme":"영물폼","Pirouette Forme":"스텝폼","Douse Drive":"아쿠아카세트","Shock Drive":"번개카세트","Burn Drive":"블레이즈카세트","Chill Drive":"프리즈카세트","Black Kyurem":"블랙큐레무","White Kyurem":"화이트큐레무","Hoopa Unbound":"굴레를 벗어난 후파","Mega Mewtwo X":"메가진화 X","Mega Mewtwo Y":"메가진화 Y","Mega Latias":"메가진화","Mega Latios":"메가진화","Primal Kyogre":"원시회귀","Primal Groudon":"원시회귀","Mega Rayquaza":"메가진화","Mega Diancie":"메가진화"};
function bossFormLabel(id){const p=byId.get(Number(id));if(!p)return"";const same=dex.filter(x=>Number(x.num)===Number(p.num));if(same.length<2)return"";if(Number(p.id)===Number(p.num))return"기본폼";const raw=String(p.name||"").replace(/^.*\((.*)\)$/,"$1");return formNameKo[p.name]||formNameKo[raw]||raw||"특수 폼"}
function bossDisplayName(id){const p=byId.get(Number(id));const base=p?.nameKo||p?.name||name(id),form=bossFormLabel(id);return form?base+" - "+form:base}
function bossFormsPanel(id){const base=byId.get(Number(id));if(!base)return"";const forms=dex.filter(p=>Number(p.num)===Number(base.num)&&Number(p.id)!==Number(base.num));if(!forms.length)return"";return '<div class="boss-forms"><b>다른 폼 '+forms.length+'종</b><div class="boss-form-list">'+forms.map(p=>'<span class="boss-form-pill">'+img(p.id)+'<span>'+esc(bossDisplayName(p.id))+'</span></span>').join("")+'</div></div>'}


function img(id){return window.pkImage?window.pkImage(id,name(id),64):''}
function teamMembers(ids,flavors=[]){return '<div class="team-members">'+ids.map((id,i)=>'<div class="team-member"><a href="./dex.html?pokemon='+id+'" title="도감에서 '+esc(name(id))+' 보기">'+img(id)+'</a><b>'+esc(name(id))+'</b><small>'+(flavors[i]?esc(flavorKo(flavors[i])):'')+'</small></div>').join('')+'</div>'}
function flavorKo(v){return ({辣:'매운맛',涩:'떫은맛',甜:'단맛',苦:'쓴맛',酸:'신맛',spicy:'매운맛',dry:'떫은맛',sweet:'단맛',bitter:'쓴맛',sour:'신맛'})[v]||v}
function themeName(t){return (t.types||[]).map(x=>typeKo[x]||x).join(' · ')+' 테마'}
function teamCard(ids,title,metrics=[],flavors=[]){return '<article class="team-card">'+(title?'<div class="team-card-head"><b>'+esc(title)+'</b></div>':'')+teamMembers(ids,flavors)+'<div class="team-metrics">'+metrics.map(x=>'<span>'+esc(x[0])+' <strong>'+esc(x[1])+'</strong></span>').join('')+'</div></article>'}
const simLink=query=>'<a class="simulator-link" href="./simulator.html?'+query+'">시뮬레이션</a>';
const num=v=>Number(v||0).toLocaleString('ko-KR');

// 보스 종류마다 다른 자료를 같은 모양으로 맞춘다. tiers는 [값, 이름, 추천 자료, 시뮬레이터 조건] 목록이다.
const elites=(b,mode)=>Object.entries(b.elites||{}).map(([n,e])=>[n,'엘리트 '+['','I','II','III','IV','V'][n],e,'mode='+mode+'&target='+b.foeId+'&tier='+n]);
const shinyTier=b=>shinyTargets.includes(b.foeId)?[['shiny','이로치',null,'mode=chroma&target='+b.foeId]]:[];
const bossName=b=>$('#boss-kind').value==='mega'?name(b.foeId)+(b.nameEn.match(/ [XY]$/)?.[0]||''):$('#boss-kind').value==='chapter'?name(b.foeId):bossDisplayName(b.foeId);
const kinds={
  zone:()=>bossData.bosses.filter(b=>b.kind==='zone').map(b=>({...b,tiers:[['normal','일반',b.normal,'mode=zone&target='+b.foeId+'&tier=0'],...elites(b,'elite'),...shinyTier(b)]})),
  roam:()=>bossData.bosses.filter(b=>b.kind==='roam').map(b=>({...b,tiers:[['normal','일반',b.normal,'mode=roam&target='+b.foeId+'&tier=0'],...elites(b,'elite'),...shinyTier(b)]})),
  mega:()=>megaData.bosses.map(b=>({...b,tiers:[['normal','포획 단계',b.capture,'mode=mega&target='+b.foeId+'&tier=1'],...elites(b,'mega').map((t,i)=>i?[...t.slice(0,3),'']:t),...shinyTier(b)]})),
  chapter:()=>chapterTeams.bosses.map(b=>{const r=chapterData.raids.find(x=>x.megaId===b.foeId),sim='mode=chapterRaid&target='+b.foeId;return{...b,weatherText:r?.weatherKo,tiers:[['normal','일반',b.encounters.normal,sim],['shiny','이로치',b.encounters.shiny,sim+'&shinyFoe=true']].filter(t=>t[2])}})
};
let bosses=[];
function renderBoss(){
  if(!bossData)return; // 자료를 받기 전에 고르면 받은 뒤에 그린다.
  const kind=$('#boss-kind').value,world=kind==='world';
  $('#world-panel').hidden=!world;$('#boss-detail').hidden=$('#boss-field').hidden=$('#tier-field').hidden=world;
  if(world)return;
  bosses=kinds[kind]();
  $('#boss-select').innerHTML=bosses.map(b=>'<option value="'+b.foeId+'">'+esc(bossName(b))+'</option>').join('');
  renderBossDetail();
}
function renderBossDetail(){
  const b=bosses.find(x=>x.foeId===Number($('#boss-select').value));
  if(!b){$('#boss-detail').innerHTML='<div class="empty">해당 보스의 데이터가 없습니다.</div>';return}
  const kind=$('#boss-kind').value,before=$('#boss-tier').value,tier=b.tiers.find(t=>t[0]===before)||b.tiers[0];
  $('#boss-tier').innerHTML=b.tiers.map(t=>'<option value="'+t[0]+'">'+t[1]+'</option>').join('');$('#boss-tier').value=tier[0];
  const entry=tier[2],teams=(entry?.top5||entry?.top3||[]).slice().sort((x,y)=>(y.winRate-x.winRate)||(x.avgTurns-y.avgTurns)).slice(0,3);
  const facts=[b.weatherText||weatherKo[b.weather]||b.weather,b.when&&whenKo[b.when]!=='하루 종일'?whenKo[b.when]||b.when:''].filter(Boolean);
  $('#boss-detail').innerHTML='<section class="boss-hero hue" style="--c:'+window.pkTone(byId.get(Number(b.foeId))?.types)+'"><div><h3>'+esc(bossName(b))+'</h3><div class="boss-meta">'+facts.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>'+(tier[3]?simLink(tier[3]):'')+(kind==='zone'||kind==='roam'?bossFormsPanel(b.foeId):'')+'</div>'+window.pkBig(b.foeId,name(b.foeId),tier[0]==='shiny')+'</section>'
    +(Number(tier[0])?'<p class="elite-note">엘리트 승률은 여섯 마리를 모두 추천 단계까지 키웠을 때예요. 육성이 덜 된 파티는 훨씬 낮을 수 있으니 시뮬레이션으로 확인하세요.</p>':'')
    +(teams.length?'<div class="team-ranking">'+teams.map((t,i)=>teamCard(t.ids,'추천 파티 '+(i+1),[['승률',t.winRate+'%'],['평균 턴',Number(t.avgTurns||0).toFixed(1)],['육성',tierLabelKo[t.tierLabel||entry.minTierLabel]||t.tierLabel||entry.minTierLabel||'—']])).join('')+'</div>':'<div class="empty">'+(tier[0]==='shiny'?'이로치전은 정해진 추천 파티가 없어요. <a class="text-link" href="./roadmap.html?raid='+kind+'-'+b.foeId+'-shiny">내 Box로 이길 파티 찾기</a>':'이 난이도의 추천 파티 데이터가 없습니다.')+'</div>');
}
function renderWorld(){
  const teams=worldData.shield.pools[$('#world-pool').value]?.[$('#world-tier').value]?.teams||[];
  $('#world-teams').innerHTML='<section class="boss-hero hue" style="--c:'+window.pkTone(['normal'])+'"><div><h3>아르세우스</h3><div class="boss-meta"><span>60초 동안 준 피해량으로 겨뤄요</span></div>'+simLink('mode=worldboss&target=493&targetDmg=100000&boost=1.5')+'</div>'+window.pkBig(493,'아르세우스')+'</section>'
    +(teams.length?'<div class="team-ranking">'+teams.slice(0,3).map((t,i)=>teamCard(t.ids,'추천 파티 '+(i+1),[['예상 피해',num(t.expectedDmg)]])).join('')+'</div>':'<div class="empty">해당 조건의 파티 데이터가 없습니다.</div>');
}
function renderCandy(){
  const type=candyData.types.find(x=>x.type===$('#candy-type').value)||candyData.types[0],group=type[$('#candy-team-type').value],tier=$('#candy-tier').value,build=group?.byTier?.[tier]||group,m=build?.tiers?.[tier]||build?.tiers?.r0||{};
  $('#candy-detail').innerHTML=teamCard(build?.ids||group?.ids||[],'',[['평균 도달 층',m.avg??'—'],['XL 사탕',m.xl??'—'],['경험치',m.totalXp?num(m.totalXp):'—']],build?.flavors||group?.flavors||[])+simLink('mode=candy&target='+type.type+'&fromFloor=1');
}
function renderBloc(){
  const b=blocData.bosses.find(x=>x.bossId===Number($('#bloc-boss').value))||blocData.bosses[0],plan=b.plans?.[$('#bloc-tier').value],r=plan?.[$('#bloc-day').value];
  $('#bloc-detail').innerHTML='<p class="boss-meta">약점: '+esc([...(b.weak4x||[]).map(x=>(typeKo[x]||x)+' 4배'),...(b.weak2x||[]).map(x=>typeKo[x]||x)].join(', ')||'정보 없음')+'</p>'+teamCard(plan?.ids||[],'',[['평균 단계',r?.step??'—'],['획득 블록',r?.got??'—'],['무지개 블록',r?.rb??'—']],plan?.flavors||[])+simLink('mode=bloc&target='+b.bossId+'&flavor=all');
}
function renderUnderground(){
  const t=ugData.themes.find(x=>x.key===$('#ug-theme').value)||ugData.themes[0],team=(t[$('#ug-team-type').value]||[])[0];
  if(!team){$('#ug-detail').innerHTML='<div class="empty">이 조건의 팀 데이터가 없습니다.</div>';return}
  const r=team.r5||team;
  $('#ug-detail').innerHTML=teamCard(team.ids||[],'',[['평균 도달 층',team.avgFloor??r.avgFloor??'—'],['주얼 환산',team.shardEq??r.shardEq??'—'],['소요 시간',((team.durationMin??r.durationMin)??'—')+'분']],team.flavors||[])+simLink('mode=underground&target='+t.key+'&fromFloor=1');
}
async function init(){try{const paths=['./data/pokedex.json','./data/legend-challenges-lite.json','./data/candy-factory.json','./data/bloc-boss.json','./data/underground-full.json','./data/world-boss.json','./data/chapter-raids.json','./data/mega-raid-challenges-lite.json','./data/chapter-mega-raids-lite.json','./data/win-targets.json'];const [d,b,c,bl,u,w,ch,mg,ct,wt]=await Promise.all(paths.map(p=>fetch(p).then(r=>{if(!r.ok)throw Error(p+' '+r.status);return r.json()})));dex=d.list;shinyTargets=wt.shinyTargets;for(const p of dex)byId.set(Number(p.id),p);bossData=b;candyData=c;blocData=bl;ugData=u;worldData=w;chapterData=ch;megaData=mg;chapterTeams=ct;renderBoss();renderWorld();$('#candy-type').innerHTML=c.types.map(x=>'<option value="'+x.type+'">'+esc(typeKo[x.type]||x.type)+'</option>').join('');renderCandy();$('#bloc-boss').innerHTML=bl.bosses.map(x=>'<option value="'+x.bossId+'">'+esc(name(x.bossId))+'</option>').join('');renderBloc();$('#ug-theme').innerHTML=u.themes.map(x=>'<option value="'+x.key+'">'+esc(themeName(x))+'</option>').join('');renderUnderground()}catch(e){document.querySelectorAll('.boss-detail,.content-detail').forEach(el=>el.innerHTML='<div class="empty">전략 데이터를 불러오지 못했습니다: '+esc(e.message)+'</div>')}}
function showTitle(tab){const content=tab==='content',title=content?'콘텐츠별 최적 파티':'보스별 최적 파티';
  $('.head h1').textContent=title;document.title=title+' · PokeCatch 로드맵';}
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===b));$('#boss-panel').hidden=b.dataset.tab!=='boss';$('#content-panel').hidden=b.dataset.tab!=='content';showTitle(b.dataset.tab)}));
if(new URLSearchParams(location.search).get('view')==='content')document.querySelector('[data-tab="content"]').click();
document.querySelectorAll('[data-content]').forEach(b=>{b.addEventListener('click',()=>{document.querySelectorAll('[data-content]').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('.content-section').forEach(x=>{x.hidden=x.id!==(b.dataset.content+'-content')});});});
$('#boss-kind').addEventListener('change',renderBoss);$('#boss-select').addEventListener('change',renderBossDetail);$('#boss-tier').addEventListener('change',renderBossDetail);$('#world-pool').addEventListener('change',renderWorld);$('#world-tier').addEventListener('change',renderWorld);['#candy-type','#candy-team-type','#candy-tier'].forEach(s=>$(s).addEventListener('change',renderCandy));['#bloc-boss','#bloc-tier','#bloc-day'].forEach(s=>$(s).addEventListener('change',renderBloc));['#ug-theme','#ug-team-type'].forEach(s=>$(s).addEventListener('change',renderUnderground));init();