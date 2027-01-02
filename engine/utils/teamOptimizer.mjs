// 내 Box에서 승률이 가장 높은 파티를 찾는다.
// 1) 지금 능력치와 상대 타입으로 후보를 추리고 2) 한 마리씩 싸워 보고 3) 여러 파티에서 출발해 한 자리씩 바꿔 가며 4) 상위 파티를 다시 싸워 본다.
import { simulate } from './winRate.mjs';
import { RAID_OWN } from './raidAllies.mjs';
import { available, battlePlan, climbing, defaultMember, modeLimit } from './winModes.mjs';
import { counterValue } from './counterTeam.mjs';
import { pairKey, partyIssue } from './boxTeam/party.mjs';
import { statsOf, usualPower } from './winStats.mjs';
import dex from '../../data-v2/pokedex.json' with { type: 'json' };
import index from '../data/pokemon-index.json' with { type: 'json' };
import rules from '../data/win-rules.json' with { type: 'json' };

const SEARCH_SEED = 20261222, CHECK_SEED = 715225741;
const total = m => Object.values(statsOf(m)).reduce((a, b) => a + b, 0);
const factor = (type, types) => types.reduce((f, t) => f * (rules.chart[type]?.[t] ?? 1), 1);
const encounterOf = input => input.mode === 'elite' ? (input.encounter || 'elite') : input.mode;

// 상대가 정해져 있으면 그 목록을, 층마다 바뀌면 빈 목록을 돌려준다.
function foesOf(input) {
  if (climbing.includes(input.mode)) return [];
  if (input.mode === 'bloc' || input.mode === 'worldboss') return [{ id: Number(input.target), level: 100 }];
  const team = [defaultMember(Number(Object.keys(rules.stats)[0]))];
  return battlePlan({ ...input, team }).groups.flatMap(g => g.team.flatMap(f => f.forms?.map(id => ({ ...f, id })) ?? f)).filter(f => rules.stats[f.id]);
}

// 상대를 모를 때의 세기: 실제 능력치로 가장 세게 때리는 기술과 버티는 힘.
function strength(m, types) {
  const s = statsOf(m), me = rules.stats[m.id];
  let best = 0;
  for (const [level, key] of me.learn) {
    const k = rules.moves[key];
    if (level > m.level || !k || k.blacklisted || !k.power || m.ban?.includes(key)) continue;
    best = Math.max(best, usualPower(k) * k.accuracy * (me.types.includes(k.type) ? 1.5 : 1) * factor(k.type, types) * (k.cat === 'spec' ? s.spa : s.atk));
  }
  return best * (s.hp + s.def + s.spd);
}

// Box의 실제 레벨·랭크·이로치·맛 취향을 쓴다. Box가 없으면 모든 포켓몬을 Lv.100으로 본다.
function ownedMembers(input) {
  const allowed = Array.isArray(input.candidateIds) ? new Set(input.candidateIds.map(Number)) : null;
  const encounter = encounterOf(input), best = new Map();
  const ids = allowed ? [...allowed] : dex.list.map(p => Number(p.id));
  for (const id of ids) {
    if (!index[id] || !rules.stats[id]) continue;
    const list = [input.candidateProfiles?.[id] ?? []].flat();
    for (const p of list.length ? list : [{}]) {
      const m = { ...defaultMember(id, Number(p.level) || 100), ...p, id };
      // 혼자서도 나갈 수 없는 포켓몬(월드보스의 아르세우스)은 후보에 넣지 않는다.
      if (partyIssue(input.mode, [m], encounter)) continue;
      const sum = total(m);
      // 함께 나갈 수 없는 같은 종은 능력치가 가장 높은 쪽만 남긴다.
      const key = pairKey(encounter, m);
      if (!(best.get(key)?.sum >= sum)) best.set(key, { m, sum });
    }
  }
  return [...best.values()].map(x => x.m);
}

