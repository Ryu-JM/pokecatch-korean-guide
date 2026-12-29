// 도감 원문(영어)의 한국어 변환. 도감, 성장 로드맵, 전체 가이드의 도감이 함께 사용한다.
// 지명·날씨·도구 이름은 게임의 한국어판(bundle/lang-ko)과 같게 쓴다. 게임에 새 문장이 생기면 site-data.smoke.mjs가 번역이 빠진 곳을 알려 준다.
(()=>{"use strict";
const places={
  "Desert Resort":"리조트데저트","Glitter Lighthouse":"담청시티 등대","Ice Room":"얼음방","Connecting Cave":"땅이음의 동굴","Vaniville Town":"조아마을","Blackthorn City":"검은먹시티","Eterna City":"영원시티","Violet City":"도라지시티",
  "Olivine City":"담청시티","Tower of Mastery":"마스터타워","Oreburgh Mining Museum":"무쇠시티 탄갱박물관","Hallowed Tower":"신령탑","Celadon Mansion":"무지개맨션","Pewter Museum":"회색시티 박물관","Cinnabar Lab":"홍련섬 연구소","Sycamore Lab":"플라타느박사 연구소",
  "Devon Corporation":"데본주식회사","Nacrene Museum":"칠보박물관","Azalea Town":"고동마을","Ecruteak City":"인주시티","Cianwood City":"진청시티","Mahogany Town":"황토마을","New Bark Town":"연두마을","Indigo Plateau":"석영고원",
  "Rustboro City":"금탄시티","Littleroot Town":"미로마을","Dewford Town":"무로마을","Mauville City":"보라시티","Lavaridge Town":"용암마을","Mt. Chimney":"굴뚝산","Petalburg City":"등화시티","Fortree City":"검방울시티",
  "Mossdeep City":"이끼시티","Sootopolis City":"루네시티","Twinleaf Town":"떡잎마을","Oreburgh City":"무쇠시티","Pastoria City":"들판시티","Canalave City":"운하시티","Galactic HQ":"갤럭시단 아지트","Distortion World":"깨어진 세계",
  "Sunyshore City":"물가시티","Fight Area":"파이트에리어","Pokémon League":"포켓몬리그","Nacrene City":"칠보시티","Castelia City":"구름시티","Nimbasa City":"뇌문시티","Driftveil City":"물풍경시티","Mistralton City":"궐수시티",
  "Icirrus City":"설화시티","Opelucid City":"쌍용시티","Santalune City":"백단시티","Lumiose City":"미르시티","Coumarine City":"비익시티","Anistar City":"향전시티","Snowbelle City":"이설시티","Kiloude City":"기남시티",
  "Team Flare Secret HQ":"플레어단 비밀기지","Sea Routes":"수로","Bill's House":"이수재의 집","Steven's House":"성호의 집","Cianwood House":"진청시티의 집","Professor Elm's Aide":"공박사의 조수","Professor Oak's Lab":"오박사 연구소","Professor Sycamore's Lab":"플라타느박사 연구소",
  "Professor Elm's Lab":"공박사 연구소","Professor Birch's Lab":"털보박사 연구소","Viridian Forest":"상록숲","Viridian City":"상록시티","Pewter City":"회색시티","Cerulean City":"블루시티","Saffron City":"노랑시티","Celadon City":"무지개시티",
  "Fuchsia City":"연분홍시티","Cinnabar Island":"홍련섬","Pallet Town":"태초마을","Vermilion City":"갈색시티","Lavender Town":"보라타운","Nugget Bridge":"골든볼브릿지","Pokémon Mansion":"포켓몬 저택","Cycling Road":"사이클링로드",
  "Power Plant":"무인발전소","Safari Zone":"사파리존","Friend Safari":"프렌드사파리","Mt. Moon":"달맞이산","Rock Tunnel":"돌산터널","Seafoam Islands":"쌍둥이섬","Victory Road":"챔피언로드","Cerulean Cave":"블루동굴",
  "Diglett's Cave":"디그다굴","Pokémon Tower":"포켓몬타워","Ilex Forest":"너도밤나무숲","Sprout Tower":"모다피의 탑","Union Cave":"연결동굴","Burned Tower":"불탄탑","Ice Path":"얼음샛길","Ruins of Alph":"알프의 유적",
  "Lake of Rage":"분노의 호수","National Park":"자연공원","Goldenrod City":"금빛시티","Goldenrod Game Corner":"금빛시티 게임코너","Radio Tower":"라디오타워","Mt. Mortar":"절구산","Whirl Islands":"소용돌이섬","Dragon's Den":"용의 굴",
  "Mt. Silver":"은빛산","Petalburg Woods":"등화숲","Granite Cave":"바위동굴","Mt. Pyre Summit":"보내는불산 정상","Mt. Pyre":"보내는불산","Sky Pillar":"하늘기둥","Meteor Falls":"유성의 폭포","Valley Windworks":"골짜기 발전소",
  "Floaroma Meadow":"꽃향기의 꽃밭","Eterna Forest":"영원의숲","Mt. Coronet":"천관산","Snowy Mt. Coronet":"눈 덮인 천관산","Iron Island Shore":"강철섬 해안","Iron Island":"강철섬","Solaceon Ruins":"신수유적","Trophy Garden":"자랑의 뒷마당",
  "Great Marsh":"대습초원","Sendoff Spring":"송별의 샘","Lake Verity":"진실호수","Lake Acuity":"예지호수","Acuity Lakefront":"예지호수근처","Lake Valor":"입지호수","Valor Lakefront":"입지호수근처","Drained Lake Valor":"말라붙은 입지호수",
  "Amity Square":"상호교류광장","Stark Mountain":"하드마운틴","Pinwheel Forest":"바람개비숲","Chargestone Cave":"전기돌동굴","Dragonspiral Tower":"용나선탑","White Forest":"화이트포레스트","Giant Chasm":"자이언트홀","Lostlorn Forest":"미혹의 숲",
  "Village Bridge":"빌리지 브리지","Dreamyard":"꿈터","Cold Storage":"냉동컨테이너","Twist Mountain":"태엽산","Moor of Icirrus":"설화의 습지초원","Relic Castle":"고대의 성","Wellspring Cave":"지하수맥굴","Mistralton Cave":"궐수의 동굴",
  "Celestial Tower":"타워오브해븐","Driftveil Drawbridge":"물풍경도개교","Undella Bay":"물결만","Santalune Forest":"백단숲","Reflection Cave":"비춤의 동굴","Frost Cavern":"프로스트케이브","Terminus Cave":"끝의 동굴","Cyllage City":"삼채시티",
  "Azure Bay":"아쥐르만","Pokémon Village":"포켓몬마을","Ambrette Town":"가라마을","Couriway Town":"배롱마을","Shalour City":"사라시티","Laverre City":"후늬시티","Parfum Palace":"파르팽 궁전","Glittering Cave":"반짝임의 동굴",
  "Lost Hotel":"황폐해진 호텔","Lumiose Game Corner":"미르시티 게임코너","Ever Grande City":"그랜드시티","Seafloor Cavern":"해저동굴","Shoal Cave":"얕은여울동굴","Fiery Path":"불꽃샛길","Jagged Pass":"울퉁불퉁 산길","Rusturf Tunnel":"금탄터널",
  "Cave of Origin":"각성의 사당","New Mauville":"뉴보라","Weather Institute":"기상연구소","Abandoned Ship":"버려진 배","Magma Hideout":"마그마단 아지트","Aqua Hideout":"아쿠아단 아지트","Mirage Tower":"신기루탑","Route 111 Desert":"111번도로 사막",
  "Oreburgh Gate":"무쇠게이트","Oreburgh Mine":"무쇠탄갱","Jubilife City":"축복시티","Hearthome City":"연고시티","Veilstone City":"장막시티","Snowpoint City":"선단시티","Old Chateau":"숲의 양옥집","Wayward Cave":"미혹의 동굴",
  "Lost Tower":"로스트타워","Maniac Tunnel":"마니아터널","Celestic Town":"봉신마을","Fighting Dojo":"격투도장","Veilstone Game Corner":"장막시티 게임코너","Nuvema Town":"마름꽃마을","Striaton City":"성신시티","Nimbasa Game Corner":"뇌문시티 게임코너",
  "Mauville Game Corner":"보라시티 게임코너","Rocket Hideout":"로켓단 아지트","Celadon Game Corner":"무지개시티 게임코너","Slowpoke Well":"야돈의 우물","Pokémon Center":"포켓몬센터","Day Care":"키우미집","Game Corner":"게임코너","Basement":"지하",
  "Summit":"정상","Cave":"동굴","Seafloor":"해저","Bell Tower":"방울탑","Desert Ruins":"사막유적","Island Cave":"작은섬굴","Ancient Tomb":"고대무덤","Marine Cave":"바다의 동굴",
  "Terra Cave":"대지의 동굴","Wishing Summit":"소원의 정상","Birth Island":"탄생의 섬","Faraway Island":"머나먼 외딴섬","Blazing Cave":"작열동굴","Acuity Cavern":"예지호수 동굴","Valor Cavern":"입지호수 동굴","Spear Pillar":"창기둥",
  "Heart of Stark Mountain":"하드마운틴 깊은 곳","Snowpoint Temple":"선단신전","Turnback Cave":"귀혼동굴","Fullmoon Island":"만월섬","Newmoon Island":"신월섬","Flower Paradise":"꽃의 낙원","Hall of Origin":"시작의 방","Liberty Garden":"리버티가든섬",
  "Trial Chamber":"시련의 석굴","Abundant Shrine":"풍요의 사당","Nimbasa City Musical Theater":"뇌문시티 뮤지컬홀","P2 Laboratory":"P2랩","Southern Island":"남쪽의 외딴섬","Route 34 Day Care":"34번도로 키우미집","Old Chateau TV":"숲의 양옥집 TV","Rocket Hideout B2F":"로켓단 아지트 지하 2층",
  "Battle Tower":"배틀타워"};
const terms={
  "When the daily Honey Tree is here":"오늘의 달콤한꿀 나무가 이곳일 때","When the daily Feebas spot is here":"오늘의 빈티나 출현 지점이 이곳일 때","Pattern depends on world region":"지역에 따라 무늬가 다름",
  "Hidden Starter, press Esc on starter pick":"숨겨진 스타팅 포켓몬, 선택 화면에서 Esc 키","Starter-dependent story gift":"고른 스타팅 포켓몬에 따라 정해지는 스토리 선물","Story Egg Gift":"스토리에서 받는 알","Story Gift":"스토리 선물","Starter":"스타팅 포켓몬",
  "Wild evolved form":"야생 진화형","Daily rotation":"오늘의 타입","Static":"고정 출현","With the Devon Scope":"데봉스코프 필요","With the Silph Scope":"실프스코프 필요","First catch Rotom":"로토무를 먼저 잡아야 함",
  "Rustling Grass":"흔들리는 풀숲","Rippling Water":"수면의 물결","Bridge Shadow":"지나가는 그림자","Dust Cloud":"흙먼지","Phenomenon":"특수 출현",
  "Volcanic Ash":"화산재","Ash":"화산재","Blizzard":"눈보라","Breeze":"산들바람","Clear":"맑음","Fog":"안개","Gale":"돌풍","Rain":"비","rain":"비","Sandstorm":"모래바람","Snow":"눈","Storm":"뇌우","Sunny":"쾌청","Sun":"쾌청","Any weather":"날씨 무관","No restriction":"제한 없음","Low tide":"썰물",
  "daytime, including morning":"낮, 아침 포함","Day excluding morning":"아침을 뺀 낮","Daytime":"낮","Nighttime":"밤","Morning":"아침","Day":"낮","Night":"밤","Full Moon":"보름달","New Moon":"그믐달","Spring":"봄","Summer":"여름","Autumn":"가을","Winter":"겨울",
  "north":"북쪽","south":"남쪽","east":"동쪽","west":"서쪽","summit":"정상","depths":"깊은 곳","or":"또는","and":"및","Shiny":"이로치",
  "Kanto":"관동","Johto":"성도","Hoenn":"호연","Sinnoh":"신오","Unova":"하나","Kalos":"칼로스","Roaming":"배회","World Boss":"월드 보스","Distortion":"깨어진 세계",
  "Normal":"노말","Fire":"불꽃","Water":"물","Electric":"전기","Grass":"풀","Ice":"얼음","Fighting":"격투","Poison":"독","Ground":"땅","Flying":"비행","Psychic":"에스퍼","Bug":"벌레","Rock":"바위","Ghost":"고스트","Dragon":"드래곤","Dark":"악","Steel":"강철","Fairy":"페어리",
  "Helix Fossil":"조개화석","Dome Fossil":"껍질화석","Root Fossil":"뿌리화석","Claw Fossil":"발톱화석","Skull Fossil":"두개의화석","Armor Fossil":"방패의화석","Cover Fossil":"뚜껑화석","Plume Fossil":"날개화석",
  "Adamant Orb":"금강옥","Lustrous Orb":"백옥","Griseous Orb":"백금옥","Light Stone":"라이트스톤","Dark Stone":"다크스톤","Reveal Glass":"비추는거울","Gracidea":"그라시데아꽃","Prison Bottle":"굴레의항아리","Douse Drive":"아쿠아카세트","Shock Drive":"번개카세트","Burn Drive":"블레이즈카세트","Chill Drive":"프리즈카세트",
  "Balance Badge":"밸런스배지","Knuckle Badge":"너클배지","Feather Badge":"페더배지",
  "Flame Plate":"불구슬플레이트","Splash Plate":"물방울플레이트","Meadow Plate":"초록플레이트","Zap Plate":"우레플레이트","Icicle Plate":"고드름플레이트","Fist Plate":"주먹플레이트","Toxic Plate":"맹독플레이트","Earth Plate":"대지플레이트","Sky Plate":"푸른하늘플레이트","Mind Plate":"이상한플레이트","Insect Plate":"비단벌레플레이트","Stone Plate":"암석플레이트","Spooky Plate":"원령플레이트","Draco Plate":"용의플레이트","Dread Plate":"공포플레이트","Iron Plate":"강철플레이트","Pixie Plate":"정령플레이트",
  "sweet":"단맛","spicy":"매운맛","bitter":"쓴맛","sour":"신맛","dry":"떫은맛",
  "Other time zones":"그 밖의 시간대","Mainland China":"중국 본토 시간대","Americas":"아메리카 시간대","Southeast Asia, Oceania and Taiwan":"동남아시아·오세아니아·대만 시간대","East Asia incl. Hong Kong and Macao":"홍콩·마카오를 포함한 동아시아 시간대"
};
// 진화 도구
const items={"Thunder Stone":"천둥의돌","Moon Stone":"달의돌","Fire Stone":"불꽃의돌","Soothe Bell":"평온의방울","Leaf Stone":"리프의돌","Sun Stone":"태양의돌","Water Stone":"물의돌","King's Rock":"왕의징표석","Link Cable":"연결의끈","Metal Coat":"금속코트","Protector":"프로텍터","Dragon Scale":"용의비늘","Electirizer":"에레키부스터","Magmarizer":"마그마부스터","Ice Stone":"얼음의돌","Shiny Stone":"빛의돌","Dusk Stone":"어둠의돌","Razor Fang":"예리한이빨","Razor Claw":"예리한손톱","Dawn Stone":"각성의돌","Shed Shell":"아름다운허물","Prism Scale":"고운비늘","Reaper Cloth":"영계의천","Deep Sea Tooth":"심해의이빨","Deep Sea Scale":"심해의비늘","Oval Stone":"동글동글돌","Sachet":"향기주머니","Whipped Dream":"휘핑팝"};
// 특수 폼 설명에 나오는 기술
const formMoves={"Overheat":"오버히트","Hydro Pump":"하이드로펌프","Air Slash":"에어슬래시","Leaf Storm":"리프스톰","Freeze Shock":"프리즈볼트","Fusion Bolt":"크로스썬더","Ice Burn":"콜드플레어","Fusion Flare":"크로스플레임"};

// 문장. {을/를}처럼 적은 조사는 앞말을 한국어로 바꾼 뒤 받침에 맞춰 고른다.
const rules=[
  // 스토리·교환·알·게임코너
  [/NPC Trade for ([^)]+)/g,"NPC에게 $1{을/를} 주고 교환"],
  [/Pick 1 of (\d)/g,"$1마리 중 1마리 선택"],
  [/requires (\w+) League/g,"$1 리그 클리어 필요"],
  [/After the (Heat|Wash|Frost|Fan|Mow) Rotom quest/g,(_,f)=>({Heat:"히트",Wash:"워시",Frost:"프로스트",Fan:"스핀",Mow:"커트"})[f]+"로토무 퀘스트 완료 후"],
  [/After the (.+?) quest/g,"$1 퀘스트 완료 후"],
  [/(Axew) Nest/g,"$1 둥지"],
  [/(Larvesta|Manaphy) Egg/g,"$1의 알"],
  [/(\d+)% encounter chance/g,"출현 확률 $1%"],
  [/Day Care Egg Hatch \(bring evolved parent\)/g,"키우미집에서 알 부화 (진화한 부모를 맡겨야 함)"],
  [/Day Care Egg Hatch \(bring (.+?)\)/g,"키우미집에서 알 부화 ($1{을/를} 맡겨야 함)"],
  [/: return with the Silph Scope from the (Ch\.\d+ Rocket Hideout)\. Defeat the story ghost to receive (\w+)\./g,": $1에서 실프스코프를 얻어 돌아온 뒤 스토리의 유령을 이기면 $2{을/를} 받아요."],
  [/: choose the (\w+ Fossil)\. Revive it in the museum\./g,": $1{을/를} 고른 뒤 박물관에서 되살리세요."],
  [/: choose the (\w+ Fossil)\. Revive it at (.+?)\.$/g,": $1{을/를} 고른 뒤 $2에서 되살리세요."],
  [/: pick up the Old Amber\. Revive it at (.+?)\.$/g,": 비밀의호박을 주운 뒤 $1에서 되살리세요."],
  [/: choose (\w+) or (\w+) for immediate revival\./g,": $1{과/와} $2 중에서 고르면 바로 되살아나요."],
  [/Game Corner Pachinko \(Shiny\): (?:Clear the (Kanto) League|Reach (\w+))\. Spend ([\d,]+) Coins in tier (\d) for this one-time reward\./g,(_,league,region,coins,tier)=>"게임코너 파친코 (이로치): "+(league?league+" 리그를 클리어한 뒤 ":region+" 지방에 도착한 뒤 ")+tier+"단계에서 "+coins+"코인을 쓰면 한 번만 받아요."],
  [/Not obtainable normally/g,"일반적인 방법으로는 얻을 수 없음"],
  [/Discord Emote Contest winner exclusive/g,"디스코드 이모트 대회 우승자 전용"],
  [/Unique special form; no wild spawns, breeding, or trading/g,"고유한 특수 폼, 야생 출현·교배·교환 불가"],
  [/Receive regular (\w+); changes form in ([^)]+)/g,"기본폼 $1{을/를} 받은 뒤 날씨가 $2일 때 모습이 바뀜"],
  // 메가스톤
  [/pick (\w+) and defeat Prof\. Sycamore(?: \(choose X or Y\))?/g,(m,p)=>p+"{을/를} 고른 뒤 플라타느박사를 이기세요"+(/X or Y/.test(m)?" (X와 Y 중 선택)":"")],
  [/After the Kalos League, defeat eligible wild (.+?) on these routes\./g,"칼로스 리그 클리어 후, 아래 장소에서 조건에 맞는 야생 $1{을/를} 쓰러뜨리세요."],
  [/Base chance: ([\d.]+)% \(shared roll for X & Y; picks evenly among incomplete stones\)\./g,"기본 확률은 $1%예요(X와 Y를 한 번에 추첨하고, 아직 없는 메가스톤 중에서 같은 확률로 나와요)."],
  [/Base chance: ([\d.]+)%\./g,"기본 확률은 $1%예요."],
  [/Add ([\d.]+) percentage points per defeat from defeat (\d+)\./g,"$2마리째부터 1마리마다 $1%p씩 올라요."],
  [/A stone drops after ([\d.]+) defeats on average, by defeat (\d+) at the latest\./g,"평균 $1마리, 늦어도 $2마리째에는 나와요."],
  [/A drop resets the counter\./g,"메가스톤이 나오면 횟수는 처음부터 다시 세요."],
  [/After the Kalos League, defeat the (normal|shiny) boss during a (.+?) window(?: \((.+?) syncs weather only\))?\./g,(_,kind,at,sync)=>"칼로스 리그 클리어 후, "+at+"에 레이드가 열렸을 때 "+(kind==="shiny"?"이로치 보스":"일반 보스")+"를 이기세요."+(sync?" "+sync+"는 날씨만 같고 보스는 나오지 않아요.":"")],
  [/Only wins against this boss of the matching color count while the stone is missing\./g,"그 메가스톤이 아직 없을 때, 같은 색의 보스를 이긴 횟수만 세요."],
  [/The first (\d+) wins have a ([\d.]+)% drop chance each, rising by ([\d.]+) percentage point per win from win (\d+)\./g,"처음 $1승까지는 매번 $2%이고, $4승째부터 1승마다 $3%p씩 올라요."],
  [/The stone drops after ([\d.]+) wins on average and by win (\d+) at the latest\./g,"평균 $1승, 늦어도 $2승째에는 나와요."],
  [/Shiny boss chance: ([\d.]+)% before the normal stone, then ([\d.]+)%\./g,"이로치 보스가 나올 확률은 일반 메가스톤을 얻기 전 $1%, 얻은 뒤 $2%예요."],
  [/After the Kalos League, use the (.+?) Coin Pusher\. Each drop costs ([\d,]+) Coins\. Regular sky drops do not count\. Eligible drop ([\d,]+) queues the stone at center\. Only a prize slot awards it\./g,"칼로스 리그 클리어 후, $1의 코인 푸셔를 이용하세요. 한 번 넣을 때마다 $2코인이 들어요. 하늘에서 떨어지는 메달은 세지 않아요. 조건에 맞게 $3번째 넣으면 메가스톤이 가운데에 나오고, 경품 칸에 떨어뜨려야 받아요."],
  [/After the Kalos League, battle at (.+?) with ([^.]+)\. The first eligible battle counts immediately\./g,"칼로스 리그 클리어 후, $2{을/를} 데리고 $1에서 싸우세요. 조건에 맞는 첫 전투는 바로 추첨해요."],
  [/Later checks for this stone are at least (\d+) battles apart\./g,"그다음부터는 적어도 $1번 싸울 때마다 한 번씩 추첨해요."],
  [/The first (\d+) checks have a ([\d.]+)% chance each, rising by ([\d.]+) percentage points per check from check (\d+)\./g,"처음 $1번의 추첨은 매번 $2%이고, $4번째 추첨부터 1번마다 $3%p씩 올라요."],
  [/A pickup appears after ([\d.]+) checks on average and by check (\d+) at the latest\./g,"평균 $1번, 늦어도 $2번째 추첨에는 메가스톤이 나타나요."],
  [/Both colors share a counter\. It resets on spawn and pauses only for this stone until pickup\./g,"일반과 이로치는 횟수를 함께 세요. 메가스톤이 나타나면 횟수가 처음으로 돌아가고, 주울 때까지 이 메가스톤만 추첨을 멈춰요."],
  [/After the Kalos League, open Supreme Geodes from floor 150\+ for a guaranteed Supreme Gem and a bonus roll split evenly among incomplete stones in the three-stone pool\./g,"칼로스 리그 클리어 후, 지하통로 150층부터 나오는 지존의 원석을 깨세요. 지존의 주얼은 반드시 나오고, 추가 추첨에서 메가스톤 3종 중 아직 없는 것이 같은 확률로 나와요."],
  [/Add ([\d.]+) percentage points per opening from geode (\d+)\./g,"$2개째부터 1개마다 $1%p씩 올라요."],
  [/All three share a counter: ([\d.]+) openings on average, guaranteed by geode (\d+)\./g,"3종이 횟수를 함께 세고, 평균 $1개, 늦어도 $2개째에는 나와요."],
  [/Post-League: hatch a (normal|shiny) (\w+) at Day Care \(or own a previously hatched one\)/g,(_,kind,p)=>"칼로스 리그 클리어 후, 키우미집에서 "+(kind==="shiny"?"이로치 ":"일반 ")+p+"{을/를} 부화시키세요 (전에 부화시킨 것이 있어도 돼요)"],
  [/Post-League: own a (normal|shiny) Rank 5 (\w+) \(final form only; retroactive\)/g,(_,kind,p)=>"칼로스 리그 클리어 후, 랭크 5인 "+(kind==="shiny"?"이로치 ":"일반 ")+p+"{을/를} 가지고 있으면 돼요 (최종 진화형만, 전에 만든 것도 인정)"],
  [/Post-League: reach Battle Tower best floor (\d+) \(retroactive\)/g,"칼로스 리그 클리어 후, 배틀타워 최고 층 $1층에 도달하세요 (전에 세운 기록도 인정)"],
  [/: defeat mandatory boss (Mega \w+)/g,": 반드시 만나는 보스 $1{을/를} 이기세요"],
  [/: defeat Korrina after receiving (\w+)/g,": $1{을/를} 받은 뒤 코르니를 이기세요"],
  [/After the Kalos League, defeat Korrina during a (.+?) window for the missing shiny stone\. Any weather\./g,"칼로스 리그 클리어 후, $1에 레이드가 열렸을 때 코르니를 이기면 아직 없는 이로치 메가스톤을 받아요. 날씨는 상관없어요."],
  [/(\w+) or (\w+) rotation/g,"오늘의 타입: $1 또는 $2"],
  [/Post-League: keep a normal Audino at Day Care \(lays its own eggs when alone with Ditto; shows "Watching over births · n \/ 25" when another parent is present until earned\) while hatching 25 eggs \(any species\)/g,"칼로스 리그 클리어 후, 일반 다부니를 키우미집에 맡겨 둔 채 알 25개를 부화시키세요 (종류는 상관없어요). 메타몽과 둘만 있으면 자기 알을 낳고, 다른 부모가 있으면 메가스톤을 얻을 때까지 '탄생을 지켜보는 중 · n / 25'로 나와요."],
  [/Post-League: keep a shiny Audino at Day Care \(likewise lays own eggs alone with Ditto, or watches over births with another parent until earned\) while hatching 25 eggs \(tracked independently; runs in parallel\)/g,"칼로스 리그 클리어 후, 이로치 다부니를 키우미집에 맡겨 둔 채 알 25개를 부화시키세요. 일반 다부니와 횟수를 따로 세고 동시에 진행할 수 있어요. 메타몽과 둘만 있으면 자기 알을 낳고, 다른 부모가 있으면 탄생을 지켜봐요."],
  [/Clear the Kalos League and own (\w+)\. On Tuesday \(Paris time\), check the event page for this boss before joining the Legendary Mega Raid at (.+?)\./g,"칼로스 리그를 클리어하고 $1{을/를} 가지고 있어야 해요. 화요일(파리 시간)에 이벤트 페이지에서 이 보스가 나왔는지 확인한 뒤 $2의 전설 메가 레이드에 참가하세요."],
  [/Win the separate normal-form capture battle \(Elite I battle stats\) for one throw with a 1% catch rate\. Retry the capture battle after a miss\. Only a successful catch unlocks Elite I\. Defeat Elite V to unlock the Shiny capture battle\./g,"따로 열리는 일반 폼 포획전(능력치는 엘리트 I와 같음)에서 이기면 볼을 한 번 던질 수 있고, 잡힐 확률은 1%예요. 놓치면 포획전을 다시 하면 돼요. 잡아야 엘리트 I이 열리고, 엘리트 V를 이기면 이로치 포획전이 열려요."],
  // 전설의 구역
  [/Own Hoopa and obtain the Prison Bottle by defeating Elite I Hoopa to unlock a separate legendary encounter in (.+?)\.$/g,"후파를 가지고 있을 때 엘리트 I 후파를 이겨 굴레의항아리를 얻으면 $1에서 따로 도전할 수 있어요."],
  [/Collect all (\w+)-type Pokémon in (\w+) Dex/g,"$2 도감의 $1 타입 포켓몬을 모두 등록하세요."],
  [/Collect all (\w+)(?: \/ (\w+))?-type Pokémon \((#\d+~#\d+)\)/g,(_,a,b,range)=>"도감 "+range+"의 "+(b?a+"·"+b:a)+" 타입 포켓몬을 모두 등록하세요."],
  [/Complete (\w+) Pokédex/g,"$1 도감을 완성하세요."],
  [/Register (\d+) Pokémon in (\w+) Dex/g,"$2 도감에 포켓몬 $1종을 등록하세요."],
  [/Defeat ([\d,]+) Trainers in (\w+)/g,"$2 지방에서 트레이너 $1명을 이기세요."],
  [/\(moves every 15m\)/g,"(15분마다 이동)"],
  [/Clear (\w+) League \(spawns in pre-League outdoor route chapters\)/g,"$1 리그를 클리어하세요. 리그 이전 챕터의 야외 도로에만 나와요."],
  [/Clear the (\w+) League and join the Arceus World Boss event\. Once the server breaks the shield, catch base Arceus during the capture phase\./g,"$1 리그를 클리어하고 아르세우스 월드 보스 이벤트에 참가하세요. 모두 함께 보호막을 깨면 포획 시간에 기본폼 아르세우스를 잡을 수 있어요."],
  [/This form cannot be caught directly\./g,"이 폼은 직접 잡을 수 없어요."],
  [/Form change only/g,"폼 체인지로만 얻음"],
  [/Base Arceus summary/g,"기본폼 아르세우스의 정보 화면"],
  [/Global Co-op Challenge \(rotates with World Boss\)/g,"모두 함께 도전하는 월드 보스 (다른 월드 보스와 번갈아 열림)"],
  [/Earn the (\w+ Badge)\. Show a (\w+) type from your party in the (.+?)\./g,"$1{을/를} 얻은 뒤 $3에서 파티의 $2 타입 포켓몬을 보여 주세요."],
  [/Earn the (\w+ Badge)\. Select Wait in (.+?) and stay for (\d+) seconds\./g,"$1{을/를} 얻은 뒤 $2에서 '기다리기'를 고르고 $3초 동안 머무르세요."],
  [/Reach Battle Tower floor (\d+) and redeem the Aurora Ticket for ([\d,]+) BP\. Use the Aurora Ticket to challenge (\w+)\. Each week the regular encounter prioritizes an uncaught Normal Forme, then picks randomly from the remaining uncaught forms\. The choice lasts all week\./g,"배틀타워 $1층에 도달하면 상점에서 오로라티켓을 $2 BP로 바꿀 수 있어요. 오로라티켓으로 $3에게 도전하세요. 일반 도전에서는 매주 노말폼을 아직 안 잡았으면 노말폼이 먼저 나오고, 그다음에는 안 잡은 폼 중 하나가 무작위로 나와 한 주 동안 바뀌지 않아요."],
  [/Clear the (\w+) League\. Bring (.+?) together in your party and show one of them at (.+?)\.$/g,"$1 리그를 클리어한 뒤 $2{을/를} 함께 파티에 넣고 $3에서 그중 한 마리를 보여 주세요."],
  [/Hatch (\d+) new Eggs after clearing the (\w+) League\. Earlier hatches do not count\./g,"$2 리그를 클리어한 뒤 알 $1개를 새로 부화시키세요. 그 전에 부화시킨 알은 세지 않아요."],
  [/Clear the (\w+) League and defeat ([\d,]+) Pokémon in total\. Earlier KOs count\./g,"$1 리그를 클리어하고 포켓몬을 모두 $2마리 쓰러뜨리세요. 클리어 전에 쓰러뜨린 것도 세요."],
  [/Own Xerneas and Yveltal together, not necessarily in your party\. Each regular wild win in Kalos gives a 5% chance of one Cell, once per entire horde\. Take 100 Cells to Terminus Cave\. Static, Trainer, Gym, event, Tower, Elite, Legend Zone and roaming battles do not count\. Try (Ch\.\d+) or visit (Ch\.\d+) at night\./g,"제르네아스와 이벨타르를 둘 다 가지고 있어야 해요(파티에 넣지 않아도 돼요). 칼로스의 일반 야생 전투에서 이길 때마다 5% 확률로 지가르데셀을 1개 얻고, 무리 배틀은 전체를 한 번으로 세요. 지가르데셀 100개를 모아 끝의 동굴로 가세요. 고정 출현, 트레이너, 체육관, 이벤트, 배틀타워, 엘리트, 전설의 구역, 배회하는 포켓몬과의 전투는 세지 않아요. $1에서 모으거나 밤에 $2에 가 보세요."],
  [/Catch and keep Carbink first\. (.+?): Carbink appears only in hordes\. 2\.5% is the horde chance per eligible wild encounter, not the chance of finding Carbink\./g,"먼저 멜리시를 잡아서 가지고 있어야 해요. 멜리시는 $1의 무리 배틀에만 나와요. 2.5%는 조건에 맞는 야생 전투가 무리 배틀이 될 확률이고, 멜리시를 만날 확률이 아니에요."],
  [/Bring Land Forme (\w+) in your party during the day\./g,"낮에 랜드폼 $1{을/를} 파티에 넣고 가세요."],
  [/(Ch\.\d+ [^:.]*(?:Mt\. )?[^:.]*(?: \/ Ch\.\d+ Mt\. [^:.]*)?): (\d+)% chance of an item event per visit\./g,"$1에 갈 때마다 $2% 확률로 도구 이벤트가 일어나요."],
  [/Check (.+?) first\. Only if already obtained or missed, roll for (.+?): (\d+)% per eligible event, once only\./g,"$1{을/를} 먼저 추첨하고, 이미 얻었거나 안 나왔을 때만 $2{을/를} $3% 확률로 추첨해요. 한 번만 얻을 수 있어요."],
  [/([A-Z]\w+(?: \w+)?): (\d+)% per eligible event, once only\./g,"이벤트마다 $2% 확률로 $1{을/를} 얻어요. 한 번만 얻을 수 있어요."],
  [/Own ([^.;]+); Defeat Elite (\w+) (\w+) for (?:the )?(.+?) \(guaranteed\)/g,"$1{을/를} 가지고 있어야 해요. 엘리트 $2 $3{을/를} 이기면 $4{을/를} 반드시 얻어요."],
  [/Own ([^.;]+); Defeat Elite (\w+) (\w+)/g,"$1{을/를} 가지고 있어야 해요. 엘리트 $2 $3{을/를} 이기세요."],
  [/^Own ([^.;]+)\.?/g,"$1{을/를} 가지고 있어야 해요."],
  [/Clear (?:the )?(\w+) League\.?/g,"$1 리그를 클리어하세요."],
  // 특수 폼 설명
  [/Plant Cloak is found in the wild in Kalos\. In Sinnoh, the daily Honey Tree location determines the cloak\./g,"초목도롱은 칼로스의 야생에서 만날 수 있어요. 신오에서는 오늘의 달콤한꿀 나무 위치에 따라 도롱이가 정해져요."],
  [/Wild (Sandy|Trash) Cloak Burmy appear only when the Sinnoh Honey Tree is (?:on|in) (.+?)\.$/g,(_,c,at)=>"야생 "+(c==="Sandy"?"모래땅도롱":"슈레도롱")+" 도롱충이는 신오의 달콤한꿀 나무가 "+at+"에 있을 때만 나와요."],
  [/Blue stripes appear in the morning and daytime, red stripes at night\. This also applies in caves\./g,"청색근은 아침과 낮, 적색근은 밤에 나와요. 동굴에서도 같아요."],
  [/Special Form \(cannot evolve, breed, or trade\)/g,"특수 폼 (진화·교배·교환 불가)"],
  [/Emote Contest Exclusive \(cannot evolve, shiny-locked, untradeable\)/g,"이모트 대회 전용 (진화 불가, 이로치 없음, 교환 불가)"],
  [/Switches when weather is (.+)/g,"날씨가 $1일 때 바뀌어요"],
  [/Signature Moves?: ([^,]+)(?:, (.+))?/g,(_,a,b)=>"전용 기술: "+a+(b?", "+b:"")],
  [/Once the World Boss is unlocked, Arceus must have appeared or be in your Pokédex\. Dig into walls or defeat guards in the Underground on floor 25 or higher for a chance to find the (.+? Plate)\. Choosing Give Plate on base Arceus's summary consumes the Plate and permanently changes Arceus's form\. You can own only one of each form\./g,"월드 보스가 열린 뒤 아르세우스를 만났거나 도감에 등록했어야 해요. 지하통로 25층부터 벽을 파거나 수호자를 이기면 $1{이/가} 나올 수 있어요. 기본폼 아르세우스의 정보 화면에서 '플레이트 주기'를 고르면 플레이트가 사라지고 폼이 영원히 바뀌어요. 폼마다 한 마리만 가질 수 있어요."],
  [/(Summer|Autumn|Winter)-exclusive form/g,"$1에만 나오는 모습"],
  [/Techno Blast becomes (\w+)/g,"테크노버스터가 $1 타입으로 바뀌어요"],
  [/Female form of (\w+): 50% chance in wild encounters, hatching at Day Care, and evolving (\w+) at (Lv\.\d+)\./g,"$1의 암컷이에요. 야생에서 만날 때, 키우미집에서 부화할 때, $2{이/가} $3에 진화할 때 50% 확률로 나와요."],
  [/Female form of (\w+): 50% chance in wild encounters and hatching at Day Care; evolves into female (\w+) at (Lv\.\d+)\./g,"$1의 암컷이에요. 야생에서 만날 때와 키우미집에서 부화할 때 50% 확률로 나오고, $3에 암컷 $2{으로/로} 진화해요."],
  [/Female form of (\w+): evolves from female (\w+) at (Lv\.\d+), or 50% chance in wild encounters \/ hatching\./g,"$1의 암컷이에요. 암컷 $2{이/가} $3에 진화하거나, 야생에서 만날 때와 부화할 때 50% 확률로 나와요."],
  [/Female appearance branch of (\w+) evolution at (Lv\.\d+), determined by the individual Pokémon\./g,"$1{이/가} $2에 진화할 때 개체에 따라 정해지는 암컷의 모습이에요."],
  [/Matching-color (\S+) is found at (.+?), evolves at (Lv\.\d+) into (\w+) and with a Shiny Stone into (\w+)\. Eggs inherit the flower color\./g,"같은 색 $1{을/를} $2에서 만날 수 있어요. $3에 $4{으로/로}, 빛의돌로 $5{으로/로} 진화해요. 알에서도 꽃 색이 이어져요."],
  [/Catch a matching-size (\w+) on (.+?) at night\. Use a Link Cable to evolve it into a (\w+) of the same size\. Eggs inherit the size\./g,"밤에 $2에서 같은 크기의 $1{을/를} 잡으세요. 연결의끈을 쓰면 같은 크기의 $3{으로/로} 진화해요. 알에서도 크기가 이어져요."],
  [/^(.+?): (\d+)% of wild Vivillon or (Lv\.\d+) Spewpa evolutions have this pattern\./g,"$1에서는 야생 비비용과 $3에 진화하는 분떠도리의 $2%가 이 무늬예요."],
  [/Evolution ignores the Friend Safari rotation\./g,"진화할 때는 프렌드사파리의 오늘의 타입과 상관없어요."],
  [/The first encounter binds the device time zone group\. It changes only after 30 days and a change of group\./g,"처음 만났을 때 기기의 시간대로 지역이 정해지고, 30일이 지난 뒤 다른 지역의 시간대가 되어야 바뀌어요."],
  [/Other regions can use World Trade\./g,"다른 지역에서는 세계 교환으로 얻을 수 있어요."],
  [/Once eligible, you can select this pattern in Wanted species\./g,"조건을 채우면 '찾는 포켓몬'에서 이 무늬를 고를 수 있어요."],
  [/A wish for base #666 yields a random offer from the 18 regular patterns\./g,"위시리스트에 기본 #666을 넣으면 일반 무늬 18종 중 하나를 무작위로 제안받아요."],
  [/Select (#\d+) on the wish list to request this pattern\./g,"위시리스트에서 $1{을/를} 고르면 이 무늬를 요청할 수 있어요."],
  [/Only available in the regular raid rotation\. World Trainers do not offer this pattern, and it cannot be selected in Wanted species\./g,"정기 레이드에서만 얻을 수 있어요. 세계 트레이너는 이 무늬를 내놓지 않고, '찾는 포켓몬'에서도 고를 수 없어요."],
  [/Catch Furfrou on (.+?) and feed it Pokéblocks until its dominant liked \/ disliked flavor pair is (.+?) to change to this trim\./g,(_,at,pairs)=>at+"에서 트리미앙을 잡아 포록을 먹이세요. 가장 높은 좋아하는 맛 / 싫어하는 맛이 "+pairs.split(" or ").join(", ")+" 중 하나가 되면 이 커트로 바뀌어요."],
  [/Pichu eggs laid by Pikachu or Raichu at Day Care have a 1% chance to hatch Spiky-eared Pichu, which cannot breed\. Limited to 1 per save; duplicate Spiky-eared Pichu eggs convert into family XP\./g,"키우미집에 맡긴 피카츄나 라이츄의 피츄 알에서 1% 확률로 삐죽귀 피츄가 부화해요. 교배는 할 수 없어요. 세이브마다 1마리만 얻을 수 있고, 또 나오면 가족의 경험치로 바뀌어요."],
  [/(Ch\.\d+ Route \d+): appears in the wild in sunny weather\./g,"$1: 쾌청일 때 야생에서 나와요."],
  [/Sinnoh Honey Tree: look during a sunny day when the active tree is at one of the 13 locations with natural sun\./g,"신오의 달콤한꿀 나무: 오늘의 나무가 쾌청이 될 수 있는 13곳 중 하나일 때, 쾌청인 낮에 찾아보세요."],
  [/Day Care: hatch a (\w+) Egg in sunny weather\./g,"키우미집: 쾌청일 때 $1의 알을 부화시키세요."],
  [/Wild at (.+?) during sandstorms\./g,"모래바람이 불 때 $1에서 야생으로 나와요."],
  [/Use a Dawn Stone on (\w+) for Blade Forme, or a Dusk Stone for Shield Forme\./g,"$1에게 각성의돌을 쓰면 블레이드폼, 어둠의돌을 쓰면 실드폼이 돼요."],
  [/Use \w+?ite(?: ([XY]))? to Mega Evolve (\w+)\. Normal and shiny stones match normal and shiny Pokémon respectively\./g,(_,xy,p)=>(p==="Alakazam"?"후디":p)+"나이트"+(xy||"")+"{을/를} 쓰면 "+p+"{을/를} 메가진화시킬 수 있어요. 일반 메가스톤은 일반 포켓몬에게, 이로치 메가스톤은 이로치 포켓몬에게 써요."],
  // 진화 조건
  [/^Item: (.+)$/,"$1 사용"],
  [/Level up with (\w+) in party/g,"파티에 $1{이/가} 있을 때 레벨 업"],
  [/Turn device upside down/g,"기기를 거꾸로 들기"],
  // 장소와 코인
  [/([\d,]+) Coins/g,"$1코인"],
  [/Sea Routes? (\d+)/g,"$1번수로"],
  [/Except (rain|storm|snow|fog|blizzard|sunny)/g,(_,w)=>w[0].toUpperCase()+w.slice(1)+" 제외"],
  [/\bRoutes? (\d+)(?! Day Care| Desert|\d)(?:\s*[-–]\s*(\d+))?/g,(_,a,b)=>(b?a+"~"+b:a)+"번도로"]
];

const straight=text=>text.replace(/[‘’]/g,"'"),escape=s=>s.replace(/[.*+?^$()|[\]{}\\]/g,"\\$&");
let known=null,knownFrom=null;
// 이름은 한 번에, 낱말 전체가 맞을 때만 바꾼다. 긴 이름부터 찾아서 "Snowy Mt. Coronet"의 일부만 번역되는 일이 없다.
function dictionary(all){
  if(known&&knownFrom===all)return known;
  const words=new Map(Object.entries({...items,...formMoves,...terms,...places}));
  for(const p of all)if(p.name&&p.nameKo&&p.name!==p.nameKo&&!words.has(p.name))words.set(straight(p.name),p.nameKo);
  const pattern=new RegExp("(?<![A-Za-z])(?:"+[...words.keys()].sort((a,b)=>b.length-a.length).map(escape).join("|")+")(?![A-Za-zé])","g");
  knownFrom=all;return known={words,pattern};
}
const josa=text=>text.replace(/([가-힣A-Za-z0-9])([^가-힣A-Za-z0-9{]*)\{([^/}]+)\/([^}]+)\}/g,(_,last,rest,a,b)=>{
  const tail=/[가-힣]/.test(last)?(last.charCodeAt(0)-0xac00)%28:/[013678LMNR]/.test(last)?(/[178LR]/.test(last)?8:1):0;
  return last+rest+(tail&&!(a==="으로"&&tail===8)?a:b);
});
function translate(value,all=[]){
  let s=straight(String(value??""));
  for(const [pattern,to] of rules)s=s.replace(pattern,to);
  const {words,pattern}=dictionary(all);
  s=window.pkChapterText(s).replace(pattern,word=>words.get(word));
  return josa(s).replace(/[^\S\n]{2,}/g," ").trim();
}
window.pkHabitatKo=translate;
// 기술 이름. 번역표(data/move-names-ko.json)의 열쇠는 게임이 쓰는 "sky-attack" 꼴이다.
window.pkMoveKo=(name,names)=>names[straight(name).toLowerCase().replace(/['.]/g,"").replaceAll(" ","-")]||name;
})();
