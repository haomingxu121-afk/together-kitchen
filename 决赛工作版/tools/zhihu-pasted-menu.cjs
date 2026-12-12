const assert = require('node:assert/strict');
const {mkdir} = require('node:fs/promises');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const answer = 'https://www.zhihu.com/question/2256762428/answer/2107177875602399740';
const author = '挑剔的味蕾';
const tofuSteps = [
  '豆腐切方块，锅中少油，下入豆腐中小火煎至两面微黄定型。',
  '放入蒜片、大葱段炒出香味，提前调好万能料汁（生抽、少许老抽、蚝油、白糖、盐、味精、淀粉、清水搅匀），倒入锅中。',
  '中小火焖1分钟让豆腐吸满汤汁，大火收浓汤汁即可出锅，鲜香入味，超级下饭。',
];
const pasted = `食材：嫩豆腐、大葱、蒜

👩🏻‍🍳做法↓

${tofuSteps.join('\n\n')}

---

## 番茄炒鸡蛋

酸甜适口，汁水饱满，柔和不刺激，老少通吃
作者：${author}
链接：[${answer}](${answer})
来源：知乎
著作权归作者所有。商业转载请联系作者获得授权，非商业转载请注明出处。`;
const headerless = pasted.slice(pasted.indexOf(tofuSteps[0]));
const markdownCopy = headerless.replace('\n作者：', '\n\n\\\n\\\n作者：')
  .replace(/\n(?=链接：|来源：|著作权)/g, '\\\n');
const flatExcerpt = '分享8道新手专属快手小炒，零厨艺也能一次成功！ 青椒炒鸡蛋鲜咸清爽，青椒微脆，蛋香柔和。 [图片] 食材：青椒、鸡蛋、蒜 👩🏻‍🍳做法↓ 鸡蛋打散后炒熟。 倒入青椒丝，翻炒至断生。 倒入…';
const footer = /作者[：:]|链接[：:]|来源[：:]|著作权|转载请|注明出处|https?:\/\//;
const offlineFile = process.argv[2] || path.join(__dirname, '../一起厨房-Step-3-离线版.html');
const screenshotDir = process.argv[3];

function paste(field, text) {
  return field.evaluate((el, value) => {
    el.focus();
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', value);
    el.dispatchEvent(new ClipboardEvent('paste', {bubbles:true, cancelable:true, clipboardData}));
  }, text);
}

