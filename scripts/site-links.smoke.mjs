// Ensure every shipped page resolves its local HTML, CSS, JS, and data references.
import assert from 'node:assert/strict';
import { readFile, access, readdir } from 'node:fs/promises';
import { constants } from 'node:fs';

const rootPages = ['index.html', '404.html', 'dex.html', 'shiny.html', 'strategies.html', 'simulator.html', 'tools/box.html'];
const [guideFiles, referenceFiles] = await Promise.all([
  readdir(new URL('../guides/', import.meta.url)),
  readdir(new URL('../reference/', import.meta.url))
]);
const nestedPages = [
  ...guideFiles.filter(file => file.endsWith('.html')).map(file => 'guides/' + file),
  ...referenceFiles.filter(file => file.endsWith('.html')).map(file => 'reference/' + file)
];
const pages = [...rootPages, ...nestedPages];

for (const page of pages) {
  const pageUrl = new URL('../' + page, import.meta.url);
  const html = await readFile(pageUrl, 'utf8');
  const refs = [...html.matchAll(/(?:href|src)=["']([^"']+)["']/g)].map(m => m[1]);
  for (const ref of refs) {
    if (!ref || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(ref)) continue;
    if (ref.startsWith('/')) {
      assert.ok(ref.startsWith('/pokecatch-korean-guide/'),
        page + ' uses a domain-root path that breaks GitHub Pages project hosting: ' + ref);
      continue;
    }
    const localPath = ref.split(/[?#]/)[0];
    if (!localPath) continue;
    const target = new URL(localPath, pageUrl);
    if (target.protocol !== 'file:') continue;
    try {
      await access(target, constants.R_OK);
    } catch {
      assert.fail(page + ' references missing local resource: ' + ref);
    }
  }
}

const casinoPage = await readFile(new URL('../reference/casino.html', import.meta.url), 'utf8');
const casinoScript = await readFile(new URL('../reference/casino.js', import.meta.url), 'utf8');
const casinoMechanics = JSON.parse(await readFile(new URL('../data/casino-mechanics.json', import.meta.url), 'utf8'));
assert.ok(casinoPage.includes('id="slot-calculator"'), 'casino slot calculator section exists');
for (const id of ['slot-target', 'slot-owned', 'slot-budget', 'slot-results']) assert.ok(casinoPage.includes('id="' + id + '"'), 'casino calculator control exists: ' + id);
assert.ok(casinoScript.includes('casino-mechanics.json'), 'casino calculator loads source mechanics');
assert.deepEqual(casinoMechanics.slots.budgetComparison.map(row => row.mult), [1,5,10,50,100,250], 'casino multiplier tiers match source');
assert.equal(casinoMechanics.pachinko.pity.length, 5, 'casino pachinko milestones are present');

const simulator = await readFile(new URL('../simulator.html', import.meta.url), 'utf8');
const modes = ['zone','elite','chroma','mega','chapterRaid','roam','league','gym','chapter','tower','candy','underground','bloc','worldboss','worldCatch','event','raid','duel'];
for (const mode of modes) {
  assert.ok(simulator.includes('value="' + mode + '"'), 'simulator mode exists: ' + mode);
}
process.stdout.write('site link smoke tests passed: ' + pages.length + ' pages, all local references, and all 18 simulator modes.\\n');
