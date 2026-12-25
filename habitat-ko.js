// 획득 장소·조건 문구의 한국어 변환. 도감과 성장 로드맵이 함께 사용한다.
(()=>{"use strict";
function translateHabitat(value,all=[]){
let s=String(value||'');
const places=[
["Desert Resort","리조트데저트"],["Glitter Lighthouse","담청시티 등대"],["Ice Room","얼음방"],["Connecting Cave","연결의 동굴"],["Vaniville Town","조은마을"],["Blackthorn City","검은먹시티"],["Eterna City","영원시티"],["Violet City","도라지시티"],["Olivine City","담청시티"],["Tower of Mastery","마스터타워"],["Oreburgh Mining Museum","무쇠탄갱박물관"],["Hallowed Tower","혼의탑"],["Celadon Mansion","무지개맨션"],["Pewter Museum","회색시티 박물관"],["Cinnabar Lab","홍련섬 연구소"],["Sycamore Lab","플라타느 박사 연구소"],["Devon Corporation","데봉코퍼레이션"],["Nacrene Museum","칠보시티 박물관"],["Azalea Town","고동마을"],["Ecruteak City","인주시티"],["Cianwood City","진청시티"],["Mahogany Town","황토마을"],["New Bark Town","연두마을"],["Indigo Plateau","석영고원"],["Rustboro City","금탄도시"],["Littleroot Town","미로마을"],["Dewford Town","무로마을"],["Mauville City","보라시티"],["Lavaridge Town","용암마을"],["Mt. Chimney","굴뚝산"],["Petalburg City","등화도시"],["Fortree City","검방울시티"],["Mossdeep City","이끼시티"],["Sootopolis City","루네시티"],["Twinleaf Town","떡잎마을"],["Oreburgh City","무쇠시티"],["Pastoria City","들판시티"],["Canalave City","운하시티"],["Galactic HQ","갤럭시단 본부"],["Distortion World","깨어진 세계"],["Sunyshore City","물가시티"],["Fight Area","파이트에리어"],["Pokémon League","포켓몬리그"],["Nacrene City","칠보시티"],["Castelia City","구름시티"],["Nimbasa City","뇌문시티"],["Driftveil City","물풍경시티"],["Mistralton City","궐수시티"],["Icirrus City","설화시티"],["Opelucid City","쌍용시티"],["Santalune City","백단시티"],["Lumiose City","미르시티"],["Coumarine City","비익시티"],["Anistar City","향전시티"],["Snowbelle City","영전시티"],["Kiloude City","기남시티"],["Team Flare Secret HQ","플레어단 비밀기지"],["Sea Routes","해상 도로"],["Bill's House","이수재의 집"],["Steven's House","성호의 집"],["Cianwood House","진청시티 민가"],["Professor Elm's Aide","공박사의 조수"],
["Professor Oak's Lab","오박사 연구소"],["Professor Sycamore's Lab","플라타느 박사 연구소"],["Professor Elm's Lab","공박사 연구소"],["Professor Birch's Lab","털보 박사 연구소"],
["Viridian Forest","상록숲"],["Viridian City","상록시티"],["Pewter City","회색시티"],["Cerulean City","블루시티"],["Saffron City","노랑시티"],["Celadon City","무지개시티"],["Fuchsia City","연분홍시티"],["Cinnabar Island","홍련섬"],["Pallet Town","태초마을"],["Vermilion City","갈색시티"],["Lavender Town","보라타운"],
["Nugget Bridge","너겟다리"],["Pokémon Mansion","포켓몬 저택"],["Pokemon Mansion","포켓몬 저택"],["Cycling Road","자전거 도로"],["Power Plant","무인 발전소"],["Safari Zone","사파리존"],["Friend Safari","프렌드 사파리"],["Mt. Moon","달맞이산"],["Rock Tunnel","돌산터널"],["Seafoam Islands","쌍둥이섬"],["Victory Road","챔피언로드"],["Cerulean Cave","블루시티 동굴"],["Diglett's Cave","디그다의 굴"],["Pokémon Tower","포켓몬 타워"],["Pokemon Tower","포켓몬 타워"],
["Ilex Forest","너도밤나무숲"],["Sprout Tower","도라지타워"],["Union Cave","연결동굴"],["Burned Tower","불탄탑"],["Ice Path","얼음샛길"],["Ruins of Alph","알프의 유적"],["Lake of Rage","분노의 호수"],["National Park","자연공원"],["Goldenrod City","금빛시티"],["Goldenrod Game Corner","금빛게임코너"],["Radio Tower","라디오타워"],["Mt. Mortar","절구산"],["Whirl Islands","소용돌이섬"],["Dragon's Den","용의굴"],["Mt. Silver","은빛산"],
["Petalburg Woods","등화숲"],["Granite Cave","바위 동굴"],["Mt. Pyre Summit","피나무산 정상"],["Mt. Pyre","피나무산"],["Sky Pillar","하늘기둥"],["Meteor Falls","유성의 폭포"],["Valley Windworks","골짜기발전소"],["Floaroma Meadow","꽃향기꽃밭"],["Eterna Forest","영원의 숲"],["Mt. Coronet","천관산"],["Snowy Mt. Coronet","눈 내리는 천관산"],["Iron Island Shore","강철섬 해안"],["Iron Island","강철섬"],["Solaceon Ruins","신수유적"],["Trophy Garden","마음의숲"],["Great Marsh","대습초원"],["Sendoff Spring","귀혼동굴 샘"],["Lake Verity","진실호수"],["Lake Acuity","예지호수"],["Acuity Lakefront","예지호수 근처"],["Lake Valor","입지호수"],["Valor Lakefront","입지호수 근처"],["Drained Lake Valor","물이 빠진 입지호수"],["Amity Square","다정한 공원"],["Stark Mountain","하드마운틴"],
["Pinwheel Forest","칠보숲"],["Chargestone Cave","전기돌동굴"],["Dragonspiral Tower","용나선탑"],["White Forest","화이트포리스트"],["Giant Chasm","자이언트홀"],["Lostlorn Forest","미혹의 숲"],["Village Bridge","빌리지브리지"],["Dreamyard","꿈터"],["Cold Storage","냉동창고"],["Twist Mountain","궐수산"],["Moor of Icirrus","설화의 습지초원"],["Relic Castle","고대의 성"],["Wellspring Cave","샘의 동굴"],["Mistralton Cave","궐수의 동굴"],["Celestial Tower","천공의 탑"],["Driftveil Drawbridge","물풍경도개교"],["Undella Bay","물풍경만"],
["Santalune Forest","백단숲"],["Reflection Cave","반사동굴"],["Frost Cavern","프로스트케이브"],["Terminus Cave","끝의 동굴"],["Cyllage City","삼채시티"],["Azure Bay","아쥐르만"],["Pokémon Village","포켓몬의 마을"],["Pokemon Village","포켓몬의 마을"],["Ambrette Town","아라베스크마을"],["Couriway Town","고목내마을"],["Shalour City","사라시티"],["Laverre City","후늬시티"],["Parfum Palace","향전시티 궁전"],["Glittering Cave","반짝임의 동굴"],["Lost Hotel","호텔 파괴터"],["Lumiose Game Corner","미르게임코너"],
["Ever Grande City","그랜드시티"],["Seafloor Cavern","해저동굴"],["Shoal Cave","여울의 동굴"],["Fiery Path","불꽃샛길"],["Jagged Pass","울퉁불퉁산길"],["Rusturf Tunnel","금잔터널"],["Cave of Origin","각성의 사당"],["New Mauville","뉴보라"],["Weather Institute","날씨연구소"],["Abandoned Ship","버려진 배"],["Magma Hideout","마그마단 아지트"],["Aqua Hideout","아쿠아단 아지트"],["Mirage Tower","환상탑"],["Route 111 Desert","111번 도로 사막"],
["Oreburgh Gate","무쇠게이트"],["Oreburgh Mine","무쇠탄갱"],["Jubilife City","축복시티"],["Hearthome City","연고시티"],["Veilstone City","장막시티"],["Snowpoint City","선단시티"],["Old Chateau","숲의양옥집"],["Wayward Cave","미혹의 동굴"],["Lost Tower","로스트타워"],["Maniac Tunnel","마니아 터널"],["Celestic Town","신수마을"],["Fighting Dojo","격투도장"],["Veilstone Game Corner","장막게임코너"],
["Nuvema Town","마름꽃마을"],["Striaton City","삼원시티"],["Nimbasa Game Corner","뇌문게임코너"],["Mauville Game Corner","보라게임코너"],["Rocket Hideout","로켓단 아지트"],["Celadon Game Corner","무지개게임코너"],["Slowpoke Well","야돈의 우물"],["Pokémon Center","포켓몬센터"],["Pokemon Center","포켓몬센터"],["Day Care","포켓몬 맡기미집"],["Game Corner","게임코너"],["Basement","지하실"],["Summit","정상"],["Cave","동굴"],["Seafloor","해저"]
];
// 긴 이름부터 바꿔야 "Snowy Mt. Coronet"의 일부만 번역되는 일이 없다.
places.sort((a,b)=>b[0].length-a[0].length);
for(const [a,b] of places)s=s.replaceAll(a,b);
s=s.replace(/\bDistortion\b/g,'깨어진 세계');
s=s.replace(/^Ch\.(\d+)/,'챕터 $1');
s=s.replace(/Sea Route\s+(\d+)/g,'해상 도로 $1번');
s=s.replace(/\bRoutes?\s+(\d+)(?:\s*[-–]\s*(\d+))?/g,(_,a,b)=>b?a+'~'+b+'번 도로':a+'번 도로');
const terms=[
["When the daily Honey Tree is here","오늘의 꿀나무가 이곳일 때"],["When the daily","오늘의"],["spot is here","출현 지점이 이곳일 때"],["Phenomenon","특수 출현"],["Rustling 풀","흔들리는 풀숲"],["Rustling Grass","흔들리는 풀숲"],["Rippling Water","물결치는 수면"],["Bridge Shadow","다리 그림자"],["Dust Cloud","흙먼지"],["including morning","아침 포함"],["excluding morning","아침 제외"],["daytime","낮 시간"],["Story Egg Gift","스토리 알 선물"],["Story Gift","스토리 보상"],["Low tide","썰물"],["Except rain","비 제외"],["Except storm","폭풍 제외"],["Except snow","눈 제외"],["Except fog","안개 제외"],["Except blizzard","눈보라 제외"],["Except sunny","맑음 제외"],["Sandstorm","모래바람"],["With the Devon Scope","데봉스코프 필요"],["With the Silph Scope","실프스코프 필요"],["First catch","첫 포획"],["encounter chance","출현 확률"],["depths","깊은 곳"],["summit","정상"],["north","북쪽"],["south","남쪽"],["east","동쪽"],["west","서쪽"],["Autumn","가을"],["Winter","겨울"],["Spring","봄"],["Summer","여름"],
['Starter · Pick 1 of 3','스타팅 포켓몬 3종 중 1종 선택'],['Story Gift · Pick 1 of 3','스토리 보상 · 3종 중 1종 선택'],['Hidden Starter, press Esc on starter pick','숨겨진 스타팅 포켓몬 · 선택 화면에서 Esc 키'],['Wild evolved form','야생 진화형'],['Daily rotation','일일 로테이션'],['Pick 1 of 3','3종 중 1종 선택'],['NPC Trade for','NPC 교환'],['Day Care Egg Hatch','맡기미집 알 부화'],['Game Corner Pachinko','게임코너 슬롯머신'],['After the Kalos League','칼로스 리그 클리어 후'],['Clear the Kalos League','칼로스 리그 클리어'],['press Esc on starter pick','스타팅 선택 화면에서 Esc 키'],['Day','낮'],['Night','밤'],['Morning','아침'],['Evening','저녁'],['Rain','비'],['Snow','눈'],['Sunny','맑음'],['Storm','폭풍'],['Grass','풀'],['Fire','불꽃'],['Water','물'],['Electric','전기'],['Bug','벌레'],['Flying','비행'],['Poison','독'],['Normal','노말'],['Fighting','격투'],['Psychic','에스퍼'],['Ground','땅'],['Rock','바위'],['Ice','얼음'],['Dragon','드래곤'],['Dark','악'],['Steel','강철'],['Fairy','페어리'],['Ghost','고스트'],[' or ',' 또는 '],['coins','코인'],['Coins','코인'],['League','리그'],['Shiny','이로치'],['Kanto','관동'],['Johto','성도'],['Hoenn','호연'],['Sinnoh','신오'],['Unova','하나'],['Kalos','칼로스'],['Gale','강풍'],['Blizzard','눈보라'],['Fog','안개'],['Pattern depends on world region','월드 지역에 따라 패턴 변경'],['After the Axew Nest quest','터검니 둥지 퀘스트 완료 후'],['After the Larvesta Egg quest','활화르바 알 퀘스트 완료 후']
];
for(const [a,b] of terms)s=s.replaceAll(a,b);
// Species names embedded in special acquisition notes use the Pokédex's Korean names.
for(const p of all.slice().sort((a,b)=>(b.name||'').length-(a.name||'').length)){
if(!p.name||!p.nameKo||p.name===p.nameKo)continue;
s=s.split(p.name).join(p.nameKo);
}
const rules=[
[/defeat eligible wild /g,'출현 조건을 충족한 야생 '],
[/ on these routes/g,'이 지역에서 처치'],
[/Base chance: ([\d.]+)%/g,'기본 확률: $1%'],
[/Add ([\d.]+) percentage points per defeat from defeat (\d+)/g,'$2회 처치부터 처치 1회마다 $1%p 상승'],
[/A stone drops after ([\d.]+) defeats on average, by defeat (\d+) at the latest\./g,'평균 $1회 처치 후 드롭되며, 늦어도 $2회 처치까지 보장됩니다.'],
[/A drop resets the counter\./g,'드롭 시 누적 횟수가 초기화됩니다.'],
[/Only wins against this boss of the matching color count while the stone is missing\./g,'해당 메가스톤을 보유하지 않은 상태에서 같은 색상의 보스를 처치한 승리만 횟수에 반영됩니다.'],
[/The first (\d+) wins have a ([\d.]+)% drop chance each, rising by ([\d.]+) percentage point per win from win (\d+)\./g,'처음 $1회 승리까지는 매회 $2% 확률이며, $4번째 승리부터 승리 1회마다 $3%p씩 상승합니다.'],
[/Shiny boss chance: ([\d.]+)% before the normal stone, then ([\d.]+)%\./g,'일반 메가스톤 획득 전 이로치 보스 출현 확률은 $1%, 획득 후에는 $2%입니다.'],
[/Spend ([\d,]+) Coins in tier (\d+) for this one-time reward\./g,'$2단계에서 코인 $1개를 사용하면 1회 한정 보상을 획득합니다.'],
[/Clear the Kanto League/g,'관동 리그 클리어']
];
for(const [pattern,translated] of rules)s=s.replace(pattern,translated);
s=s.replace(/\s{2,}/g,' ').trim();
return s
}
window.pkHabitatKo=translateHabitat;
})();
