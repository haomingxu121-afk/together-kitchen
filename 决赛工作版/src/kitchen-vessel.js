// 用什么装：一盘菜、一锅汤、一杯饮。
// 包住 KitchenDesign.makePlan：盘子沿用原引擎；汤锅和破壁机由这里生成做法、用量和时间。
(() => {
'use strict';
const KD = window.KitchenDesign;
const baseMakePlan = KD.makePlan;
const {ingredients, seasonings} = KD;
const round = v => Math.round(v * 100) / 100;

const vessels = {
 plate: {name: '一盘菜', short: '盘', unit: '盘'},
 pot: {name: '一锅汤', short: '锅', unit: '锅'},
 cup: {name: '一杯饮', short: '杯', unit: '杯'}
};

// t：在锅里需要的分钟数；blanch：冷水焯水；fry：先煎；pre：先单独焯一下。
const POT = {
 ribs:{t:75,blanch:1,short:'排骨'}, lambribs:{t:80,blanch:1,short:'羊排'}, brisket:{t:90,blanch:1,short:'牛腩'},
 duck:{t:70,blanch:1,short:'鸭'}, wings:{t:30,blanch:1,short:'鸡翅'}, belly:{t:45,blanch:1,short:'五花肉'},
 chicken:{t:8,short:'鸡片'}, pork:{t:6,short:'肉片'}, beef:{t:3,short:'牛肉'}, lamb:{t:3,short:'羊肉'},
 seabass:{t:18,fry:1,short:'鲈鱼'}, salmon:{t:8,short:'三文鱼'}, shrimp:{t:3,short:'虾仁'}, prawn:{t:4,short:'鲜虾'},
 egg:{t:1,short:'蛋花'}, tofu:{t:10,short:'豆腐'},
 lotus:{t:50,short:'莲藕'}, carrot:{t:25,short:'胡萝卜'}, potato:{t:20,short:'土豆'}, pumpkin:{t:15,short:'南瓜'},
 tomato:{t:12,short:'番茄'}, onion:{t:15,short:'洋葱'}, napa:{t:8,short:'白菜'}, cabbage:{t:8,short:'包菜'},
 bokchoy:{t:2,short:'青菜'}, spinach:{t:2,pre:1,short:'菠菜'}, lettuce:{t:1,short:'生菜'}, cucumber:{t:3,short:'黄瓜'},
 zucchini:{t:5,short:'西葫芦'}, eggplant:{t:10,short:'茄子'}, beans:{t:15,mustCook:1,short:'豆角'},
 broccoli:{t:4,short:'西兰花'}, pepper:{t:3,short:'青椒'}, shiitake:{t:15,short:'香菇'}, oyster:{t:10,short:'杏鲍菇'},
 enoki:{t:4,short:'金针菇'}
};

// 破壁机：g 为每人份克数；cook 需要加热程序；blanch 先焯水。
const CUP = {
 pumpkin:{g:80,cook:1,color:'#eea13a',short:'南瓜',starch:1},
 carrot:{g:60,cook:1,color:'#ec7c2c',short:'胡萝卜'},
 tomato:{g:150,cook:0,color:'#de4636',short:'番茄'},
 cucumber:{g:120,cook:0,color:'#9cc46a',short:'黄瓜'},
 lotus:{g:60,cook:1,color:'#e8dcc4',short:'莲藕',starch:1},
 potato:{g:50,cook:1,color:'#ecd9a2',short:'土豆',starch:1},
 spinach:{g:40,cook:0,blanch:1,color:'#5a983d',short:'菠菜'}
};
// 与甜品果篮共用主料 ID，旧菜单中的苹果/梨辅料仍可读取。
const fruitDrinks = {
 mango:['芒果',110,'#f8b32f','去皮去核'], strawberry:['草莓',100,'#ec5b6c','去蒂'], banana:['香蕉',90,'#f7de9a','去皮'],
 blueberry:['蓝莓',75,'#7462a4','洗净沥水'], kiwi:['猕猴桃',90,'#a6bd55','剥皮'], apple:['苹果',100,'#e7cf92','去核'],
 pear:['梨',100,'#efdfac','去核'], orange:['橙子',120,'#f39a32','去皮去籽'], pomelo:['西柚',110,'#eb9492','剥去厚皮和白膜'],
 grape:['葡萄',100,'#8e688d','去梗去籽'],watermelon:['西瓜',150,'#ee5961','去皮去籽'],melon:['哈密瓜',130,'#f0b77b','去皮去籽'],
 peach:['桃子',110,'#e2a587','去核'], avocado:['牛油果',80,'#a9bd73','去皮去核'], pineapple:['菠萝',110,'#efc453','去皮和硬芯'],
 raspberry:['覆盆子',75,'#ca4d70','洗净沥水'],passion:['百香果',35,'#e6b640','剖开取瓤'],cherry:['樱桃',80,'#b54a62','去梗去核'],
 dragon:['火龙果',110,'#dc83ae','去皮'],lychee:['荔枝',90,'#f0e4d2','去壳去核']
};
for(const [id,[short,g,color,prep]] of Object.entries(fruitDrinks))CUP[id]={short,g,color,prep,fruit:true};
const addins = {
 soy:{name:'黄豆',short:'黄豆',per:25,unit:'克',cook:1,soak:1,color:'#eedfb2'},
 millet:{name:'小米',short:'小米',per:15,unit:'克',cook:1,starch:1,color:'#f0cf74'},
 oats:{name:'燕麦片',short:'燕麦',per:15,unit:'克',cook:1,starch:1,color:'#e4d1a4'},
 dates:{name:'红枣',short:'红枣',per:2,unit:'颗',color:'#a6432e'},
 walnut:{name:'核桃仁',short:'核桃',per:10,unit:'克',color:'#b4895a'},
 sesame:{name:'黑芝麻',short:'黑芝麻',per:6,unit:'克',color:'#4b4541'},
 milk:{name:'纯牛奶',short:'牛奶',per:150,unit:'毫升',dairy:1,color:'#fbf6ec'},
 pear:{name:'雪梨',short:'雪梨',per:100,unit:'克',color:'#efe8c3'},
 apple:{name:'苹果',short:'苹果',per:100,unit:'克',color:'#e7d697'},
 rocksugar:{name:'冰糖',short:'冰糖',per:4,unit:'克',sugar:1},
 honey:{name:'蜂蜜',short:'蜂蜜',per:6,unit:'克',sugar:1,after:1},
 warm:{name:'打成热饮',short:'',per:0,unit:'',cook:1,heat:1}
};

function vesselOf(dish){return dish&&Object.hasOwn(vessels,dish.vessel)?dish.vessel:'plate'}
function items(dish){return (Array.isArray(dish?.items)?dish.items:[]).filter(i=>i&&Object.hasOwn(ingredients,i.id))}
function count(people){return Math.max(1,Math.min(6,Math.round(Number(people))||2))}
function cutOf(item){const g=ingredients[item.id];return g.cuts.find(c=>c.id===item.cut)||g.cuts[0]}
function cleanAddins(list){return [...new Set((Array.isArray(list)?list:[]).filter(a=>Object.hasOwn(addins,a)))].slice(0,4)}
function potInfo(item){
 const base=POT[item.id]||{t:10,short:ingredients[item.id].name};
 if(item.id==='egg'&&item.cut==='whole')return {...base,t:5,short:'荷包蛋'};
 if(item.id==='pork'&&item.cut==='mince')return {...base,t:8,short:'肉丸'};
 return base;
}

// 切到汤锅时把做法统一成炖、汆，换回盘子时还原。
const soupMethods=['simmer','poach','blanch','steam'];
function normalize(dish){
 const v=vesselOf(dish);
 if(v!=='pot'&&dish.flavor==='braise')dish.flavor='soy';
 if(v==='plate'){
  if(dish.plateMethods){for(const i of dish.items){const m=dish.plateMethods[i.id];if(m&&ingredients[i.id].methods.some(x=>x.id===m))i.method=m}}
  delete dish.plateMethods;delete dish.vessel;delete dish.addins;return dish;
 }
 delete dish.milkCustard;
 dish.plateMethods||={};
 for(const i of dish.items){
  if(!dish.plateMethods[i.id])dish.plateMethods[i.id]=i.method;
  if(v==='pot'){
   const g=ingredients[i.id];
   const pick=(i.id==='egg'?['poach']:soupMethods).find(m=>g.methods.some(x=>x.id===m));
   if(pick)i.method=pick;
  }
 }
 if(v==='cup')dish.addins=cleanAddins(dish.addins).filter(a=>!dish.items.some(i=>i.id===a));else delete dish.addins;
 return dish;
}

/* ---------- 汤锅 ---------- */
function potSeasonings(dish,list){
 const flavor=dish.flavor||'';
 const meaty=list.some(i=>POT[i.id]?.blanch||['seabass','salmon','chicken','pork','beef','lamb'].includes(i.id));
 const fish=list.some(i=>['seabass','salmon','prawn','shrimp'].includes(i.id));
 const tomatoEgg=list.some(i=>i.id==='tomato')&&list.some(i=>i.id==='egg');
 const two=Object.fromEntries(Object.keys(seasonings).map(k=>[k,0]));
 two.盐=3;two.葱=list.some(i=>['bokchoy','spinach','lettuce'].includes(i.id))?2:4;
 if(meaty||fish)two.姜=6;
 if(list.some(i=>POT[i.id]?.blanch&&!(i.prep==='marinate'&&KD.cleanBoardMixture(i.marinade,'marinade')))||fish)two.料酒=10;
 if(list.some(i=>i.id==='seabass')||tomatoEgg)two.食用油=8;
 if(flavor==='spicy'){two.小米椒=1;two.醋=8}
 if(flavor==='soy')two.生抽=5;
 if(flavor==='garlic')two.大蒜=6;
 if(flavor==='braise'){two.生抽=8;two.料酒=10;two.姜=6;two.盐=2;two.食用油=10}
 for(const k of Object.keys(two))if(Number.isFinite(dish.seasonings?.[k]))two[k]=Math.max(0,dish.seasonings[k]);
 return two;
}
function potName(dish,list){
 if(typeof dish.name==='string'&&dish.name.trim())return dish.name.trim();
 if(!list.length)return '一锅汤';
 const proteins=list.filter(i=>ingredients[i.id].category!=='vegetable');
 const veg=list.filter(i=>ingredients[i.id].category==='vegetable');
 const parts=[...veg.slice(0,2),...proteins.slice(0,proteins.length>1&&veg.length?1:2)].map(i=>potInfo(i).short);
 if(dish.flavor==='braise'&&list.length){const meat=proteins[0],v0=veg[0];return meat&&v0?potInfo(v0).short+'烧'+potInfo(meat).short:'红烧'+potInfo((meat||v0)).short}
 let name=[...new Set(parts)].join('')+'汤';
 if(dish.flavor==='spicy')name='酸辣'+name;
 return name.replace('蛋花汤','蛋花汤').replace(/汤汤$/,'汤');
}
function brothColor(dish,list){
 if(dish.flavor==='braise')return '#8a4a24';
 if(dish.flavor==='spicy')return '#d9643a';
 if(list.some(i=>i.id==='tomato'))return '#e47a45';
 if(list.some(i=>i.id==='seabass'))return '#f4eee0';
 if(list.some(i=>i.id==='pumpkin'))return '#f1bd62';
 if(dish.flavor==='soy'||list.some(i=>i.id==='brisket'))return '#d7a463';
 if(list.some(i=>['spinach','bokchoy'].includes(i.id))&&list.length<=2)return '#cfdcae';
 return '#efd9a4';
}
function stirInMushroomSauce(grams){
 return grams?'舀一点热汤调开 '+grams+' 克香菇酱，连菇丁和红椒碎一起倒回锅里。':'';
}
function potPlan(dish,people){
 if(dish.flavor==='braise'&&items(dish).length)return braisePlan(dish,people);
 const list=items(dish),n=count(people);
 const mixes=KD.boardFlavorings(dish);
 const base=baseMakePlan({...dish,items:list,vessel:undefined,seasonings:{}},n);
 const names=new Set(list.map(i=>ingredients[i.id].name));
 const groceries=base.groceries.filter(g=>names.has(g.name));
 const two=potSeasonings(dish,list);
 const seasoningAmounts={},tasteAmounts={};
 for(const [k,s] of Object.entries(seasonings)){
  seasoningAmounts[k]=round(two[k]*n/2);tasteAmounts[k]=seasoningAmounts[k];
  if(seasoningAmounts[k]>0)groceries.push({name:k,qty:seasoningAmounts[k],unit:s.unit});
 }
 // 长炖的带骨肉要多留一点水：小火盖盖一小时也会蒸发掉一两百毫升，一人份尤其容易炖干。
  const longStew=list.some(i=>['ribs','lambribs','duck','wings','brisket','belly'].includes(i.id));
  const water=Math.round((n*350+(longStew?250:0))/50)*50;
 if(list.some(i=>['seabass','egg'].includes(i.id)))groceries.push({name:'白胡椒粉',qty:round(.3*n),unit:'克',buy:'出锅前撒一点，喜欢可以多些。'});
 const steps=[],tips=[];
 if(!list.length)return {...base,name:'一锅汤',steps:[],groceries:[],vessel:'pot',minutes:0};
 // 备料
 steps.push({title:'洗切备料',text:list.map(i=>ingredients[i.id].name+'：'+cutOf(i).prep+'。').join(' ')+(two.姜?' 姜切 3 到 4 片'+(two.葱?'，葱切葱花备用。':'。'):two.葱?' 葱切葱花备用。':''),
  why:'汤里的食材熟得慢慢来，大小切得相近，同一批下锅的才会一起变软。',minutes:0});
 const marinated=new Set(mixes.map(m=>m.item));
 for(const mix of mixes)steps.push(KD.marinadeStep({id:mix.item},mix));
 KD.addBowlGroceries(groceries,mixes);
 const blanchItems=list.filter(i=>POT[i.id]?.blanch&&!marinated.has(i.id));
 if(blanchItems.length){
  const label=blanchItems.map(i=>ingredients[i.id].name).join('、');
  steps.push({title:'冷水焯一遍',text:label+'冷水下锅，加 '+round(two.料酒*n/2)+' 毫升料酒和 2 片姜。水开后撇掉浮沫，再煮 2 分钟，捞出用温水冲净。',
   why:'冷水下锅，肉里的血水会随水温慢慢渗出来，浮沫集中在开锅时，好撇干净，汤就清。用温水冲是为了不让肉骤然收紧。',minutes:5});
 }
 const pre=list.filter(i=>POT[i.id]?.pre);
 if(pre.length)steps.push({title:'菠菜先焯',text:'菠菜在开水里焯 30 秒，捞出挤干。',why:'先焯能去掉涩口的味道，汤也不会发黑。',minutes:1});
 const fish=list.find(i=>i.id==='seabass');
 if(fish)steps.push({title:'鲈鱼先煎',text:'鲈鱼用厨房纸擦干，锅里放 '+round(two.食用油*n/2)+' 毫升油，小火把两面煎到微黄。',
  why:'鱼皮煎定形，后面加开水大火滚时不容易碎；煎过的鱼加沸水，汤更容易滚成奶白色。',minutes:6});
 const tomatoEgg=list.some(i=>i.id==='tomato')&&list.some(i=>i.id==='egg')&&!fish;
 if(tomatoEgg)steps.push({title:'番茄炒出汁',text:'锅里放 '+round(two.食用油*n/2)+' 毫升油，下番茄中小火翻炒，压一压，炒到出红汁、变软。',
  why:'番茄先用油炒，汤的颜色和番茄味都会更足，直接下水煮颜色偏浅。',minutes:3});
 // 按所需时间分批下锅
 const timed=list.filter(i=>!(tomatoEgg&&i.id==='tomato')).map(i=>({i,t:potInfo(i).t})).sort((a,b)=>b.t-a.t);
 const groups=[];
 for(const x of timed){const g=groups.at(-1);if(g&&g.t-x.t<=5&&!(x.i.id==='egg'))g.items.push(x.i);else groups.push({t:x.t,items:[x.i]})}
 const beatenEgg=i=>i.id==='egg'&&i.cut!=='whole';
 if(tomatoEgg||!groups.length||groups[0].items.every(beatenEgg))groups.unshift({t:Math.max(tomatoEgg?12:0,(groups[0]?.t||0)+4),items:[]});
 const total=groups[0].t;
 const potWord=total>=40?'砂锅':'汤锅';
 for(const [k,g] of groups.entries()){
  const next=groups[k+1],stay=Math.max(1,g.t-(next?.t||0));
  const others=g.items.filter(i=>i.id!=='seabass'),names=others.map(i=>ingredients[i.id].name).join('、');
  const longest=g.t>=40;
  if(k===0){
   const pour=g.items.some(i=>i.id==='seabass')?'煎好的鲈鱼直接冲入 '+water+' 毫升开水':tomatoEgg?'炒好的番茄里加 '+water+' 毫升清水':potWord+'里加 '+water+' 毫升清水';
   const text=pour+'（大约 '+Math.max(2,Math.round(water/250))+' 碗）'+(names?'，放入'+names:'')+(two.姜&&!fish?'和姜片':two.姜&&fish?'，放姜片':'')+'，大火煮开后'+(longest?'转小火盖盖，炖 '+stay+' 分钟。水少了只补开水，加冷水会让肉收紧。':'转中小火煮 '+stay+' 分钟。');
   steps.push({title:longest?'小火慢炖':'加水煮开',text,
    why:longest?'汤保持微微冒泡就够了。大火一直滚，水耗得快，汤也容易浑。':fish?'开水冲进煎过的鱼，再大火滚几分钟，汤色会慢慢变白。':'先下的食材要的时间最长，后面的按时间倒推着放，最后一起熟。',minutes:stay});
  }else if(g.items.some(beatenEgg)){
   steps.push({title:'淋蛋花',text:'把蛋液沿着筷子细细淋进微滚的汤里，等 10 秒再轻轻推开。',why:'汤要微滚但不能大滚，蛋液落下去先凝固再推，蛋花才薄而成片。',minutes:1});
  }else{
   const leafy=g.items.every(i=>['bokchoy','spinach','lettuce'].includes(i.id));
   steps.push({title:'加'+names,text:'放入'+names+'，再煮 '+stay+' 分钟。',
    why:leafy?'叶菜放得太早会发黄变软，关火前放，颜色和口感都好。':g.items.some(i=>POT[i.id]?.mustCook)?'豆角一定要煮透，看不到生绿色、吃起来没有豆腥味才算熟。':['shrimp','prawn','beef','lamb','chicken','pork'].includes(g.items[0].id)?'薄片和虾熟得很快，最后几分钟再放，口感才嫩。':'按熟得快慢分批放，先下的软烂，后下的还有口感。',
    minutes:stay});
  }
 }
 const poultry=list.filter(i=>['chicken','wings','duck'].includes(i.id));
 const salt=round(two.盐*n/2);
 steps.push({title:'调味出锅',text:stirInMushroomSauce(seasoningAmounts.香菇酱)+'关火前 2 分钟放 '+salt+' 克盐'+(two.生抽?'和 '+round(two.生抽*n/2)+' 毫升生抽':'')+(two.醋?'，再淋 '+round(two.醋*n/2)+' 毫升醋':'')+'，尝一口再补。'+(two.葱?'盛出撒葱花。':'')+(poultry.length?' 鸡鸭肉要煮到切开不见粉色，用温度计量中心到 74℃ 以上。':''),
  why:'盐最后放。汤在炖的过程中会慢慢变少，一开始就放盐，收到最后容易咸过头。',minutes:2});
 const minutes=(mixes.length?10:0)+(blanchItems.length?5:0)+(fish?6:0)+(tomatoEgg?3:0)+total+2+8;
 return {name:potName(dish,list),flavorName:dish.flavor==='spicy'?'酸辣':dish.flavor==='soy'?'酱香':'清炖',effectiveFlavor:dish.flavor||'light',
  steps,groceries,tips:base.tips||[],seasoningAmounts,tasteAmounts,vessel:'pot',minutes,broth:brothColor(dish,list),
  water,note:'清水 '+water+' 毫升 · 约 '+minutes+' 分钟'};
}

// 红烧：炒糖色上色，再加开水小火炖，最后大火收汁。炖肉类家常菜（土豆烧牛腩、红烧排骨）按这一套走。
const braiseSources={
 brisket:[{title:'番茄土豆牛腩 · 牛腩上色',url:'https://www.zhihu.com/question/31220403/answer/1994946661',quote:'熬化成金黄色的漂浮状后，加入控水后的牛腩块',note:'这份原答用 3–5 块冰糖，以压力锅先煮 40 分钟、加土豆再煮 10 分钟。下方普通锅的糖量、用时是厨房估量。'},
  {title:'红烧牛肉 · 带牛筋的小火慢炖',url:'https://zhuanlan.zhihu.com/p/450880433',note:'原方带牛筋，小火约 2–3 小时。部位和器具会影响炖煮时间。'}],
 belly:[{title:'红烧肉炖土豆 · 砂锅的下料顺序',url:'https://zhuanlan.zhihu.com/p/452899178',note:'原作者用砂锅和少量热汤小火炖，肉约七成熟时再放土豆。'}]
};
function braisePlan(dish,people){
 const list=items(dish),n=count(people),base=baseMakePlan({...dish,items:list,vessel:undefined,flavor:'',seasonings:{}},n);
 const names=new Set(list.map(i=>ingredients[i.id].name)),groceries=base.groceries.filter(g=>names.has(g.name));
 const two=potSeasonings(dish,list),seasoningAmounts={},tasteAmounts={};
 for(const [k,s] of Object.entries(seasonings)){seasoningAmounts[k]=round(two[k]*n/2);tasteAmounts[k]=seasoningAmounts[k];if(seasoningAmounts[k]>0)groceries.push({name:k,qty:seasoningAmounts[k],unit:s.unit})}
 const sugar=Math.round(7*n),dark=round(2.5*n);
 groceries.push({name:'冰糖',qty:sugar,unit:'克',buy:'没有冰糖可用白砂糖，炒糖色时火要更小。'},{name:'老抽',qty:dark,unit:'毫升',buy:'老抽主要上色，咸味靠生抽和盐。'},{name:'八角',qty:n>3?2:1,unit:'颗'});
 const meats=list.filter(i=>ingredients[i.id].category!=='vegetable'),veg=list.filter(i=>ingredients[i.id].category==='vegetable');
 const water=Math.round((n*200+200)/50)*50;
 const steps=[];
 steps.push({title:'洗切备料',text:list.map(i=>ingredients[i.id].name+'：'+cutOf(i).prep+'。').join(' ')+' 姜切片，按备料表准备八角。',why:'红烧要在锅里翻炒上色，块切得大小相近，上色和炖软都更均匀。',minutes:0});
 const blanch=meats.filter(i=>POT[i.id]?.blanch);
 if(blanch.length)steps.push({title:'冷水焯一遍',text:blanch.map(i=>ingredients[i.id].name).join('、')+'冷水下锅，加 '+round(two.料酒*n/4)+' 毫升料酒和 2 片姜。水开后撇掉浮沫，捞出用温水冲净、沥干。',why:'焯掉血沫，后面炒糖色时肉不出水，糖色挂得住。沥干是为了下锅不溅油。',minutes:5});
 steps.push({title:'炒糖色',text:'锅里放 '+round(two.食用油*n/2)+' 毫升油和 '+sugar+' 克冰糖，小火慢慢炒。糖化开后颜色由白变黄，再变成琥珀色、冒细密的小泡，马上进行下一步。',why:'糖色就是红烧的颜色和焦香。炒到琥珀色刚好，颜色发黑就会发苦，宁可浅一点。',minutes:3});
 const main=meats.length?meats:list.slice(0,1);
 steps.push({title:main.map(i=>potInfo(i).short).join('、')+'上糖色',text:'立刻倒入'+main.map(i=>ingredients[i.id].name).join('、')+'翻炒，让每一块都裹上糖色。放姜片和八角炒出香味，沿锅边淋 '+round(two.料酒*n/4)+' 毫升料酒，再加 '+round(two.生抽*n/2)+' 毫升生抽、'+dark+' 毫升老抽翻匀。',why:'料酒沿锅边淋，遇热就挥发掉，带走腥味；老抽只管上色，放多了颜色发黑。',minutes:4});
 const timed=list.filter(i=>!main.includes(i)).map(i=>({i,t:potInfo(i).t})).sort((a,b)=>b.t-a.t);
 const top=Math.max(...main.map(i=>potInfo(i).t));
 const firstStay=Math.max(15,top-(timed[0]?.t||0)-10);
 steps.push({title:'加开水小火炖',text:'倒入开水，没过食材约 2 厘米（约 '+water+' 毫升），大火烧开后转小火盖盖，炖 '+firstStay+' 分钟。中途水少了只补开水。',why:'加入热水后恢复小火炖煮，水量按锅的大小调整。',minutes:firstStay});
 for(const {i,t} of timed){
  const stay=Math.max(8,Math.min(t,25));
  steps.push({title:'加'+ingredients[i.id].name,text:'放入'+ingredients[i.id].name+'，轻轻翻一下，让它泡在汤汁里，盖盖再炖 '+stay+' 分钟。',why:i.id==='potato'?'土豆后放，炖到筷子能轻松插透就好；放早了会化成泥，汤汁也会糊锅。':'按熟得快慢分批放，先下的软烂，后下的还有口感。',minutes:stay});
 }
 steps.push({title:'调味收汁',text:stirInMushroomSauce(seasoningAmounts.香菇酱)+'尝一口，再用 '+round(two.盐*n/2)+' 克左右的盐补咸淡。开盖转大火收汁，边收边轻轻翻动，收到汤汁浓稠、能挂在食材上就关火。',why:'盐放在最后，汤汁越收越浓，一开始放足就会过咸。收汁时要守着锅，最后几分钟最容易粘底。',minutes:5});
 const minutes=steps.reduce((s,x)=>s+(x.minutes||0),0)+10;
 return {estimated:true,braiseSources:meats.flatMap(m=>braiseSources[m.id]||[]),name:potName(dish,list),flavorName:'红烧',effectiveFlavor:'braise',steps,groceries,tips:base.tips||[],seasoningAmounts,tasteAmounts,vessel:'pot',minutes,broth:'#8a4a24',water,note:'开水约 '+water+' 毫升 · 约 '+minutes+' 分钟'};
}

/* ---------- 破壁机 ---------- */
function cupState(dish){
 const list=items(dish),inCup=list.filter(i=>CUP[i.id]),left=list.filter(i=>!CUP[i.id]);
 const extra=cleanAddins(dish.addins).filter(a=>!inCup.some(i=>i.id===a));
 const hot=inCup.some(i=>CUP[i.id].cook)||extra.some(a=>addins[a].cook);
 return {list,inCup,left,extra,hot};
}
function cupName(dish,s){
 if(typeof dish.name==='string'&&dish.name.trim())return dish.name.trim();
 const soy=s.extra.includes('soy'),milk=s.extra.includes('milk');
 const parts=[...s.inCup.map(i=>CUP[i.id].short),...s.extra.filter(a=>!['soy','milk','rocksugar','honey','warm'].includes(a)).map(a=>addins[a].short)].slice(0,3);
 if(!parts.length&&!soy&&!milk)return '一杯饮';
 if(soy)return parts.slice(0,2).join('')+'豆浆';
 if(s.hot&&s.inCup.length&&s.inCup.every(i=>CUP[i.id].fruit)&&!s.extra.some(a=>addins[a].starch))return '热'+parts.join('')+(milk?'奶':'')+'饮';
 if(s.hot)return parts.join('')+(milk?'牛奶':'')+'糊';
 if(milk)return parts.join('')+'奶昔';
 return (parts.join('')||'牛奶')+'汁';
}
function drinkColor(dish){
 const s=cupState(dish);let r=0,g=0,b=0,w=0;
 const add=(hex,weight)=>{const n=parseInt(hex.slice(1),16);r+=(n>>16)*weight;g+=((n>>8)&255)*weight;b+=(n&255)*weight;w+=weight};
 for(const i of s.inCup)add(CUP[i.id].color,KD.validAmount(i.id,i.amount)??CUP[i.id].g);
 for(const a of s.extra)if(addins[a].color)add(addins[a].color,a==='milk'?90:a==='sesame'?40:a==='dates'?25:addins[a].per*2);
 if(!w)return '#e9e2cf';
 const hex=v=>Math.round(v/w).toString(16).padStart(2,'0');
 return '#'+hex(r)+hex(g)+hex(b);
}
function cupPlan(dish,people){
 const n=count(people),s=cupState(dish);
 const groceries=[];
 for(const i of s.inCup){const qty=Number.isFinite(i.amount)?i.amount:Math.round(CUP[i.id].g*n);groceries.push({name:ingredients[i.id].name,qty,unit:'克',buy:ingredients[i.id].shop})}
 for(const a of s.extra){const x=addins[a];if(x.per)groceries.push({name:x.name,qty:round(x.per*n),unit:x.unit})}
 const milk=s.extra.includes('milk')?addins.milk.per*n:0;
 const fruitWeight=s.inCup.reduce((sum,i)=>sum+(CUP[i.id].fruit?(KD.validAmount(i.id,i.amount)??CUP[i.id].g*n):0),0);
 const total=n*300,water=Math.max(0,Math.round((total-milk-(s.hot?0:fruitWeight*.9))/10)*10);
 const seasoningAmounts=Object.fromEntries(Object.keys(seasonings).map(k=>[k,0]));
 const base={name:cupName(dish,s),flavorName:s.hot?'热饮':'冷饮',effectiveFlavor:'light',groceries,tips:[],seasoningAmounts,tasteAmounts:{...seasoningAmounts},vessel:'cup',hot:s.hot,excluded:s.left.map(i=>ingredients[i.id].name),color:drinkColor(dish)};
 if(!s.inCup.length&&!s.extra.length)return {...base,steps:[{title:'先选进杯的东西',text:'从果篮选芒果、草莓等水果，或选蔬菜、谷物辅料；牛奶可以调成奶昔。',minutes:0}],minutes:0};
 const steps=[];
 if(s.extra.includes('soy'))steps.push({title:'黄豆提前泡',text:'黄豆洗净，用清水泡 8 小时以上（前一晚泡上），泡好倒掉泡豆水。',why:'泡发后的黄豆更容易打细，口感顺滑，也更省机器。',minutes:0});
 const prep=[...s.inCup.map(i=>ingredients[i.id].name+(CUP[i.id].fruit?CUP[i.id].prep+'，果肉切小或分成小份':CUP[i.id].cook?'去皮切成 2 厘米左右的小块':i.id==='tomato'?'去蒂切块':i.id==='spinach'?'洗净切段':'洗净切块')),
  ...s.extra.filter(a=>['dates'].includes(a)).map(()=>'红枣去核'),...s.extra.filter(a=>['pear','apple'].includes(a)).map(a=>addins[a].name+'去核切块'),
  ...s.extra.filter(a=>['millet','oats'].includes(a)).map(a=>addins[a].name+'淘洗一遍')];
 if(prep.length)steps.push({title:'切小块',text:prep.join('，')+'。',why:'块切小一点，刀片转起来受力更均匀，打得更细，也不容易卡住。',minutes:0});
 if(s.inCup.some(i=>CUP[i.id].blanch))steps.push({title:'菠菜焯一下',text:'菠菜在开水里焯 30 秒，捞出过凉挤干。',why:'焯过的菠菜涩味少很多，打出来的汁更顺口。',minutes:1});
 if(s.extra.includes('sesame'))steps.push({title:'芝麻炒香',text:'黑芝麻小火干炒 2 分钟，听到噼啪声、闻到香味就关火。',why:'炒过的芝麻香味出得多，打完不会有生芝麻的草味。',minutes:2});
 steps.push({title:'放进杯里',text:'把食材'+(s.extra.length?'和辅料':'')+'放进杯子，'+(water?'加 '+water+' 毫升'+(s.hot?'清水':'凉白开'):'按机器水位和果肉含水量调整液体')+(milk?'，加入 '+milk+' 毫升牛奶':'')+'。'+(s.hot?'液面要在最低和最高水位线之间。':'冷打可以加几块冰。'),
  why:s.hot?'加热程序要求水位在两条线之间，水太少容易糊底，太多煮开会溢出。':'冷打不加热，用凉白开或冰块，打完口感更清爽。',minutes:0});
 const warmOnly=s.hot&&!s.extra.some(a=>a!=='warm'&&addins[a].cook)&&!s.inCup.some(i=>CUP[i.id].cook);
 if(warmOnly)steps.push({title:'选加热程序',text:'盖紧盖子，选「果蔬热饮」「加热果汁」或「米糊」这类会加热的程序，约 20 分钟，打完就是热的。没有加热程序，就先把水果和水在小锅里小火煮 10 分钟，放到温热再倒进去打。',why:'水果煮过以后甜味更柔和，梨、苹果煮热了更润口；高温空打容易溢出，所以按程序来。',minutes:20});
 else if(s.hot)steps.push({title:s.extra.includes('soy')?'选豆浆程序':'选米糊程序',text:'盖紧盖子，选'+(s.extra.includes('soy')?'「豆浆」':'「米糊」或「五谷」')+'程序，大约 25 到 30 分钟。',
  why:s.extra.includes('soy')?'生豆浆一定要煮透再喝。看到程序完整走完、豆浆煮沸过，才算熟。':'南瓜、莲藕这类要靠加热程序煮熟，同时打碎，顺滑又不用另外开火。',minutes:28});
 else steps.push({title:'选果汁程序',text:'盖紧盖子，选「果汁」或「冷饮」程序，打 40 秒到 1 分钟。',why:'冷打时间短，打太久机器发热，汁的颜色会变暗。',minutes:1});
 const sweet=s.extra.filter(a=>addins[a].sugar);
 if(sweet.length)steps.push({title:'加甜',text:sweet.includes('honey')?'等饮品降到温热（不烫手）再拌入蜂蜜。一岁以下的宝宝不要喝加蜂蜜的饮品。':'冰糖可以在程序开始前一起放进去。',
  why:sweet.includes('honey')?'蜂蜜在很烫的液体里香味会变淡，放温了再加更好喝。':'冰糖跟着加热一起化开，不用另外搅。',minutes:0});
 steps.push({title:'倒出来喝',text:(s.hot?'程序结束后先等 1 分钟再开盖，蒸汽散一散。':'')+'倒进杯里，表面的泡沫可以撇掉。'+(base.excluded.length?' '+base.excluded.join('、')+'这次没放进杯子。':''),
  why:s.hot?'刚结束时杯里还有热蒸汽，马上开盖容易被烫到。':'泡沫是打进去的空气，撇掉口感更顺。',minutes:0});
 return {...base,steps,minutes:(warmOnly?22:s.hot?30:4)+(prep.length?5:0)};
}

/* ---------- 时间估算（盘子也算，给看山判断赶不赶得上） ---------- */
const slowPlate={ribs:50,brisket:90,lambribs:60,duck:50,belly:40,wings:25};
function plateMinutes(item){
 const m=item.method;
 if(m==='whitecut')return item.id==='wings'?22:18;
 if(slowPlate[item.id]&&['simmer','roast','steam'].includes(m))return slowPlate[item.id];
 if(item.id==='seabass'&&m==='steam')return 10;
 if(item.id==='potato'&&m==='simmer')return 20;
 if(item.id==='beans')return m==='stir'?10:15;
 return {stir:4,sear:6,pan:3,blanch:3,poach:4,cold:2,steam:12,roast:30,simmer:15}[m]||8;
}
function estimate(dish){
 const v=vesselOf(dish),list=items(dish);
 if(!list.length&&v!=='cup')return 0;
 if(v==='pot')return potPlan(dish,2).minutes;
 if(v==='cup')return cupPlan(dish,2).minutes;
 return 5+2*list.length+Math.max(...list.map(plateMinutes))+(list.length-1)*2+(KD.boardFlavorings(dish).some(m=>m.kind==='marinade')?10:0);
}
function slowest(dish){
 const v=vesselOf(dish),list=items(dish);if(!list.length)return null;
 const t=i=>v==='pot'?potInfo(i).t:plateMinutes(i);
 const top=[...list].sort((a,b)=>t(b)-t(a))[0];
 return {item:top,name:ingredients[top.id].name,minutes:t(top)};
}
const quickSwap={ribs:'pork',brisket:'beef',lambribs:'lamb',duck:'chicken',wings:'chicken',belly:'pork',lotus:'potato'};

/* ---------- 编辑器里单样食材的说明 ---------- */
function itemNote(item,dish){
 const v=vesselOf(dish),food=ingredients[item.id];
 if(v==='pot'){const p=potInfo(item),top=Math.max(...items(dish).map(i=>potInfo(i).t)),later=top-p.t;
  const custom=item.prep==='marinate'&&KD.cleanBoardMixture(item.marinade,'marinade');
  const before=(custom?'先按自调配方抓腌，':p.blanch?'先冷水焯水，':'')+(p.fry?'先煎两面，':p.pre?'先焯 30 秒，':'');
  return before+'在锅里煮约 '+p.t+' 分钟'+(later<=5?'，最先下锅':p.t<=3?'，关火前再放':'，开锅 '+later+' 分钟后再放')}
 if(v==='cup'){const c=CUP[item.id];if(!c)return food.name+'不适合放进破壁机，这杯先不放';return (c.cook?'跟着加热程序一起煮熟':c.blanch?'先焯 30 秒再打':'可以生打')+'，每人约 '+c.g+' 克'}
 return '';
}

function makePlan(dish={},people=2){
 const v=vesselOf(dish);
 if(v==='pot')return potPlan(dish,people);
 if(v==='cup')return cupPlan(dish,people);
 const plan=baseMakePlan(dish,people);
 if(plan.steps?.length&&plan.minutes===undefined)plan.minutes=estimate(dish);
 return plan;
}
KD.makePlan=makePlan;
window.KitchenVessel={braiseSources,vessels,addins,cupFoods:CUP,potFoods:POT,vesselOf,normalize,estimate,slowest,quickSwap,itemNote,drinkColor,brothColor:d=>brothColor(d,items(d)),cleanAddins,cupState,baseMakePlan};
})();
