const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

const source = process.argv[2] || '一起厨房-Step-3-离线版.html';
const output = process.argv[3];
const url = /^https?:/.test(source) ? source : pathToFileURL(path.resolve(source)).href;
async function measureFood(page, bytes, boxes) {
 return page.evaluate(async ({data, boxes}) => {
  const img = new Image();
  img.src = 'data:image/png;base64,' + data;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d'); ctx.drawImage(img, 0, 0);
  return boxes.map(([x, y, w, h]) => {
   const rgba = ctx.getImageData(x, y < 0 ? canvas.height + y : y, w, h).data;
   let count = 0;
   for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] > 128 && Math.max(rgba[i], rgba[i+1], rgba[i+2]) - Math.min(rgba[i], rgba[i+1], rgba[i+2]) > 55) count++;
   }
   return count;
  });
 }, {data: bytes.toString('base64'), boxes});
}

// Repaint the live board SVG at the actual export coordinates, then compare
// those pixels, including translucent paint edges, to the downloaded PNG.
async function compareBoardPixels(page, bytes, drawIndex, paper) {
 return page.evaluate(async ({png, drawIndex, paper}) => {
  const draw = drawnDishes.at(drawIndex);
  if (draw?.images.length !== 1 || draw.images[0] !== boardPictures[0]) throw Error('导出的青椒炒蛋画源与案板不同');
  const surface = () => {
   const c = document.createElement('canvas');
   c.width = draw.width;
   c.height = draw.height;
   return c.getContext('2d');
  };
  const expected = surface(), actual = surface();
  const ref = await kitchenLoadArtImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(boardSVG));
  const exported = await kitchenLoadArtImage('data:image/png;base64,' + png);
  expected.fillStyle = paper;
  expected.fillRect(0, 0, draw.width, draw.height);
  expected.drawImage(ref, ...draw.rect);
  actual.drawImage(exported, 0, 0);
  const [x, y, w, h] = draw.rect;
  const area = [Math.ceil(x), Math.ceil(y), Math.floor(w)-1, Math.floor(h)-1];
  const reference = expected.getImageData(...area).data;
  const result = actual.getImageData(...area).data;
  let different = 0;
  for (let i = 0; i < reference.length; i += 4) {
   if (reference[i] !== result[i] || reference[i+1] !== result[i+1] || reference[i+2] !== result[i+2]) different++;
  }
  return {pixels:reference.length / 4, different};
 }, {png:bytes.toString('base64'), drawIndex, paper});
}

