const assert = require('node:assert/strict');
const {mkdir} = require('node:fs/promises');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const {short, flat} = require('./fixtures/zhihu-flattened-recipes.json');

const answer = 'https://www.zhihu.com/question/2256762428/answer/2107177875602399740';
const author = '挑剔的味蕾';
const cabbageDescription = '酸辣开胃，脆爽回甘，咸中带微酸，越嚼越香';
const noMarkup = /https?:\/\/|<img\b|data-original-token|zh-lightbox-thumb|著作权归作者|来源：知乎|作者：/i;
const shortMenu = [
  {
    name: '孜然鸡肉', ingredient: 'chicken', inferred: true,
    steps: [
      '少油下锅，中小火把鸡肉煎至两面金黄微焦。',
      '撒上孜然、辣椒粉、蒜末，大火快速翻拌均匀，香味瞬间出来，简单又好吃，干饭必备。'
    ]
  },
  {name: '手撕包菜', ingredient: 'cabbage', description: cabbageDescription, steps: []}
];
const flatMenu = [
  {
    name: '手撕包菜', ingredient: 'cabbage', description: cabbageDescription,
    steps: [
      '包菜用手撕成小块，洗净沥干水分。',
      '油热爆香蒜末和干辣椒，倒入包菜大火快速翻炒。',
      '炒至菜叶变软，加生抽、少许陈醋、盐、白糖调味，大火翻炒入味，酸辣爽口，配米饭绝了。'
    ]
  },
  {
    name: '蒜香小炒肉', ingredient: 'pork', side: 'pepper', description: '咸香入味、蒜香十足，肉片软嫩不柴，超级下饭',
    steps: [
      '瘦肉切片，加少许生抽、淀粉抓匀腌5分钟更嫩。',
      '锅中油热，下入肉片快速滑炒至变色盛出。',
      '留底油爆香大量蒜片、青椒，倒回肉片，加盐、少许蚝油翻炒均匀即可出锅，做法极简，味道超香。'
    ]
  },
  {
    name: '葱烧豆腐', ingredient: 'tofu', partial: true, description: '咸鲜浓郁，豆腐滑嫩吸汁，葱香突出，醇厚不腻',
    steps: ['豆腐切方块，锅中少油，下入豆腐中小火煎至两面微黄定型。']
  }
];
const escaped = flat.replace(/<img\b[^>]*>/g, tag => tag.replace(/[<>_\-.]/g, '\\$&'));
const rich = flat.split(/\n+/).map(line => '<p>' +
  line.replaceAll(answer, '<a href="' + answer + '">原回答</a>') + '</p>').join('');
const notes = ['这是我家餐桌的常客，妈妈常做', '全家人都爱，带饭很合适', '每周回家爸爸都会做给我吃'];
const everydayMenu = flatMenu.map((dish, i) => ({...dish, description:notes[i]}));
const everyday = flatMenu.reduce((text, dish, i) => text.replace(dish.description, notes[i]), flat);
const repeated = flat.replace('手撕包菜' + cabbageDescription,
  '## 手撕包菜\n妈妈常做的家常菜。\n\n' + '手撕包菜' + cabbageDescription);
// One wide responsive source set per picture puts the tofu section beyond 12k characters.
const long = flat.replace(/<img src="([^"]+)"/g, (match, src) => {
  const widths = Array.from({length:60}, (_, i) => 300 + i * 20);
  return match + ' srcset="' + widths.map(w => src + '&width=' + w + ' ' + w + 'w').join(', ') + '"';
});
assert(long.indexOf('葱烧豆腐') > 12000);
const cases = [
  {id:'short-all', width:1280, text:short, menu:shortMenu, select:[0,1], shot:true},
  {id:'short-chicken', width:375, text:short, menu:shortMenu, select:[0]},
  {id:'short-cabbage', width:375, text:short, menu:shortMenu, select:[1]},
  {id:'flat-all', width:375, text:flat, menu:flatMenu, select:[0,1,2], shot:true},
  {id:'flat-cabbage', width:1280, text:flat, menu:flatMenu, select:[0]},
  {id:'flat-pork', width:375, text:flat, menu:flatMenu, select:[1]},
  {id:'flat-tofu', width:1280, text:flat, menu:flatMenu, select:[2]},
  {id:'flat-escaped', width:375, text:escaped, menu:flatMenu, select:[0,2]},
  {id:'flat-long', width:1280, text:long, menu:flatMenu, select:[1,2]},
  {id:'clipboard-html', width:375, text:rich, mime:'text/html', menu:flatMenu, select:[0,1,2]},
  {id:'everyday-descriptions', width:375, text:everyday, menu:everydayMenu, select:[0,1,2]},
  {id:'repeated-dish-with-steps', width:1280, text:repeated, menu:flatMenu, select:[0,1,2]}
];

