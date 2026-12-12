const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const file = pathToFileURL(path.resolve(process.argv[2] || '一起厨房-Step-3-离线版.html')).href;
const output = process.argv[3];
if (output) fs.mkdirSync(output, { recursive:true });
(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    for (const [width,height] of [[320,568],[375,812],[430,932],[812,375],[1280,800]]) {
      const phone = width < 1000;
      const page = await browser.newPage({viewport:{width,height}, offline:true, hasTouch:phone, reducedMotion:'reduce'});
      page.setDefaultTimeout(5000);
      const faults = [];
      page.on('pageerror', e=>faults.push(e.message));
      page.on('console', m=>{if(m.type()==='error') faults.push(m.text())});
      const nav = room=>page.evaluate(room=>KitchenRoom.navigate(room),room);
      const shot = async name=>{
        if (output && [375,812,1280].includes(width)) await page.screenshot({path:path.join(output,width+'-'+name+'.png')});
      };
      await page.goto(file+'#choose');
      await page.waitForFunction(()=>window.KitchenRoom);
      await page.evaluate(()=>KitchenGuide.skipTours());
      const cards = await page.locator('.mode-card').evaluateAll(nodes=>nodes.map(el=>[el.offsetWidth,el.offsetHeight,getComputedStyle(el).borderBottomColor]));
      assert.deepEqual(cards[0].slice(0,2),cards[1].slice(0,2));
      assert(cards.every(c=>!c[2].includes('0, 0, 0, 0')));
      await shot('做法双卡');
      for(const room of ['board','zhcook','room','plan','diy','garden','table','diary','book','knowledge','sweet','demo','fridge']){
        await nav(room);
        if (!phone) continue;
        const geometry = await page.evaluate(()=>{
          const d=document.documentElement,m=document.querySelector('#main-content');
          return [d.scrollWidth<=innerWidth,d.scrollHeight<=innerHeight+1,m.scrollWidth<=m.clientWidth+1,document.querySelector('.mast').offsetHeight/innerHeight];
        });
        assert(geometry.slice(0,3).every(Boolean),width+' '+room+' '+geometry);
        assert(geometry[3]<=.15);
        if(room==='room') {
          const boxes=await page.locator('.hub-say,.hub-spot').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().toJSON()));
          for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
            const a=boxes[i],b=boxes[j];assert(a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1,'厨房入口重叠');
          }
          await shot('手绘厨房');
        }
      }
      await nav('board');
      await page.locator('[data-do=ingredient][data-val=egg]').click();
      await page.locator('[data-do=ingredient][data-val=cucumber]').click();
      const threshold=await page.evaluate(()=>{
        const sc=KitchenScrollRoot(),top=sc===document.scrollingElement?0:sc.getBoundingClientRect().top;
        return Math.ceil(document.querySelector('.shelf-sentinel').getBoundingClientRect().bottom-top+sc.scrollTop);
      });
      let initialHeight;
      for(const delta of [-3,3,-3,3,30]){
        const result=await page.evaluate(async target=>{
          const sc=KitchenScrollRoot();sc.scrollTo({top:target,behavior:'instant'});
          await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
          const dock=document.querySelector('.shelf-dock'), shelf=document.querySelector('[data-board-shelf]');
          const activeRows=[dock,shelf].filter(n=>!n.inert && getComputedStyle(n).visibility==='visible');
          return [sc.scrollTop,sc.scrollHeight,dock.inert,activeRows.map(n=>n.querySelector('.board-picked strong').textContent)];
        },threshold+delta);
        initialHeight??=result[1];
        assert(Math.abs(result[0]-threshold-delta)<2,'吸顶时滚距跳变 '+result);
        assert.equal(result[1],initialHeight);
        assert.equal(result[2],delta<0);
        assert.deepEqual(result[3],['2 种食材'],'完整食材篮与快捷栏应始终只有一行可见、可操作的已选食材');
      }
      await page.evaluate(()=>KitchenScrollRoot().scrollTo({top:100000,behavior:'instant'}));
      const dock=page.locator('.shelf-dock.is-visible');
      const atEnd=await dock.locator('.board-shelf').boundingBox();
      assert(atEnd && atEnd.y>=-1 && atEnd.y<=height*.16);
      await shot('滚动到底的食材篮');
      await dock.locator('.shelf-find').click();
      assert(await page.locator('#pantry-search').evaluate(n=>n===document.activeElement));
      await page.locator('#pantry-search').fill('番茄');
      assert(await page.locator('[data-do=ingredient][data-val=tomato]').isVisible());
      if(phone){
        await page.evaluate(()=>KitchenPet.say({key:'mobile-layout',text:'手机聊天入口测试'},true));
        assert(!await page.locator('.pet-bubble').isVisible());
        await page.locator('.mast-chat').click();
        await page.locator('#pet-chat .pet-close').click();
        await page.locator('#pet-chat').waitFor({state:'hidden'});
        for(let i=0;i<2;i++){
          await page.locator('.tray-toggle').click();await page.waitForTimeout(80);
          assert(await page.evaluate(()=>document.querySelector('main#main-content').getBoundingClientRect().bottom<=document.querySelector('.tray-toggle').getBoundingClientRect().top+1));
        }
        await nav('zhcook');
        await page.locator('#zh-link').fill('土豆炖牛腩 https://www.zhihu.com/question/1/answer/3');
        await page.locator('[data-do=zhihuAdd]').click();
        const dialog=page.locator('.zh-import[open]');
        await dialog.locator('.zh-map td').first().waitFor();
        await dialog.locator('.zh-import-scroll').evaluate(n=>n.scrollTop=n.scrollHeight);
        const action=await dialog.locator('[data-import-confirm]').boundingBox();
        assert(action.y>=0 && action.y+action.height<=height);
        await shot('知乎导入');
        await dialog.locator('[data-import-close]').first().click();
        await page.evaluate(()=>KitchenSweet.browse());
        const form=await page.locator('.sweet-catalog label').first().evaluate(n=>{
          const r=document.createRange();r.selectNodeContents(n.firstChild);
          const i=n.querySelector('input').getBoundingClientRect();return [r.getBoundingClientRect().bottom,i.top,i.width];
        });
        assert(form[0]<=form[1] && form[2]>200);
        await shot('公开食谱索引');
        await page.locator('#sweet-sources [data-close]').click();
      }
      assert.deepEqual(faults,[]);console.log('PASS',width,height,'threshold',threshold,'scrollHeight',initialHeight);
      await page.close();
    }
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
