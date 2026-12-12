const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { mkdir } = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const local = pathToFileURL(path.resolve(process.argv[2] || '一起厨房-Step-3-离线版.html')).href;
const web = process.argv[3], out = process.argv[4];
const referenceHash = '91c14c80990888ad445cfd88428c19920999dd78f80ced1265d74db2c9ceabaf';

async function visit(browser, url, width, options = {}) {
  const diary = options.route === 'diary', reduced = !!options.reduced;
  const page = await browser.newPage({
    offline: url.startsWith('file:'), viewport: {width, height: width === 375 ? 812 : 800},
    hasTouch: width === 375, deviceScaleFactor: 1, reducedMotion: reduced ? 'reduce' : 'no-preference'
  });
  try {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    page.setDefaultTimeout(15000);
    await page.addInitScript(() => {
      window.openingPhases = [];
      const collect = () => {
        const label = document.querySelector('#preview-load .load-label');
        if (!label) return;
        const phase = parseInt(label.textContent, 10);
        if (Number.isFinite(phase) && phase !== window.openingPhases.at(-1)) window.openingPhases.push(phase);
      };
      new MutationObserver(collect).observe(document, {subtree:true, childList:true, characterData:true});
    });
    await page.goto(url + (diary ? '#diary' : '#kitchen'), {waitUntil:'commit'});
    if (!reduced) {
      const label = page.locator('#preview-load .load-label');
      await label.filter({hasText:'30%'}).waitFor();
      if (width === 375 && out && url === local && !diary) {
        await mkdir(out, {recursive:true});
        await page.screenshot({path:path.join(out,'开场动画-手机.png')});
      }
      const art = await page.locator('#preview-load img').evaluate(img => {
        const frame = img.getBoundingClientRect();
        return {
          src:img.currentSrc, w:img.naturalWidth, h:img.naturalHeight,
          fits:frame.left >= -1 && frame.right <= innerWidth + 1 && frame.top >= -1 && frame.bottom <= innerHeight + 1,
          motion: [...document.querySelectorAll('#preview-load .vapor path')].map(p => getComputedStyle(p).animationName)
        };
      });
      const bytes = art.src.startsWith('data:') ? Buffer.from(art.src.split(',')[1],'base64') : await (await page.request.get(art.src)).body();
      assert.equal(createHash('sha256').update(bytes).digest('hex'), referenceHash, '附件原画');
      assert(art.w > 0 && art.h > 0 && art.fits);
      assert(art.motion.length === 3 && art.motion.every(name => name !== 'none'));
    } else {
      const vapor = page.locator('#preview-load .vapor path').first();
      await vapor.waitFor({state:'attached'});
      assert.equal(await vapor.evaluate(path => getComputedStyle(path).animationName), 'none');
    }
    await page.locator('#preview-load').waitFor({state:'detached'});
    const phases = await page.evaluate(() => window.openingPhases);
    if (!reduced) assert.deepEqual(phases, [0,30,60,90,100]);
    if (diary) {
      await page.locator('#main-content[data-room="diary"]').waitFor();
    } else {
      await page.getByRole('button',{name:'开始做饭'}).click();
      await page.locator('#main-content[data-room="choose"] .mode-card').first().waitFor();
    }
    assert.deepEqual(errors, []);
    console.log('通过', width, url.startsWith('file:') ? '离线' : 'Pages', diary ? '日记' : '首页→做法双卡', reduced ? '减少动态' : '原画与蒸汽', phases.join('/'));
  } finally { await page.close(); }
}

async function unavailable(browser, url) {
  const page = await browser.newPage();
  try {
    await page.route('**/kitchen-data.json', route => route.abort('failed'));
    await page.goto(url + '#kitchen', {waitUntil:'domcontentloaded'});
    await page.locator('#preview-load').getByText(/未能启动|加载失败|重新打开|重试/).first().waitFor({timeout:8000});
    assert.equal(await page.locator('button[data-tt=board]:visible').count(),0);
    console.log('通过 Pages 加载失败提示');
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    for (const url of [local,web].filter(Boolean)) {
      await visit(browser,url,375);
      await visit(browser,url,1280);
      await visit(browser,url,375,{route:'diary',reduced:true});
    }
    if (web) await unavailable(browser,web);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
