// Ensure local pages, nested guide links, and all simulator modes exist.
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { constants } from 'node:fs';

const pages = ['index.html', 'dex.html', 'shiny.html', 'strategies.html', 'simulator.html', 'guides/index.html'];
for (const page of pages) {
  const pageUrl = new URL('../' + page, import.meta.url);
  const html = await readFile(pageUrl, 'utf8');
  const refs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map(m => m[1]);
  for (const ref of refs) {
    if (!ref.startsWith('./') && !ref.startsWith('../')) continue;
    const localPath = ref.split(/[?#]/)[0];
    if (!localPath) continue;
    const target = new URL(localPath, pageUrl);
    try {
      await access(target, constants.R_OK);
    } catch {
      assert.fail(page + ' references missing local resource: ' + ref);
    }
  }
}

const simulator = await readFile(new URL('../simulator.html', import.meta.url), 'utf8');
const modes = ['zone','elite','chroma','mega','chapterRaid','roam','league','gym','chapter','tower','candy','underground','bloc','worldboss','worldCatch','event','raid','duel'];
for (const mode of modes) {
  assert.ok(simulator.includes('value="' + mode + '"'), 'simulator mode exists: ' + mode);
}
process.stdout.write('site link smoke tests passed: 6 pages, nested guide resources, and all 18 simulator modes.\\n');
