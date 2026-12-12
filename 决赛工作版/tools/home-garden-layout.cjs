const { chromium } = require('playwright');
const assert=require('node:assert/strict'), path=require('node:path'), fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const file=pathToFileURL(path.resolve(process.argv[2]||'一起厨房-Step-3-离线版.html')).href;
const out=process.argv[3];
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  for(const [w,h] of [[320,568],[375,640],[390,844],[667,375],[1280,800]]){
   const ctx=await browser.newContext({viewport:{width:w,height:h},offline:true,reducedMotion:'reduce',colorScheme:'dark',hasTouch:w<1000});
   const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   const shot=async name=>{if(out&&w===375)await page.screenshot({path:path.join(out,name+'.png')})};
   page.setDefaultTimeout(5000);
   await page.goto(file+'#kitchen');await page.locator('.tt-stage.is-title').waitFor();
   await page.evaluate(()=>KitchenGuide.skipTours());
   for(const time of ['day','night']){
    await page.evaluate(time=>KitchenTitle.start({intro:false,time,focus:false}),time);
    await page.locator('.tt-stage.is-title').waitFor();await page.locator('.tt-kanshan-hit').click();
    const m=await page.evaluate(()=>{
     const box=s=>document.querySelector(s).getBoundingClientRect().toJSON();
     return ['.tt-actor-body','.tt-basket','.tt-menu','.tt-say','.tt-film-title'].map(box);
    });
    const [body,basket,menu,say,title]=m;
    const separate=(a,b)=>a.bottom<=b.top||a.right<=b.left||b.right<=a.left||b.bottom<=a.top;
    assert(separate(menu,body)&&separate(menu,basket),w+' menu vs character '+JSON.stringify(m));
    assert(say.bottom+8<=body.top+1 && say.x>=0 && say.y>=0 && say.right<=w+1,w+' speech vs character '+JSON.stringify(m));
    assert(separate(say,title),w+' speech vs title '+JSON.stringify(m));
    if(time==='night')await shot('首页夜间问候');
   }
   await page.evaluate(()=>KitchenRoom.navigate('board'));await page.locator('.mast-chat').click();
   await page.evaluate(()=>KitchenRoom.navigate('garden'));
   assert.equal(await page.locator('.mast-chat').count(),0);
   assert.equal(await page.locator('#pet-chat').isVisible(),false);
   const toggle=page.locator('.gd-shed-toggle'),shed=page.locator('#gd-shed');
   if(w<1000){
    assert.equal(await toggle.getAttribute('aria-expanded'),'false');
    await shot('菜园工具收起');
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'),'true');
    const map=await page.locator('#gd-view').boundingBox(),panel=await shed.boundingBox();
    assert(panel && map.y+map.height<=panel.y,'工具遮住菜畦');
    await toggle.scrollIntoViewIfNeeded();
    const r=await toggle.boundingBox();
    const x=r.x+r.width/2,y=r.y+10;
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y+44,{steps:6});await page.mouse.up();
    assert.equal(await toggle.getAttribute('aria-expanded'),'false');
    assert(!await shed.isVisible());
    await page.locator('.gds-shop-link').click();
    assert.equal(await toggle.getAttribute('aria-expanded'),'true');
    await page.locator('#gd-tabs [data-id="shop"][aria-pressed=true]').waitFor();
    await page.locator('#gd-tabs [data-id="seeds"]').click();
    await shot('菜园工具展开');
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'),'false');
   }else assert(await shed.isVisible());
   assert.deepEqual(errors,[]);console.log('PASS',w,h,'day/night home, garden controls');
   await ctx.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