(async () => {
 const browser = await chromium.launch({channel: 'chrome'});
 try {
  const page = await browser.newPage({offline: url.startsWith('file:'), reducedMotion:'reduce'});
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.goto(url + '#board');
  await page.waitForFunction(() => window.KitchenRoom);
  await page.evaluate(() => {
   KitchenGuide.skipTours();
   window.drawnLines = [];
   window.drawnDishes = [];
   const drawImage = CanvasRenderingContext2D.prototype.drawImage;
   CanvasRenderingContext2D.prototype.drawImage = function(image, ...args) {
    const prefix = 'data:image/svg+xml;charset=utf-8,';
    if (image.src?.startsWith(prefix)) {
     const svg = new DOMParser().parseFromString(decodeURIComponent(image.src.slice(prefix.length)), 'image/svg+xml');
     const images = Array.from(svg.querySelectorAll('image'), element => element.getAttribute('href'));
     if (images.some(src => !src?.startsWith('data:image/'))) throw Error('导出菜图包含未内联图片');
     drawnDishes.push({images, rect:args, width:this.canvas.width, height:this.canvas.height});
    }
    return drawImage.call(this, image, ...args);
   };
   const draw = CanvasRenderingContext2D.prototype.fillText;
   CanvasRenderingContext2D.prototype.fillText = function(line, ...args) {
    if (this.canvas.width === 1080 && this.font.includes('36px')) drawnLines.push(line);
    return draw.call(this, line, ...args);
   };
  });
  const act = name => page.locator('[data-do="' + name + '"]:visible').first().click();
  const nav = name => page.evaluate(n => KitchenRoom.navigate(n), name);
  async function serve(name, ids, vessel, technique) {
   await page.evaluate(({name,ids,vessel,technique}) => {
    const dish = {...KitchenDesign.createDish(), name, vessel, items:ids.map(id => ({id,prep:'none'}))};
    if (technique) KitchenTechnique.apply(dish, technique);
    KitchenRoom.adoptDish(dish, '');
   }, {name,ids,vessel,technique});
   if (name === '青椒炒蛋') {
    await page.locator('.preview-card [data-art] svg').waitFor();
    await page.evaluate(async () => {
     const images = document.querySelectorAll('.preview-card [data-art] svg image');
     window.boardPictures = await Promise.all(Array.from(images, image => kitchenArtDataURL(image.getAttribute('href'))));
     const board = document.querySelector('.preview-card [data-art] svg').cloneNode(true);
     board.style.removeProperty('width');
     board.style.removeProperty('height');
     board.querySelectorAll('image').forEach((image, i) => image.setAttribute('href', boardPictures[i]));
     window.boardSVG = new XMLSerializer().serializeToString(board);
    });
   }
   await act('plate'); await nav('plan'); await act('serveNow');
  }
  async function save(action, name) {
   const [download] = await Promise.all([page.waitForEvent('download'), action()]);
   const bytes = await fs.readFile(await download.path());
   if (output) { await fs.mkdir(output, {recursive:true}); await fs.writeFile(path.join(output,name),bytes); }
   return bytes;
  }
  await serve('青椒炒蛋',['pepper','egg'],'plate','stirfry');
  await page.locator('.dine-food svg').first().waitFor();
  assert(await page.evaluate(async () => {
   const images = document.querySelector('.dine-food svg').querySelectorAll('image');
   const pictures = await Promise.all(Array.from(images, image => kitchenArtDataURL(image.getAttribute('href'))));
   return boardPictures.length === 1 && pictures.length === 1 && boardPictures[0] === pictures[0];
  }), '青椒炒蛋案板和餐桌应使用同一张整菜插画');
  await nav('diary'); await act('zhihuDiary');
  const preview = page.locator('.zh-card img');
  await preview.waitFor();
  assert(await preview.evaluate(async i => {await i.decode();return i.naturalWidth===1080;}));
  if (output) {
   await fs.mkdir(output, {recursive:true});
   await preview.scrollIntoViewIfNeeded();
   await page.screenshot({path:path.join(output, '问答卡预览.png')});
  }
  const question = await save(() => page.locator('[data-zh=save]').click(), '日记问答卡-青椒炒蛋.png');
  const previewBytes = await preview.evaluate(async img => {
   const canvas=document.createElement('canvas'); canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
   canvas.getContext('2d').drawImage(img,0,0); return canvas.toDataURL().split(',')[1];
  });
  const qaBox = [[400,-380,280,155]];
  const [qPixels] = await measureFood(page, question, qaBox);
  const qaMatch = await compareBoardPixels(page, question, -1, '#f4f1e4');
  assert(qaMatch.pixels > 1000 && qaMatch.different === 0, '问答卡成品和案板像素差异 ' + JSON.stringify(qaMatch));
  assert(qPixels>1000, '问答卡菜图区域为空 '+qPixels);
  assert.deepEqual(await measureFood(page,Buffer.from(previewBytes,'base64'),qaBox), [qPixels]);
  assert(!(await page.evaluate(()=>drawnLines.some(line=>/^[，。！？；：、…）】」』”’]/u.test(line)))));
  await page.locator('[data-zh=close]').click();
  await serve('葱烧豆腐',['tofu'],'plate','braise');
  await serve('番茄牛腩汤',['brisket','tomato'],'pot','soup');
  await serve('香蕉奶昔',['banana'],'cup');
  const poster = await save(() => act('poster'), '我的一桌菜-整桌下载.png');
  const posterMatch = await compareBoardPixels(page, poster, -4, '#fffaf0');
  assert(posterMatch.pixels > 1000 && posterMatch.different === 0, '整桌图和案板菜品像素差异 ' + JSON.stringify(posterMatch));
  const counts = await measureFood(page, poster, [[100,247,365,230],[615,247,365,230],[100,735,365,230],[615,735,365,230]]);
  assert(counts.every(n=>n>1000), '整桌菜品图有空白 '+counts);
  await page.evaluate(() => {
   const dish = KitchenRoom.mealRows()[0];
   const doc = new DOMParser().parseFromString(dishArtMarkup(dish, {compact:true}), 'image/svg+xml');
   const asset = doc.querySelector('image').getAttribute('href');
   KitchenPortable.images[asset] = 'data:image/webp;base64,AAAA';
  });
  await act('zhihuShare');
  await page.locator('.zh-loading').filter({hasText:'这台设备画不了图'}).waitFor();
  assert(await page.locator('[data-zh=save]').isDisabled());
  assert.equal(await page.locator('.zh-card img').count(),0);
  assert.deepEqual(errors, []);
  console.log('PASS question preview / saved PNG',qPixels,'table PNG',counts,'reference pixels',qaMatch,posterMatch);
 } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
