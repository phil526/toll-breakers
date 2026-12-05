// v3 device checks: Xbox pad buttons on the map (LB weekly, RB gauntlet, MENU cottage) and the new screens on an iPhone. node tools/devices3.js
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/index.html'; const SAVE = JSON.stringify({ seenIntro: true, stars: [3, 3, 2, 3, 2, 1, 2], acorns: 200, hats: ['acorn'], hat: 'acorn', jobs: { 0: 7, 4: 7 }, chests: { 0: true } });
(async () => {
  const b = await chromium.launch(); const errs = [];
  const x = await b.newPage({ viewport: { width: 1920, height: 1000 }, userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox One) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0' });
  x.on('pageerror', (e) => errs.push('xbox ' + e.message));
  await x.goto(URL); await x.evaluate((s) => localStorage.setItem('tollbreakers_v1', s), SAVE); await x.reload(); await x.waitForTimeout(500);
  const key = async (k) => { await x.evaluate((k) => { window.dispatchEvent(new KeyboardEvent('keydown', { key: k })); window.dispatchEvent(new KeyboardEvent('keyup', { key: k })); }, k); await x.waitForTimeout(250); };
  await key('GamepadA'); await key('GamepadA'); const onMap = await x.evaluate(() => __tb.G.scene);
  await key('GamepadMenu'); const cot = await x.evaluate(() => __tb.G.scene); await x.screenshot({ path: 'shots/v3-xbox-cottage.png' }); await key('GamepadB');
  await key('GamepadLeftShoulder'); await x.waitForTimeout(800); const wk = await x.evaluate(() => __tb.G.scene); await key('GamepadDPadUp'); await key('GamepadY'); await x.waitForTimeout(400); const wk2 = await x.evaluate(() => [__tb.G.scene, __tb.G.li]);
  await key('GamepadB'); await x.evaluate(() => { __tb.G.sel = 2; }); await key('GamepadA'); await key('GamepadRightShoulder'); await x.waitForTimeout(800); const gt = await x.evaluate(() => [__tb.G.scene, __tb.G.li]);
  console.log('xbox', { onMap, menuOpens: cot, lbOpens: wk, yStarts: wk2, rbStarts: gt });
  const ctx = await b.newContext({ ...devices['iPhone 13 landscape'] }); const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push('phone ' + e.message));
  await p.goto(URL); await p.evaluate((s) => localStorage.setItem('tollbreakers_v1', s), SAVE); await p.reload(); await p.waitForTimeout(600);
  await p.evaluate(() => { __tb.press('a'); __tb.press('a'); }); await p.waitForTimeout(400); await p.screenshot({ path: 'shots/v3-phone-map.png' });
  // tap the cottage button
  const btn = await p.evaluate(() => { const b = __tb.G.buttons.find((q) => q.id === 'cottage'); return b && [b.x + b.w / 2, b.y + b.h / 2]; }); await p.mouse.click(btn[0], btn[1]); await p.waitForTimeout(400); await p.screenshot({ path: 'shots/v3-phone-cottage.png' });
  await p.evaluate(() => { __tb.G.sel = 0; __tb.press('a'); }); await p.waitForTimeout(300); await p.screenshot({ path: 'shots/v3-phone-book.png' });
  await p.evaluate(() => { __tb.press('b'); __tb.press('b'); __tb.G.walk = null; __tb.G.mapSel = 6; __tb.press('a'); }); await p.waitForTimeout(400); await p.screenshot({ path: 'shots/v3-phone-team.png' });
  const slot = await p.evaluate(() => { const b = __tb.G.buttons.find((q) => q.id === 'slot0'); return b && [b.x + b.w / 2, b.y + b.h / 2]; }); const before = await p.evaluate(() => __tb.G.team[0]); await p.mouse.click(slot[0], slot[1]); const after = await p.evaluate(() => __tb.G.team[0]);
  const go = await p.evaluate(() => { const b = __tb.G.buttons.find((q) => q.id === 'go'); return [b.x + b.w / 2, b.y + b.h / 2]; }); await p.mouse.click(go[0], go[1]); await p.waitForTimeout(800); const sc = await p.evaluate(() => [__tb.G.scene, __tb.G.S && __tb.G.S.queue.join(',')]);
  console.log('phone', { swap: before + ' -> ' + after, setOff: sc });
  await p.evaluate(() => { __tb.G.scene = 'map'; __tb.G.S = null; __tb.press('x'); }); await p.evaluate(() => { __tb.G.sel = 3; __tb.press('a'); }); await p.waitForTimeout(300); await p.screenshot({ path: 'shots/v3-phone-upgrades.png' });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
