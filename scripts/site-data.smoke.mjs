// Validate source snapshots and every recommended-party species reference before publishing.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const [dex, priority, bosses, candy, bloc, underground, chapterRaids, worldBoss, legendaryExtras] = await Promise.all([
  read('../data-v2/pokedex.json'),
  read('../data-v2/priority-2d.json'),
  read('../data/legend-challenges-lite.json'),
  read('../data/candy-factory.json'),
  read('../data/bloc-boss.json'),
  read('../data/underground-full.json'),
  read('../data/chapter-raids.json'),
  read('../data/world-boss.json'),
  read('../data/legendary-extras.json')
]);

assert.equal(dex.list.length, 909, 'Pokedex record count');
assert.equal(new Set(dex.list.map(p => p.id)).size, dex.list.length, 'Pokedex IDs unique');
assert.ok(dex.list.every(p => p.nameKo && p.stats && p.types?.length), 'Pokedex core fields');
assert.equal(dex.list.filter(p => p.legendInfo).length, 85, 'Legendary acquisition detail coverage');
assert.equal(dex.list.filter(p => p.formNoteEn).length, 152, 'Special form note coverage');
assert.equal(dex.sourceVersion, '0.6.292', 'Pokedex source version');
assert.equal(priority.systems.shiny.items.length, 314, 'Shiny ranking pool');
assert.equal(bosses.bosses.length, 67, 'Legendary boss dataset');
assert.equal(candy.types.length, 18, 'Candy Factory type count');
assert.equal(bloc.bosses.length, 16, 'Bloc boss count');
assert.equal(underground.themes.length, 6, 'Underground theme count');
assert.equal(chapterRaids.raids.length, 10, 'Chapter Mega Raid count');
assert.equal(legendaryExtras.mega.length, 8, 'Legendary Mega Raid count');
assert.ok(legendaryExtras.mega.every(x => x.nameKo && x.conditionKo), 'Legendary Mega Raid Korean conditions');
assert.ok(worldBoss.shield?.pools?.legend?.r5?.teams?.length, 'World boss R5 team data');

const dexIds = new Set(dex.list.map(p => Number(p.id)));
const assertDexRef = (id, label) => {
  assert.ok(Number.isInteger(Number(id)) && dexIds.has(Number(id)), `${label}: unknown Pokedex ID ${id}`);
};
for (const item of priority.systems.shiny.items) assertDexRef(item.id, 'Shiny ranking');
for (const boss of bosses.bosses) assertDexRef(boss.foeId, `Legendary boss ${boss.foeId}`);
for (const raid of chapterRaids.raids) {
  assertDexRef(raid.baseId, `Chapter raid base ${raid.nameKo}`);
  assertDexRef(raid.megaId, `Chapter raid Mega ${raid.nameKo}`);
}

function validatePartyArrays(source, label, expectedSize) {
  let partyCount = 0;
  let speciesCount = 0;
  const invalid = [];
  function visit(value, path = '$') {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) {
      value.forEach((entry, index) => visit(entry, `${path}[${index}]`));
      return;
    }
    for (const [key, child] of Object.entries(value)) {
      if (key === 'ids' && Array.isArray(child)) {
        partyCount += 1;
        speciesCount += child.length;
        assert.equal(child.length, expectedSize, `${label} party size at ${path}`);
        assert.equal(new Set(child.map(Number)).size, child.length, `${label} duplicate species in party at ${path}`);
        child.forEach(id => {
          if (!Number.isInteger(Number(id)) || !dexIds.has(Number(id))) invalid.push({ path, id });
        });
      }
      visit(child, `${path}.${key}`);
    }
  }
  visit(source);
  assert.ok(partyCount > 0, `${label} must contain at least one party`);
  assert.deepEqual(invalid, [], `${label} party species must map to the Pokedex`);
  return { parties: partyCount, species: speciesCount };
}

const partyAudit = {
  legendaryNormalAndElite: validatePartyArrays(bosses, 'Legendary boss', 6),
  candyFactory: validatePartyArrays(candy, 'Candy Factory', 6),
  blocBoss: validatePartyArrays(bloc, 'Bloc boss', 10),
  underground: validatePartyArrays(underground, 'Underground', 3),
  worldBoss: validatePartyArrays(worldBoss, 'World boss', 6)
};

let bossEntries = 0;
for (const boss of bosses.bosses) {
  const groups = [boss.normal, ...Object.values(boss.elites || {})].filter(Boolean);
  for (const group of groups) {
    const teams = group.top5 || [];
    assert.ok(teams.length <= 5, `Boss ${boss.foeId} has more than five displayed teams`);
    for (const team of teams) {
      bossEntries += 1;
      assert.ok(Number.isInteger(team.rank) && team.rank >= 1 && team.rank <= 5, `Boss ${boss.foeId} invalid rank`);
      assert.ok(Number.isFinite(team.winRate) && team.winRate >= 0 && team.winRate <= 100, `Boss ${boss.foeId} invalid win rate`);
      assert.ok(Number.isFinite(team.avgTurns) && team.avgTurns > 0, `Boss ${boss.foeId} invalid average turns`);
      assert.ok(Number.isFinite(team.avgKo) && team.avgKo >= 0 && team.avgKo <= 6, `Boss ${boss.foeId} invalid average KOs`);
    }
  }
}
assert.ok(bossEntries > 0, 'Legendary boss recommendations must not be empty');

const versions = {
  pokedex: dex.sourceVersion,
  legendaryBoss: bosses.gameVersion,
  candyFactory: candy.gameVersion,
  blocBoss: bloc.gameVersion,
  underground: underground.gameVersion,
  worldBoss: worldBoss.gameVersion,
  chapterRaid: chapterRaids.gameVersion,
  legendaryMega: legendaryExtras.sourceVersion
};
const staleFamilies = Object.entries(versions)
  .filter(([family, version]) => family !== 'pokedex' && version && version !== dex.sourceVersion)
  .map(([family, version]) => `${family}=v${version}`);

process.stdout.write(
  'site data audit passed: 909 dex records; 314 shiny candidates; 67 legendary bosses; ' +
  `${bossEntries} boss recommendations; ${Object.values(partyAudit).reduce((n, x) => n + x.parties, 0)} party arrays checked; ` +
  `all species references valid. Source versions: ${JSON.stringify(versions)}. ` +
  `Older source snapshots: ${staleFamilies.join(', ') || 'none'}\\n`
);
