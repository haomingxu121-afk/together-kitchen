const {chromium}=require('playwright'), assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 const ctx=await browser.newContext({offline:true,viewport:{width:1280,height:900},reducedMotion:'reduce'});
 const page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
 const open=async(p,file)=>{await p.goto(pathToFileURL(path.resolve(file)).href+'#board');await p.waitForFunction(()=>window.KitchenRoom&&window.KitchenKnowledge?.status()==='ready');};
 await open(page,process.argv[2]);
 const data=await page.evaluate(()=>{
 const T=KitchenTechnique,D=KitchenDesign,Z=KitchenZhihu;
 function dish(ids,t){const d={items:ids.map(id=>({id,prep:'none'})),vessel:t==='soup'?'pot':'plate'};T.apply(d,t);return d;}
 const url='https://www.zhihu.com/question/1/answer/1',title='如何做出汤汁浓郁的西红柿炖牛肉？';
 const quote='牛腩 800 克、番茄 600 克、水 1200 毫升，小火 90 分钟。番茄分两次下。';
 const take=r=>({...r.dish,source:{url:r.url,title:r.title,author:'回归测试样例',basis:'excerpt',dishName:r.name},origin:r.origin});
 const d1=dish(['tomato','beef'],'braise'),d2=dish(['tomato','beef'],'soup');d2.items[1].cut='slices';d2.items[1].method='poach';
 const d3=dish(['tomato','beef'],'stirfry');d3.items[1].cut='cubes';
 const d4=take(Z.fromModel({mode:'extract',source:{url,title,excerpt:quote}},url));
 const d5=take(Z.fromText('红烧肉\n'+url));
 const d6=dish(['ribs','potato','bokchoy'],'braise'),fish=dish(['seabass'],'steam');
 const d7=dish(['tomato','egg'],'stirfry');
 const dishes=[d1,d2,d3,d4,d5,d6,fish,d7];window.fixtureDishes=dishes;
 return {quote,plans:dishes.map(d=>{const p=D.makePlan(d,1);return {name:p.name,t:d.technique,flavor:d.flavor,minutes:p.minutes,water:p.water,rows:p.groceries.map(g=>[g.name,g.qty,g.unit]),steps:p.steps.map(s=>s.title+' '+s.text),refs:p.zhihuTips,measured:p.sourceMeasured,warning:p.warning,items:d.items}})};
 });
 const [braise,soup,wrong,imported,red,ribs,fish,eggs]=data.plans;
 assert.match(braise.name,/番茄炖牛/);assert(braise.minutes>=90&&braise.water>0);assert.equal(braise.items[1].cut,'cubes');assert.match(braise.steps.join(' '),/先下牛肉.*后下番茄/);
 assert.match(soup.steps.join(' '),/关火前滑熟牛肉.*2 分钟/);
 assert.match(wrong.warning,/炒不烂/);
 assert.equal(imported.name,'番茄炖牛腩');assert.equal(imported.t,'braise');assert.equal(imported.minutes,90);assert.equal(imported.measured,true);
 for(const [name,expected] of [['牛腩',140],['番茄',105],['水',210]])assert.equal(imported.rows.find(r=>r[0]===name)?.[1],expected);
 assert(!imported.refs?.includes('tomato-even-wedges'));assert(!imported.steps.join('').includes('分两次下'));
 assert.equal(red.t,'braise');assert.equal(red.flavor,'redbraise');assert(red.steps.some(s=>s.startsWith('炒糖色')));assert(!red.measured);
 assert.match(ribs.steps.join(' '),/先下猪排骨.*后下土豆.*关火前加入上海青/);assert(fish.steps.some(s=>s.startsWith('隔水蒸')));
 assert.equal(eggs.name,'番茄炒蛋');assert(eggs.refs?.length);
 const legacy=p=>p.evaluate(()=>[['tomato','egg'],['brisket','potato'],['cucumber']].map((ids,k)=>{
 const d={items:ids.map(id=>{const g=KitchenDesign.ingredients[id];return {id,cut:g.cuts[0].id,method:g.methods[0].id,prep:'none'}}),...(k===1?{vessel:'pot'}:{})},p=KitchenDesign.makePlan(d,2);
 return {name:p.name,minutes:p.minutes,water:p.water,rows:p.groceries,steps:p.steps.map(({title,text,minutes})=>[title,text.split('〔知乎经验')[0],minutes])};
 }));
 const old=await ctx.newPage();await open(old,process.argv[3]);assert.deepEqual(await legacy(page),await legacy(old));await old.close();
 console.log(JSON.stringify(data.plans,null,1));
 const dir=path.resolve(process.argv[4]||'现场截图');fs.mkdirSync(dir,{recursive:true});
 const ev=(fn,arg)=>page.evaluate(fn,arg);
 const act=async(a,v)=>{const loc=page.locator('[data-do="'+a+'"]'+(v?'[data-val="'+v+'"]':'')+':visible').first();await loc.click({timeout:4500});};
 const shot=async(n,selector)=>{const l=page.locator(selector).first();await l.scrollIntoViewIfNeeded();await l.screenshot({path:path.join(dir,n+'.png')});};
 await ev(()=>{KitchenGuide.skipTours();KitchenRoom.adoptDish(window.fixtureDishes[3],'');});
 const minus=page.locator('[data-do=people][data-val="-1"]:visible').first();if(await minus.count()&&await minus.isEnabled())await minus.click();
 await act('recipe');const dlg=page.locator('#studio-dialog');
 assert.match(await dlg.innerText(),/用量来自原文/);assert.equal(await dlg.locator('[data-src="verified"] blockquote').innerText(),data.quote);
 await shot('01-原文要点与一人用量','#studio-dialog');
 await shot('02-炖牛腩步骤与经验归属','#studio-dialog .recipe-steps');
 await page.keyboard.press('Escape');await ev(()=>KitchenRoom.adoptDish(fixtureDishes[1],''));
 await act('recipe');await shot('03-汤锅牛肉薄片最后滑熟','#studio-dialog .recipe-steps');await page.keyboard.press('Escape');
 await ev(()=>KitchenRoom.adoptDish(fixtureDishes[0],''));await act('technique','stirfry');await act('technique','braise');
 assert.equal(await page.locator('#board-work-area > :first-child').getAttribute('data-pet'),'technique');
 await page.locator('.prep-chip-more').first().click();assert.equal(await page.locator('.opt-more .opt-line').count(),3);
 await shot('04-案板整菜炖烧与食材调节','.compact-board');
 const template=await page.locator('#board-work-area').evaluate(node=>[node.firstElementChild.outerHTML,node.querySelector('.opt-more').outerHTML]);
 if(process.env.UPDATE_DOM_SLOTS==='1'){
  const slots=path.resolve(__dirname,'../opus-dom-slots.txt'),old=fs.readFileSync(slots,'utf8');
  const start=old.indexOf('【1 处理食材】');
  fs.writeFileSync(slots,'【4 更多调节 · .prep-card 末尾】\n'+template[1].replace(/></g,'>\n<')+'\n\n【13 整道菜技法 · #board-work-area 首个子元素】\n'+template[0].replace(/></g,'>\n<')+'\n\n'+old.slice(start));
 }
 await ev(()=>KitchenRoom.adoptDish({items:[]},''));
 for(const [id,label] of [['tomato','番茄'],['beef','牛肉']]){
  await page.locator('#pantry-search').fill(label);await act('ingredient',id);
 }
 const selected=page.locator('.dish-technique [aria-pressed=true]');
 assert.equal(await selected.getAttribute('data-val'),'braise');await act('technique','stirfry');
 await act('undo');assert.equal(await selected.getAttribute('data-val'),'braise');
 await page.reload();await page.waitForFunction(()=>window.KitchenRoom);
 assert.equal(await selected.getAttribute('data-val'),'braise');
 await ev(()=>{const Z=KitchenZhihu,url='https://www.zhihu.com/question/1/answer/1',r=Z.fromText('西红柿炖牛肉\n牛腩 800 克、番茄 600 克、水 1200 毫升，小火 90 分钟。\n'+url);KitchenRoom.adoptDish({...r.dish,source:{url,title:'西红柿炖牛肉',basis:'pasted'}},'');});
 await act('plate');assert((await ev(()=>KitchenRoom.mealRows())).some(d=>d.reading&&d.technique==='braise'&&d.items.some(i=>i.part==='牛腩')));
 const extras=await ev(()=>{
  const T=KitchenTechnique,Z=KitchenZhihu,D=KitchenDesign;
  const url='https://www.zhihu.com/question/1/answer/2',r=Z.fromText('番茄炒蛋\n'+url);
  r.dish.source={url,title:'番茄炒蛋'};const other=D.makePlan(r.dish,1);
  const card=KitchenKnowledge.card('tomato-even-wedges');r.dish.source.url=card.source.url;
  const same=D.makePlan(r.dish,1);
  const food={items:[{id:'beef',part:'牛腱'},{id:'tomato'}]};
  const m=T.measures('牛腱约1斤，番茄0.3千克，水0.75升，小火1.5小时',food);
  return {other:other.otherAnswers.map(x=>x.id),inside:other.zhihuTips,same:same.zhihuTips,m};
 });
 assert(extras.other.length&&extras.inside.length===0&&extras.same.length);
 assert.equal(extras.m.rows.beef.qty,500);assert.equal(extras.m.rows.water.qty,750);assert.equal(extras.m.minutes,90);
 await ev(()=>KitchenRoom.navigate('zhcook'));
 const pasted='如何做出汤汁浓郁的西红柿炖牛肉？ - 测试厨房的回答 - 知乎\nhttps://www.zhihu.com/question/1/answer/3\n牛腩 800 克、番茄 600 克、水 1200 毫升，小火 90 分钟。';
 await page.locator('#zh-link').fill(pasted);await act('zhihuAdd');
 const confirm=page.getByRole('button',{name:'放进备菜台',exact:true});
 await confirm.waitFor();assert.match(await page.locator('dialog[open]').last().innerText(),/答主的要点/);
 await confirm.click();
 const staged=await ev(()=>KitchenRoom.mealRows().find(d=>d.source?.url.endsWith('/3')));
 assert(staged&&staged.source.author==='测试厨房'&&staged.reading.minutes===90&&staged.name==='番茄炖牛腩');
 const additional=await ev(()=>{
  const T=KitchenTechnique,D=KitchenDesign,Z=KitchenZhihu;
  const make=(ids,t)=>{const d={items:ids.map(id=>({id,prep:'none'}))};T.apply(d,t);return d;};
  const long=make(['beef','potato'],'braise');long.items[0].cut='slices';
  const leaf=make(['bokchoy','ribs'],'braise');leaf.items[0].method='simmer';
  const named=Z.fromText('红烧肉 - 厨房测试员的回答 - 知乎\\nhttps://www.zhihu.com/question/1/answer/1');
  const combos=[];
  for(const [id,g] of Object.entries(D.ingredients)){
   if(!g.tier)continue;
   for(const t of Object.keys(T.labels)){
    const d=make([id],t);if(t==='soup')d.vessel='pot';
    try{const p=D.makePlan(d,1);if(!p.steps.length||!p.name||p.steps.some(s=>!s.text))combos.push(id+' '+t);}catch(e){combos.push(id+' '+t+' '+e.message);}
   }
  }
  return [T.warning(long),T.warning(leaf),named.author,combos];
 });
 assert.match(additional[0],/肉会柴/);assert.match(additional[1],/叶子会煮烂/);assert.equal(additional[2],'厨房测试员');assert.deepEqual(additional[3],[]);
 assert.deepEqual(errors,[]);console.log('PASS E1–E8, UI and four screenshots');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
