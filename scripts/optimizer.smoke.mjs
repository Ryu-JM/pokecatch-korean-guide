// Keep the optimizer candidate search small enough for a deterministic CI smoke test.
import assert from 'node:assert/strict';
import { optimizeTeam, buildCandidatePool } from '../engine/utils/teamOptimizer.mjs';
import { simulate } from '../engine/utils/winRate.mjs';
import { partyIssue } from '../engine/utils/boxTeam/party.mjs';
import dex from '../data-v2/pokedex.json' with { type: 'json' };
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
assert.deepEqual(new Set(ownedOnly.map(m => m.id)), new Set([248]), 'Box restriction excludes every Pokémon not present in the owned Box');
// 이로치와 일반: 따로 후보가 되고, 함께 나갈 수 없는 전투에서는 강한 쪽만 쓴다.
const owned = Object.fromEntries([6, 9, 3, 130, 149].map(id => [id, [{ level: 63, rank: 2, shiny: false, taste: 'atk' }]]));
owned[6].push({ level: 63, rank: 2, shiny: true, shinyBonus: 20, taste: 'atk' });
const ownedInput = { ...input, target: 145, candidateProfiles: owned, candidateIds: Object.keys(owned).map(Number) };
const both = optimizeTeam({ ...ownedInput, mode: 'zone', team: [248, 94, 212, 47, 442, 130].map(id => defaultMember(id)) }).team;
assert.deepEqual(both.filter(m => m.id === 6).map(m => m.shiny).sort(), [false, true], 'ordinary bosses take the shiny and the normal of one species');
assert.deepEqual([both[0].level, both[0].rank, both[0].taste], [63, 2, 'atk'], 'optimizer uses the actual owned Pokémon profile');
owned[25] = [{ level: 63, rank: 0, shiny: false, taste: '' }];
const single = optimizeTeam({ ...ownedInput, mode: 'elite', tier: 1, candidateIds: [...ownedInput.candidateIds, 25], team: [248, 94, 212, 47, 442, 130].map(id => defaultMember(id)) }).team;
assert.deepEqual(single.filter(m => m.id === 6).map(m => m.shiny), [true], 'elite bosses take only the stronger one');
// 큰 Box: 종족값이 높은 랭크 0 포켓몬이 아무리 많아도, 잘 키운 상성 포켓몬이 후보에서 빠지면 안 된다.
const raised = [226, 365, 272], big = Object.fromEntries(dex.list.map(p => [p.id, [{ level: 100, rank: 0, shiny: false, taste: '' }]]));
for (const id of raised) big[id] = [{ level: 100, rank: 5, shiny: true, shinyBonus: 20, taste: 'spa', penalty: 'atk', up: { spa: 25 }, h: 'atk' }];
big[80] = [{ level: 100, rank: 4, shiny: true, shinyBonus: 20, taste: 'spa', penalty: 'atk' }];
const groudon = { mode: 'mega', target: 73831, tier: 0, night: false, runs: 1000, seed: 7, team: [248, 94, 212, 47, 442, 130].map(id => defaultMember(id)), candidateProfiles: big, candidateIds: Object.keys(big).map(Number) };
const pooled = new Set(buildCandidatePool(groudon, 120).map(m => m.id));
assert.ok(raised.every(id => pooled.has(id)), 'raised counters stay in the candidate pool of a large Box');
const best = optimizeTeam(groudon, () => {}, { restarts: 1 });
assert.ok(best.result.rate > .9, 'raised counters beat Primal Groudon: ' + best.result.rate);
assert.equal(partyIssue('mega', best.team), null, 'the suggested party follows the legendary and Mega limits');
const damage = shiny => simulate({ mode: 'zone', target: 145, tier: 0, night: false, runs: 100, seed: 1, team: [{ ...defaultMember(6), ...shiny }] }).avgDamage;
assert.ok(damage({ shiny: true, shinyBonus: 20 }) > damage({}), 'shiny bonus raises battle damage');
// 이로치 아르세우스: 세 타입을 모두 보고 파티를 찾고, 전설은 한 마리만 넣는다.
const worldElite = { mode: 'worldElite', target: 493, tier: 6, worldTypes: ['ghost', 'normal', 'ground'], night: false, runs: 100, seed: 7, team: [248, 94, 212, 47, 442, 130].map(id => defaultMember(id)), candidateProfiles: big, candidateIds: Object.keys(big).map(Number) };
assert.equal(partyIssue('worldElite', optimizeTeam(worldElite, () => {}, { candidateLimit: 24, restarts: 1 }).team), null, 'shiny Arceus party follows the Elite limits');
// 아르세우스는 아르세우스와 싸울 수 없다. Box에 있거나 Box가 없어도 오류 없이 빼고 찾는다.
for (const mode of ['worldboss', 'worldCatch']) for (const candidateIds of [[248, 94, 212, 47, 442, 130, 150, 493, 49301], undefined]) {
  const world = optimizeTeam({ mode, target: available[mode][0].id, tier: 0, night: false, runs: 100, seed: 7, targetDmg: 100000, boost: 1, candidateIds, team: [248, 94, 212, 47, 442, 130].map(id => defaultMember(id)) }, () => {}, { restarts: 1 });
  assert.equal(world.team.length, 6, mode + ': full party');
  assert.equal(partyIssue(mode, world.team), null, mode + ': Arceus stays out of the party');
}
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
