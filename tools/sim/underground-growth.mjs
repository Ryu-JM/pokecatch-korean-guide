import { writeFile } from 'node:fs/promises';
import { simulate } from '../../engine/utils/winRate.mjs';
import { defaultMember } from '../../engine/utils/winModes.mjs';
import legacy from '../../data/underground-full.json' with { type: 'json' };
import targets from '../../engine/data/win-targets.json' with { type: 'json' };

const runs = 1000;
const screeningRuns = 100;
const starts = targets.underground.starts;
const ranks = [0, 1, 2, 3, 4, 5];
const themes = [];
const score = result => ({ median: result.depth.median, mean: result.depth.mean, low: result.depth.low });
const better = (a, b) => a.median > b.median || (a.median === b.median && a.mean > b.mean);

for (const target of targets.underground.themes) {
  const old = legacy.themes.find(row => row.key === target.key);
  const sourceRows = [
    ['nonLegendTeams', old?.nonLegendTeams],
    ['pushNonLegendNoFarmMegaTeams', old?.pushNonLegendNoFarmMegaTeams],
    ['maxPushNonLegendNoFarmMegaTeams', old?.maxPushNonLegendNoFarmMegaTeams],
    ['pushNonLegendTeams', old?.pushNonLegendTeams],
    ['maxPushNonLegendTeams', old?.maxPushNonLegendTeams]
  ].flatMap(([source, rows]) => (rows ?? []).map(team => ({ team, source })));
  const candidates = new Map();
  for (const row of sourceRows) {
    if (!row.team?.ids || row.team.ids.length !== targets.underground.size) continue;
    const key = row.team.ids.join(',');
    const existing = candidates.get(key);
    if (existing) existing.sources.push(row.source);
    else candidates.set(key, { ids: row.team.ids.map(Number), sources: [row.source] });
  }
  if (!candidates.size) {
    themes.push({ key: target.key, status: 'no-candidate', stages: [] });
    continue;
  }

  const stages = [];
  for (const rank of ranks) {
    const screened = [];
    for (const candidate of candidates.values()) {
      const team = candidate.ids.map(id => ({ ...defaultMember(id, 100), rank }));
      const seed = 20261223 + target.key.split('').reduce((n, c) => n + c.charCodeAt(0), 0) * 100000
        + rank * 10000 + candidate.ids.reduce((n, id) => n + id, 0);
      const result = simulate({
        mode: 'underground', target: target.key, tier: 0, fromFloor: 1,
        team, night: false, runs: screeningRuns, seed
      });
      const measured = score(result);
      screened.push({ ids: candidate.ids, sources: candidate.sources, screening: measured });
    }
    screened.sort((a, b) => better(a.screening, b.screening) ? -1 : better(b.screening, a.screening) ? 1 : a.ids.join(',').localeCompare(b.ids.join(',')));
    const primary = screened[0];
    const overlapCount = candidate => candidate.ids.filter(id => primary.ids.includes(id)).length;
    const diverseAlternatives = screened.slice(1).filter(candidate =>
      overlapCount(candidate) <= 1 && candidate.screening.median >= primary.screening.median * 0.8
    );
    const secondary = diverseAlternatives[0] ?? screened[1];
    const selected = [primary, secondary].filter(Boolean);
    const parties = [];
    for (let partyIndex = 0; partyIndex < selected.length; partyIndex++) {
      const candidate = selected[partyIndex];
      const team = candidate.ids.map(id => ({ ...defaultMember(id, 100), rank }));
      const floors = [];
      for (const fromFloor of starts) {
        const seed = 20261223 + target.key.split('').reduce((n, c) => n + c.charCodeAt(0), 0) * 100000
          + rank * 10000 + (partyIndex + 1) * 1000 + fromFloor;
        const result = simulate({
          mode: 'underground', target: target.key, tier: 0, fromFloor,
          team, night: false, runs, seed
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
        slot: partyIndex + 1,
        teamIds: candidate.ids,
        candidateSources: candidate.sources,
        screening: candidate.screening,
        overlapWithPrimary: partyIndex === 0 ? 3 : overlapCount(candidate),
        selectionReason: partyIndex === 0 ? 'highest-median' : (diverseAlternatives.includes(candidate) ? 'diverse-alternative' : 'next-best-available'),
        floors
      });
    }
    stages.push({ rank, parties, candidatesScreened: candidates.size, screeningRuns });
  }
  themes.push({ key: target.key, status: 'complete', candidatesScreened: candidates.size, stages });
}

const output = {
  schema: 'pokecatch-underground-growth-v3',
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
    candidateSelection: 'per cave and rank, screen archived non-legendary general, push, and no-farm-mega candidates at floor 1; keep the highest-median party plus the best party sharing at most one member and retaining at least 80% of its median where available; re-simulate all listed starts at 1000 runs for each party',
    caveDataSource: 'archived v0.6.21 team candidates, all results re-simulated with current engine'
  },
  starts,
  ranks,
  themes
};
await writeFile('data/underground-growth-sim.json', JSON.stringify(output, null, 2) + '\n');
process.stdout.write(JSON.stringify({
  output: 'data/underground-growth-sim.json',
  version: output.gameVersion,
  build: output.build,
  caves: themes.length,
  scenarios: themes.reduce((n, theme) => n + theme.stages.length * starts.length, 0),
  candidateScreeningScenarios: themes.reduce((n, theme) => n + theme.stages.reduce((m, stage) => m + stage.screeningRuns * stage.candidatesScreened, 0), 0),
  selectedParties: themes.reduce((n, theme) => n + theme.stages.reduce((m, stage) => m + stage.parties.length, 0), 0),
  runsPerScenario: runs
}) + '\n');
