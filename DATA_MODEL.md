# PokeCatch 로드맵 v2 — 데이터·평가 기준

## 원칙
- 게임 규칙과 원본 데이터는 원본 공개 가이드 및 게임 버전 기준으로 기록한다.
- 원본에 명시된 수치, 자체 계산값, 시뮬레이션 추정치를 구분한다.
- 모든 순위에는 기준 버전, 비교 조건, 표본 수, 갱신일을 표시한다.
- 한 가지 통합 점수로 서로 다른 목적을 뭉개지 않는다. 사용자가 목적별 정렬 기준을 선택할 수 있게 한다.

## 1. 이로치 우선순위
서로 다른 질문을 분리한다.
1. 희귀도별 수집 우선순위: 게임 내 희귀도 그룹 안에서 획득 난이도와 수집 가치를 비교한다.
2. 실전 투자 우선순위: 이로치 보너스가 최종 콘텐츠 및 자원 생산에 주는 기여도를 비교한다.

각 항목에 종족/폼, 희귀도, 이로치 획득 경로(야생·알·레이드·교환 등), 지역 도감 보너스 전제, 진화 전제, 실전 활용처, 데이터 신뢰도를 표시한다. 희귀도와 실전 효용은 별도 점수로 유지한다.

## 2. 보스별 파티 순위
대상: 일반 전설 보스, 챕터 메가 레이드, 전설 메가 레이드, 월드보스.
- 파티 순위: 승률 우선, 동률이면 평균 턴/클리어 시간, 육성 비용 순으로 비교할 수 있게 한다.
- 포켓몬 기여도: 등장 빈도, 파티 내 역할, 해당 포켓몬을 제외·교체했을 때의 결과 차이를 기록한다.
- 보스별 인원·전설/메가 제한, 랭크·맛·이로치 조건을 함께 노출한다.
- 월드보스는 일반 전투와 다른 전용 점수식을 사용한다.

## 3. 콘텐츠별 파티 순위
### 사탕 공장
- 타입별 최적 파티, 예상 도달 층수, 사탕/경험치 보상, 일일 시도 횟수를 비교한다.
- R0 기본형과 종반 육성형을 분리한다.

### 포록 보스
- 보스별 약점, 공격 패턴, 파티 순서, 제한 시간 내 피해/단계/블록 보상을 비교한다.
- 요일별 맛 조건과 주말 혼합 보상을 분리한다.

### 지하통로
- 동굴 종류별 파티, 파견 순서, 대체 멤버, 하루 전체 운영 계획을 지원한다.
- 실제 조각 수, 주얼 등급별 수량, 소요 시간과 환산 가치를 따로 표시한다.

## 4. 도감
각 종·폼을 고유 ID로 관리한다.
- 이름(한국어/영어), 도감 번호, 폼, 타입, 기본 능력치, 종족값 합계
- 획득 지역·장소·챕터·시간대·날씨·해금 조건
- 포획률/포획 관련 값, 기본 경험치, 크기 등 원본이 제공하는 필드
- 추천 맛: 주 능력치, 보조 능력치, 기피 맛, 맛 취향 수치
- 이미지/스프라이트, 진화 경로, 관련 보스/콘텐츠 링크
- 도감 수집 체크와 내보내기/가져오기
- 번역: 원문(영어) 문장은 `habitat-ko.js`가 화면에서 한국어로 바꾸고, 기술 이름은 `data/move-names-ko.json`(게임 `lang-ko`의 `moves`)을 쓴다. 이름은 게임의 한국어판을 따른다. 번역이 빠지면 `scripts/site-data.smoke.mjs`가 실패한다.

## 5. 배틀 시뮬레이터
원본 전투 규칙과 공개 엔진 구현을 검토해 모드별로 이식한다.
- 모드: 전설/엘리트, 메가 포획, 챕터 메가, 월드보스, 사탕 공장, 포록 보스, 지하통로, 사용자 지정 전투
- 입력: 보스·폼·난이도·파티·레벨·랭크·맛·이로치 보너스·자동 교체·시드·시뮬레이션 횟수
- 출력: 승률 및 95% 신뢰구간, 평균 턴, 평균 피해, 생존/기절, 진행 단계, 획득/보상 기대값, 실패 원인
- 동일 입력과 시드는 재현 가능해야 한다. 데이터/엔진 버전 불일치 시 실행을 막거나 경고한다.

## 데이터 스키마 초안
- `pokemon_forms`: species_id, form_id, dex_number, names, types, stats, rarity, image
- `locations`: pokemon_form_id, region, chapter, place, time, weather, unlock_condition, encounter_rate
- `taste_profiles`: pokemon_form_id, primary_stat, secondary_stat, disliked_stat, recommended_flavors, evidence
- `bosses`: boss_id, category, form_id, restrictions, moves, rules_version
- `teams`: team_id, mode, target_id, ordered_members, levels, ranks, tastes, shiny_bonus, source_version
- `simulation_runs`: run_id, engine_version, data_version, seed, sample_count, input, metrics, confidence_interval
- `rankings`: ranking_id, category, objective, filters, score_components, updated_at, source_version

