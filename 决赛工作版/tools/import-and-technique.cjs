const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{for(const width of [1280,375]){
  const ctx=await browser.newContext({offline:true,reducedMotion:'reduce',viewport:{width,height:850}});
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.goto(pathToFileURL(path.resolve(process.argv[2])).href+'#zhcook');
  await page.waitForFunction(()=>window.KitchenRoom&&KitchenKnowledge.status()==='ready');
  await page.evaluate(()=>KitchenGuide.skipTours());
  await page.locator('#zh-link').fill('如何做出汤汁浓郁的西红柿炖牛肉？ - 测试厨房的回答 - 知乎\nhttps://www.zhihu.com/question/1/answer/3\n牛腩 800 克、番茄 600 克、水 1200 毫升，小火 90 分钟。');
  await page.locator('[data-do=zhihuAdd]').click();
  await page.getByRole('button',{name:'放进备菜台',exact:true}).click();
  const data=await page.evaluate(()=>{
   const dish=KitchenRoom.mealRows()[0],plan=KitchenDesign.makePlan(dish,1);
   const defaults=['牛腩','羊肉','排骨','五花肉','鸡腿','土豆','萝卜','番茄','豆腐','虾仁'].map(name=>TechniquePlanner.planTechnique([{name,grams:120}],'braise').minutes);
   const thin=TechniquePlanner.planTechnique([{name:'牛肉',cut:'薄片',grams:140},{name:'番茄',grams:105}],'braise');
   const soup=TechniquePlanner.planTechnique([{name:'番茄',grams:105}],'soup',{people:3});
   return {name:plan.name,technique:dish.technique,time:plan.minutes,water:plan.water,rows:plan.groceries,steps:plan.steps,defaults,thin,soup};
  });
  assert.equal(data.name,'番茄炖牛腩');assert.equal(data.technique,'braise');assert.equal(data.time,90);assert.equal(data.water,210);
  assert.equal(data.rows.find(x=>x.name==='牛腩').qty,140);assert.equal(data.rows.find(x=>x.name==='番茄').qty,105);
  assert(!JSON.stringify(data.steps).includes('番茄炒蛋'));assert.deepEqual(data.defaults,[100,80,70,70,40,30,35,22,22,12]);
  assert.equal(data.thin.cuts[0].cut,'薄片');assert(data.thin.hints.length);assert.equal(data.soup.waterMl,1050);
  assert.deepEqual(errors,[]);console.log('PASS import and planner',width);await ctx.close();
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
