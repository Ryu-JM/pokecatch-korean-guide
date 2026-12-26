import { simulate } from './winRate.mjs';
import { RAID_OWN } from './raidAllies.mjs';
import { available, defaultMember, modeLimit } from './winModes.mjs';
import { pairKey, partyIssue } from './boxTeam/party.mjs';
import { statsOf } from './winStats.mjs';
import dex from '../../data-v2/pokedex.json' with { type: 'json' };
import index from '../data/pokemon-index.json' with { type: 'json' };

function estimate(p, damage = {}) {
  const stats = p.stats || {};
  const attack = Math.max(stats.atk || 0, stats.spa || 0);
  const bulk = (stats.hp || 0) + (stats.def || 0) + (stats.spd || 0);
  const moves = p.topMoves || [];
  let movePower = 0;
  for (const move of moves) {
    const stab = (p.types || []).includes(move.type) ? 1.5 : 1;
    movePower = Math.max(movePower, (move.power || 0) * stab * (damage[move.type] || 1));
  }
  return attack * movePower + bulk * 12 + (p.bst || 0) * 4;
}

export function buildCandidatePool(input, limit) {
  const mode = input.mode;
  const target = (available[mode] || []).find(x => String(x.id) === String(input.target));
  const damage = target?.damage || {};
  const allowed = Array.isArray(input.candidateIds) ? new Set(input.candidateIds.map(Number).filter(Number.isSafeInteger)) : null;
  const rows = dex.list.filter(p => (!allowed || allowed.has(Number(p.id))) && index[p.id] && p.stats && p.topMoves?.length)
    .map(p => ({ id: p.id, dps: estimate(p, damage), bulk: (p.stats.hp || 0) + (p.stats.def || 0) + (p.stats.spd || 0) }));
  const dps = rows.slice().sort((a, b) => b.dps - a.dps).slice(0, Math.ceil(limit * 0.75));
  const bulk = rows.slice().sort((a, b) => b.bulk - a.bulk).slice(0, Math.floor(limit * 0.25));
  const ownedTeam = (input.team || []).filter(x => !allowed || allowed.has(Number(x.id)));
  const ids = new Set([...dps, ...bulk, ...ownedTeam].map(x => Number(x.id)));
  return [...ids].filter(id => index[id]);
}

function objective(result, mode) {
  if (mode === 'worldboss') return result.avgDamage || 0;
  if (['candy', 'underground', 'tower'].includes(mode)) {
    return (result.depth?.mean ?? result.avgStage ?? 0) * 1_000_000 + (result.avgDamage || 0);
  }
  if (mode === 'bloc') {
    return (result.bloc?.avgStage ?? result.avgStage ?? 0) * 1_000_000 + (result.avgDamage || 0);
  }
  return (result.rate || 0) * 1_000_000 - (result.avgTurns || 0) * 100 + (result.avgDamage || 0);
}

// 한 종에 이로치와 일반이 모두 있으면 프로필이 배열로 온다. 함께 나갈 수 없는 전투에서는 능력치가 높은 쪽만 쓴다.
function candidateMembers(ids, profiles, encounter) {
  const total = m => Object.values(statsOf(m)).reduce((a, b) => a + b, 0);
  return ids.flatMap(id => {
    const list = [profiles?.[id] ?? []].flat();
    if (!list.length) return [{ id }];
    const members = list.map(p => ({ id, profile: { ...defaultMember(id, Number(p.level) || 100), ...p, id } }));
    if (new Set(members.map(m => pairKey(encounter, m.profile))).size === members.length) return members;
    return [members.reduce((best, m) => total(m.profile) > total(best.profile) ? m : best)];
  });
}

export function optimizeTeam(input, onProgress = () => {}, options = {}) {
  if (!Array.isArray(input.team) || input.team.length !== modeLimit(input.mode)) {
    throw new RangeError('Party size does not match this mode');
  }
  // 이로치 레이드는 내 포켓몬 2마리만 고르고, 함께하는 포켓몬은 그대로 둔다.
  const allies = input.mode === 'raid' ? input.team.slice(RAID_OWN).map(m => ({ ...m, ally: true })) : [];
  const size = input.team.length - allies.length;
  const limit = options.candidateLimit ?? (size >= 10 ? 32 : 64);
  const encounter = input.mode === 'elite' ? (input.encounter || 'elite') : input.mode;
  const candidates = candidateMembers(buildCandidatePool(input, limit), input.candidateProfiles, encounter);
  if (!candidates.length) throw new Error('Box에서 전투 데이터가 있는 후보 포켓몬을 찾지 못했습니다. Box를 다시 가져오거나 전투 데이터가 있는 포켓몬을 파티에 넣어 주세요.');
  const team = [];
  // Start from owned Box candidates, not the simulator's placeholder party.
  // Build a legal seed party before running the baseline simulation.
  for (const { id, profile } of candidates) {
    const member = profile || defaultMember(id, 100);
    if (!partyIssue(input.mode, [...team, member], encounter)) team.push(member);
    if (team.length === size) break;
  }
  if (team.length !== size) {
    throw new Error('내 Box에서 해당 보스 모드의 편성 규칙을 만족하는 파티를 만들 수 없습니다. 보유 포켓몬 수와 전설·메가·폼 제한을 확인해 주세요.');
  }
  const searchInput = { ...input, team: [...team, ...allies], runs: 100 };
  const total = candidates.length * size;
  let done = 0;
  let baseline = simulate(searchInput);
  let baselineScore = objective(baseline, input.mode);
  const candidateScores = new Map();

  for (let slot = 0; slot < size; slot++) {
    let chosen = team[slot];
    let chosenResult = baseline;
    let chosenScore = baselineScore;
    for (const { id, profile } of candidates) {
      const replacement = profile || { ...team[slot], id };
      const key = pairKey(encounter, replacement);
      if (team.some(member => pairKey(encounter, member) === key)) {
        done++;
        onProgress({ done, total, slot: slot + 1, candidate: id, skipped: true });
        continue;
      }
      try {
        const trialTeam = team.map((member, i) => i === slot ? replacement : member);
        const result = simulate({ ...searchInput, team: [...trialTeam, ...allies] });
        const score = objective(result, input.mode);
        const previous = candidateScores.get(key);
        if (!previous || score > previous.score) candidateScores.set(key, { id, shiny: replacement.shiny, score, rate: result.rate, avgDamage: result.avgDamage });
        if (score > chosenScore) {
          chosen = trialTeam[slot];
          chosenResult = result;
          chosenScore = score;
        }
      } catch {
        // Illegal party combinations are excluded from the candidate pool result.
      }
      done++;
      onProgress({ done, total, slot: slot + 1, candidate: id, skipped: false });
    }
    team[slot] = chosen;
    baseline = chosenResult;
    baselineScore = chosenScore;
  }

  const verification = simulate({ ...input, team: [...team, ...allies], runs: input.runs }, progress => onProgress({ ...progress, phase: 'verify', total: input.runs }));
  const rankedCandidates = [...candidateScores.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
  return {
    team: [...team, ...allies],
    result: verification,
    candidateCount: candidates.length,
    evaluations: done,
    rankedCandidates,
    searchRunsPerCandidate: 100
  };
}
