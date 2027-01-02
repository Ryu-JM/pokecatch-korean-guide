import { findLocks } from './engine/utils/moveLocks.mjs';

self.addEventListener('message', ({ data }) => {
  try {
    self.postMessage({ locks: findLocks(data, progress => self.postMessage({ progress })) });
  } catch (error) {
    self.postMessage({ error: error?.message || String(error) });
  }
});
