import { writeFile } from 'node:fs/promises';
import { simulate } from '../../engine/utils/winRate.mjs';
import { defaultMember } from '../../engine/utils/winModes.mjs';
import legacy from '../../data/underground-full.json' with { type: 'json' };
import targets from '../../engine/data/win-targets.json' with { type: 'json' };

const runs = 1000;
const screeningRuns = 100;
const starts = targets.underground.starts;
const ranks = [0, 1, 2, 3, 4, 5];
const candidateKeys = [
  'nonLegendTeams',
  'pushNonLegendNoFarmMegaTeams',
  'maxPushNonLegendNoFarmMegaTeams',
  'pushNonLegendTeams',
  'maxPushNonLegendTeams',
  'pushNoLegOrFarmMegaTeams',
  'maxPushNoLegOrFarmMegaTeams',
  'pushNoFarmRegMegaTeams',
  'maxPushNoFarmRegMegaTeams',
  'pushNoLegMegaTeams',
  'maxPushNoLegMegaTeams'
];
const themes = [];
const score = result => ({
  median: Number(result.depth.median),
  mean: Number(result.depth.mean),
  low: Number(result.depth.low)
});
const better = (a, b) =>
  a.median > b.median ||
  (a.median === b.median && a.mean > b.mean) ||
  (a.median === b.median && a.mean === b.mean && a.low > b.low);
const overlapCount = (a, b) => a.filter(id => b.includes(id)).length;
const hash = value => [...String(value)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

for (const target of targets.underground.themes) {
  const old = legacy.themes.find(row => row.key === target.key);
  if (!old) continue; // 추천 파티를 아직 계산하지 않은 동굴
  const candidateMap = new Map();
  for (const source of candidateKeys) {
    for (const team of old?.[source] ?? []) {
      if (!Array.isArray(team.ids) || team.ids.length !== targets.underground.size) continue;
      if (Number(team.legendCount ?? 0) !== 0 || (team.isLegends ?? []).some(Boolean)) continue;
      const ids = team.ids.map(Number);
      const key = ids.join(',');
      if (!candidateMap.has(key)) candidateMap.set(key, { ids, sources: [] });
      candidateMap.get(key).sources.push(source);
    }
  }
  const candidates = [...candidateMap.values()];
  if (candidates.length < 2) {
    themes.push({ key: target.key, status: 'insufficient-disjoint-candidates', candidatesScreened: candidates.length, stages: [] });
    continue;
  }

  const stages = [];
  for (const rank of ranks) {
    const screened = [];
    for (const candidate of candidates) {
      const team = candidate.ids.map(id => ({ ...defaultMember(id, 100), rank }));
      const seed = (20261223 + hash(target.key) * 100000 + rank * 10000 + hash(candidate.ids.join(','))) % 2147483647;
      const result = simulate({
        mode: 'underground',
        target: target.key,
        tier: 0,
        fromFloor: 1,
        team,
        night: false,
        runs: screeningRuns,
        seed
      });
      screened.push({
        ...candidate,
        screening: score(result)
      });
    }

    screened.sort((a, b) => better(a.screening, b.screening) ? -1 : better(b.screening, a.screening) ? 1 : 0);
    const primary = screened[0];
    const disjoint = screened.filter(candidate => overlapCount(candidate.ids, primary.ids) === 0);
    if (!disjoint.length) {
      throw new Error(target.key + ' R' + rank + ': no zero-overlap alternate party among ' + screened.length + ' candidates');
    }
    const atLeast80 = disjoint.filter(candidate => candidate.screening.median >= primary.screening.median * 0.8);
    const alternate = (atLeast80.length ? atLeast80 : disjoint)
      .sort((a, b) => better(a.screening, b.screening) ? -1 : better(b.screening, a.screening) ? 1 : 0)[0];

    const selected = [primary, alternate];
    const parties = [];
    for (let index = 0; index < selected.length; index++) {
      const candidate = selected[index];
      const team = candidate.ids.map(id => ({ ...defaultMember(id, 100), rank }));
      const floors = [];
      for (const fromFloor of starts) {
        const seed = (20261223 + hash(target.key) * 100000 + rank * 1000 + fromFloor * 17 + index * 7919) % 2147483647;
        const result = simulate({
          mode: 'underground',
          target: target.key,
          tier: 0,
          fromFloor,
          team,
          night: false,
          runs,
          seed
        });
        floors.push({
          fromFloor,
          meanFloor: Number(result.depth.mean.toFixed(1)),
          medianFloor: Number(result.depth.median.toFixed(1)),
          lowFloor: result.depth.low,
          highFloor: result.depth.high,
          bestFloor: result.depth.best,
          stdDev: Number(result.depth.stdDev.toFixed(1)),
          samples: result.n
        });
      }
      parties.push({
        slot: index + 1,
        teamIds: candidate.ids,
        candidateSources: [...new Set(candidate.sources)],
        screeningRuns,
        screening: candidate.screening,
        overlapWithPrimary: index === 0 ? 0 : overlapCount(candidate.ids, primary.ids),
        retentionPct: index === 0 ? 100 : Number((candidate.screening.median / primary.screening.median * 100).toFixed(1)),
        selectionReason: index === 0
          ? 'highest-median-primary'
          : atLeast80.length
            ? 'zero-overlap-alternative-at-least-80-percent'
            : 'best-zero-overlap-alternative-below-80-percent',
        floors
      });
    }
    if (parties[1].overlapWithPrimary !== 0) {
      throw new Error(target.key + ' R' + rank + ': daily parties overlap');
    }
    stages.push({
      rank,
      candidatesScreened: screened.length,
      parties
    });
  }
  themes.push({ key: target.key, status: 'complete', candidatesScreened: candidates.length, stages });
}

const failed = themes.filter(theme => theme.status !== 'complete');
if (failed.length) throw new Error('Incomplete caves: ' + failed.map(x => x.key).join(', '));

const output = {
  schema: 'pokecatch-underground-conquest-v4',
  generatedAt: new Date().toISOString(),
  gameVersion: targets.version,
  build: targets.build,
  assumptions: {
    partySize: targets.underground.size,
    partyLevel: 100,
    partyRank: 'uniform R0-R5',
    shiny: false,
    taste: 'none',
    night: false,
    runsPerScenario: runs,
    candidateScreeningRuns: screeningRuns,
    candidateSelection: 'per cave and rank, screen archived non-legendary candidates; choose the highest-median primary and the highest-median zero-overlap alternate, preferring an alternate retaining at least 80% of the primary median where available',
    dailyDispatchRule: 'the two parties have zero Pokémon ID overlap and can be dispatched on the same day without reusing a Pokémon',
    caveDataSource: `recommended v${legacy.gameVersion} non-legendary candidate pools, all results re-simulated with current engine`
  },
  starts,
  ranks,
  themes
};
await writeFile('data/underground-conquest-parties.json', JSON.stringify(output, null, 2) + '\n');
process.stdout.write(JSON.stringify({
  output: 'data/underground-conquest-parties.json',
  schema: output.schema,
  version: output.gameVersion,
  build: output.build,
  caves: themes.length,
  candidatesScreened: themes.reduce((n, theme) => n + theme.candidatesScreened, 0),
  partyScenarios: themes.reduce((n, theme) => n + theme.stages.reduce((m, stage) => m + stage.parties.length * starts.length, 0), 0),
  runsPerScenario: runs,
  allDailyPartiesDisjoint: themes.every(theme => theme.stages.every(stage => stage.parties[1].overlapWithPrimary === 0))
}) + '\n');
