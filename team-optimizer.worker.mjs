import { optimizeTeam } from './engine/utils/teamOptimizer.mjs';

self.addEventListener('message', ({ data }) => {
  try {
    const result = optimizeTeam(data, progress => self.postMessage({ progress }));
    self.postMessage({ optimized: result });
  } catch (error) {
    self.postMessage({ error: error?.message || String(error) });
  }
});