async function runCase(browser, url, {width, online, both, supplement = false, folded = false, text = pasted}) {
  const page = await browser.newPage({viewport:{width,height:width === 375 ? 812 : 850}, offline:!online, hasTouch:width === 375, reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  try {
    await page.goto(url+'#zhcook', {waitUntil:'domcontentloaded', timeout:60000});
    const field = page.locator('#zh-link');
    await field.waitFor();
    await page.evaluate(() => KitchenGuide.skipTours());
    const dialog = page.locator('.zh-import[open]');
    if (supplement) {
      await paste(field, answer);
      await dialog.locator('[data-import-body] h3').filter({hasText:'豆腐'}).waitFor();
      assert.equal(await dialog.getByRole('checkbox').count(), 0);
      await dialog.locator('[data-import-supplement] > summary').click();
      await dialog.locator('[data-import-extra]').fill(text);
      await dialog.locator('[data-import-parse]').click();
    } else {
      await paste(field, folded ? text.replace(/\s+/g,' ') : text);
    }

    const options = dialog.getByRole('checkbox');
    await options.nth(1).waitFor({timeout:8000});
    assert.equal(await options.count(), 2);
    const tofu = dialog.getByRole('checkbox', {name:/豆腐/});
    const egg = dialog.getByRole('checkbox', {name:/番茄.*(?:炒鸡蛋|炒蛋)/});
    const cite = dialog.locator('.pet-cite');
    assert.equal(await cite.getAttribute('href'), answer);
    assert.match(await cite.textContent(), /挑剔的味蕾/);
    const quotes = await dialog.locator('blockquote').allTextContents();
    for (const quote of quotes) assert.doesNotMatch(quote, footer);
    const confirm = dialog.locator('[data-import-confirm]');
    await tofu.check();
    await egg.check();
    if (!both) await tofu.uncheck();
    assert.equal(await confirm.isEnabled(), true);
    if (screenshotDir && !supplement) {
      await page.screenshot({path:path.join(screenshotDir, `${width}-知乎粘贴两道菜.png`)});
    }
    await confirm.click();
    await dialog.waitFor({state:'detached'});

    const rows = await page.evaluate(() => KitchenRoom.mealRows());
    assert.equal(rows.length, both ? 2 : 1);
    for (const row of rows) {
      assert.equal(row.source.url, answer);
      assert.equal(row.source.author, author);
      const ids = row.items.map(item => item.id).sort();
      const content = [row.reading?.quote, ...(row.origin?.steps || []).map(s => `${s.text} ${s.quote || ''}`)].join('\n');
      assert.doesNotMatch(content, footer);
      if (ids.includes('tofu')) {
        assert.equal(row.name, '煎豆腐');
        assert(both, '未选豆腐时不应加入这道菜');
        assert.deepEqual(ids, ['tofu']);
        assert.equal(row.origin?.numbered, false);
        assert.deepEqual(row.origin.steps.map(s => s.text), tofuSteps);
        assert.deepEqual(row.origin.steps.map(s => s.quote), tofuSteps);
        assert.doesNotMatch(content, /番茄|鸡蛋|酸甜适口/);
      } else {
        assert.equal(row.name, '番茄炒鸡蛋');
        assert.deepEqual(ids, ['egg','tomato']);
        assert.equal(row.origin?.steps?.length || 0, 0);
        assert.doesNotMatch(content, /豆腐|大葱|万能料汁/);
      }
    }
    assert.equal(rows.filter(row => row.items.some(i => i.id === 'tofu')).length, both ? 1 : 0);
    assert.deepEqual(errors, []);
    console.log(`PASS ${new URL(url).host || '离线版'} ${width}px，${text===pasted?'含食材表':'无标题无食材表'}，${supplement ? '补充原文' : '粘贴原文'}，${both ? '两道均加入' : '只加入番茄炒鸡蛋'}`);
  } finally {
    await page.close();
  }
}

async function runExcerpt(browser, url, live = false) {
  const page = await browser.newPage({viewport:{width:375,height:812},hasTouch:true,reducedMotion:'reduce'});
  try {
    let requests=0;
    if(!live) await page.route('**/api/zhihu/resolve', async route=>{
      requests++;
      assert.equal(route.request().postDataJSON().title, '');
      await route.fulfill({json:{provider:'zhihu',sources:[{url:answer,title:'知乎回答',excerpt:flatExcerpt,truncated:true}]}});
    });
    await page.goto(url+'#zhcook',{waitUntil:'domcontentloaded'});
    await page.locator('#zh-link').waitFor();
    await page.evaluate(()=>KitchenGuide.skipTours());
    const dialog=page.locator('.zh-import[open]');
    await paste(page.locator('#zh-link'),answer);
    await dialog.getByText(/知乎只返回了回答的一部分/).waitFor();
    assert.equal(await dialog.locator('[data-import-body] h3').textContent(),'青椒炒鸡蛋');
    assert.equal(await dialog.locator('[data-import-pick]').count(),0);
    assert.equal(await dialog.locator('[data-import-body] .pet-cite').getAttribute('href'),answer);
    assert.doesNotMatch(await dialog.locator('.origin-recipe blockquote').textContent(),/豆腐|8道/);
    await dialog.locator('[data-import-confirm]').click();
    assert.deepEqual(await page.evaluate(()=>KitchenRoom.mealRows()[0].items.map(i=>i.id).sort()),['egg','pepper']);

    const onlyTofu=tofuSteps.join('\n\n')+'\n作者：'+author+'\n链接：'+answer;
    await paste(page.locator('#zh-link'),onlyTofu);
    await dialog.getByText('根据你粘贴的原文识别。',{exact:true}).waitFor();
    assert.doesNotMatch(await dialog.locator('[data-import-body]').textContent(),/青椒|鸡蛋/);
    if(!live)assert.equal(requests,1,'用户粘贴菜谱时不请求另一段摘要');
    console.log('PASS '+(live?'正式站':'本机')+'截断的合集摘要只加入青椒炒鸡蛋，纯豆腐片段单独识别。');
  } finally {await page.close();}
}

async function main() {
  const {startKitchen} = await import('./serve-zhihu.mjs');
  const nativeFetch = global.fetch;
  let responses = 0;
  global.fetch = async input => {
    const u = new URL(input);
    assert.equal(u.origin + u.pathname, 'https://developer.zhihu.com/api/v1/content/question_answers');
    assert.equal(u.searchParams.get('QuestionUrl'), answer.split('/answer/')[0]);
    responses++;
    return Response.json({Code:0, Data:{Items:[{Url:answer, Title:'香煎豆腐', AuthorName:author, Summary:'豆腐切块，少油煎香。'}], Paging:{IsEnd:true}}});
  };
  let browser, server;
  try {
    if (screenshotDir) await mkdir(screenshotDir, {recursive:true});
    server = await startKitchen('fixture-only');
    browser = await chromium.launch({channel:'chrome'});
    const onlineUrl = 'http://127.0.0.1:'+server.address().port+'/';
    await runExcerpt(browser,onlineUrl);
    await runCase(browser, pathToFileURL(path.resolve(offlineFile)).href, {width:1280, online:false, both:true});
    await runCase(browser, onlineUrl, {width:375, online:true, both:false, folded:true});
    await runCase(browser, onlineUrl, {width:375, online:true, both:true, supplement:true});
    await runCase(browser, pathToFileURL(path.resolve(offlineFile)).href, {width:1280, online:false, both:true, text:markdownCopy});
    await runCase(browser, onlineUrl, {width:375, online:true, both:true, text:headerless, folded:true});
    await runCase(browser, onlineUrl, {width:375, online:true, both:false, text:markdownCopy, supplement:true});
    if (process.env.KITCHEN_LIVE_URL) {
      await runExcerpt(browser,process.env.KITCHEN_LIVE_URL,true);
      await runCase(browser, process.env.KITCHEN_LIVE_URL, {width:1280, online:true, both:true, text:markdownCopy});
      await runCase(browser, process.env.KITCHEN_LIVE_URL, {width:375, online:true, both:false, text:headerless});
    }
    assert(responses > 0, '需要实际通过本机代理读取模拟单菜摘要');
  } finally {
    global.fetch = nativeFetch;
    await browser?.close();
    if (server) await new Promise(resolve => server.close(resolve));
  }
}

main().catch(err => {console.error(err); process.exitCode = 1;});
