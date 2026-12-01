// Install jsdom's REAL Storage as the global (Node 26 shadows it; see tests/diag_localstorage).
const g = globalThis as any;
Object.defineProperty(globalThis, 'localStorage', { value: g.jsdom.window.localStorage, configurable: true, writable: true });
g.IS_REACT_ACT_ENVIRONMENT = true;
g.ResizeObserver = class { cb: any; constructor(cb: any) { this.cb = cb; } observe(el: any) { this.cb([{ target: el, contentRect: { width: 800, height: 400, top: 0, left: 0, right: 800, bottom: 400 } }]); } unobserve() {} disconnect() {} };
if (!g.matchMedia) g.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
g.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } };
