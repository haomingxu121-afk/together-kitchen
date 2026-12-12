const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const file = pathToFileURL(path.resolve(process.argv[2] || '一起厨房-Step-3-离线版.html')).href;
const output = process.argv[3];
if (output) mkdirSync(output, {recursive: true});

(async () => {
  const browser = await chromium.launch({channel: 'chrome'});
  try {
    for (const [width, height] of [[320,568], [375,812], [430,932], [667,375], [812,375], [1024,768], [1280,800]]) {
      const page = await browser.newPage({viewport: {width, height}, offline: true, hasTouch: width < 1000, reducedMotion: 'reduce'});
      const errors = [];
      page.setDefaultTimeout(6000);
      page.on('pageerror', err => errors.push(err.message));
      page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
      const nav = room => page.evaluate(room => KitchenRoom.navigate(room), room);
      const shot = async name => {
        if (output && (width === 375 || width === 1280 && name === '快速体验路线')) {
          await page.screenshot({path: path.join(output, width + '-' + name + '.png')});
        }
      };
      await page.goto(file + '#kitchen');
      await page.locator('.tt-stage').waitFor();
      await page.evaluate(() => KitchenGuide.skipTours());
      await page.locator('#preview-load').waitFor({state:'detached'});
      if (width === 375) await shot('手机首页');
      await page.locator('[data-tt="demo"]:visible').click();
      await page.locator('.demo-itinerary').waitFor();
      const route = page.locator('.route-stop');
      assert.equal(await route.count(), 3);
      for (const img of await route.locator('img').all()) {
        await img.evaluate(el => el.decode());
      }
      await shot('快速体验路线');
      await nav('table');
      const mast = page.locator('.mast');
      const feature = key => mast.locator('.mast-side [data-val="'+key+'"]');
      const chat = mast.locator('.mast-chat');
      const menu = mast.locator('.mast-menu > summary');
      const rects = [];
      for (const b of [feature('diy'), feature('garden'), chat, menu, ...await mast.locator('.mainline button').all()]) {
        const r = await b.boundingBox();
        assert(r && r.x >= 0 && r.x + r.width <= width+1 && r.height >= 32, '顶栏控件超界 '+width);
        for (const p of rects) assert(r.x>=p.x+p.width-1 || p.x>=r.x+r.width-1 || r.y>=p.y+p.height-1 || p.y>=r.y+r.height-1, '顶栏入口重叠 '+width);
        rects.push(r);
      }
      await chat.click();
      await page.locator('#pet-chat:visible .pet-close').waitFor();
      assert.equal(await chat.getAttribute('aria-expanded'), 'true');
      if (width === 375) {
        const field = page.locator('#ask-query');
        await field.fill('番茄和鸡蛋谁先下锅？');
        await field.press('Enter');
        await page.locator('#pet-chat .pet-card details').first().waitFor();
        assert.equal(await page.locator('#main-content').getAttribute('data-room'), 'table');
      }
      await page.locator('#pet-chat .pet-close').click();
      assert.equal(await chat.getAttribute('aria-expanded'), 'false');
      assert(await chat.evaluate(el=>el===document.activeElement));
      await menu.click();
      await shot('厨房菜单');
      if (width === 375) {
        const volume = mast.locator('.vol-menu');
        await volume.locator('summary').click();
        await volume.locator('[data-kitchen-music]').uncheck();
        await volume.locator('[data-kitchen-music]').check();
        assert(await volume.locator('summary').evaluate(el => getComputedStyle(el,'::before').content.includes('声音设置')));
      }
      await page.keyboard.press('Escape');
      assert.equal(await mast.locator('.mast-menu').getAttribute('open'), null);
      await menu.click();
      await mast.locator('.mast-menu-list [data-val="book"]').click();
      assert.equal(await page.locator('#main-content').getAttribute('data-room'), 'book');
      await feature('diy').click();
      await page.locator('#diy-root').waitFor();
      await feature('garden').click();
      await page.locator('#garden-root').waitFor();
      if (width === 375 || width === 1280) {
        await nav('kitchen');
        await nav('board');
        for (const name of ['豆腐','猪肉','羊肉']) {
          const id = await page.evaluate(name => Object.keys(KitchenDesign.ingredients).find(id=>KitchenDesign.ingredients[id].name===name), name);
          assert(id, name);
          await page.locator('[data-board-shelf] [data-do="ingredient"][data-val="'+id+'"]').click();
        }
        assert.equal(await mast.locator('[data-val="board"] small').textContent(),'正在配菜');
        assert.equal(await mast.locator('[data-val="plan"] small').textContent(),'0 道待做');
        await page.evaluate(()=>KitchenScrollRoot().scrollTo({top:100000,behavior:'instant'}));
        const dock = page.locator('.shelf-dock.is-visible');
        await dock.locator('.board-shelf').waitFor();
        assert(await page.locator('[data-board-shelf]').evaluate(el=>el.inert));
        assert.equal(await dock.locator('.board-picked strong').textContent(),'3 种食材');
        await shot('案板滚到底');
        await page.locator('button.board-serve:visible').first().click();
        assert.equal(await mast.locator('[data-val="plan"] small').textContent(),'1 道待做');
      }
      assert.deepEqual(errors, []);
      console.log('PASS', width+'x'+height, '顶栏 / 菜单 / 看山 / 体验路线');
      await page.close();
    }
  } finally {await browser.close();}
})().catch(err => {console.error(err);process.exitCode = 1;});
