const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const target = process.argv[2] || '一起厨房-Step-3-离线版.html';
const url = /^https?:\/\//.test(target) ? new URL(target) : pathToFileURL(path.resolve(target));
url.hash = 'garden';

(async () => {
  const browser = await chromium.launch({channel: 'chrome'});
  try {
    const page = await browser.newPage({reducedMotion: 'reduce'});
    await page.addInitScript(() => {
      window.hostStores = [window.localStorage, window.sessionStorage];
    });
    const wallet = page.locator('#gd-wallet b');
    const progress = () => page.evaluate(() => ({
      journal: KitchenJournal.list().length,
      stars: KitchenDiy.stars().have,
      recipes: KitchenRoom.sourceRecipes().length,
      books: JSON.parse(localStorage.getItem('together-kitchen.studio-book.v1') || '[]').length,
    }));
    const empty = {journal: 0, stars: 0, recipes: 0, books: 0};

    await page.goto(url.href);
    assert.equal(await wallet.innerText(), '80');
    assert.deepEqual(await progress(), empty);
    await page.evaluate(() => KitchenGuide.skipTours());
    await page.locator('#gd-wallet .gds-shop-link').click();
    await page.locator('[data-gd="buy"][data-id="cucumber"]').click();
    await page.waitForFunction(() => document.querySelector('#gd-wallet b')?.textContent === '78');
    await page.reload();
    assert.equal(await wallet.innerText(), '78');

    await page.evaluate(() => {
      KitchenJournal.record({vessel: 'plate', items: [{id: 'cucumber', cut: 'slices', method: 'stir'}]});
      localStorage.setItem('together-kitchen.diy-levels.v1', JSON.stringify({stars: {'1-1': {one: true}}}));
      localStorage.setItem('together-kitchen.studio-book.v1', JSON.stringify([{id: 'saved', table: {}}]));
      const gardenKey = 'together-kitchen.garden.v1';
      const garden = JSON.parse(localStorage.getItem(gardenKey));
      garden.tickets = 0;
      garden.base.stars = 1;
      localStorage.setItem(gardenKey, JSON.stringify(garden));
      sessionStorage.setItem('kitchen-test', 'saved');
      for (const store of window.hostStores) {
        store.setItem('unrelated-app', 'keep');
        store.setItem('kitchen-v38:/another-kitchen/:test', 'keep');
      }
    });
    await page.reload();
    assert.equal(await wallet.innerText(), '0');
    assert.deepEqual(await progress(), {journal: 1, stars: 1, recipes: 0, books: 1});
    await page.evaluate(() => KitchenRoom.navigate('board'));
    await page.locator('.mast-menu > summary').click();
    await page.locator('.mast-settings > summary').click();
    page.once('dialog', dialog => dialog.accept());
    await Promise.all([
      page.waitForEvent('load'),
      page.locator('[data-do="clearHistory"]').click(),
    ]);
    await page.waitForFunction(() => !!window.KitchenRoom);
    assert.deepEqual(await progress(), empty);
    assert.equal(await page.evaluate(() => sessionStorage.getItem('kitchen-test')), null);
    assert.equal(await page.evaluate(() => window.hostStores.every(store =>
      store.getItem('unrelated-app') === 'keep' && store.getItem('kitchen-v38:/another-kitchen/:test') === 'keep'
    )), true);
    await page.evaluate(() => KitchenRoom.navigate('garden'));
    assert.equal(await wallet.innerText(), '80');
    console.log('PASS fresh wallet, purchase and reload, scoped reset, clean journal and challenge');
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error); process.exitCode = 1;});
