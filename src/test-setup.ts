// Test environment setup: always use jsdom's real Storage as the global localStorage.
//
// Node 22+ defines its own `localStorage` accessor on globalThis (Node 26 returns undefined from it
// unless --localstorage-file is passed). Vitest's jsdom environment does not overwrite a global key
// that already exists, so jsdom's Storage was never installed and a hand-rolled object stood in,
// which broke the persistence tests. Install jsdom's own Storage unconditionally, on every Node
// version, so the store and the tests share one real Storage.
const testGlobal = globalThis as typeof globalThis & {
  jsdom?: { window: { localStorage: Storage } };
};
const jsdomStorage = testGlobal.jsdom?.window.localStorage;

if (!jsdomStorage) {
  throw new Error('test-setup: the jsdom environment did not expose window.localStorage');
}

Object.defineProperty(globalThis, 'localStorage', {
  value: jsdomStorage,
  configurable: true,
  writable: true,
});

export {};
