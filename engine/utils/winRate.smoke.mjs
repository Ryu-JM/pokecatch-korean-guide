import assert from 'node:assert/strict';
import { simulate } from './winRate.mjs';
import { available, defaultMember, modeLimit } from './winModes.mjs';

const ids = [248, 94, 212, 47, 442, 130, 409, 483, 486, 64601];
const party = mode => ids.slice(0, modeLimit(mode)).map(id => defaultMember(id, 100));
const cases = [
  { mode: 'zone', target: available.zone[0].id, tier: 0 },
  { mode: 'chroma', target: available.chroma[0].id, tier: 0 },
  { mode: 'league', target: available.league[0].id, tier: 1 },
  { mode: 'gym', target: available.gym[0].id, tier: 0 },
  { mode: 'chapter', target: available.chapter[0].id, tier: 0 },
  { mode: 'tower', target: 'normal', tier: 0, fromFloor: 1 },
  { mode: 'worldCatch', target: available.worldCatch[0].id, tier: 0 },
  { mode: 'event', target: available.event[0].id, tier: 0 },
  { mode: 'duel', target: available.duel[0].id, tier: 0, enemies: party('duel') },
  { mode: 'elite', target: available.elite[0].id, tier: 1 },
  { mode: 'mega', target: available.mega[0].id, tier: 1 },
  { mode: 'chapterRaid', target: available.chapterRaid[0].id, tier: 0 },
  { mode: 'roam', target: available.roam[0].id, tier: 0 },
  { mode: 'raid', target: available.raid[0].id, tier: 0 },
  { mode: 'candy', target: available.candy[0].id, tier: 0, fromFloor: 1 },
  { mode: 'bloc', target: available.bloc[0].id, tier: 0, flavor: 'all' },
  { mode: 'worldboss', target: available.worldboss[0].id, tier: 0, targetDmg: 100000, boost: 1.5 },
  { mode: 'underground', target: available.underground[0].id, tier: 0, fromFloor: 1 }
];

for (const encounter of cases) {
  const input = { ...encounter, team: party(encounter.mode), night: false, runs: 100, seed: 20261222 };
  const progress = [];
  const first = simulate(input, p => progress.push(p.done));
  const second = simulate(input);
  assert.equal(first.n, 100, encounter.mode + ': trial count');
  assert.ok(first.rate >= 0 && first.rate <= 1, encounter.mode + ': result rate range');
  assert.equal(first.interval.length, 2, encounter.mode + ': confidence interval');
  assert.deepEqual(first.interval, second.interval, encounter.mode + ': deterministic replay');
  assert.equal(first.rate, second.rate, encounter.mode + ': deterministic rate');
  assert.ok(progress.length > 0, encounter.mode + ': progress callback');
  assert.equal(progress.at(-1), 100, encounter.mode + ': final progress');
}
process.stdout.write('win-rate smoke tests passed: 18 modes; deterministic seed, mode party limits, and progress verified.\\n');
