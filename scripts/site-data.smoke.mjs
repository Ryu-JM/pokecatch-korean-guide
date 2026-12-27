// Validate source snapshots and every recommended-party species reference before publishing.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const [dex, priority, bosses, candy, bloc, underground, chapterRaids, worldBoss, legendaryExtras, undergroundDaily] = await Promise.all([
  read('../data-v2/pokedex.json'),
  read('../data-v2/priority-2d.json'),
  read('../data/legend-challenges-lite.json'),
  read('../data/candy-factory.json'),
  read('../data/bloc-boss.json'),
  read('../data/underground-full.json'),
  read('../data/chapter-raids.json'),
  read('../data/world-boss.json'),
  read('../data/legendary-extras.json'),
  read('../data/underground-daily-batches-0.6.232.json')
]);

assert.equal(dex.list.length, 909, 'Pokedex record count');
assert.equal(new Set(dex.list.map(p => p.id)).size, dex.list.length, 'Pokedex IDs unique');
assert.ok(dex.list.every(p => p.nameKo && p.stats && p.types?.length), 'Pokedex core fields');
assert.equal(dex.list.filter(p => p.legendInfo).length, 85, 'Legendary acquisition detail coverage');
assert.equal(dex.list.filter(p => p.formNoteEn).length, 152, 'Special form note coverage');
assert.equal(dex.sourceVersion, '0.6.342', 'Pokedex source version');
assert.equal(priority.systems.shiny.items.length, 314, 'Shiny ranking pool');
assert.equal(priority.systems.taste.items.length, 376, 'Taste priority pool');
assert.equal(priority.systems.rank.items.length, 376, 'Rank-up priority pool');
assert.equal(bosses.bosses.length, 67, 'Legendary boss dataset');
assert.equal(candy.types.length, 18, 'Candy Factory type count');
assert.equal(bloc.bosses.length, 16, 'Bloc boss count');
assert.equal(underground.themes.length, 6, 'Underground theme count');
assert.equal(undergroundDaily.schema, 4, 'Underground daily schedule schema');
assert.equal(undergroundDaily.limits.slots, 4, 'Underground opening cave count');
assert.equal(undergroundDaily.limits.maxTrips, 10, 'Underground daily trip count');
assert.equal(undergroundDaily.themeKeys.length, 6, 'Underground cave theme count');
for (const [profileKey, profile] of Object.entries(undergroundDaily.profiles)) {
  assert.equal(profile.teams.length, 10, `${profileKey} daily teams`);
  assert.ok(profile.routes.length > 0, `${profileKey} opening routes`);
  for (const route of profile.routes) {
    assert.equal(route.missing.length, 2, `${profileKey} route opening complement`);
    assert.equal(route.waves.flat().length, 10, `${profileKey} route has ten trips`);
    assert.ok(route.waves.every(wave => wave.length > 0), `${profileKey} route has no empty waves`);
  }
}
assert.equal(chapterRaids.raids.length, 10, 'Chapter Mega Raid count');
assert.equal(legendaryExtras.mega.length, 8, 'Legendary Mega Raid count');
assert.ok(legendaryExtras.mega.every(x => x.nameKo && x.conditionKo), 'Legendary Mega Raid Korean conditions');
assert.ok(worldBoss.shield?.pools?.legend?.r5?.teams?.length, 'World boss R5 team data');

