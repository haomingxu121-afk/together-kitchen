// 看山挑战（DIY）的规则表。改分、改台词只改这里，不用动代码。
// 用 JS 文件而不是 JSON，这样双击打开 index.html 也能读到。
(() => {
'use strict';
const SEA=['salmon','seabass','prawn','shrimp'];
const MEAT=['pork','beef','lamb','lambribs','belly','ribs','brisket','chicken','wings','duck'];
const RAW_RISK=['pork','belly','ribs','beef','lamb','lambribs','brisket','chicken','wings','duck','shrimp','prawn','seabass'];
// The same shelf supplies the author's picker, both players' racks and the score model.
const sauce=window.KitchenSauce;
const jars={...sauce.jars};
for(const shelf of sauce.seasoningShelves)for(const [id,name,,,color] of shelf.items){
 if(!jars[id])jars[id]={name,color};
}
const substitutes={springwater:'葱姜水',beer:'啤酒',drychili:'干辣椒',whitevinegar:'白醋',potatostarch:'土豆淀粉',flour:'低筋面粉',onionbits:'洋葱碎',leek:'大葱白'};
const otherJars={...Object.fromEntries(Object.entries(substitutes).map(([id,name])=>[id,[name,'#a68d70','piece']])), 
 beanpaste:['豆瓣酱','#9e4025','paste'],ketchup:['番茄酱','#be4732','paste'],peppercorn:['花椒','#96623d','granule'],
 ricevinegar:['米醋','#caa76d','liquid'],compoundChili:['复合红油','#ad3925','liquid'],
 peanutPaste:['纯花生酱','#ab7346','paste'],nutBlend:['芝麻花生混合酱','#ac865b','paste'],
 honey:['蜂蜜','#cf9843','paste'],rocksugar:['冰糖','#e4d4a6','piece']
};
for(const [id,[name,color,form]] of Object.entries(otherJars))jars[id]={name,color,form};
function jarImage(id){
 return window.FlavorJarArt?.[id]||window.KitchenAssets.jar(id)||
  (['honey','rocksugar'].includes(id)?window.KitchenAssets.addin(id):'');
}
window.KitchenDiyRules={
 jars,jarImage,
 // 象限分界线：好吃 60、雷霆 50
 bounds:{tasty:60,thunder:50},
 // DIY 放开限制：任何食材都能选这四种做法
 extraMethods:{raw:'生吃',stew3h:'炖 3 小时',fry:'油炸',mash:'打成泥'},
 // 每样料罐在一道菜里的“常用量”（勺）。DIY 上限是常用量的 5 倍
 usual:{...Object.fromEntries(Object.keys(substitutes).map(k=>[k,1])),soy:2,vinegar:2,garlic:2,chili:2,chilioil:2,sugar:1,oyster:1,sesame:2,sesameoil:1,pepperoil:1,coriander:1,scallion:1,peanut:1,water:3,shiitakeSauce:1,
  ricewine:1,shacha:1,ginger:1,salt:1,pepper:1,chilipowder:1,sichuanpepper:1,sesameSeeds:1,starch:1,neutraloil:2,
  beanpaste:1,ketchup:2,peppercorn:1,ricevinegar:2,compoundChili:2,peanutPaste:2,nutBlend:2,honey:1,rocksugar:1},
 // 每多一勺的分量：辣、咸最重，酸、麻、甜其次，香料最轻。每一勺 = 分量 ×（1 + 已经多出的勺数 / 6），越往后越重。
 sauceWeight:{shiitakeSauce:4,chili:6.5,chilioil:6.5,soy:5,oyster:5,vinegar:4.5,pepperoil:4.5,sugar:4,sesameoil:2.5,garlic:2,sesame:2,coriander:1.5,scallion:1.5,peanut:1.5,salt:5,shacha:4,beanpaste:5,pepper:3,chilipowder:6.5,sichuanpepper:4.5,peppercorn:4.5,ricevinegar:4.5,compoundChili:6.5,ketchup:2.5,honey:4,rocksugar:4},
 // 参与“味型打架”的味道
 flavorOf:{shiitakeSauce:'salty',chili:'hot',chilioil:'hot',soy:'salty',oyster:'salty',vinegar:'sour',pepperoil:'numb',sugar:'sweet',salt:'salty',shacha:'salty',beanpaste:'salty',chilipowder:'hot',sichuanpepper:'numb',peppercorn:'numb',ricevinegar:'sour',compoundChili:'hot',honey:'sweet',rocksugar:'sweet'},
 flavorName:{hot:'辣',salty:'咸',sour:'酸',numb:'麻',sweet:'甜'},
 // 雷霆分档：看山的表情跟着变（正常 / 皱眉 / 冒汗 / 流泪 / 头顶打雷 / 晕倒）
 tiers:[[90,5,'晕倒'],[75,4,'头顶打雷'],[60,3,'流泪'],[40,2,'冒汗'],[20,1,'皱眉'],[0,0,'正常']],
 // 甜口托盘：借用破壁机的辅料
 sweets:['milk','honey','rocksugar','dates','oats','walnut','pear','apple','soy'],
 vessels:{plate:'一盘',pot:'一锅',cup:'一杯',bowl:'一碗甜品'},
 sea:SEA,meat:MEAT,
 thunder:[
  {id:'fish-in-cup',name:'鱼进杯',group:'器皿越界',pts:35,mood:'cry',line:'鱼腥味的奶昔，看山第一次见。',hint:'有一种鱼不该进杯子',
   test:d=>d.vessel==='cup'&&d.items.some(i=>SEA.includes(i.id))},
  {id:'meat-in-cup',name:'肉进杯',group:'器皿越界',pts:30,mood:'shock',line:'排骨打成泥……还带骨头渣。',hint:'肉也想当奶昔',
   test:d=>d.vessel==='cup'&&d.items.some(i=>MEAT.includes(i.id))},
  {id:'onion-cup',name:'洋葱奶昔',group:'器皿越界',pts:20,mood:'cry',line:'洋葱奶昔，看山的眼泪先下来了。',hint:'会让人流泪的饮料',
   test:d=>d.vessel==='cup'&&d.items.some(i=>i.id==='onion')},
  {id:'garlic-dessert',name:'甜品里的蒜',group:'味型打架',pts:30,mood:'shock',line:'甜品里吃到蒜，这口会记一辈子。',hint:'甜品碗里不该有的香味',
   test:d=>d.vessel==='bowl'&&(d.items.some(i=>i.id==='onion')||(d.jars.garlic||0)>0||(d.jars.chili||0)>0)},
  {id:'seafood-dessert',name:'甜品配海鲜',group:'味型打架',pts:30,mood:'shock',line:'虾仁布丁，看山拒绝第二口。',hint:'海里来的甜品',
   test:d=>d.vessel==='bowl'&&d.items.some(i=>SEA.includes(i.id))},
  {id:'sauce-dessert',name:'甜品放酱',group:'味型打架',pts:25,mood:'sweat',line:'这是甜品还是卤水？',hint:'甜品碗里的酱油味',
   test:d=>d.vessel==='bowl'&&((d.jars.oyster||0)>0||(d.jars.soy||0)>0)},
  {id:'milk-vinegar',name:'牛奶遇醋',group:'味型打架',pts:25,mood:'shock',line:'结块了：酸会让牛奶里的蛋白凝住。',hint:'牛奶和某种酸',
   test:d=>d.sweets.includes('milk')&&(d.jars.vinegar||0)>0},
  {id:'fry-dessert',name:'油炸甜品',group:'做法错配',pts:15,mood:'sweat',line:'炸过的甜品，油在碗底开了个会。',hint:'甜品碗里滋滋响',
   test:d=>d.vessel==='bowl'&&d.items.some(i=>i.method==='fry')},
  {id:'stewed-leaves',name:'炖烂的叶子',group:'做法错配',pts:20,mood:'cry',line:'生菜炖成了抹布。',hint:'叶子菜炖太久',
   test:d=>d.items.some(i=>['lettuce','spinach','bokchoy'].includes(i.id)&&i.method==='stew3h')},
  {id:'raw-bite',name:'生啃',group:'做法错配',pts:20,mood:'sweat',line:'嘎嘣脆，但不是好的那种脆。',hint:'有几样不该生着吃',
   test:d=>d.items.some(i=>['potato','eggplant','pumpkin','lotus'].includes(i.id)&&i.method==='raw')},
  {id:'fried-lettuce',name:'炸生菜',group:'做法错配',pts:15,mood:'sweat',line:'一出锅就塌了。',hint:'水多的菜下油锅',
   test:d=>d.items.some(i=>['lettuce','cucumber'].includes(i.id)&&i.method==='fry')},
  {id:'mash-plate',name:'一盘泥',group:'做法错配',pts:15,mood:'sweat',line:'一盘看不出是什么的泥。',hint:'什么都打碎',
   test:d=>d.items.filter(i=>i.method==='mash').length>=3},
  {id:'stew-everything',name:'全炖三小时',group:'做法错配',pts:15,mood:'sweat',line:'全炖了三小时，分不清谁是谁了。',hint:'所有东西一起久炖',
   test:d=>d.items.filter(i=>i.method==='stew3h').length>=4},
  {id:'stewed-fish',name:'炖老的鱼',group:'做法错配',pts:15,mood:'cry',line:'鱼肉炖成了木屑。',hint:'鱼不该炖这么久',
   test:d=>d.items.some(i=>['salmon','seabass'].includes(i.id)&&i.method==='stew3h')},
  {id:'cucumber-soup',name:'锅里的黄瓜',group:'做法错配',pts:15,mood:'sweat',line:'黄瓜在锅里泡成了软皮。',hint:'脆的东西进了汤锅',
   test:d=>d.vessel==='pot'&&d.items.some(i=>['cucumber','lettuce'].includes(i.id)&&i.method!=='raw')},
  // 调料：超出常用量的每一勺都算，越往后越重（第 1 勺多出来不算什么，第 6 勺多出来就很要命）；几罐一起超量会叠加。
  {id:'too-salty',name:'咸过头',group:'调料过量',pts:{sauce:['soy','oyster','salt','shacha','beanpaste','shiitakeSauce']},mood:'sweat',line:'齁咸，看山去找水了。',hint:'某种味道放了好几倍'},
  {id:'too-hot',name:'辣过头',group:'调料过量',pts:{sauce:['chili','chilioil','chilipowder','compoundChili','pepper']},mood:'cry',line:'辣到流泪！',hint:'红色的那几罐'},
  {id:'too-sour',name:'酸过头',group:'调料过量',pts:{sauce:['vinegar','ricevinegar']},mood:'sweat',line:'酸到皱眉。',hint:'醋'},
  {id:'too-numb',name:'麻到失声',group:'调料过量',pts:{sauce:['pepperoil','peppercorn','sichuanpepper']},mood:'sweat',line:'嘴麻得说不出话。',hint:'花椒的那一罐'},
  {id:'sugar-storm',name:'甜到牙疼',group:'调料过量',pts:{sauce:['sugar','honey','rocksugar']},mood:'sweat',line:'甜到看山牙疼。',hint:'糖、蜂蜜、冰糖'},
  {id:'heavy-hand',name:'下手太重',group:'调料过量',pts:{sauce:['garlic','sesame','sesameoil','coriander','scallion','peanut','ricewine','ginger','sesameSeeds','starch','neutraloil','ketchup','peanutPaste','nutBlend']},mood:'sweat',line:'香料比菜还多。',hint:'蒜、香菜、芝麻酱这些“香”的也会过头'},
  {id:'flavor-fight',name:'味型打架',group:'调料过量',pts:{clash:10},mood:'shock',line:'又咸又辣又酸，舌头不知道先报哪个警。',hint:'几种味道一起超量'},
  {id:'peanut-snow',name:'花生雪',group:'调料过量',pts:8,mood:'happy',line:'花生碎下了一场雪。',hint:'撒了很多的那一罐',test:(d,x)=>x('peanut')>=3},
  {id:'empty-rack',name:'搬空调料架',group:'调料过量',pts:15,mood:'shock',line:'调料架被你搬空了。',hint:'每罐都来一点',test:d=>Object.values(d.jars).filter(n=>n>0).length>=8},
  {id:'chaos',name:'大乱炖',group:'大乱炖',pts:{per:5,max:25,count:6},mood:'shock',line:'看山数不过来了。',hint:'放很多很多样'}
 ],
 tasty:[
  {id:'classic',name:'经典搭配',pts:20,line:'这组是老朋友了。'},
  {id:'famous-trio',name:'名菜三件套',pts:10,line:'三样凑成了一道名菜。'},
  {id:'balanced',name:'调味平衡',pts:15,line:'咸淡刚好。'},
  {id:'too-strong',name:'调味太冲',pts:-10,line:'冲了点。'},
  {id:'right-methods',name:'做法对路',pts:10,line:'火候都对。'},
  {id:'good-soup',name:'一锅好汤',pts:10,line:'这锅汤会很香。'},
  {id:'good-drink',name:'一杯好饮',pts:10,line:'这杯我能喝完。'},
  {id:'crisp-soft',name:'有脆有软',pts:8,line:'一口两种口感。'},
  {id:'meat-veg',name:'荤素都有',pts:6,line:'荤素都有，吃得踏实。'},
  {id:'aroma',name:'香料打底',pts:5,line:'香味起来了。'},
  {id:'colors',name:'颜色好看',pts:4,line:'颜色挺好看。'}
 ],
 // 安全红牌：不打分，直接拦下
 red:[
  {id:'raw-beans',why:'豆角没熟透：生豆角里的成分会让人中毒，一定要做熟。',test:d=>d.items.some(i=>i.id==='beans'&&['raw','cold'].includes(i.method))},
  {id:'raw-meat',why:'生的猪肉、牛羊肉、禽肉和虾不能直接吃，会有细菌和寄生虫。',test:d=>d.items.some(i=>RAW_RISK.includes(i.id)&&i.method==='raw')},
  {id:'raw-egg',why:'生鸡蛋直接打进杯子，有沙门氏菌的风险。',test:d=>d.items.some(i=>i.id==='egg'&&(i.method==='raw'||(d.vessel==='cup'&&!d.heat)))},
  {id:'raw-soy',why:'生豆浆没煮透会中毒，黄豆必须用加热程序煮开。',test:d=>d.sweets.includes('soy')&&!(d.vessel==='cup'&&d.heat)}
 ],
 yellow:[
  {id:'raw-salmon',why:'超市的三文鱼块不一定是刺身级，生吃要买标明可生食的。',test:d=>d.items.some(i=>i.id==='salmon'&&i.method==='raw')}
 ],
 // 争议菜：不加分也不扣分，只打个标签
 controversy:[
  {id:'tomato-egg-sugar',line:'番茄炒蛋放糖：南北之争，看山不站队。',test:(d,x)=>d.items.some(i=>i.id==='tomato')&&d.items.some(i=>i.id==='egg')&&x('sugar')>0&&x('sugar')<=2}
 ],
 quadrants:{good:'正经好菜',weird:'离谱但香',meh:'平平无奇',thunder:'雷到看山'},
 tastyLevels:[[90,'看山抢着吃'],[75,'香迷糊了'],[60,'下饭'],[40,'能吃'],[0,'难以下咽']],
 thunderLevels:[[90,'雷霆万钧',5],[75,'天雷',4],[60,'惊雷',3],[40,'小雷',2],[20,'微麻',1],[0,'不雷',0]],
 // 评语池：按象限（自由乱炖用）
 pools:{
  good:['看山想再来一碗。','这盘没什么可挑的。','好吃，就是这么简单。','看山吃得很安静，因为在忙着吃。','下次还做这个吧。','说好的雷呢？看山等了半天。'],
  weird:['我不该觉得好吃的。','离谱但香，看山很矛盾。','嘴上说不要，筷子很诚实。','雷是雷了，可我停不下来。','看山一边皱眉一边又夹了一筷子。','雷在嘴边，香在心里。'],
  meh:['能吃，但没必要。','平平无奇，看山打了个哈欠。','中规中矩，像白开水。','吃饱了，但没开心。','雷声大雨点小。','差一口气，就差一口气。'],
  thunder:['看山需要躺一会儿。','这……是给人吃的吗？','看山默默去漱了口。','你赢了，看山认输。','这道菜应该放进博物馆，不该放进嘴里。','恭喜，你成功雷到了一只看山。']
 },
 // 关卡评语：按“离这一关的目标还差什么”来说
 levelLines:{
  hit:{thunder:['就是这个味，要的就是你哭。','目标达成，看山已经离开了厨房。','雷到了，雷得明明白白。'],
       weird:['离谱，但我停不下来。这单接了！','又雷又香，就是这张单子要的。','看山一边流泪一边又夹了一筷子。'],
       good:['这单完成得漂亮，看山吃干净了。','就是这个味，下次还点你。','看山抢着吃，盘子都舔了。']},
  moreThunder:['差一点，再来两勺。','还不够雷，看山还站得住。','再狠一点，看山扛得住。'],
  lessThunder:['雷过头了，这单要的不是这个。','收一收，看山快晕了。'],
  moreTasty:['雷是够了，可惜不好吃。加一组老搭档试试？','太难吃了，看山咽不下去。找两样合得来的。','味道再正一点，看山才肯多吃一口。'],
  lessTasty:['太好吃了，这单要你把看山雷到。'],
  rule:['差一条：先看看单子上的要求。']
 },
 // 放食材时的吐槽（没触发规则时用）
 addLines:{
  meat:['肉，好，看山先吞口水。','有肉就有底气。','这块肉看着就香。'],
  sea:['海里来的，鲜。','闻到海风的味道了。'],
  veg:['加点绿色，显得你很健康。','脆生生的，不错。','多吃菜，看山赞成。'],
  sweet:['甜口的？我先观察一下。','这个甜甜的，留着。'],
  many:['又来一样？锅快装不下了。','你是要把篮子搬空吗？']
 },
 // 搞怪菜名
 namePrefix:{good:'家常·',weird:'离谱·',meh:'看山特供·',thunder:'雷霆·'},
 forms:{plate:'拼盘',pot:'汤',cup:'奶昔',bowl:'甜品'},
 methodForms:{mash:'泥',fry:'炸物',stew3h:'羹',raw:'刺身'}
};
})();
