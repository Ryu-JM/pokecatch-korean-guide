# 원본 기능 이식 감사표

> 기준: 원본 `EEEEEEEEdison/pokecatch-online-guide` main, 한국어판 `Ryu-JM/pokecatch-korean-guide` main. 자동 경로 비교 결과이며, 경로가 존재한다고 기능이 동일하게 구현된 것은 아니다.

- 원본 트리: `d2d19dc86120bd7f09c34779693fd572a989101a` (2331개 경로)
- 한국어판 트리: `7d051059274e4795ade66d92949ca8273c96e882` (145개 경로)
- 원본 문서 라우트: 56개
- 원본 Vue 컴포넌트: 86개
- 원본 계산/유틸 모듈: 51개
- 원본 스크립트/테스트: 230개

## 라우트 대조

| 원본 라우트 | 한국어판 대응 경로 | 상태 |
|---|---|---|
| `docs/en/guide/bloc-boss.md` | 없음 | 미구현/경로 불일치 |
| `docs/en/guide/candy-factory.md` | 없음 | 미구현/경로 불일치 |
| `docs/en/guide/core-growth.md` | 없음 | 미구현/경로 불일치 |
| `docs/en/guide/core-pokemon-pools.md` | 없음 | 미구현/경로 불일치 |
| `docs/en/guide/farming.md` | 없음 | 미구현/경로 불일치 |
| `docs/en/guide/growth-route.md` | 없음 | 미구현/경로 불일치 |
| `docs/en/guide/legendary-challenges.md` | 없음 | 미구현/경로 불일치 |
| `docs/en/guide/legendary-route.md` | 없음 | 미구현/경로 불일치 |
| `docs/en/guide/progression-teams.md` | 없음 | 미구현/경로 불일치 |
| `docs/en/guide/rank-priority.md` | 없음 | 미구현/경로 불일치 |
| `docs/en/guide/shiny-priority.md` | 없음 | 미구현/경로 불일치 |
| `docs/en/guide/shiny-rank-priority.md` | 없음 | 미구현/경로 불일치 |
| `docs/en/guide/shiny-trade.md` | 없음 | 미구현/경로 불일치 |
| `docs/en/guide/taste-priority.md` | 없음 | 미구현/경로 불일치 |
| `docs/en/guide/type-tier-list.md` | 없음 | 미구현/경로 불일치 |
| `docs/en/guide/underground.md` | 없음 | 미구현/경로 불일치 |
| `docs/en/guide/world-boss.md` | 없음 | 미구현/경로 불일치 |
| `docs/en/reference/boss-aura.md` | `reference/boss-aura.html` | 경로 존재(기능 검증 필요) |
| `docs/en/reference/casino.md` | `reference/casino.html` | 경로 존재(기능 검증 필요) |
| `docs/en/reference/evolutions.md` | `reference/evolutions.html` | 경로 존재(기능 검증 필요) |
| `docs/en/reference/honey-tree.md` | `reference/honey-tree.html` | 경로 존재(기능 검증 필요) |
| `docs/en/reference/legendary-obtaining.md` | `reference/legendary-obtaining.html` | 경로 존재(기능 검증 필요) |
| `docs/en/reference/mega.md` | `reference/mega.html` | 경로 존재(기능 검증 필요) |
| `docs/en/reference/pokedex.md` | `reference/pokedex.html` | 경로 존재(기능 검증 필요) |
| `docs/en/reference/secrets.md` | `reference/secrets.html` | 경로 존재(기능 검증 필요) |
| `docs/en/reference/trade-market.md` | `reference/trade-market.html` | 경로 존재(기능 검증 필요) |
| `docs/en/tools/box.md` | `tools/box.html` | 경로 존재(기능 검증 필요) |
| `docs/en/tools/win-rate.md` | `tools/win-rate.html` | 경로 존재(기능 검증 필요) |
| `docs/guide/bloc-boss.md` | 없음 | 미구현/경로 불일치 |
| `docs/guide/candy-factory.md` | 없음 | 미구현/경로 불일치 |
| `docs/guide/core-growth.md` | 없음 | 미구현/경로 불일치 |
| `docs/guide/core-pokemon-pools.md` | 없음 | 미구현/경로 불일치 |
| `docs/guide/farming.md` | 없음 | 미구현/경로 불일치 |
| `docs/guide/growth-route.md` | 없음 | 미구현/경로 불일치 |
| `docs/guide/legendary-challenges.md` | 없음 | 미구현/경로 불일치 |
| `docs/guide/legendary-route.md` | 없음 | 미구현/경로 불일치 |
| `docs/guide/progression-teams.md` | 없음 | 미구현/경로 불일치 |
| `docs/guide/rank-priority.md` | 없음 | 미구현/경로 불일치 |
| `docs/guide/shiny-priority.md` | 없음 | 미구현/경로 불일치 |
| `docs/guide/shiny-rank-priority.md` | 없음 | 미구현/경로 불일치 |
| `docs/guide/shiny-trade.md` | 없음 | 미구현/경로 불일치 |
| `docs/guide/taste-priority.md` | 없음 | 미구현/경로 불일치 |
| `docs/guide/type-tier-list.md` | 없음 | 미구현/경로 불일치 |
| `docs/guide/underground.md` | 없음 | 미구현/경로 불일치 |
| `docs/guide/world-boss.md` | 없음 | 미구현/경로 불일치 |
| `docs/reference/boss-aura.md` | `reference/boss-aura.html` | 경로 존재(기능 검증 필요) |
| `docs/reference/casino.md` | `reference/casino.html` | 경로 존재(기능 검증 필요) |
| `docs/reference/evolutions.md` | `reference/evolutions.html` | 경로 존재(기능 검증 필요) |
| `docs/reference/honey-tree.md` | `reference/honey-tree.html` | 경로 존재(기능 검증 필요) |
| `docs/reference/legendary-obtaining.md` | `reference/legendary-obtaining.html` | 경로 존재(기능 검증 필요) |
| `docs/reference/mega.md` | `reference/mega.html` | 경로 존재(기능 검증 필요) |
| `docs/reference/pokedex.md` | `reference/pokedex.html` | 경로 존재(기능 검증 필요) |
| `docs/reference/secrets.md` | `reference/secrets.html` | 경로 존재(기능 검증 필요) |
| `docs/reference/trade-market.md` | `reference/trade-market.html` | 경로 존재(기능 검증 필요) |
| `docs/tools/box.md` | `tools/box.html` | 경로 존재(기능 검증 필요) |
| `docs/tools/win-rate.md` | `tools/win-rate.html` | 경로 존재(기능 검증 필요) |