const dexIds = new Set(dex.list.map(p => Number(p.id)));
const assertDexRef = (id, label) => {
  assert.ok(Number.isInteger(Number(id)) && dexIds.has(Number(id)), `${label}: unknown Pokedex ID ${id}`);
};
for (const [systemName, system] of Object.entries(priority.systems)) {
  const items = system.items || [];
  assert.ok(items.length > 0, `${systemName} priority data must not be empty`);
  assert.equal(new Set(items.map(p => Number(p.id))).size, items.length, `${systemName} priority IDs unique`);
  assert.ok(items.every(p => Number.isFinite(p.combo) && p.combo >= 0 && p.combo <= 100), `${systemName} combo scores valid`);
  assert.ok(items.every(p => Number.isFinite(p.end) && p.end >= 0 && p.end <= 100), `${systemName} end scores valid`);
  assert.ok(items.every(p => Number.isFinite(p.res) && p.res >= 0 && p.res <= 100), `${systemName} resource scores valid`);
  for (const item of items) assertDexRef(item.id, `${systemName} priority`);
}
const priorityScript = await readFile(new URL('../guides/priority-guides.js', import.meta.url), 'utf8');
const legendaryGuideScript = await readFile(new URL('../guides/legendary-challenges.js', import.meta.url), 'utf8');
const shinyPage = await readFile(new URL('../shiny.html', import.meta.url), 'utf8');
const idleFarmingScript = await readFile(new URL('../guides/idle-farming.js', import.meta.url), 'utf8');
const shinyScript = await readFile(new URL('../shiny-v2.js', import.meta.url), 'utf8');
assert.ok(!shinyPage.includes('id="shiny-rarity"') && !shinyPage.includes('value="rarity"'), 'Shiny page removes rarity-only ranking controls');
assert.ok(shinyScript.includes('!x.evaluated') && !shinyScript.includes('rarityOrder'), 'Shiny list excludes unscored Pokémon and rarity sorting');
assert.ok(idleFarmingScript.includes('kind==="gold"&&sort==="money"?fmt(mean(s.total))'), 'Idle farming top cards display total gold value when sorted by total value');
assert.ok(idleFarmingScript.includes('판매 가치 포함'), 'Idle farming gold cards distinguish wallet gold from item sale value');
const undergroundPage = await readFile(new URL('../guides/underground.html', import.meta.url), 'utf8');
const undergroundScript = await readFile(new URL('../guides/underground.js', import.meta.url), 'utf8');
assert.ok(undergroundPage.includes('id="cave-picker"') && undergroundPage.includes('id="current-wave"'), 'Underground page exposes cave and wave planner');
assert.ok(undergroundScript.includes('localStorage.setItem(storageKey') && undergroundScript.includes('routeFor()'), 'Underground daily planner persists progress and selects opening-specific routes');
assert.ok(undergroundPage.includes('v'+underground.gameVersion) && undergroundPage.includes('v0.6.232'), 'Underground data versions are disclosed');
assert.ok(legendaryGuideScript.includes('replace(/裸面板 R0/g,"기본 능력치 R0")'), 'legendary challenge rank label is localized');
const pokemonIndex = await read('../data/pokemon-index.json');
const koByEnglish = new Map(dex.list.map(p => [p.name, p.nameKo || p.name]));
const nameTranslations = Object.values(pokemonIndex)
  .map(p => [p.nameZh, koByEnglish.get(p.nameEn)])
  .filter(([source, target]) => source && target)
  .sort((a, b) => b[0].length - a[0].length);
const termSource = priorityScript.match(/const terms=\[([\s\S]*?)\n \];/);
assert.ok(termSource, 'priority guide translation table exists');
const translationRules = [...termSource[1].matchAll(/\[\/((?:\\.|[^/])*)\/g,"((?:\\.|[^"])*)"\]/g)]
  .map(match => [new RegExp(match[1], 'g'), JSON.parse('"' + match[2] + '"')]);
