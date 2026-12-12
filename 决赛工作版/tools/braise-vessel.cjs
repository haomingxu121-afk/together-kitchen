const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {resolve,join}=require('node:path');
const {pathToFileURL}=require('node:url');
const {mkdirSync}=require('node:fs');

(async()=>{
 const source=pathToFileURL(resolve(process.argv[2]||'一起厨房-Step-3-离线版.html')).href;
 const shots=process.argv[3];
 const browser=await chromium.launch({channel:'chrome'});
 try{
  for(const width of [1280,375]){
   const ctx=await browser.newContext({viewport:{width,height:width===375?740:900},offline:true,reducedMotion:'reduce'});
   const page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(source+'#board');
   await page.waitForFunction(()=>window.KitchenRoom && window.KitchenTechnique);
   await page.evaluate(()=>{KitchenGuide.skipTours();KitchenRoom.adoptDish({items:[],vessel:'plate'},'');});
   const search=page.locator('#pantry-search');
   await search.fill('羊肉');
   await page.locator('[data-do=ingredient][data-val=lamb]').click();
   await page.locator('[data-do=technique][data-val=braise]').click();
   const card=page.locator('.preview-card');
   await card.locator('.art-window > svg[data-vessel-art=pot]').waitFor();
   assert.match(await card.innerText(),/慢炖羊肉/);
   assert.deepEqual(await card.locator('svg[data-vessel-art=pot] > [data-vessel-layer]').evaluateAll(nodes=>nodes.map(n=>n.dataset.vesselLayer)),['back','food','front']);
   assert.equal(await card.locator('[data-plate-well]').count(),0);
   assert(await card.locator('[data-vessel-layer=food] [data-plated-food]').count());
   if(shots&&width===1280){
    mkdirSync(shots,{recursive:true});
    await card.screenshot({path:join(shots,'慢炖羊肉.png')});
   }
   const tests=await page.evaluate(async()=>{
    const dish={items:[{id:'lamb'}],technique:'braise',vessel:'plate'};
    KitchenTechnique.apply(dish,'braise');
    const names=(xml,query)=>[...xml.querySelectorAll(query)].map(n=>n.getAttribute('data-vessel-layer'));
    const parser=new DOMParser(),parse=s=>parser.parseFromString(s,'image/svg+xml');
    const exported=parse(await dishArtSVG(dish));
    const pot=KitchenAssets.vessel('pot'),saved=KitchenPortable.images[pot.back];
    let fallback;
    try{
     delete KitchenPortable.images[pot.back];
     fallback=parse(dishArtMarkup(dish));
    }finally{KitchenPortable.images[pot.back]=saved;}
    const hints=[['beef',''],['pork',''],['chicken','鸡肉'],['chicken',''],['beef','牛腩'],['beef','牛腱'],['belly',''],['ribs',''],['lambribs','']].map(([id,part])=>KitchenTechnique.partHint({id,part},'stirfry'));
    return {layers:names(exported,'[data-vessel-layer]'),plate:!!exported.querySelector('[data-plate-well]'),valid:!exported.querySelector('parsererror'),
     fallbackPlate:fallback.querySelectorAll('[data-plate-well]').length,fallbackPot:!!fallback.querySelector('[data-vessel-layer]'),hints};
   });
   assert.deepEqual(tests,{layers:['back','food','front'],plate:false,valid:true,fallbackPlate:1,fallbackPot:false,hints:['牛肉可选里脊或牛柳','猪肉可选里脊','鸡肉可选鸡胸','','','','','','']});
   await page.evaluate(()=>{
    const d={items:[{id:'shrimp'},{id:'chicken'}],vessel:'plate'};
    KitchenTechnique.apply(d,'stirfry');KitchenRoom.adoptDish(d,'');
   });
   assert.doesNotMatch(await card.innerText(),/可选/);
   assert.match(await card.innerText(),/鸡.*虾|虾.*鸡/s);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'braised lamb, single-vessel export/fallback, shrimp + chicken breast hints');
   await ctx.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
