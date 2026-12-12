const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve(process.argv[2])).href,dir=path.resolve(process.argv[3]||'screens');fs.mkdirSync(dir,{recursive:true});
(async()=>{const b=await chromium.launch({channel:'chrome'});try{for(const width of [1280,375]){
const ctx=await b.newContext({offline:true,viewport:{width,height:width===375?812:900},reducedMotion:'reduce'});
const p=await ctx.newPage();p.setDefaultTimeout(3500);const faults=[];p.on('pageerror',e=>{faults.push(e.message);console.log('ERROR',e.message)});p.on('console',e=>{if(e.type()==='error')faults.push(e.text())});
const nav=v=>p.evaluate(v=>KitchenRoom.navigate(v),v);
const action=async (a,v,scope='')=>{const el=p.locator((scope?scope+' ':'')+'[data-do="'+a+'"]'+(v?'[data-val="'+v+'"]':'' )+':visible').first();await el.click({timeout:2800})};
const shot=async(name,loc)=>{const file=path.join(dir,width+'-'+name+'.png');if(loc)await p.locator(loc).first().screenshot({path:file});else await p.screenshot({path:file})};
await p.goto(url+'#board');await p.locator('.mast-menu').waitFor();console.log('BOARD',width);
assert.equal(await p.locator('.step-tab').count(),3);await shot('导航','.mast');
await action('ingredient','chicken');assert.equal(await p.locator('.prep-strip + .taste-block,.taste-block').count(),1);assert.equal(await p.locator('.dose-summary').getAttribute('aria-expanded'),'false');await shot('调味收起','.dish-seasoning');await action('spices');assert(await p.locator('#seasoning-sliders').isVisible());await action('spices');await action('spices');
await p.evaluate(()=>{const s=document.querySelector('.shelf-sentinel');const sc=KitchenScrollRoot();sc.scrollTo({top:sc.scrollTop+s.getBoundingClientRect().top+90,behavior:'instant'})});await p.locator('.board-shelf.is-stuck').waitFor();const stuck=p.locator('.board-shelf.is-stuck');assert.equal(await stuck.locator('.ingredient-grid').isVisible(),false);assert(await stuck.locator('.board-picked').isVisible());assert(await stuck.locator('.shelf-find').isVisible());await shot('食材篮吸顶');console.log('SHELF');
await p.evaluate(()=>{KitchenGuide.skipTours();KitchenPet.say({key:'test',text:'看看这盘菜',target:'self',actions:[]},true)}); 
for(let i=0;i<5;i++){await p.locator('.mast-chat:visible,.pet-body:visible').first().click({timeout:2800});await p.locator('#pet-chat:visible .pet-close').click({timeout:2000});await p.locator('#pet-chat').waitFor({state:'hidden',timeout:800});}
console.log('CHAT');
await nav('diy');for(const [key,title] of [['order','看山点单'],['friend','好友盲猜'],['wish','看山心愿']]){await action('diyTab',key);assert.equal(await p.locator('.seg-tabs [aria-selected=true]').innerText(),title);await shot(title);}
await nav('demo');await action('demoMenu');await p.locator('section.meal-console[data-inline]').waitFor();assert.equal(await p.locator('.mc-card').count(),3);assert.equal(await p.locator('dialog.meal-console').count(),0);
const soup=p.locator('.mc-card').filter({hasText:'番茄牛腩汤'});await soup.locator('[data-act=start]').click();await soup.locator('[data-act=next]').click();assert.equal(await soup.getAttribute('data-wait'),'true');await shot('做菜进度');if(width===375)await soup.locator('.mc-expand').click();await soup.locator('.mc-skip-wait').click();assert.equal(await soup.getAttribute('data-wait'),'false');console.log('MEAL');
await nav('table');assert.equal(await p.locator('.dine-sweet-seat').count(),0);await shot('空餐桌');assert(await p.locator('.dine-empty-cta [data-do=serveNow]').isVisible());
await nav('plan');await action('planTab','shop');assert.equal(await p.getByText(/查看1道菜的用量/).count(),0);
console.log('SHOP',await p.locator('.swap-panel summary').allTextContents());const swap=p.locator('.purchase-item').filter({has:p.locator('.swap-panel')}).first();await swap.locator('.swap-panel summary').click();await swap.locator('[data-do=swapApply]').first().click();assert(await p.locator('.swap-tag').count()>0);
await nav('demo');await action('demoSchool');await p.locator('.school-switch [data-val=tomatoTexture]').click();await nav('plan');await action('planTab','cook');await p.locator('.meal-console [data-serve]').first().click();assert.equal(await p.locator('.dine-plate').count(),3);assert.match(await p.locator('#studio-notice').innerText(),/桌上共 3 道/);
await nav('diary');assert(await p.locator('.jr-page').count());assert.equal(await p.locator('.jr-source-book').count(),0);assert.equal(await p.locator('.plan-history > details.plan-recipe').count(),1);
await p.locator('.jr-page [data-story=note]').first().click();assert((await p.locator('#story-code').inputValue()).startsWith('#diy='));await p.locator('dialog[open] [data-story=close]').click();
await nav('book');assert.equal(await p.locator('.lib-stat').count(),2);await action('libOpen','album');assert(await p.locator('.ks-collection').isVisible());
await nav('garden');assert.equal(await p.locator('#gd-wallet b').innerText(),'80');
const stage=p.locator('.gd-map');await stage.waitFor();await p.locator('[data-gd=harvest]').first().click();await p.locator('#gd-wallet .gds-shop-link').click();await p.locator('[data-gd=shelf][data-id=yard]').first().click();await p.locator('[data-gd=exchange][data-id=picnic]').click();console.log('GARDEN',await p.locator('#gd-tools').innerText().then(s=>s.slice(0,100)));
await p.locator('#gd-tabs [data-id=decor]').click();await p.locator('[data-gd=choose][data-id=picnic]').last().click();const actor=await p.locator('.gl-kanshan').boundingBox();await p.mouse.click(actor.x+actor.width/2,actor.y+actor.height-3);await p.locator('#gd-tabs [data-id=seeds]').click();await p.locator('#gd-ground [data-piece=picnic]').waitFor({state:'attached'});await shot('庭院垫与看山','#gd-view');
await p.locator('.gd-shed-toggle').click();assert.equal(await p.locator('.gd-shed').getAttribute('data-open'),'false');await p.locator('.gd-shed-toggle').click();
assert.equal(await p.evaluate(()=>localStorage.getItem('kitchen.garden.hint')),'1');
await p.locator('#gd-ground [data-piece=picnic]').focus();await p.keyboard.press('Enter');await p.waitForFunction(()=>document.querySelector('.gd-map')?.dataset.visiting==='picnic',null,{timeout:7000});

await nav('demo');await action('demoBlind');await p.locator('[data-do=friendAccept]:visible').click();assert.match(await p.locator('#diy-root').innerText(),/蒜香烧豆角/);
console.log('PASS',width,JSON.stringify(faults));assert.deepEqual(faults,[]);await ctx.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