export function buildCandidatePool(input, limit) {
  const members = ownedMembers(input), foes = foesOf(input), scores = new Map(members.map(m => [m, 0]));
  const types = input.mode === 'candy' ? [input.target] : [];
  for (const foe of foes.length ? foes : [null]) {
    const row = members.map(m => foe ? counterValue(m, foe.id, foe.level || 100) : strength(m, types));
    const top = Math.max(...row) || 1;
    members.forEach((m, i) => scores.set(m, scores.get(m) + row[i] / top));
  }
  const byScore = members.slice().sort((a, b) => scores.get(b) - scores.get(a));
  const byStats = members.slice().sort((a, b) => total(b) - total(a));
  const mine = new Set((input.team || []).map(m => Number(m.id)));
  const picked = new Set([...byScore.slice(0, Math.ceil(limit * .75)), ...byStats.slice(0, Math.floor(limit * .25)), ...members.filter(m => mine.has(m.id))]);
  return byScore.filter(m => picked.has(m));
}

// 승률이 먼저고, 피해량은 승률이 비슷하거나 0%일 때 방향을 잡는 데에만 쓴다. scale은 처음 잰 피해량이다.
function objective(result, mode, scale) {
  if (mode === 'worldboss') return result.avgDamage || 0;
  if (climbing.includes(mode)) return (result.depth?.mean ?? result.avgStage ?? 0) * 1_000_000 + (result.avgDamage || 0);
  if (mode === 'bloc') return (result.bloc?.avgStage ?? result.avgStage ?? 0) * 1_000_000 + (result.avgDamage || 0);
  const damage = result.avgDamage || 0, rate = result.rate || 0;
  return rate * 1_000_000 + (1 - rate) * 50_000 * damage / (damage + scale) - (result.avgTurns || 0);
}

