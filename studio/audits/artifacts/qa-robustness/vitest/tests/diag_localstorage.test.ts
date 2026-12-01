// G. Root cause of the failing row-3 test. Uses the PROJECT's setup logic verbatim (imported).
import { it, expect } from 'vitest';
import { say } from './helpers';
it('which localStorage do the project tests get on this Node?', async () => {
  const g = globalThis as any;
  const real = g.jsdom.window.localStorage;
  // Undo this harness's setup to reproduce the project's starting state.
  delete g.localStorage;
  say(`\n## diag_localstorage (node ${process.version})`);
  say(`after removing the harness alias: 'localStorage' in globalThis = ${'localStorage' in globalThis}; typeof = ${typeof g.localStorage}; window === globalThis: ${g.window === globalThis}`);
  say(`jsdom's own Storage exists on the JSDOM instance: ${Object.prototype.toString.call(real)}`);
  await import('/Users/prestonmagouirk/Desktop/Financial_Planning_Tool/src/test-setup.ts');
  const ls = g.localStorage;
  say(`after src/test-setup.ts: toString = ${Object.prototype.toString.call(ls)}; is jsdom Storage: ${ls === real}; has own getItem (polyfill branch 3): ${Object.prototype.hasOwnProperty.call(ls, 'getItem')}`);
  ls['finplan:x'] = '1'; // how @nanostores/persistent 1.2.0 writes (index.js:119)
  say(`property write then getItem -> ${JSON.stringify(ls.getItem('finplan:x'))} (a real Storage returns "1")`);
  real['finplan:y'] = '1';
  say(`same on jsdom's real Storage -> ${JSON.stringify(real.getItem('finplan:y'))}`);
  expect(true).toBe(true);
});
