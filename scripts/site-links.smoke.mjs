// Ensure every local page and script referenced by the new frontend exists.
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { constants } from 'node:fs';

const pages = ['index.html', 'dex.html', 'shiny.html', 'strategies.html', 'simulator.html'];
for (const page of pages) {
  const html = await readFile(new URL('../' + page, import.meta.url), 'utf8');
  const refs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map(m => m[1]);
  for (const ref of refs) {
    if (!ref.startsWith('./')) continue;
    const path = ref.slice(2).split(/[?#]/)[0] || 'index.html';
    const target = new URL('../' + path, import.meta.url);
    try {
      await access(target, constants.R_OK);
    } catch {
      assert.fail(page + ' references missing local resource: ' + ref);
    }
  }
}
const simulator = await readFile(new URL('../simulator.html', import.meta.url), 'utf8');
for (const mode of ['zone','elite','mega','chapterRaid','roam','raid','worldboss','candy','bloc','underground']) {
  assert.ok(simulator.includes('value="' + mode + '"'), 'simulator mode exists: ' + mode);
}
process.stdout.write('site link smoke tests passed: 5 pages, local resources, and 18 simulator modes.\\n');
