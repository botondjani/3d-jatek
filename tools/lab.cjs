// Test bench: opens the built page headless and runs a script against window.__g
const { chromium } = require('playwright'); const path = require('path');
exports.open = async (o = {}) => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: o.w ?? 960, height: o.h ?? 540 }, deviceScaleFactor: 1 }); const errs = [];
  p.on('pageerror', (e) => errs.push('ERR ' + (e.stack || e.message).slice(0, 500))); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text())) errs.push(m.type() + ': ' + m.text().slice(0, 700)); }); await p.addInitScript(() => { window.__manual = true; });
  await p.goto('file://' + path.resolve(__dirname, '../dist/index.html')); await p.waitForFunction(() => window.__g && window.__g.mode === 'title', null, { timeout: 60000 }); await p.evaluate(() => { const e = __g.enter; __g.enter = (n, cp) => { __g.S.max = 0; e(n, cp); }; }); /* tests want exactly what an island teaches, not what was learnt before */ return { b, p, errs };
};
