import assert from 'node:assert/strict';
import { simulate, simulateBatch } from './winRate.mjs';
import { statsOf, towerRoster, towerOrder, towerMinimum } from './winStats.mjs';
import rules from '../data/win-rules.json' with { type: 'json' };
import targets from '../data/win-targets.json' with { type: 'json' };
import refs from '../data/win-reference.json' with { type: 'json' };
import { available, defaultMember, modeLimit } from './winModes.mjs';
import { lootVersion } from './undergroundBoxLoot.mjs';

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
  { mode: 'worldElite', target: 493, tier: 3, worldTypes: ['fire', 'water', 'grass'] },
  { mode: 'worldElite', target: 493, tier: 6, worldTypes: ['normal', 'ghost', 'ground'] },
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
  if (['elite','zone','roam','mega','chroma','chapterRaid','league'].includes(encounter.mode)) {
    assert.ok(Number.isFinite(first.avgFainted), encounter.mode + ': average fainted count is reported');
  }
  if (['tower','candy','underground'].includes(encounter.mode) && first.scheduled?.lowest?.end) {
    assert.equal(typeof first.scheduled.lowest.end.stalled, 'boolean', encounter.mode + ': climb report retains stall/limit diagnosis');
  }
  assert.deepEqual(first.interval, second.interval, encounter.mode + ': deterministic replay');
  assert.equal(first.rate, second.rate, encounter.mode + ': deterministic rate');
  assert.ok(progress.length > 0, encounter.mode + ': progress callback');
  assert.equal(progress.at(-1), 100, encounter.mode + ': final progress');
}
process.stdout.write('win-rate smoke tests passed: 19 modes; deterministic seed, mode party limits, and progress verified.\\n');

{
  const progress = [];
  const sample = { mode: 'underground', target: available.underground[0].id, fromFloor: 150, night: false, tier: 0, team: party('underground'), runs: 10, seed: 20261222 };
  const result = simulateBatch(sample, value => progress.push(value));
  assert.equal(result.n, 10, 'Box Worker batch sample count');
  assert.deepEqual(progress, [5], 'Box Worker should emit partial progress while processing a batch');
  const elite = simulateBatch({
    mode: 'elite', target: available.elite[0].id, tier: 1,
    team: party('elite'), runs: 10, seed: 20261240, night: false
  });
  assert.equal(elite.party.damage.length, 6, 'Box elite batches should retain per-member damage');
  assert.ok(Number.isFinite(elite.party.min) && Number.isFinite(elite.party.max) && elite.party.max >= elite.party.min,
    'Box elite batches should retain min/max party damage ranges');
}


// Compare all captured reference samples against the current engine build.
assert.equal(refs.version, rules.version, 'reference/rules version');
assert.equal(refs.build, rules.build, 'reference/rules build');
for (const sample of refs.samples) {
  const result = simulate({ ...sample, runs: 1000 });
  assert.equal(result.n, 1000, sample.mode + ': reference sample count');
  assert.ok(Math.abs(result.rate - sample.wins / sample.runs) <= 0.12,
    sample.mode + ' ' + sample.target + ': current engine should remain within 12 percentage points of captured reference rate');
}



// 아르세우스 엘리트: 게임 v0.6.42 번들로 직접 싸워 본 승률(300번 이상)과 견준다.
{
  const team = [248, 445, 130, 376, 149, 483].map(id => ({ ...defaultMember(id), rank: 5 }));
  const fight = (tier, worldTypes = ['fire', 'water', 'grass']) => simulate({ mode: 'worldElite', target: 493, tier, worldTypes, team, night: false, runs: 1000, seed: 7 });
  for (const [tier, rate] of [[1, .978], [3, .113], [6, .003]]) {
    assert.ok(Math.abs(fight(tier).rate - rate) <= .05, 'Arceus Elite ' + tier + ' follows the real game');
  }
  // 노말 타입일 때는 플레이트가 없는 심판의뭉치를 쓴다.
  const mixed = simulate({ mode: 'worldElite', target: 493, tier: 6, worldTypes: ['ghost', 'normal', 'ground'], team: [549, 382, 475, 45, 71301, 675].map(id => ({ ...defaultMember(id), rank: 5 })), night: false, runs: 1000, seed: 7 });
  assert.ok(Math.abs(mixed.rate - .74) <= .05, 'Arceus Elite with the Normal form follows the real game: ' + mixed.rate);
  assert.equal(fight(5).catchRate || 0, 0, 'Arceus Elite itself gives no capture');
  assert.equal(fight(6).catchRate, .01, 'shiny Arceus is caught at 1% per win');
  for (const types of [['fire', 'water'], ['fire', 'fire', 'water'], ['fire', 'water', 'x']]) assert.throws(() => fight(1, types), /Invalid encounter/);
  assert.throws(() => simulate({ mode: 'worldElite', target: 493, tier: 1, worldTypes: ['fire', 'water', 'grass'], team: [defaultMember(493)], night: false, runs: 100, seed: 7 }), /Invalid party/);
}

// Tower parity: normal-band members are ranked by strength, while over-level
// reserves are admitted afterward in ascending level/strength order.
{
  const roster = [248, 94, 212, 47, 442, 130, 445, 149].map((id, i) => defaultMember(id, [50, 52, 54, 56, 58, 60, 90, 70][i]));
  const floor = 1;
  const model = towerRoster(roster, floor);
  const order = [...towerOrder(model, floor)];
  const min = towerMinimum(floor);
  const max = targets.tower.cap < min + targets.tower.margin + targets.tower.above
    ? targets.tower.cap : min + targets.tower.margin + targets.tower.above;
  const normal = model.eligible.filter(row => row.level >= min && row.level <= max);
  const reserves = model.reserves.filter(row => row.level > max);
  assert.deepEqual(order.slice(0, normal.length).map(row => row.index), normal.map(row => row.index),
    'Tower normal-band members retain strength ordering');
  assert.deepEqual(order.slice(normal.length).map(row => row.index), reserves.map(row => row.index),
    'Tower over-level reserves are ordered separately');
  assert.deepEqual(reserves.map(row => row.level), reserves.map(row => row.level).slice().sort((a, b) => a - b),
    'Tower reserves enter from lower to higher levels');
  assert.equal(targets.tower.above, 10, 'Tower over-level band must match source rules');
}

// Independent stat-formula cross-checks against the captured game rules.
assert.equal(rules.version, targets.version, 'rules/targets version');
assert.equal(rules.build, targets.build, 'rules/targets build');
assert.equal(lootVersion, targets.build, 'underground loot table must be checked against the current game build');
for (const member of [defaultMember(248, 100), { ...defaultMember(94, 87), rank: 3, shiny: true, shinyBonus: 10, taste: 'atk', tastePct: 17, penalty: 'spa', penaltyPct: 12 }]) {
  const actual = statsOf(member);
  const expected = {};
  const mult = (1 + (member.shiny ? (member.shinyBonus ?? 0) / 100 : 0)) * rules.rank ** member.rank;
  for (const [key, base] of Object.entries(rules.stats[member.id].base)) {
    const raw = Math.floor(2 * base * member.level / 100) + (key === 'hp' ? member.level + 10 : 5);
    const nature = key === member.taste ? 1 + (member.tastePct ?? 20) / 100 : member.taste && key === (member.penalty ?? 'spa') ? 1 - (member.penaltyPct ?? 20) / 100 : 1;
    expected[key] = Math.floor(raw * mult * nature);
  }
  assert.deepEqual(actual, expected, 'independent stat formula: ' + member.id);
}
