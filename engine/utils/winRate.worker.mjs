import { simulate } from './winRate.mjs';

self.addEventListener('message', ({ data }) => {
  try {
    const result = simulate(data, progress => self.postMessage({ progress }));
    self.postMessage({ result });
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : String(error) });
  }
});
