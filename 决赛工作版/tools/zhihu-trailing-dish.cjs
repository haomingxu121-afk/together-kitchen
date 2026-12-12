const assert = require('node:assert/strict');
const {mkdir} = require('node:fs/promises');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const answer = 'https://www.zhihu.com/question/2256762428/answer/2107177875602399740';
const steps = [
  '鸡胸肉切条，少许盐、生抽抓匀腌制十分钟。',
  '少油下锅，中小火把鸡肉煎至两面金黄微焦。',
  '撒上孜然、辣椒粉、蒜末，大火快速翻拌均匀，香味瞬间出来，简单又好吃，干饭必备。'
];
const recipe = ['食材：鸡胸肉、孜然粒、辣椒粉、蒜', '👩🏻‍🍳做法↓', ...steps].join('\n\n');
const pasted = recipe + '\n\n手撕包菜' + answer;
const escaped = pasted.replaceAll('\n', '\\\n').replace(answer, answer.replace(/[:.]/g, '\\$&'));
const folded = pasted.replace(/\s+/g, ' ');
const single = recipe + '\n\n' + answer;
const eggSteps = [
  '鸡蛋加少许盐打散，下锅炒熟盛出备用。',
  '锅底留油，蒜末爆香，倒入切好的青椒丝，大火翻炒至断生。',
  '倒入炒好的鸡蛋，加少许生抽、盐调味，快速翻拌均匀就能出锅，清爽不油腻，老少皆宜。'
];
const description = '干香孜然、微咸微辣，肉质紧实超解馋';
const eggAndChicken = ['👩🏻‍🍳做法↓', ...eggSteps, '孜然鸡胸肉\n' + description + answer].join('\n\n');
const eggMarkdown = eggAndChicken.replaceAll('\n','\\\n').replace(answer,answer.replace(/[:.]/g,'\\$&'));
const cases = [
  {width:1280, text:pasted, want:['chicken','cabbage'], label:'两道全选'},
  {width:375, text:pasted, want:['cabbage'], label:'只选包菜'},
  {width:375, text:escaped, want:['chicken'], label:'转义链接，只选鸡肉'},
  {width:375, text:folded, want:['chicken','cabbage'], label:'换行折叠，两道全选'},
  {width:375, text:single, want:['chicken'], label:'只粘鸡肉原文，显示单菜'},
  {width:1280, text:eggAndChicken, want:['egg','chicken'], eggFirst:true, label:'青椒炒鸡蛋与孜然鸡胸肉全选'},
  {width:375, text:eggAndChicken, want:['chicken'], eggFirst:true, label:'仅选带描述的孜然鸡胸肉'},
  {width:375, text:eggMarkdown, want:['egg'], eggFirst:true, label:'Markdown 转义仅选青椒炒鸡蛋'},
  {width:1280, text:eggAndChicken.replace(/\s+/g,' '), want:['egg','chicken'], eggFirst:true, label:'折叠换行，两道食材和描述独立'}
];

async function run(browser, target, spec, images) {
  const page = await browser.newPage({viewport:{width:spec.width,height:spec.width===375?812:850},
    hasTouch:spec.width===375, reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    const url = new URL(target);
    url.hash='zhcook';
    await page.goto(url.href, {waitUntil:'domcontentloaded', timeout:60000});
    const input = page.locator('#zh-link');
    await input.waitFor();
    await page.evaluate(() => KitchenGuide.skipTours());
    await input.evaluate((field,text)=>{
      field.focus();
      const clipboardData = new DataTransfer();
      clipboardData.setData('text/plain',text);
      field.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData}));
    },spec.text);

    const dialog = page.locator('.zh-import[open]');
    await dialog.locator('.pet-cite').waitFor({timeout:12000});
    assert.equal(await dialog.locator('.pet-cite').getAttribute('href'),answer);
    const confirm = dialog.locator('[data-import-confirm]');
    const boxes = dialog.getByRole('checkbox');
    if(spec.text===single) {
      assert.equal(await boxes.count(),0);
    } else {
      assert.equal(await boxes.count(),2,'粘贴片段应拆为两道菜');
      assert.equal(await confirm.isEnabled(),false);
      const expectNames = spec.eggFirst
        ? {egg:/青椒炒(?:鸡)?蛋/, chicken:/孜然鸡胸肉/}
        : {chicken:/鸡/, cabbage:/手撕包菜/};
      for(const [id,name] of Object.entries(expectNames)){
        const box = dialog.getByRole('checkbox',{name});
        assert.equal(await box.count(),1,'勾选项名称应对应这道菜');
        if(spec.eggFirst) {
          const item = dialog.locator('.zh-menu-item').filter({has:page.getByRole('checkbox',{name})});
          assert.match(await item.innerText(),id==='egg'?/原文做法\s*3\s*步/:/未识别到原文步骤/);
        }
        if(spec.want.includes(id))await box.check();
        assert.equal(await box.isChecked(),spec.want.includes(id));
      }
      if(images && (spec.text===pasted || spec.text===eggAndChicken)){
        await page.screenshot({path:path.join(images,`${spec.width}-${spec.label}.png`)});
      }
    }
    assert.equal(await confirm.isEnabled(),true);
    await confirm.click();
    await dialog.waitFor({state:'detached'});
    const rows = await page.evaluate(()=>KitchenRoom.mealRows());
    assert.deepEqual(rows.map(r=>r.items.map(i=>i.id).sort()),spec.want.map(id=>id==='egg'?['egg','pepper']:[id]));
    for(const row of rows) {
      assert.equal(row.source.url,answer);
      if(spec.eggFirst && row.items.some(i=>i.id==='egg')){
        assert.deepEqual(row.origin?.steps.map(s=>s.quote),eggSteps);
        assert.deepEqual(row.origin.steps.map(s=>s.text),eggSteps);
        assert.doesNotMatch(row.reading?.quote || '',/鸡胸肉|孜然|肉质紧实/);
      } else if(spec.eggFirst){
        assert.equal(row.name,'孜然鸡胸肉');
        assert.equal(row.reading?.quote?.trim(),description);
        assert.equal(row.origin?.steps.length || 0,0,'风味描述不能成为作者步骤');
      } else if(row.items[0].id==='chicken'){
        assert.notEqual(row.technique,'cold','原文中的煎鸡肉不能识别为凉拌');
        assert.deepEqual(row.origin?.steps.map(s=>s.quote),steps);
        assert.doesNotMatch(row.reading?.quote || '',/包菜/);
      } else {
        assert.equal(row.name,'手撕包菜');
        assert.equal(row.origin?.steps.length || 0,0);
        assert.doesNotMatch(row.reading?.quote || '',/鸡|腌制|孜然|辣椒粉/);
      }
    }
    assert.deepEqual(errors,[]);
    console.log(`PASS ${spec.width}px ${spec.label}`);
  } finally { await page.close(); }
}

(async()=>{
  const input = process.argv[2] || path.join(__dirname,'../一起厨房-Step-3-离线版.html');
  const target = /^https?:\/\//.test(input) ? input : pathToFileURL(path.resolve(input)).href;
  const images = process.argv[3];
  if(images)await mkdir(images,{recursive:true});
  const browser = await chromium.launch({channel:'chrome'});
  try {
    for(const spec of cases)await run(browser,target,spec,images);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
