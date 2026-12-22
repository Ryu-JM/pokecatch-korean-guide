import assert from 'node:assert/strict';
import { simulate } from './winRate.mjs';
import { available, defaultMember } from './winModes.mjs';

const team = [248, 94, 212, 47, 442, 130].map(id => defaultMember(id, 100));
const cases = [
  { mode: 'zone', target: available.zone[0].id, tier: 0 },
  { mode: 'elite', target: available.elite[0].id, tier: 1 },
  { mode: 'mega', target: available.mega[0].id, tier: 1 }
];

for (const encounter of cases) {
  const input = { ...encounter, team, night: false, runs: 100, seed: 20261222 };
  const progress = [];
  const first = simulate(input, p => progress.push(p.done));
  const second = simulate(input);
  assert.equal(first.n, 100, encounter.mode + ': trial count');
  assert.ok(first.rate >= 0 && first.rate <= 1, encounter.mode + ': win rate range');
  assert.equal(first.interval.length, 2, encounter.mode + ': confidence interval');
  assert.deepEqual(first.interval, second.interval, encounter.mode + ': deterministic replay');
  assert.equal(first.rate, second.rate, encounter.mode + ': deterministic win rate');
  assert.ok(progress.length > 0, encounter.mode + ': progress callback');
  assert.equal(progress.at(-1), 100, encounter.mode + ': final progress');
}
process.stdout.write('win-rate smoke tests passed: zone, elite, mega; deterministic seed and progress verified.\n');