## 원본 Vue 컴포넌트 인벤토리

- [ ] `docs/.vitepress/theme/components/BlocBossPayout.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/BlocBossPicker.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/BlocBossView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/BlocBoxResult.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/BlocBoxTarget.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/BlocReport.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/BossAuraCalculator.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/BossAuraView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/BoxDayCareNotice.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/BoxMoveSettings.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/BoxSwitchState.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/BoxTeamArena.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/BoxTeamPanel.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/BoxTieNotice.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/CandyBoxResult.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/CandyBoxSettings.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/CandyFactoryPayout.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/CandyFactoryView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/CaptureTime.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/CasinoGuideView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/ChapterProgressionExplorer.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/ChapterRaidSchedule.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/ClimbBattle.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/ClimbReport.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/CoreGrowthView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/CorePoolLinks.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/DailyShinyRaidBanner.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/EliteBoxResult.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/EliteBoxSettings.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/EliteTeamSimulation.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/FarmingGuideView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/FeatureVersion.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/FriendSafariBanner.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/GrowthRouteView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/HomeView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/HoneyTreePool.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/HoneyTreeSchedule.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/LegendBossLookup.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/LegendaryChallengesView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/LegendaryRaidBanner.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/LegendaryRouteView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/MegaAttemptCost.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/MegaFormResult.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/MegaGuideView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/MyBoxView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/OfficialMegaRaidTips.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/PokedexGameGrid.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/PokedexSprite.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/PokedexView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/PokemonSlot.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/PriorityGuideView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/PriorityMatrixView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/QuickDexModal.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/RankPriorityView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/RouteReport.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/SecretsGuideView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/ShinyPriorityView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/ShinyTradeView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/SimArena.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/SimModes.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/SimMoves.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/SimSearch.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/SiteFooterLine.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/SnowballRouteTracker.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/SupremeGeodeGuide.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/TableQuickFilter.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/TastePriorityView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/TeamAvatarStrip.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/TeamSimulationLink.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/TopContextBar.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/TradeMarketBanner.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/TradeMarketDemand.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/TradeMarketPicker.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/TradeMarketRules.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/TradeMarketView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/TypeBadgeGrid.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/TypeTierListView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/UndergroundBoxPlanner.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/UndergroundBoxResults.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/UndergroundBoxSettings.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/UndergroundDailyAlternatives.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/UndergroundDailyBatches.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/UndergroundGuideView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/UndergroundReserves.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/WinRateView.vue` — 대응 기능 확인 및 한국어 구현
- [ ] `docs/.vitepress/theme/components/WorldBossView.vue` — 대응 기능 확인 및 한국어 구현

