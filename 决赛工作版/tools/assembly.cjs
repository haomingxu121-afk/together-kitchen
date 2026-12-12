const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path'), fs = require('node:fs'), assert = require('node:assert/strict');
const file = pathToFileURL(path.resolve(process.argv[2])).href, output = process.argv[3] || '现场截图';
fs.mkdirSync(output, { recursive: true });
(async () => {
 const browser = await chromium.launch({ channel:'chrome' });
 try {
 for(const width of [1280,375]){
  const ctx=await browser.newContext({ offline:true, viewport:{width,height:width===375?812:900} });
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const go=v=>p.evaluate(v=>KitchenRoom.navigate(v),v);
  const shot=async name=>{await p.waitForTimeout(450);await p.screenshot({path:path.join(output,width+'-'+name+'.png')})};
  await p.goto(file+'#kitchen');await p.locator('.tt-stage').waitFor();await p.locator('#preview-load').waitFor({state:'detached'});await shot('首页');
  await p.evaluate(()=>KitchenGuide.skipTours());await go('choose');await shot('做法双卡');
  const visual=()=>{const n=document.querySelector('.mode-card'),s=getComputedStyle(n,'::before');return [s.filter,s.backgroundColor,s.backgroundImage.slice(0,60)]};
  const normal=await p.evaluate(visual);assert(normal[0].includes('wc-edge'));assert(normal[1]!=='rgba(0, 0, 0, 0)'||normal[2]!=='none');
  await p.evaluate(()=>document.documentElement.classList.add('wc-off'));assert(!(await p.evaluate(visual))[0].includes('wc-edge'));
  await p.evaluate(()=>document.documentElement.classList.remove('wc-off'));
  await p.evaluate(()=>{const d={vessel:'plate',items:[{id:'tomato',prep:'none'},{id:'beef',prep:'none'}]};KitchenTechnique.apply(d,'braise');KitchenRoom.adoptDish(d,'')});
  await p.locator('.dish-technique').evaluate(el=>el.scrollIntoView({block:'start'}));await shot('案板两段流');
  await p.locator('#board-work-area').screenshot({path:path.join(output,width+'-备料与味道细节.png')});
  const timing=await p.evaluate(()=>new Promise(resolve=>{const times=[];let last=0;function frame(t){if(last)times.push(t-last);last=t;window.scrollBy(0,5);if(times.length===90){times.sort((a,b)=>a-b);resolve({median:times[45],p95:times[85],max:times[89]})}else requestAnimationFrame(frame)}requestAnimationFrame(frame)}));
  await go('demo');await p.locator('[data-do=demoMenu]').click();await p.locator('.mc-card').first().waitFor();
  await p.locator('.meal-console').evaluate(el=>el.scrollIntoView({block:'start'}));await shot('并行跟做');
  await go('plan');await p.locator('[data-do=planTab][data-val=shop]').click();await shot('本餐计划与采购小票');
  await p.locator('[data-do=planTab][data-val=cook]').click();await p.locator('.meal-console [data-serve]').first().click();await shot('餐桌三道菜');
  await go('diary');await p.locator('.jr-page').first().waitFor();await shot('日记手账');
  await go('garden');await p.locator('.gd-workspace > .gd-shed-toggle').waitFor();await shot('菜园庭院');
  assert.equal(await p.locator('#garden-root > .mote-layer > i').count(),12);
  assert.deepEqual(errors,[]);console.log('断网 Chrome',width,JSON.stringify(timing));await ctx.close();
 }
 if(process.argv[4]){
 const p=await browser.newPage(),errors=[],bad=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('response',r=>{if(r.status()>=400)bad.push(r.url())});
 await p.goto(process.argv[4]+'#kitchen');await p.waitForFunction(()=>window.KitchenRoom);await p.locator('#preview-load').waitFor({state:'detached'});
 console.log('拆分版首页',await p.evaluate(()=>({FCP:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,loaded:performance.getEntriesByType('resource').length,assets:performance.getEntriesByType('resource').filter(x=>x.name.endsWith('.webp')).length})));
 for(const v of ['choose','board','sweet','garden','diy','demo']){await p.evaluate(v=>KitchenRoom.navigate(v),v);await p.waitForTimeout(250)}
 await p.locator('[data-do=demoMenu]').click();await p.locator('.meal-console [data-serve]').first().click();await p.locator('.dine-plate').first().waitFor();
 await p.evaluate(()=>localStorage.setItem('assembly-test','ok'));await p.reload();await p.waitForFunction(()=>window.KitchenRoom);assert.equal(await p.evaluate(()=>localStorage.getItem('assembly-test')),'ok');
 assert.deepEqual(bad,[]);assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
