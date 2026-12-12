const {chromium}=require('playwright'), fs=require('fs'),{pathToFileURL}=require('url');
(async()=>{const browser=await chromium.launch({channel:'chrome'});try{
const page=await browser.newPage({offline:true,reducedMotion:'reduce'});page.setDefaultTimeout(5000);
await page.goto(pathToFileURL(require('path').resolve(process.argv[2])).href+'#board');await page.waitForSelector('[data-do=ingredient]');
const out=[], nav=v=>page.evaluate(v=>KitchenRoom.navigate(v),v),act=(a,v)=>page.evaluate(([a,v])=>{let n=document.querySelector('[data-do="'+a+'"]'+(v?'[data-val="'+v+'"]':''));if(!n)throw Error(a+' '+v);n.click()},[a,v]);
async function grab(title,s){out.push('【'+title+'】');for(const sel of s){let h=await page.evaluate(sel=>{let n=document.querySelector(sel)?.cloneNode(true);if(!n)throw Error(sel);for(let el of [n,...n.querySelectorAll('*')]){for(let a of [...el.attributes])if(a.value.includes('data:image')||a.value.length>2000)el.setAttribute(a.name,el.dataset?.portableSrc||'assets/example.webp')}return n.outerHTML},sel);out.push(h.replaceAll('><','>\n<'))}out.push('')}
await act('ingredient','chicken');await act('prepChip','chicken');await grab('1a 更多调节',['.opt-more']);await grab('1 处理食材',['[data-pet=cut]','.opt-line:has([data-do=prep])','[data-pet=method]']);
await grab('2a 调味摘要',['.dose-summary']);await act('spices');await grab('2 整道调味',['#flavor-choices','#inline-taste','.dose-row']);
await act('plate');await act('ingredient','tomato');await act('plate');await grab('5 顶部导航',['.step-tab','.side-tab','.mast-menu']);await grab('6 备菜台',['button.tray-cell','.tray-balance']);await nav('plan');await grab('3 采购清单',['.shop-shelf h3','.purchase-item','.purchase-meta details','.staple-shelf']);await grab('4 本餐计划',['.plan-view .mode-switch']);
await nav('demo');await act('demoMenu');await grab('9a 待开始',['.mc-card[data-state=waiting]']);
const soup=page.locator('.mc-card').filter({hasText:'番茄牛腩汤'});await soup.locator('[data-act=start]').click();await grab('9b 正在做',['.mc-card[data-state=active]']);await soup.locator('[data-act=next]').click();await grab('9c 等待中',['.mc-card[data-wait=true]']);
await page.evaluate(()=>KitchenJournal.record(KitchenRoom.mealRows()[0]));await nav('diary');await grab('7 日记',['.jr-page']);await nav('book');await grab('8 收藏册',['#main-content .page-heading','.empty-book','.ks-play-panel:has(.ks-collection)>summary']);await nav('garden');await grab('10 菜园',['.gd-detail','.gd-tabs']);
fs.writeFileSync(process.argv[3],out.join('\n'));}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
