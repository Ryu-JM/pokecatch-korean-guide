// Validate source snapshots before publishing the strategy pages.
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

const ids = new Set(dex.list.map(p => Number(p.id)));
const shinyMissing = priority.systems.shiny.items.filter(p => !ids.has(Number(p.id)));
assert.equal(shinyMissing.length, 0, 'Shiny ranking IDs map to Pokedex');
process.stdout.write('site data smoke tests passed: 909 dex records, 314 shiny candidates, 67 bosses, 18 candy types, 16 bloc bosses, 6 underground themes, 10 chapter raids, 8 legendary mega raids.\\n');
