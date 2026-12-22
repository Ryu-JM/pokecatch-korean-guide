import { writeFile } from 'node:fs/promises';
import { simulate } from '../../engine/utils/winRate.mjs';
import { defaultMember } from '../../engine/utils/winModes.mjs';
import legacy from '../../data/underground-full.json' with { type: 'json' };
import targets from '../../engine/data/win-targets.json' with { type: 'json' };

// Controlled growth experiment: same three-Pokemon party, level 100, no shiny,
// no taste bonus, with only the party's gem rank changing from R0 through R5.
const runs = 1000;
const starts = targets.underground.starts;
const ranks = [0, 1, 2, 3, 4, 5];
const themes = [];

for (const target of targets.underground.themes) {
  const old = legacy.themes.find(row => row.key === target.key);
  const candidate = old?.maxPushNonLegendTeams?.[0] ?? old?.pushNonLegendTeams?.[0];
  if (!candidate?.ids || candidate.ids.length !== targets.underground.size) {
    themes.push({ key: target.key, status: 'no-candidate', stages: [] });
    continue;
  }

  const stages = [];
  for (const rank of ranks) {
    const team = candidate.ids.map(id => ({ ...defaultMember(Number(id), 100), rank }));
    const floors = [];
    for (const fromFloor of starts) {
      const seed = 20261223 + target.key.split('').reduce((n, c) => n + c.charCodeAt(0), 0) * 100000
        + rank * 1000 + fromFloor;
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
    stages.push({ rank, teamIds: candidate.ids, floors });
  }
  themes.push({ key: target.key, status: 'complete', partySource: 'legacy-best-push-candidate', stages });
}

const output = {
  schema: 'pokecatch-underground-growth-v1',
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
    candidateSelection: 'top non-legendary R5 push party from archived v0.6.21 data, re-simulated with current combat engine'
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
  scenarios: themes.reduce((n, theme) => n + theme.stages.reduce((m, stage) => m + stage.floors.length, 0), 0),
  runsPerScenario: runs
}) + '\n');
