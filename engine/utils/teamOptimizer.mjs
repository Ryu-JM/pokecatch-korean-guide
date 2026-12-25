import { simulate } from './winRate.mjs';
import { available, defaultMember, modeLimit } from './winModes.mjs';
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

export function buildCandidateMember(id, current, profiles = {}) {
  const profile = profiles?.[id];
  return profile ? { ...defaultMember(id, Number(profile.level) || current.level), ...profile, id } : { ...current, id };
}

export function optimizeTeam(input, onProgress = () => {}, options = {}) {
  const size = modeLimit(input.mode);
  if (!Array.isArray(input.team) || input.team.length !== size) {
    throw new RangeError('Party size does not match this mode');
  }
  const limit = options.candidateLimit ?? (size >= 10 ? 14 : 24);
  const candidates = buildCandidatePool(input, limit);
  if (!candidates.length) throw new Error('Box에서 전투 데이터가 있는 후보 포켓몬을 찾지 못했습니다. Box를 다시 가져오거나 전투 데이터가 있는 포켓몬을 파티에 넣어 주세요.');
  const team = input.team.map(member => ({ ...member }));
  const searchInput = { ...input, team, runs: 100 };
  const total = candidates.length * size;
  let done = 0;
  let baseline = simulate(searchInput);
  let baselineScore = objective(baseline, input.mode);
  const candidateScores = new Map();

  for (let slot = 0; slot < size; slot++) {
    let chosen = team[slot];
    let chosenResult = baseline;
    let chosenScore = baselineScore;
    for (const id of candidates) {
      if (team.some((member, i) => i !== slot && member.id === id) || id === team[slot].id) {
        done++;
        onProgress({ done, total, slot: slot + 1, candidate: id, skipped: true });
        continue;
      }
      try {
        const replacement = buildCandidateMember(id, team[slot], input.candidateProfiles);
        const trialTeam = team.map((member, i) => i === slot ? replacement : member);
        const result = simulate({ ...searchInput, team: trialTeam });
        const score = objective(result, input.mode);
        const previous = candidateScores.get(id);
        if (!previous || score > previous.score) candidateScores.set(id, { id, score, rate: result.rate, avgDamage: result.avgDamage });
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

  const verification = simulate({ ...input, team, runs: input.runs }, progress => onProgress({ ...progress, phase: 'verify', total: input.runs }));
  const rankedCandidates = [...candidateScores.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
  return {
    team,
    result: verification,
    candidateCount: candidates.length,
    evaluations: done,
    rankedCandidates,
    searchRunsPerCandidate: 100
  };
}