export function optimizeTeam(input, onProgress = () => {}, options = {}) {
  if (!Array.isArray(input.team) || input.team.length !== modeLimit(input.mode)) {
    throw new RangeError('Party size does not match this mode');
  }
  const { mode } = input, encounter = encounterOf(input);
  // 이로치 레이드는 내 포켓몬 2마리만 고르고, 함께하는 포켓몬은 그대로 둔다.
  const allies = mode === 'raid' ? input.team.slice(RAID_OWN).map(m => ({ ...m, ally: true })) : [];
  const size = input.team.length - allies.length;
  // 층을 오르는 전투는 한 번 재는 데 오래 걸려서 후보와 바꿔 보는 횟수를 줄인다.
  const slow = climbing.includes(mode);
  const first = buildCandidatePool(input, options.candidateLimit ?? (slow ? 24 : 120));
  if (!first.length) throw new Error('Box에서 전투 데이터가 있는 후보 포켓몬을 찾지 못했습니다. Box를 다시 가져오거나 전투 데이터가 있는 포켓몬을 파티에 넣어 주세요.');
  const legal = team => !partyIssue(mode, team, encounter);
  const fill = (team, list) => { for (const m of list) { if (team.length === size) break; if (!team.includes(m) && legal([...team, m])) team = [...team, m]; } return team; };

  let evaluations = 0, share = 0, scale = 0;
  const report = (phase, value) => { share = Math.max(share, value); onProgress({ phase, share, done: evaluations }); };
  const known = new Map(), order = new Map(first.map((m, i) => [m, i]));
  const run = team => {
    const key = team.map(m => order.get(m)).join();
    if (!known.has(key)) {
      evaluations++;
      const result = simulate({ ...input, seed: SEARCH_SEED, runs: 100, team: [...team, ...allies] });
      scale ||= result.avgDamage || 1;
      known.set(key, { team, rate: result.rate, avgDamage: result.avgDamage, score: objective(result, mode, scale) });
    }
    return known.get(key);
  };

  // 한 마리씩 싸워 보고 후보를 더 추린다. 날씨나 특성처럼 능력치에 안 보이는 차이가 여기서 드러난다.
  let pool = first;
  if (!slow) {
    const solo = first.map((m, i) => { report('solo', .1 * i / first.length); return { m, score: run([m]).score }; }).sort((a, b) => b.score - a.score).map(x => x.m);
    const mine = new Set(input.team.map(m => Number(m.id)));
    pool = [...new Set([...solo.slice(0, 24), ...first.slice(0, 12), ...solo.filter(m => mine.has(m.id))])];
  }
  const everyone = [...new Set([...pool, ...first, ...ownedMembers(input)])];
  everyone.forEach(m => { if (!order.has(m)) order.set(m, order.size); });
  const starts = [], start = team => { team = fill(team, everyone); if (team.length === size) starts.push(run(team)); };
  start([]);
  start(fill([], first));
  if (!starts.length) {
    throw new Error('내 Box에서 해당 보스 모드의 편성 규칙을 만족하는 파티를 만들 수 없습니다. 보유 포켓몬 수와 전설·메가·폼 제한을 확인해 주세요.');
  }
  // 지금 화면의 파티가 모두 내 Box에 있으면 그 파티보다 약한 답이 나오지 않게 한다.
  const current = input.team.slice(0, size).map(m => everyone.find(x => x.id === Number(m.id) && x.shiny === !!m.shiny));
  if (current.every(Boolean) && new Set(current).size === size && legal(current)) starts.push(run(current));
  if (!slow) {
    // 한 마리씩 늘려 가며 만든 파티.
    let team = [];
    while (team.length < size) {
      let best = null;
      for (const m of pool) {
        const next = [...team, m];
        if (team.includes(m) || !legal(next)) continue;
        const r = run(next);
        if (!best || r.score > best.score) best = r;
      }
      if (!best) break;
      team = best.team;
      report('build', .1 + .15 * team.length / size);
    }
    start(team);
    // 전설과 메가는 한 마리만 나갈 수 있는 전투가 있어, 센 전설·메가마다 한 번씩 넣고 출발해 본다.
    for (const m of pool.filter(m => index[m.id].legendary || index[m.id].mythical || String(m.id).length === 5).slice(0, 6)) start([m]);
  }
  starts.sort((a, b) => b.score - a.score);

  // 규칙 때문에 못 넣는 포켓몬이면, 부딪치는 한 마리도 다음 후보로 함께 바꿔 본다. 이미 있는 포켓몬이면 자리를 맞바꾼다.
  const swap = (team, slot, m) => {
    const at = team.indexOf(m);
    if (at >= 0) return at > slot ? team.map((x, i) => i === slot ? m : i === at ? team[slot] : x) : null;
    const next = team.map((x, i) => i === slot ? m : x);
    if (legal(next)) return next;
    for (let i = 0; i < size; i++) {
      if (i === slot || !legal(next.filter((_, j) => j !== i))) continue;
      const other = pool.find(x => !next.includes(x) && x !== team[i] && legal(next.map((y, j) => j === i ? x : y)));
      if (other) return next.map((x, j) => j === i ? other : x);
    }
    return null;
  };
  const heavy = slow || size >= 10;
  const roots = [...new Set(starts)].slice(0, heavy ? 1 : 3), passes = slow ? 1 : heavy ? 2 : 4;
  const improveEnd = heavy ? .75 : .4;
  // 다시 싸워 봐도 거의 늘(99.5% 이상) 이기는 파티를 찾았으면 더 찾지 않는다.
  const check = team => simulate({ ...input, seed: CHECK_SEED, runs: 1000, team: [...team, ...allies] });
  const sure = new Map(), solved = r => {
    if (heavy || mode === 'worldboss' || r.rate < .99) return false;
    if (!sure.has(r)) sure.set(r, check(r.team).rate >= .995);
    return sure.get(r);
  };
  let winner = starts.find(solved);
  roots.forEach((root, n) => {
    if (winner) return;
    let best = root;
    for (let pass = 0; pass < passes; pass++) {
      const before = best;
      for (let slot = 0; slot < size; slot++) {
        for (const m of pool) {
          const next = swap(best.team, slot, m);
          if (!next) continue;
          const r = run(next);
          if (r.score > best.score) best = r;
        }
        report('improve', .25 + (improveEnd - .25) * (n + (pass + (slot + 1) / size) / passes) / roots.length);
      }
      if (best === before) break;
    }
    starts.push(best);
    if (solved(best)) winner = best;
  });

  // 한 자리씩만 바꾸면 함께 있어야 강한 조합을 놓친다. 후보를 넓혀 임의의 파티에서 여러 번 다시 출발하고, 한두 자리씩 바꿔 본다.
  if (!winner && !heavy && first.length > size) {
    let seed = SEARCH_SEED;
    const random = () => (seed = seed * 48271 % 2147483647) / 2147483647;
    const wide = first.slice(0, 90), pick = power => wide[Math.floor(random() ** power * wide.length)];
    const restarts = options.restarts ?? 6;
    for (let n = 0; n < restarts && !winner; n++) {
      // 짝수 번째는 지금까지 가장 좋은 파티의 절반을 남기고 출발한다.
      const base = n % 2 ? starts.reduce((a, b) => b.score > a.score ? b : a).team.filter(() => random() < .5) : [];
      let team = base;
      for (let i = 0; i < 400 && team.length < size; i++) { const m = pick(1.7); if (!team.includes(m) && legal([...team, m])) team = [...team, m]; }
      team = fill(team, everyone);
      if (team.length < size) continue;
      let best = run(team);
      for (let miss = 0, tries = 0; miss < 300 && tries < 3000; tries++, miss++) {
        let next = [...best.team];
        if (random() < .15) {
          const i = Math.floor(random() * size), j = Math.floor(random() * size);
          [next[i], next[j]] = [next[j], next[i]];
        } else {
          for (let k = random() < .25 ? 2 : 1; k > 0; k--) next[Math.floor(random() * size)] = pick(1.4);
        }
        if (new Set(next).size !== size || !legal(next)) continue;
        const r = run(next);
        if (r.score > best.score) { best = r; miss = -1; }
        if (tries % 20 === 0) report('improve', improveEnd + (.75 - improveEnd) * (n + Math.min(1, miss / 300)) / restarts);
      }
      starts.push(best);
      if (solved(best)) winner = best;
    }
  }

  // 100번 싸운 결과는 운이 섞이므로, 상위 파티를 다른 난수로 더 많이 싸워 보고 고른다.
  if (!winner) {
    // 순서만 다른 같은 파티가 자리를 다 차지하지 않도록 조합마다 둘까지만 본다.
    const seen = new Map(), finals = [];
    for (const r of [...known.values()].filter(r => r.team.length === size).sort((a, b) => b.score - a.score)) {
      const key = r.team.map(m => order.get(m)).sort((a, b) => a - b).join(), count = seen.get(key) ?? 0;
      if (count < 2) { finals.push(r); seen.set(key, count + 1); }
      if (finals.length === (slow ? 1 : heavy ? 4 : 30)) break;
    }
    let top = -Infinity;
    winner = finals[0];
    if (finals.length > 1) finals.forEach((r, i) => {
      const score = objective(check(r.team), mode, scale);
      if (score > top) { top = score; winner = r; }
      report('final', .75 + .1 * (i + 1) / finals.length);
    });
  }
  const team = [...winner.team, ...allies];
  const result = simulate({ ...input, team }, p => onProgress({ ...p, phase: 'verify', total: input.runs, share: .85 + .15 * p.done / input.runs }));
  // 포켓몬마다 함께 싸워 본 파티 가운데 가장 좋았던 성과를 매긴다.
  const candidateScores = new Map();
  for (const r of known.values()) if (r.team.length === size) for (const m of r.team) {
    if (!(candidateScores.get(m)?.score >= r.score)) candidateScores.set(m, { id: m.id, shiny: m.shiny, score: r.score, rate: r.rate, avgDamage: r.avgDamage });
  }
  const rankedCandidates = [...candidateScores.values()].sort((a, b) => b.score - a.score).slice(0, 10);
  return { team, result, candidateCount: ownedMembers(input).length, evaluations, rankedCandidates, searchRunsPerCandidate: 100 };
}