## 원본 유틸리티 인벤토리

- [ ] `docs/.vitepress/theme/utils/blocBox.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/blocBoxCandidates.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/blocBoxRewards.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/blocPublicSimulation.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/box.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/boxTeam/compute.worker.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/boxTeam/party.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/boxTeam/planStore.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/boxTeam/request.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/boxTeam/scheduler.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/boxTeam/simulation.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/boxTeam/simulationLink.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/boxTeam/statistics.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/boxTeam/tieImpact.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/candyBox.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/candyBoxRewards.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/candyBoxSearch.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/candySimulation.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/captureClock.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/challengeForms.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/dailyRaids.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/eliteBox.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/eliteBoxCandidates.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/eliteBoxGate.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/eliteBoxTarget.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/eliteBoxView.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/elitePublicSimulation.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/homeMarket.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/priorityRanking.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/shinyTrade.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/teamSimulation.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/undergroundAlternatives.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/undergroundBoxCandidates.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/undergroundBoxDay.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/undergroundBoxLoot.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/undergroundBoxPage.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/undergroundBoxRosters.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/undergroundBoxSolver.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/undergroundProjection.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/undergroundSimulation.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/winBlocReport.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/winClimbReport.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/winCombat.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/winFloors.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/winModes.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/winRate.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/winRate.worker.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/winRouteReport.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/winSearch.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/winStats.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현
- [ ] `docs/.vitepress/theme/utils/winTimed.mjs` — 의존성·데이터·테스트 확인 후 이식 또는 재구현

## 최근 작업 기록

- [x] 교환 시장 페이지에 이로치 등록 단계별 판정 일정 계산을 추가함 (`reference/trade-market-live.js`). 브라우저 검증은 남아 있음.
- [x] 승률 시뮬레이터용 Web Worker를 추가하고 화면에서 사용하도록 연결함 (`engine/utils/winRate.worker.mjs`, `tools/win-rate.js`). 브라우저 검증 및 엔진 결과 대조는 남아 있음.
- [ ] 승률 시뮬레이터의 원본 모드 전체(18개)와 화면 입력/결과 보고서 기능을 대조하고 누락 기능 구현.

## 검증 기준

- [ ] 각 원본 라우트의 실제 화면 기능과 한국어판 동작 대조
- [ ] 검색·필터·정렬·입력·저장·가져오기·내보내기 동작 확인
- [ ] 시뮬레이터의 입력 조건, 엔진, Worker, 재현성, 통계 결과 확인
- [ ] 데이터 버전·생성 시점·누락 항목 표시
- [ ] 모바일/데스크톱 브라우저에서 주요 흐름 확인
- [ ] 빌드 및 자동 테스트 통과

## 주의

- 원본 저장소의 GitHub 메타데이터상 공개 라이선스가 설정되어 있지 않다. 원본 코드·문서·이미지의 대량 복제는 하지 않고, 기능을 분석해 독립 구현한다.
- 원본 README는 사이트가 게임 스크립트가 아닌 공략 사이트이며 일부 데이터/계산은 상위 디렉터리의 시뮬레이션 산출물에 의존한다고 설명한다. 따라서 원본 저장소만으로 게임 내부의 비공개 동작까지 확인할 수 있다고 가정하지 않는다.
- 이 감사표는 경로 기반 1차 비교다. 페이지 내부 기능의 동등성은 실제 실행과 테스트를 통해 별도로 판정한다.