// 잠그면 좋은 기술: 추천대로 잠그면 정말 나아지는지, 찾을 때와 다른 난수로 확인한다.
import assert from 'node:assert/strict';
import { findLocks } from '../engine/utils/moveLocks.mjs';
import { simulate } from '../engine/utils/winRate.mjs';
import { available, defaultMember } from '../engine/utils/winModes.mjs';
import rules from '../engine/data/win-rules.json' with { type: 'json' };
import moveNames from '../data/move-names-ko.json' with { type: 'json' };

const party = (ids, x = {}) => ids.map(id => ({ ...defaultMember(id), ...x }));
const apply = (team, members) => team.map((m, i) => members[i] ? { ...m, ban: [...(m.ban ?? []).filter(k => !members[i].unlock.includes(k)), ...members[i].lock.map(x => x.key)] } : m);

// 이로치 루기아: 상태 이상 기술을 잠그면 승률이 오르는 파티.
const lugia = { mode: 'chroma', target: 249, tier: 0, night: false, runs: 1000, seed: 5, team: party([644, 462, 71811, 567, 47901, 609], { rank: 5 }) };
const steps = [], found = findLocks(lugia, p => steps.push(p.share));
assert.equal(found.metric, 'rate');
assert.ok(found.members.some(m => m.lock.length), 'finds moves worth locking');
assert.ok(steps.length && steps.every((x, i) => x >= 0 && x <= 1 && (!i || x >= steps[i - 1])), 'progress only moves forward');
const rate = team => simulate({ ...lugia, team, runs: 10000, seed: 777777 }).rate;
assert.ok(rate(apply(lugia.team, found.members)) > rate(lugia.team) + .02, 'suggested locks raise the win rate on unseen battles');
assert.deepEqual(findLocks(lugia), found, 'same conditions give the same answer');
for (const m of found.members) assert.ok(rules.stats[m.id].learn.some(([, k]) => rules.moves[k]?.power > 0 && !m.lock.some(x => x.key === k)), 'an attack always stays open');

// 이미 잠근 기술 때문에 약해졌으면 풀라고 알려 준다.
const weak = { ...lugia, team: lugia.team.map((m, i) => i !== 1 ? m : { ...m, ban: rules.stats[m.id].learn.map(([, k]) => k).filter(k => rules.moves[k]?.power >= 60) }) };
assert.ok(findLocks(weak).members[1].unlock.length, 'suggests unlocking a strong move');

// 기술을 세어도 전투 결과는 그대로다.
const plain = simulate(lugia), { usage, ...counted } = simulate({ ...lugia, countMoves: true });
assert.deepEqual(counted, plain, 'counting moves does not change the battle');
assert.equal(usage.length, lugia.team.length);

// 기술이 상관없는 전투와 층 범위를 정한 전투, 함께하는 포켓몬이 있는 전투.
const six = [248, 94, 212, 47, 442, 130];
assert.equal(findLocks({ mode: 'worldboss', target: available.worldboss[0].id, team: party(six) }).metric, null);
const climb = findLocks({ mode: 'underground', target: available.underground[0].id, tier: 0, night: false, runs: 100, seed: 1, fromFloor: 1, toFloor: 10, team: party(six.slice(0, 3)) });
assert.notEqual(climb.metric, 'depth');
assert.equal(findLocks({ mode: 'raid', target: available.raid[0].id, tier: 0, night: false, runs: 100, seed: 1, team: party(six) }).members.length, 2, 'only my own Pokémon are listed in a shiny raid');

// 화면에 영어 이름이 나오지 않게 한다.
const shown = new Set(Object.values(rules.stats).flatMap(s => s.learn.map(([, k]) => k)).filter(k => rules.moves[k] && !rules.moves[k].blacklisted && (rules.moves[k].power > 0 || rules.moves[k].effect)));
assert.deepEqual([...shown].filter(k => !moveNames[k.replace(/^(judgment|techno-blast)-\w+$/, '$1')]), [], 'every move has a Korean name');
console.log('move lock smoke tests passed.');
