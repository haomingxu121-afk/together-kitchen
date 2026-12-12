const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const file = pathToFileURL(path.resolve(process.argv[2] || '一起厨房-Step-3-离线版.html')).href;
async function check(browser, width) {
  const page = await browser.newPage({viewport: {width, height: 812}, offline: true, reducedMotion: 'reduce'});
  try {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.setDefaultTimeout(6000);
    await page.goto(file + '#kitchen');
    await page.locator('.tt-stage').waitFor();
    await page.evaluate(() => localStorage.setItem('together-kitchen.sweet-collection.v1',
      JSON.stringify({seen: {'cookie-2': true}, order: 'crisp'})));
    await page.evaluate(() => KitchenGuide.skipTours());
    const nav = room => page.evaluate(room => KitchenRoom.navigate(room), room);
    const next = dest => page.locator('.next-stop [data-val="' + dest + '"]').click();
    await nav('board');
    await page.locator('[data-do=ingredient][data-val=egg]').click();
    await page.locator('.board-serve:visible').first().click();
    await next('plan');
    await page.locator('.plan-view [data-do=serveNow]').click();
    await next('diy');
    await page.locator('#diy-root').waitFor();
    assert.equal(await page.getByText('看山的甜品点单', {exact: true}).count(), 0);
    await nav('diary');
    await next('garden');
    await page.locator('[data-gd=harvest]').first().click();
    const picked = page.locator('#gd-detail .next-stop [data-story=season]');
    const crop = await picked.getAttribute('data-value');
    await picked.click();
    await page.locator('.prep-chip[data-val="' + crop + '"],.board-picked-chip [data-val="' + crop + '"],.board-picked-chip[data-val="' + crop + '"]').first().waitFor({state: 'attached'});
    await nav('sweet');
    await page.locator('.ks-studio').waitFor();
    await nav('book');
    assert.equal(await page.locator('.ks-collect.is-lit[data-ks-collect=cookie][data-texture="2"]').count(), 1);
    assert.deepEqual(errors, []);
    console.log('PASS', width, '备菜→计划→餐桌→挑战，日记→菜园→带作物上案板，原甜品图鉴存档');
  } finally { await page.close(); }
}
(async () => {
  const browser = await chromium.launch({channel: 'chrome'});
  try { for (const width of [1280, 375]) await check(browser, width); }
  finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
