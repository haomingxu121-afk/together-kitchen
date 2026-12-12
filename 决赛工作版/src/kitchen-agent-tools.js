// 同一套资料和检索供浏览器的离线回答和服务端的 Agent 工具使用。
(() => {
'use strict';
const additions = [
 ['plate-rim','plating','炒菜怎么摆盘才能凸显主料？','把菜盛在盘心，绕盘边留一圈干净的白瓷，菜本身的颜色会更突出。','原文讨论白色餐具的视觉效果，留白宽度按菜量调整。','摆盘 装盘 混合 留白 主料 盘子 颜色 盛菜','买了不后悔！16款自用高颜值平价实用餐具分享，最低只要3.8元！','bd/art/465623920','白盘与留白'],
 ['family-menu','plating','一桌饭先定哪道菜？','先选一道拿手、方便制作的主菜，再围绕主菜安排其他菜和上桌顺序。','原答针对六至八人的家庭聚餐。','聚餐 请客 主菜 菜单 配餐 宴客','筹备 6～8 人的小规模家庭聚餐需要注意什么？','bd/ans/2653618643','先确定主菜'],
 ['fruit-smoothie','drinks','草莓香蕉怎样打出浓稠的果昔？','把草莓和香蕉切小块、冻好，再和酸奶一起打细。麦片在入杯后铺到表面。','原方使用能处理冻果的破壁机，液体与用量需符合设备说明。','水果 草莓 香蕉 酸奶 冻果 冷打 果昔 奶昔 饮品 浓稠','有哪些「步骤简单、适合夏天」的自制饮品？','bd/ans/1226529930','草莓思慕雪'],
 ['fruit-juice','drinks','苹果和橙子打果饮要加什么？','这份搭配只用苹果、橙子和适量水。也可以用草莓、香蕉和牛奶做另一种奶昔。','摘记回答中列出的搭配。','苹果 橙子 鲜橙 果汁 水果 饮品 奶昔','想买一个榨汁杯，值得买吗？','bd/ans/2838752912','作者常做的果汁配方'],
 ['cookie-shape','baking','曲奇为什么可以挤花，也可以切成片？','曲奇面团可用挤注、切割等方式成型。同一批尽量保持大小与厚度一致，方便观察上色。','原答介绍成型方式，大小一致是游戏的操作建议。','饼干 曲奇 成型 烤箱 烘焙 切片 挤花','饼干的分类有哪几种？','bd/ans/3238094851','曲奇饼干的工艺分类'],
 ['cookie-butter','baking','曲奇进烤箱后花纹不清晰怎么办？','先看黄油的软化状态，再核对面团的湿度。湿性材料过多，挤出的花纹烤过后容易变平。','适用于挤花黄油曲奇。','饼干 曲奇 黄油 花纹 软化 烘焙 烤箱','基础曲奇的做法，教你做出漂亮又好吃的曲奇','zm/art/24611758','黄油与面团软硬度'],
 ['cake-set','baking','戚风蛋糕出炉后为什么会塌？','内部没有烤到定型，冷却后就可能撑不住。先核对模具尺寸和实际炉温，再调整时间。','这里只讨论戚风蛋糕。','蛋糕 烤箱 烘焙 回缩 塌陷 戚风 炉温','家用入门级烤箱选哪款好？长帝猫小易Pro和海氏C40对比评测，新手看完就知道了！','zm/art/662722052','戚风蛋糕塌陷与烘烤定型']
].map(([id,category,question,advice,limit,words,title,path,location])=>({
 id,category,question,advice,limit,keywords:words.split(' '),match:{items:[]},
 source:{title,url:'https://www.zhihu.com/tardis/'+path,location,checked:'2026-12-02'}
}));
function reviewCard(card,reviews={}){
 if(!card.source)return card;
 const review=reviews[card.id]||card.review||{status:'unverified'};
 const source={...card.source};
 if(review.url&&validSource({source:{url:review.url}}))source.url=review.url;
 if(review.status==='verified'){
  source.title=review.title||source.title;source.location=review.location||source.location;
  if(review.author)source.author=review.author;
 }
 return {...card,advice:review.advice||card.advice,limit:review.limit||card.limit,source,review,quote:review.status==='verified'?String(review.quote||''):''};
}
const validSource = card => {
 try {const u=new URL(card.source.url);return u.protocol==='https:' && /^(?:[a-z0-9-]+\.)*zhihu\.com$/i.test(u.hostname)}catch{return false}
};
const generic = /我想要|我想|想要|我要|帮我|给我|有没有|来一杯|来一份|来点|一杯|一份|的|了|吗|呢|吧|为什么|怎么|如何|怎样|这个|那个|可以|一下|做法|什么|比较|还是|的话|知乎|请问|回答|一点|一下|才能|应该/g;
function grams(text) {
 const tokens=String(text||'').replace(generic,' ').match(/[\u3400-\u9fff]{2,}|[a-z0-9]+/gi)||[];
 return [...new Set(tokens.flatMap(t=>[t,...Array.from({length:t.length-1},(_,i)=>t.slice(i,i+2))]))];
}
function search(cards, query, items=[], history=[], catalogue=globalThis.KitchenDesign?.ingredients||{}) {
 const words=grams(query), follow=/^(那|所以|然后|接着|为什么|再|它|还有|具体|换成|如果)/.test(query) || query.length<6;
 const prior=follow?grams(history.at(-1)?.q):[];
 const ids=new Set(items.map(x=>x.id));
 const context=new Set(ids);
 for(const [id,food] of Object.entries(catalogue)){
   const names=typeof food==='string'?[food]:[food.name,...(food.alias||[])];
   if(names.some(name=>name&&query.includes(name)))context.add(id);
 }
 const ranked=cards.filter(validSource).filter(c=>{
   const needed=c.match.items;
   return !context.size||!needed.length||(needed.length<=2?needed.every(id=>context.has(id)):needed.some(id=>context.has(id)));
 }).map(c=>{
   const kws=c.keywords||[], field=c.question+' '+kws.join(' ')+' '+c.advice;
   const rank=words.reduce((score,w)=>score+(kws.includes(w)?6:0)+(c.question.includes(w)?3:0)+(field.includes(w)?1:0),0);
   const matches=c.match.items.filter(id=>ids.has(id)).length;
   const previous=prior.filter(w=>field.includes(w)).length;
   const strong=words.some(w=>kws.includes(w)||c.question.includes(w));
   return {c, rank,strong,score:rank*4+matches*4+previous*2};
 }).filter(x=>x.score>0&&x.strong&&x.rank>=3).sort((a,b)=>b.score-a.score);
 const used=new Set();
 return ranked.filter(({c})=>{if(used.has(c.source.url))return false;used.add(c.source.url);return true}).slice(0,4).map(x=>x.c);
}
function liveCards(rows) {
 const seen=new Set();
 return (Array.isArray(rows)?rows:[]).filter(r=>r && typeof r.title==='string' && typeof r.url==='string' && validSource({source:r}) && !seen.has(r.url) && seen.add(r.url))
  .slice(0,6).map((r,i)=>({id:'live'+i,live:true,quote:String(r.quote||'').slice(0,160),advice:String(r.excerpt||'').slice(0,800),limit:'仅据此次检索片段',source:{title:r.title.slice(0,160),url:r.url,author:String(r.author||'').slice(0,48)}}));
}
globalThis.KitchenAgentTools={reviewCard,additions,search,validSource,liveCards};
})();
