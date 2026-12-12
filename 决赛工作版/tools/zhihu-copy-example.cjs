const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const requiredText = [
  '鸡蛋加少许盐打散，下锅炒熟盛出备用。',
  '锅底留油，蒜末爆香，倒入切好的青椒丝，大火翻炒至断生。',
  '倒入炒好的鸡蛋，加少许生抽、盐调味，快速翻拌均匀就能出锅，清爽不油腻，老少皆宜。',
  '孜然鸡胸肉',
  '干香孜然、微咸微辣，肉质紧实超解馋',
  'https://www.zhihu.com/question/2256762428/answer/2107177875602399740'
];

async function check(browser, target, width, mode) {
  const context = await browser.newContext({viewport:{width,height:width===375?812:850},
    hasTouch:width===375, reducedMotion:'reduce', offline:target.startsWith('file:'),
    permissions:['clipboard-read','clipboard-write']});
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error=>errors.push(error.message));
    const url = new URL(target);
    url.hash = 'zhcook';
    await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:60000});
    const input = page.locator('#zh-link');
    await input.waitFor();
    await page.evaluate(()=>KitchenGuide.skipTours());
    // Observe the real browser API. Only the designated failure paths are overridden.
    await page.evaluate(async mode=>{
      window.clipboardAttempts = [];
      const write = navigator.clipboard.writeText.bind(navigator.clipboard);
      await write('剪贴板回归初始值');
      navigator.clipboard.writeText = async text=>{
        window.clipboardAttempts.push('writeText');
        if(mode!=='native')throw new DOMException('Denied by test','NotAllowedError');
        await write(text);
        window.clipboardAttempts.push('written');
      };
      const exec = document.execCommand.bind(document);
      document.execCommand = (command,...rest)=>{
        if(command!=='copy')return exec(command,...rest);
        window.clipboardAttempts.push('execCopy');
        return mode!=='manual' && exec(command,...rest);
      };
    },mode);
    await input.fill('测试中的原输入');
    await page.locator('button[data-do="zhihuCopyExample"]').click();
    const manual = page.locator('textarea[data-zhihu-example-manual]');
    let copied;
    if(mode==='manual'){
      await manual.waitFor();
      copied = await manual.inputValue();
      assert.deepEqual(await manual.evaluate(el=>[el.selectionStart,el.selectionEnd]),[0,copied.length]);
      assert.deepEqual(await page.evaluate(()=>window.clipboardAttempts),['writeText','execCopy']);
    } else {
      await page.waitForFunction(marker=>window.clipboardAttempts.includes(marker),mode==='native'?'written':'execCopy');
      copied = await page.evaluate(()=>navigator.clipboard.readText());
      assert.equal(await manual.isVisible(),false);
      assert.deepEqual(await page.evaluate(()=>window.clipboardAttempts),mode==='native'?['writeText','written']:['writeText','execCopy']);
    }
    for(const phrase of requiredText)assert(copied.includes(phrase),'复制的原文应包含 '+phrase);
    assert.equal(await input.inputValue(),'测试中的原输入');
    if(mode!=='manual'){
      await input.fill('');
      await input.press('ControlOrMeta+v');
      const dialog = page.locator('.zh-import[open]');
      await dialog.getByRole('checkbox',{name:/青椒炒(?:鸡)?蛋/}).waitFor({timeout:8000});
      assert.equal(await dialog.getByRole('checkbox').count(),2);
      assert.equal(await dialog.getByRole('checkbox',{name:/孜然鸡胸肉/}).count(),1);
      assert.equal(await dialog.locator('.pet-cite').getAttribute('href'),requiredText.at(-1));
    }
    assert.deepEqual(errors,[]);
    console.log(`PASS ${url.host||'file://'} ${width}px ${mode}`);
  } finally {await context.close();}
}

(async()=>{
  let browser,server;
  try {
    browser = await chromium.launch({channel:'chrome'});
    if(process.argv[2]){
      const url=new URL(process.argv[2]).href;
      await check(browser,url,1280,'native');
      await check(browser,url,375,'manual');
    } else {
      const {startKitchen} = await import('./serve-zhihu.mjs');
      server = await startKitchen('');
      const local = `http://127.0.0.1:${server.address().port}/`;
      const file = pathToFileURL(path.resolve(__dirname,'../一起厨房-Step-3-离线版.html')).href;
      await check(browser,file,1280,'native');
      await check(browser,local,375,'native');
      await check(browser,local,1280,'fallback');
      await check(browser,file,375,'manual');
    }
  } finally {
    await browser?.close();
    if(server)await new Promise(resolve=>server.close(resolve));
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
