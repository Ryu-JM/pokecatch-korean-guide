// Keep the optimizer candidate search small enough for a deterministic CI smoke test.
import assert from 'node:assert/strict';
import { optimizeTeam, buildCandidatePool, buildCandidateMember } from '../engine/utils/teamOptimizer.mjs';
import { simulate } from '../engine/utils/winRate.mjs';
import { available, defaultMember, modeLimit } from '../engine/utils/winModes.mjs';

const input = {
  mode: 'raid',
  target: available.raid[0].id,
  tier: 0,
  team: [248, 94, 3, 6, 9, 130].map(id => defaultMember(id, 100)),
  night: false,
  runs: 100,
  seed: 20261222
};
assert.equal(input.team.length, modeLimit(input.mode), 'optimizer party size');
const pool = buildCandidatePool(input, 2);
assert.ok(pool.length >= input.team.length, 'candidate pool includes current party');
const ownedOnly = buildCandidatePool({ ...input, candidateIds: [248] }, 24);
assert.deepEqual(new Set(ownedOnly), new Set([248]), 'Box restriction excludes every Pokémon not present in the owned Box');
const ownedProfile = buildCandidateMember(6, input.team[0], { 6: { level: 63, rank: 2, shiny: true, taste: 'atk', tastePct: 20 } });
assert.deepEqual({ id: ownedProfile.id, level: ownedProfile.level, rank: ownedProfile.rank, shiny: ownedProfile.shiny, taste: ownedProfile.taste }, { id: 6, level: 63, rank: 2, shiny: true, taste: 'atk' }, 'optimizer replacement uses the actual owned Pokémon profile');
const progress = [];
const result = optimizeTeam(input, p => progress.push(p), { candidateLimit: 2 });
assert.equal(result.team.length, input.team.length, 'optimized party size');
assert.deepEqual(result.team.slice(2).map(m => m.id), [3, 6, 9, 130], 'raid allies stay in place');
assert.equal(result.result.n, 100, 'final verification sample count');
assert.ok(result.evaluations > 0, 'candidate evaluations');
assert.ok(progress.length > 0, 'optimizer progress events');
assert.ok(progress.some(p => p.phase === 'verify'), 'final verification progress events');
assert.ok(result.rankedCandidates.length > 0, 'candidate ranking output');
const league = simulate({
  mode: 'league',
  target: available.league[0].id,
  tier: 1,
  team: [248, 94, 212, 47, 442, 130].map(id => defaultMember(id, 100)),
  night: false,
  runs: 100,
  seed: 20261222
});
assert.equal(league.n, 100, 'regional league simulation sample count');

const tower = simulate({
  mode: 'tower',
  target: 'normal',
  team: [248, 94, 212, 47, 442, 130].map(id => defaultMember(id, 100)),
  night: false,
  fromFloor: 1,
  runs: 100,
  seed: 20261222
});
assert.equal(tower.n, 100, 'battle tower simulation sample count');

const duel = simulate({
  mode: 'duel',
  target: available.duel[0].id,
  night: false,
  team: [248, 94, 212, 47, 442, 130].map(id => defaultMember(id, 100)),
  enemies: [6, 149, 248, 130, 373, 445].map(id => defaultMember(id, 100)),
  runs: 100,
  seed: 20261222
});
assert.equal(duel.n, 100, 'custom duel simulation sample count');
assert.ok(Number.isFinite(duel.rate), 'custom duel win rate');
process.stdout.write('team optimizer smoke test passed: candidate search, party constraints, progress, and final verification.\\n');
