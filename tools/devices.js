// Xbox Edge (pad keys) and phone (touch) checks. node tools/devices.js
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/index.html';
(async () => {
  const b = await chromium.launch(); const errs = [];
  const x = await b.newPage({ viewport: { width: 1920, height: 1000 }, userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox One) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0' });
  x.on('pageerror', (e) => errs.push('xbox ' + e.message));
  await x.goto(URL); await x.evaluate(() => localStorage.setItem('tollbreakers_v1', JSON.stringify({ seenIntro: true }))); await x.reload(); await x.waitForTimeout(500);
  const key = async (k, n) => { for (let i = 0; i < (n || 1); i++) { await x.keyboard.down(k).catch(() => {}); await x.evaluate((k) => { window.dispatchEvent(new KeyboardEvent('keydown', { key: k })); window.dispatchEvent(new KeyboardEvent('keyup', { key: k })); }, k); await x.waitForTimeout(150); } };
  await key('GamepadA'); await key('GamepadA'); await x.waitForTimeout(300); // title -> menu -> PLAY
  const s1 = await x.evaluate(() => __tb.G.scene); await key('GamepadA'); await x.waitForTimeout(2200);
  const s2 = await x.evaluate(() => __tb.G.scene);
  await x.evaluate(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'GamepadDPadUp' })); }); await x.waitForTimeout(600); await x.evaluate(() => { window.dispatchEvent(new KeyboardEvent('keyup', { key: 'GamepadDPadUp' })); });
  const ang = await x.evaluate(() => __tb.G.aim.ang);
  await key('GamepadA'); await x.waitForTimeout(400); const st = await x.evaluate(() => __tb.G.S.state);
  await x.screenshot({ path: 'shots/xbox-fly.png' });
  await key('GamepadB'); const paused = await x.evaluate(() => !!__tb.G.paused); const url = x.url();
  await x.screenshot({ path: 'shots/xbox-pause.png' });
  console.log('xbox', { afterTwoA: s1, afterThirdA: s2, angleAfterUp: Math.round(ang), stateAfterA: st, pausedAfterB: paused, stillOnPage: url.includes('index.html') });
  const ctx = await b.newContext({ ...devices['iPhone 13 landscape'] }); const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push('phone ' + e.message));
  await p.goto(URL + '?level=0'); await p.waitForTimeout(2500);
  await p.touchscreen.tap(200, 200).catch(() => {});
  await p.screenshot({ path: 'shots/phone.png' });
  const ipad = await b.newContext({ ...devices['iPad (gen 7) landscape'] }); const q = await ipad.newPage(); q.on('pageerror', (e) => errs.push('ipad ' + e.message));
  await q.goto(URL + '?level=6'); await q.waitForTimeout(2500); await q.screenshot({ path: 'shots/ipad.png' });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
