const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
async function check(browser,width,file){
 const context=await browser.newContext({offline:true,viewport:{width,height:width===375?812:900}});
 try{
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 page.setDefaultTimeout(5000);
 await page.goto(pathToFileURL(file).href+'#kitchen');
 await page.locator('[data-tt=demo]').click();await page.getByRole('heading',{name:'快速体验路线'}).waitFor();
 const nav=v=>page.evaluate(v=>KitchenRoom.navigate(v),v);
 await nav('garden');await page.locator('[data-gd=harvest]').first().click();
 await nav('board');await page.evaluate(()=>KitchenGuide.skipTours());
 const readings=await page.evaluate(()=>{
 const E=KitchenLocalEngine,D=KitchenDesign;
 const source=KitchenPortable.knowledge.sourceReview.tomatoEgg;
 const item=id=>({id,cut:D.ingredients[id].cuts[0].id,method:D.ingredients[id].methods.find(m=>m.id==='stir')?.id||D.ingredients[id].methods[0].id});
 const d={name:'家里的清炒青菜',source:{url:source.url,title:source.title},items:[item('bokchoy')],seasonings:{大蒜:4,生抽:5,香菇酱:4},swaps:{7:0},challenge:true};
 d.baseDoses={...D.makePlan({...d,swaps:undefined,seasonings:{大蒜:4,生抽:5}},2).seasoningAmounts};
 const row=KitchenJournal.record(d,{url:source.url,name:d.name,people:2});
 KitchenJournal.noteTaste(row.id,'salt');
 const delta=E.comparison(d,row),code=E.blindCode(d);
 if(!code.code)throw Error(JSON.stringify(code));
 const order=KitchenDiyShare.decode(code.code.slice(5)).order;
 const same={...order.answer,jars:Object.fromEntries(Object.keys(order.answer.jars).map(id=>[id,3]))};
 const fewer={...same,jars:{...same.jars}};delete fewer.jars[Object.keys(fewer.jars)[0]];
 const schools=E.schools.map(id=>{const p=D.makePlan({school:id,items:[item('tomato'),item('egg')]},2);return {ref:p.schoolRef.quote,qty:p.seasoningAmounts.糖,minutes:p.minutes,steps:p.steps.map(s=>s.title)}});
 const fast={vessel:'pot',name:'豆腐肉片汤',items:[item('pork'),item('tofu')]}, slow={vessel:'pot',name:'番茄牛腩汤',items:[item('brisket')],demoSimmer:true};
 const tart=KitchenSweetRecipes.dish(KitchenSweetRecipes.clean({base:'eggtart'}), 'test-tart');
 const schedule=KitchenTableSummary.schedule({people:2,dishes:[fast,slow,tart]});
 const proposals=E.suggest(d).proposals;
 return {source:order.scope,jar:Object.keys(order.answer.jars),same:KitchenFriendRules.compareAnswer(order.answer,same,order.scope).percent,
 fewer:KitchenFriendRules.compareAnswer(order.answer,fewer,order.scope).percent,edits:delta.edits.map(x=>x.kind),plot:row.plots,school:schools,notes:schedule.map(x=>[x.kind,x.note]),
 all:proposals.map(p=>[p.title,p.reason,p.applyPayload.items.length]),ledger:E.ledgerSize, id:row.id,
 memory:E.suggest(d).bubbleText};
 });
 console.log(width,JSON.stringify(readings));assert.equal(readings.source,'seasonings');assert(readings.jar.includes('shiitakeSauce'));assert.equal(readings.same,100);assert(readings.fewer<100);assert(readings.plot.includes(1));assert.deepEqual([...new Set(readings.edits)].sort(),['garden','seasoning','swap']);
 assert(readings.notes.some(([k,s])=>k==='dessert'&&s.includes('烘烤')));assert(readings.notes.some(([k])=>k==='soup'));assert(readings.notes.some(([k])=>k==='slow'));
 assert.notEqual(readings.school[0].qty,readings.school[1].qty);assert.notEqual(readings.school[0].minutes,readings.school[1].minutes);assert.equal(readings.ledger,68);assert(['上次你说偏咸，今天生抽先少放半勺？','记得你爱吃淡一点，这盘咱们轻手调。'].includes(readings.memory));assert(readings.all.length>0&&readings.all.length<=3);
 await nav('diary');assert.match(await page.locator('.diary-stamp[data-kind=garden]').first().innerText(),/第 1 畦/);
 await page.evaluate(id=>KitchenMealStories.note(id),readings.id);assert(await page.locator('dialog[open] .write-back').isVisible());assert((await page.locator('#story-code').inputValue()).startsWith('#diy='));
 await page.locator('dialog[open] [data-story=close]').click();
 for(const v of ['garden','book','board']){await page.evaluate(()=>KitchenScrollRoot().scrollTo({top:10000,behavior:'instant'}));await nav(v);assert((await page.evaluate(()=>KitchenScrollRoot().scrollTop))<5);}
 await page.waitForTimeout(400);await page.evaluate(()=>KitchenPet.say({key:'bubble-test',text:'试试这盘菜。',target:'self',actions:[]},true));
 if(!await page.locator('[data-board-shelf] .board-picked-chip').count())await page.locator('[data-do=ingredient][data-val=egg]').click();
 await page.locator('.mast-chat:visible,.kanshan-pet .pet-body:visible').first().click();
 await page.locator('.pet-quick [data-slip=partners]').click();
 const before=await page.locator('[data-board-shelf] .board-picked-chip').count();
 await page.locator('[data-slip-action^="partner:"]').first().click();
 assert.equal(await page.locator('[data-board-shelf] .board-picked-chip').count(),before+1);
 await page.locator('.pet-panel .pet-close').click();
 const timings=[];for(let i=0;i<5;i++){await page.locator('.mast-chat:visible,.pet-body:visible').first().click();const start=Date.now();await page.locator('#pet-chat:visible .pet-close').click();await page.locator('#pet-chat').waitFor({state:'hidden',timeout:800});timings.push(Date.now()-start);assert(timings.at(-1)<800);}
 const navBounds=await page.locator('.mast').evaluate(header=>[...header.querySelectorAll('.brand,.step-tab,.mast-menu>summary')].map(el=>{const r=el.getBoundingClientRect();return [r.left,r.right]}));for(let i=1;i<navBounds.length;i++)assert(navBounds[i][0]>=navBounds[i-1][1]-1);
 console.log('PASS',width,'normal motion close times (ms)',timings,'console',errors);assert.deepEqual(errors,[]);
 }finally{await context.close()}
}
(async()=>{const b=await chromium.launch({channel:'chrome'});try{for(const w of [1280,375])await check(b,w,path.resolve(process.argv[2]));}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