function verifyRecipe(row, dish, menu, expectedAuthor) {
  const ids = row.items.map(i => i.id);
  assert(ids.includes(dish.ingredient), dish.name + ' 应有自己的主料');
  if (dish.side) assert(ids.includes(dish.side), dish.name + ' 应保留配菜');
  if (dish.partial) assert.equal(row.origin?.partial, true, dish.name + ' 的原文只有第一步');
  assert.equal(row.source.url, answer);
  assert.equal(row.source.author || '', expectedAuthor);
  const steps = row.origin?.steps || [];
  assert.deepEqual(steps.map(s => s.quote), dish.steps, dish.name + ' 的原句');
  assert.deepEqual(steps.map(s => s.text), dish.steps, dish.name + ' 的跟做步骤');
  const quote = row.reading?.quote || '';
  assert.doesNotMatch(quote, noMarkup);
  if (dish.description) {
    if (dish.steps.length) assert(quote.includes(dish.description), dish.name + ' 的口味描述');
    else assert.equal(quote.trim(), dish.description);
  }
  for (const other of menu.filter(r => r !== dish)) {
    assert(!ids.includes(other.ingredient), dish.name + ' 混入了另一道的主料');
    for (const phrase of [other.name, other.description, ...other.steps].filter(Boolean)) {
      assert(!quote.includes(phrase), dish.name + ' 混入了另一道的原文');
    }
  }
}

async function run(browser, target, sample, shots) {
  const isPhone = sample.width === 375;
  const expectedAuthor = sample.text.includes('作者：' + author) ? author : '';
  const page = await browser.newPage({
    viewport:{width:sample.width, height:isPhone ? 812 : 850},
    hasTouch:isPhone, offline:target.protocol === 'file:', reducedMotion:'reduce'
  });
  const sourceImages = [], errors = [];
  const sourceImage = /^https?:\/\/(?:[^/]+\.)?zhimg\.com\//i;
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (sourceImage.test(request.url())) sourceImages.push(request.url());
  });
  await page.route(sourceImage, route => route.abort());
  try {
    await page.goto(target.href, {waitUntil:'domcontentloaded', timeout:60000});
    const input = page.locator('#zh-link');
    await input.waitFor();
    await page.evaluate(() => KitchenGuide.skipTours());
    await input.evaluate((field, {text,mime}) => {
      field.focus();
      const clipboardData = new DataTransfer();
      clipboardData.setData(mime, text);
      field.dispatchEvent(new ClipboardEvent('paste', {bubbles:true, cancelable:true, clipboardData}));
    }, {text:sample.text, mime:sample.mime || 'text/plain'});
    const dialog = page.locator('.zh-import[open]');
    const cite = dialog.locator('.pet-cite');
    await cite.waitFor({timeout:10000});
    assert.equal(await cite.getAttribute('href'), answer);
    if (expectedAuthor) assert((await cite.innerText()).includes(expectedAuthor));
    const items = dialog.locator('.zh-menu-item');
    assert.deepEqual(await items.locator('label strong').allTextContents(), sample.menu.map(r => r.name));
    assert.doesNotMatch(await dialog.textContent(), /<img\b|data-original-token|zh-lightbox-thumb/i);
    assert.equal(await dialog.locator('img[src*="zhimg.com"], [srcset*="zhimg.com"], a[href*="zhimg.com"]').count(), 0);
    const submit = dialog.locator('[data-import-confirm]');
    assert.equal(await submit.isEnabled(), false);
    for (const [index, dish] of sample.menu.entries()) {
      const item = items.nth(index);
      const box = item.getByRole('checkbox', {name:new RegExp(dish.name)});
      assert.equal(await box.isEnabled(), true);
      assert.equal(await box.isChecked(), false);
      const label = await item.locator('label').innerText();
      assert(label.includes(dish.steps.length ? '原文做法 ' + dish.steps.length + ' 步' : '未识别到原文步骤'), label);
      if (dish.inferred) assert(label.includes('暂拟'), label);
      if (sample.select.includes(index)) await box.check();
    }
    assert.equal(await submit.isEnabled(), true);
    if (shots && sample.shot) await page.screenshot({path:path.join(shots, sample.id + '-' + sample.width + '.png')});
    await submit.click();
    await dialog.waitFor({state:'detached'});
    const rows = await page.evaluate(() => KitchenRoom.mealRows());
    assert.deepEqual(rows.map(r => r.name), sample.select.map(index => sample.menu[index].name));
    for (const [i,index] of sample.select.entries()) verifyRecipe(rows[i], sample.menu[index], sample.menu, expectedAuthor);
    assert.deepEqual(sourceImages, [], '不应请求原回答的图片');
    assert.deepEqual(errors, []);
    console.log('PASS ' + sample.width + 'px ' + sample.id);
  } finally {
    await page.close();
  }
}

(async () => {
  const filename = process.argv[2] || path.join(__dirname,'../一起厨房-Step-3-离线版.html');
  const target = /^(?:https?|file):/.test(filename) ? new URL(filename) : pathToFileURL(path.resolve(filename));
  target.hash = 'zhcook';
  const shots = process.argv[3];
  if (shots) await mkdir(shots, {recursive:true});
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const failures = [];
    for (const sample of cases) {
      try { await run(browser, target, sample, shots); }
      catch (error) {
        console.error('FAIL ' + sample.width + 'px ' + sample.id + '\n' + error.message);
        failures.push(sample.id);
      }
    }
    assert.equal(failures.length, 0, '未通过：' + failures.join(', '));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