const translatePriority = value => {
  let result = String(value ?? '');
  for (const [source, target] of nameTranslations) result = result.split(source).join(target);
  for (const [pattern, target] of translationRules) result = result.replace(pattern, target);
  return result;
};
const hasCjk = value => Array.from(String(value ?? '')).some(ch => { const code = ch.codePointAt(0); return code >= 0x3400 && code <= 0x9fff; });
for (const [systemName, system] of Object.entries(priority.systems)) {
  for (const item of system.items) {
    for (const field of ['tasteMain', 'breedLabel', 'gemTierZh']) {
      if (item[field]) assert.ok(!hasCjk(translatePriority(item[field])), systemName + ' ' + item.id + ' ' + field + ' has untranslated CJK text');
    }
  }
}
for (const path of ['../data/priority-2d.json', '../data/pokedex.json', '../data/pokemon-index.json']) {
  assert.ok(priorityScript.includes(`fetch("${path}")`), `priority guide data dependency exists: ${path}`);
}
for (const [page, kind] of [['rank-up-priority.html', 'rank'], ['shiny-priority.html', 'shiny'], ['taste-priority.html', 'taste']]) {
  const html = await readFile(new URL(`../guides/${page}`, import.meta.url), 'utf8');
  assert.ok(html.includes(`data-kind="${kind}"`) && html.includes('priority-guides.js'), `${page} is wired to priority guide engine`);
}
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
  'site data audit passed: 909 dex records; 314 shiny, 376 taste, 376 rank candidates; 67 legendary bosses; ' +
  `${bossEntries} boss recommendations; ${Object.values(partyAudit).reduce((n, x) => n + x.parties, 0)} party arrays checked; ` +
  `all species references valid. Source versions: ${JSON.stringify(versions)}. ` +
  `Older source snapshots: ${staleFamilies.join(', ') || 'none'}\\n`
);

// Pokédex legendary acquisition integration.
const dexScript = await readFile(new URL('../reference/pokedex.js', import.meta.url), 'utf8');
const dexMarkup = await readFile(new URL('../reference/pokedex.html', import.meta.url), 'utf8');
const pokedexLegacy = await read('../data/pokedex.json');
const legendaryLocations = await read('../data/legendaries.json');
const legendaryExtrasLegacy = await read('../data/legendary-extras.json');
const pokedexIds = new Set(pokedexLegacy.list.map(p => Number(p.id)));
assert.equal(legendaryLocations.length, 56, 'legendary location records');
assert.ok(legendaryLocations.every(x => pokedexIds.has(Number(x.num))), 'legendary location IDs exist in Pokédex');
assert.ok(legendaryExtrasLegacy.roaming.length >= 7 && legendaryExtrasLegacy.events.length >= 11, 'legendary extra records');
assert.ok(legendaryExtras.mega.every(x => pokedexIds.has(Number(x.id))), 'legendary Mega forms exist in Pokédex');
assert.ok(dexScript.includes('../data/legendaries.json'));
assert.ok(dexScript.includes('../data/legendary-extras.json'));
assert.ok(dexScript.includes('전설·환상 획득 정보'));
assert.ok(dexMarkup.includes('dex-acquisition'));

// 배틀 시뮬레이터의 포켓몬 목록에서 폼이 다른 같은 포켓몬을 이름만으로 구분할 수 있어야 한다.
const { formNames } = await import('../engine/utils/pokemonNames.mjs');
const simNames = formNames(pokedexLegacy.list, (await read('../data/pokemon-forms.json')).forms);
assert.equal(new Set(simNames.values()).size, pokedexLegacy.list.length, 'simulator Pokémon names unique');
for (const [id, name] of [[25, '피카츄 - 기본폼'], [38601, '테오키스 - 어택폼'], [64601, '블랙큐레무'], [20101, '안농 - B'], [70061, '메가 리자몽 X'], [678, '냐오닉스 - 수컷'], [248, '마기라스']])
  assert.equal(simNames.get(id), name, 'simulator name of ' + id);

// 시뮬레이터 검색: 모든 포켓몬이 이름으로 맨 앞에 나오고, 한글을 치는 도중에도 목록에서 사라지지 않아야 한다.
const { createSearch } = await import('../pokemon-picker.mjs');
const searchSim = createSearch(pokedexLegacy.list.map(p => ({ id: p.id, num: p.num, name: simNames.get(p.id), en: p.name })));
for (const [id, name] of simNames) assert.equal(searchSim(name)[0]?.id, id, 'simulator search finds ' + name);
for (const text of ['ㄹ', '로', '롶', '로파', '로팦', '로파파', ' 로파파 ', '로파파'.normalize('NFD'), 'ludicolo', '272', '로파파 · #272'])
  assert.ok(searchSim(text).some(p => p.id === 272), 'simulator search keeps 로파파 for ' + text);
assert.equal(searchSim('피카츄')[0].id, 25);
assert.equal(searchSim('없는포켓몬').length, 0);
