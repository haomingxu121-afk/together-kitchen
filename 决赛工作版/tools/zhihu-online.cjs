const assert = require('node:assert/strict');
const {chromium} = require('playwright');

(async()=>{
  const {startKitchen} = await import('./serve-zhihu.mjs');
  const nativeFetch = global.fetch;
  const question = 'https://www.zhihu.com/question/456789';
  const url = question+'/answer/123457';
  const beef = {Url:url,Title:'如何做出汤汁浓郁的西红柿炖牛肉？',AuthorName:'测试厨房',Summary:'牛腩 800 克、番茄 600 克、水 1200 毫升，小火 90 分钟。'};
  const other = {Url:question+'/answer/123456',AuthorName:'另一位作者',Title:'番茄炒蛋',Summary:'番茄切块，鸡蛋打散。'};
  const calls = [];
  global.fetch = async (input,init)=>{
    const u = new URL(input);
    assert.equal(u.origin,'https://developer.zhihu.com');
    assert.equal(init.headers.Authorization,'Bearer fixture-only');
    assert.match(init.headers['X-Request-Timestamp'],/^\d{10}$/);
    calls.push(u.pathname);
    if (u.pathname.endsWith('/question_answers')) {
      assert.equal(u.searchParams.get('QuestionUrl'),question);
      return Response.json({Code:0,Data:{Items:[other,beef],Paging:{IsEnd:true}}});
    }
    assert(u.pathname.endsWith('/zhihu_search'));
    return Response.json({Code:0,Data:{Items:[{...beef,ContentType:'answer'}]}});
  };
  const servers = [await startKitchen('fixture-only'),await startKitchen('')];
  let browser;
  try {
    browser = await chromium.launch({channel:'chrome'});
    for (const [i,server] of servers.entries()){
      const ctx = await browser.newContext({reducedMotion:'reduce',viewport:{width:i?375:1280,height:840}});
      try {
        const page = await ctx.newPage();
        const errors = [], requests = [];
        page.on('pageerror',e=>errors.push(e.message));
        page.on('request',r=>{if(r.url().includes('/api/zhihu/'))requests.push(r.url());});
        const origin = 'http://127.0.0.1:'+server.address().port;
        await page.goto(origin+'/#zhcook');
        await page.locator('#zh-link').waitFor();
        await page.evaluate(()=>KitchenGuide.skipTours());
        const preview = async value=>{
          await page.locator('#zh-link').fill(value);
          await page.locator('[data-do=zhihuAdd]').click();
        };
        await preview(url);
        const dlg = page.locator('.zh-import[open]');
        if (!i) {
          await dlg.getByText('用量来自原文',{exact:false}).first().waitFor();
          assert.equal(await dlg.locator('[data-import-pick]').count(),0);
          assert.match(await dlg.locator('.pet-cite').textContent(),/测试厨房/);
          assert.equal(await dlg.locator('.pet-cite').getAttribute('href'),url);
        } else {
          await dlg.getByText(/此站尚未配置知乎读取服务/).waitFor();
          assert(await dlg.locator('[data-import-confirm]').isDisabled());
          await dlg.locator('[data-import-extra]').fill(beef.Title+'\n'+beef.Summary);
          await dlg.locator('[data-import-parse]').click();
        }
        await dlg.locator('[data-import-confirm]').click();
        const result = await page.evaluate(()=>{
          const dish = KitchenRoom.mealRows()[0], plan = KitchenDesign.makePlan(dish,1);
          return [plan.name,plan.minutes,plan.water,dish.source.url,dish.source.basis];
        });
        assert.deepEqual(result,['番茄炖牛腩',90,210,url,i?'pasted':'excerpt']);
        if (!i) {
          await preview(question);
          await dlg.locator('[data-import-pick]').selectOption('1');
          assert.equal(await dlg.locator('.pet-cite').getAttribute('href'),url);
          await dlg.locator('[data-import-close]').first().click();
          await page.locator('[name=dishQuery]').fill('牛腩');
          await page.getByRole('button',{name:'找菜谱'}).click();
          await page.locator('[data-find-pick]').click();
          await dlg.getByText('用量来自原文',{exact:false}).first().waitFor();
          assert.equal(await dlg.locator('.pet-cite').getAttribute('href'),url);
          await dlg.locator('[data-import-close]').first().click();
          await preview(question+'/answer/999999');
          await dlg.getByText(/没有返回与这条链接对应的摘要/).waitFor();
          assert(await dlg.locator('[data-import-confirm]').isDisabled());
          assert.equal(requests.filter(u=>u.endsWith('/resolve')).length,4);
        }
        assert.deepEqual(errors,[]);
        console.log(i?'PASS missing credentials → paste excerpt → tray (375px)':'PASS linked answer, question picker, search → preview → tray (1280px)');
      } finally {await ctx.close();}
    }
    assert(calls.includes('/api/v1/content/question_answers') && calls.includes('/api/v1/content/zhihu_search'));
  } finally {
    global.fetch = nativeFetch;
    await browser?.close();
    for (const server of servers) server.close();
  }
})().catch(err=>{console.error(err);process.exitCode=1});