## 버전 및 신뢰도 표시
- 원본 확인: 원본 페이지/데이터에서 직접 확인한 정보
- 재계산: 원본 규칙과 데이터를 이용해 다시 계산한 정보
- 시뮬레이션: 표본 수와 시드가 있는 반복 실험 결과
- 미검증: 설명 또는 커뮤니티 자료만 있고 게임 내 재현이 끝나지 않은 정보

## 구현 순서
1. 원본 데이터·규칙 인벤토리와 버전 고정
2. 포켓몬/폼/장소/맛 데이터베이스 구축
3. 도감 UI와 이로치 순위
4. 전투 엔진 최소 모드 이식 및 골든 테스트
5. 보스/콘텐츠별 최적화와 파티 순위
6. 전체 회귀 테스트 및 실제 배포 검증

## 번역 패치노트 (`data/patch-notes.json`)

최신순 `notes[]`: `id`(버전), `title`(`v버전 · 종류`), `date`, 선택 `intro`, `sections[]`(`title`, `items[]`). 글은 모두 일반 텍스트다.

`node scripts/fetch-patch-notes.mjs`(프록시를 쓰는 환경에서는 앞에 `NODE_USE_ENV_PROXY=1`)는 게임에는 있고 사이트에는 없는 노트를 출력한다. 게임은 v0.6.33부터 한국어 노트를 직접 제공한다. 모두 `official`이 있으면 `--write`를 붙여 게임의 글 그대로 넣는다.

`official`이 없는 노트는 영어 원문을 `glossary`의 게임 속 표기에 맞춰 번역해 `notes` 맨 앞에 넣는다. 번역의 말투는 해요체, 색이 다른 포켓몬은 사이트에 맞춰 "이로치"로 쓰고, 원문의 스포일러 표시(`||`)와 제목의 이모지는 뺀다. 마지막에 `node scripts/patch-notes.smoke.mjs`로 확인한다.

## 게임 버전 올리기

1. `node scripts/update-win-data.mjs`는 게임 번들을 브라우저(Playwright)에서 열어 능력치·기술·상성·상태이상 면역·날씨·보스 수치와 지하통로 동굴·땅 파는 시간·보상을 읽고, 사이트와 다른 항목을 출력한다. `--write`를 붙이면 `engine/data`와 `data`의 전투 데이터, 두 도감, `version`·`build`를 함께 고친다. 사이트 도감에 없는 새 포켓몬은 번호만 알려 준다.
2. 전투 규칙(교체 기준, 분노 게이지, 상태이상 등)이 바뀌었으면 `engine/utils/winCombat.mjs`를 직접 고친다. 숫자만 맞추는 1번으로는 잡히지 않으니 패치노트에서 확인한다.
3. 지하통로 보상 가중치가 `engine/utils/undergroundBoxLoot.mjs`와 같으면 1번이 `lootVersion`도 새 build로 바꾼다. 다르면 무엇이 다른지 알려 주고 그대로 두며, 그동안 지하통로 화면은 계산을 멈춘다. 가중치를 직접 고친 뒤 다시 실행한다. 새 동굴이 생기면 `cave-names.mjs`의 이름표와 `underground.js`의 색도 늘린다.
4. 수치가 바뀐 보스는 `node scripts/update-raid-teams.mjs 717 71501 …`로 추천 파티와 승률을 다시 구한다. 다시 구한 보스에는 `gameVersion`이 붙는다. 번호를 빼면 지금 버전으로 계산하지 않은 보스와 리그를 모두 돌리고(4코어에서 약 한 시간), `league`를 붙이면 지역 엘리트 리그만 돌린다. 사탕 공장, 월드보스, 포록 보스는 `node scripts/update-content-teams.mjs candy`(약 45분, 멈춰도 이어서 돈다), `… world`, `… bloc`으로 다시 구한다. 지하통로 가이드는 `node scripts/update-underground-teams.mjs`(약 한 시간, 멈춰도 이어서 돈다)로, 이로치 전설 난이도는 `node scripts/build-shiny-raid-parties.mjs`로 구한다. 목표 레이드의 월드 보스 파티(`data/world-raid-parties.json`, 세 가지 타입 조합 816가지)는 `node scripts/build-world-raid-parties.mjs`(약 35분, 멈춰도 이어서 돈다)로 구한다. 보스 추천 파티를 바꾼 뒤에는 `node scripts/update-route-rates.mjs`로 전설 도전 순서와 첫 전설 파티의 승률을 다시 잰다.
5. 지하통로 시뮬레이션은 `main`에 올라가면 GitHub Actions가 다시 돌린다.
