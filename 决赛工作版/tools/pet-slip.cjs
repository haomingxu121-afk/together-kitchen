const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try {
  for(const [width,height] of [[1280,860],[375,812]]){
   const page=await browser.newPage({viewport:{width,height},offline:true,hasTouch:width<760});
   const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   page.setDefaultTimeout(5000);
   await page.goto(pathToFileURL(path.resolve('一起厨房-Step-3-离线版.html')).href+'#board');
   await page.waitForFunction(()=>window.KitchenRoom);
   await page.evaluate(()=>{KitchenGuide.skipTours();KitchenRoom.navigate('board')});
   const click=sel=>page.locator(sel).first().click();
   const add=id=>click('[data-do=ingredient][data-val='+id+']');
   const toggle=page.locator('.tray-toggle');
   if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
   await page.evaluate(()=>KitchenRoom.navigate('demo'));
   await click('[data-do=demoMenu]');await page.evaluate(()=>KitchenRoom.navigate('board'));
   await add('egg');
   const opener=page.locator('.mast-chat:visible,.kanshan-pet .pet-body:visible').first();
   const times=[];
   for(let i=0;i<5;i++){
    await opener.click();await page.locator('.pet-panel').waitFor({state:'visible'});
    const start=Date.now();await click('.pet-close');await page.locator('.pet-panel').waitFor({state:'hidden',timeout:800});times.push(Date.now()-start);
   }
   await opener.click();
   await page.evaluate(()=>{window.originalSlip=document.querySelector('.pet-card')});
   const partner=page.locator('[data-slip-action^="partner:"]');
   assert((await partner.count())>=2);
   const opts=await partner.evaluateAll(x=>x.map(n=>n.dataset.slipAction));await partner.nth(Math.max(0,opts.indexOf('partner:tomato'))).click();
   await page.waitForFunction(()=>document.querySelector('.pet-status').textContent.includes('、'));
   assert(await page.evaluate(()=>window.originalSlip===document.querySelector('.pet-card')&&document.querySelectorAll('.pet-card').length===1));
   await click('.pet-apply');await click('[data-slip=taste]');
   assert.equal(await page.locator('[data-slip-action^="preset:"]').count(),4);
   const meter=()=>page.locator('.taste-meter .meter-row i').evaluateAll(nodes=>nodes.map(n=>n.style.getPropertyValue('--v')));
   await click('[data-slip-action="preset:bold"]');
   const bold=await meter();
   await click('[data-slip=taste]');await click('[data-slip-action="preset:lean"]');
   assert.notDeepEqual(await meter(),bold);
   await click('.pet-bell');assert.equal(await page.locator('.pet-bell').getAttribute('aria-pressed'),'true');await click('.pet-bell');
   await click('[data-slip=source]');
   console.log('source',width,await page.locator('.pet-card').innerText());
   await click('.pet-close');await opener.click();await click('[data-slip=taste]');
   await page.waitForTimeout(650);
   const rects=await page.evaluate(()=>{
    const box=s=>document.querySelector(s).getBoundingClientRect().toJSON();
    return {panel:box('.pet-panel'),tray:box('.tray-bar'),grip:box('.tray-toggle'),cells:box('.tray-cells'),wood:box('.tray-in')};
   });
   console.log(width,'5 closes ms',times,'panel y',rects.panel.top,'tray gap',rects.tray.top-rects.panel.bottom,'grip x',rects.grip.left,'cells x',rects.cells.left);
   assert(rects.tray.top-rects.panel.bottom>=(width>760?15:5));if(width<=760)assert(rects.panel.top>=height*.5);
   assert(rects.grip.right<=rects.cells.left+1);
   await page.screenshot({path:path.join('现场截图',width+'-看山晨光便签.png')});
   await page.locator('#ask-query').fill('鸡蛋先下锅吗');await page.locator('#ask-query').press('Enter');
   await page.waitForFunction(()=>document.querySelector('.pet-card-text').textContent!=='我来看看这道菜。'&&document.querySelector('.pet-card .pet-tag').textContent==='看山回信');
   await click('.pet-close');
   await page.evaluate(()=>KitchenRoom.navigate('plan'));
   await click('[data-do=planTab][data-val=shop]');
   const groceries=page.locator('.plan-box .buy-row');
   assert(await groceries.count()>5);
   assert.equal(await groceries.count(),await groceries.locator('img.buy-ico').count());
   assert.equal(await page.locator('.plan-box').first().evaluate(n=>getComputedStyle(n).maskImage),'none');
   const beef=page.locator('.purchase-item').filter({has:page.locator('strong',{hasText:'牛腩'})});
   assert.match(await beef.first().textContent(),/切块焯水/);
   await page.evaluate(()=>KitchenRoom.navigate('diy'));
   assert.equal(await page.locator('details.diy-dessert,[data-ks-order]').count(),0);assert(await page.locator('.diy-ticket.is-locked').count());
   await page.evaluate(()=>KitchenRoom.navigate('diary'));
   assert(await page.locator('[data-room=diary] .diary-empty').count());assert(await page.locator('.season-basket').count());
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
