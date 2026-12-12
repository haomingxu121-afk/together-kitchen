// Recipes combine the cook’s selections; linked accounts describe individual techniques.
(() => {
'use strict';
const cut = (id,name,shape,prep) => ({id,name,shape,prep});
const methodLabels={steam:'蒸熟',sear:'煎香',stir:'快炒',simmer:'焖煮',roast:'烤制',blanch:'白灼',poach:'汆熟',pan:'下锅煎',cold:'凉拌',whitecut:'白切'};
const prepLabels={none:'直接下锅',salt:'盐渍沥水',rinse:'冲去淀粉',peel:'烫去外皮',blanch:'先焯水',marinate:'提前抓腌',coat:'裹薄粉',brown:'先煎定形'};
function ingredient(name,category,base,shop,cuts,methods,preps,labels={}){
 return {name,category,base,unit:name==='鸡蛋'?'个':'克',shop,cuts,
  methods:methods.map(id=>({id,name:labels[id]||methodLabels[id]})),
  preps:['none',...preps].map(id=>({id,name:id==='none'?'不预处理':prepLabels[id]}))};
}
const ingredients={
 eggplant:ingredient('茄子','vegetable',250,'买长茄子，切条时容易得到粗细一致的长条。',[
  cut('strips','长条','茄条','去蒂，纵切成手指宽的长条'),cut('dice','小丁','茄丁','切成约 1.5 厘米的小丁'),
  cut('slices','厚片','茄片','斜切成约一指厚的片'),cut('whole','整根','整茄','用细长茄子，洗净去蒂，用叉子在外皮戳几个孔')],
 ['steam','sear','stir','simmer','roast'],['salt'],{steam:'蒸软'}),
 bokchoy:ingredient('上海青','vegetable',150,'挑茎挺、叶片完整的小棵上海青。',[
  cut('separate','梗叶分开','上海青','逐片洗净沥水，菜梗切成段，叶子撕成大片'),cut('halves','纵切两半','对半青菜','洗好后从根部纵切成两半'),
  cut('segments','切小段','青菜段','清洗沥水，横切成短段，粗梗另放'),cut('whole','整棵','整棵青菜','选小棵嫩菜，拨开叶柄冲洗根部泥沙')],
 ['stir','blanch','simmer'],['blanch']),
 beef:ingredient('牛肉','meat',180,'买嫩肩肉或牛里脊，炒或汆的时候让厚薄一致。',[
  cut('slices','薄片','牛肉片','另用生肉板，逆纹切成约 2 至 3 毫米的薄片'),cut('strips','细条','牛肉丝','另用生肉板，逆纹切片后改刀成细条'),
  cut('cubes','小块','牛肉粒','另用生肉板，切成约 1 厘米见方的小块')],
 ['sear','poach','stir'],['marinate'],{sear:'煎炒'}),
 tomato:ingredient('番茄','vegetable',220,'喜欢浓汁，可以挑已经成熟的番茄。',[
  cut('wedges','月牙瓣','番茄瓣','洗净去蒂，切成相近的月牙瓣'),cut('dice','小丁','番茄丁','洗净去蒂，切小丁，留下切出的汁'),cut('slices','薄片','番茄片','洗净去蒂，切成均匀薄片')],
 ['stir','simmer','cold'],['peel'],{simmer:'煮出汁'}),
 egg:ingredient('鸡蛋','protein',2,'按清单买整颗鸡蛋。',[
  cut('beaten','打散','蛋液','磕入碗里，搅至蛋白与蛋黄合匀'),cut('whole','留整颗','整蛋','逐个磕入小碗，保持蛋黄完整')],
 ['pan','steam','poach'],[],{steam:'上锅蒸'}),
 tofu:ingredient('豆腐','protein',200,'需要煎炒时选北豆腐或老豆腐，按包装净重取用。',[
  cut('cubes','小方块','豆腐块','沥干，切约 2 厘米见方的小块'),cut('slabs','厚片','豆腐片','沥干，切成厚约一指的整片')],
 ['sear','simmer','steam','stir'],['blanch','brown'],{simmer:'煨软'}),
 potato:ingredient('土豆','vegetable',240,'选表皮完整、没有发绿或发芽的土豆。',[
  cut('strips','切丝','土豆丝','洗净削皮，切成细丝'),cut('cubes','小块','土豆块','洗净削皮，切成约 1.5 厘米见方的小块'),
  cut('slices','薄片','土豆片','洗净削皮，切成约 3 毫米的片'),cut('mince','碎丁','土豆碎','洗净削皮，切成小米粒大小的碎丁')],
 ['stir','simmer','steam','roast'],['rinse']),
 beans:ingredient('豆角','vegetable',180,'挑完整、鲜嫩的豆角，剔去有损伤的部分。',[
  cut('segments','刀切段','豆角段','洗净摘去两端和老筋，切成长短相近的小段'),cut('snapped','手掰段','掰段豆角','沿两端撕掉老筋，用手掰成约指节长的小段')],
 ['simmer','stir','steam'],['blanch'],{stir:'煮透再炒'}),
 pork:ingredient('猪肉','meat',180,'切丝切片可选里脊，肉末可买现绞的猪肉馅。',[
  cut('strips','细丝','猪肉丝','另用生肉板，先切薄片再切细丝'),cut('slices','薄片','猪肉片','另用生肉板，切成约 3 毫米的薄片'),
  cut('cubes','小块','猪肉丁','另用生肉板，切成约 1 厘米的小块'),cut('mince','剁肉末','猪肉末','另用生肉板，剁成颗粒相近的肉末')],
 ['stir','sear','simmer','steam'],['marinate','blanch']),
 chicken:ingredient('鸡胸肉','meat',200,'买去骨鸡胸肉，处理生鸡肉时另用砧板和刀。',[
  cut('cubes','小块','鸡丁','另用生肉板，切成约 1.5 厘米的鸡丁'),cut('strips','细条','鸡肉条','另用生肉板，逆纹切成粗细一致的肉条'),
  cut('slices','薄片','鸡肉片','另用生肉板，斜切成厚度相近的片')],
 ['sear','stir','simmer','roast','whitecut'],['marinate','coat']),
 shrimp:ingredient('虾仁','meat',160,'按去壳净重买虾仁，冷冻虾仁提前放进冰箱冷藏室解冻。',[
  cut('whole','整只','虾仁','取去壳虾仁挑去虾线，沥干'),cut('segments','切段','虾仁段','去壳挑去虾线，沥干后每只切成两三段')],
 ['stir','sear','poach','steam'],['marinate'])
};
window.KitchenPantry?.extend(ingredients,ingredient,cut);
const sourceMap = {
    milkEggMethod:{title:'知乎原文 · 蒸蛋羹小节（牛奶拌蛋、过筛）',url:'https://zhuanlan.zhihu.com/p/417501730'},
    steamedEggplant: {author:'锦绣V山东', title:'《2022年夜饭菜单来了》里的烧椒茄子',url:'https://zhuanlan.zhihu.com/p/454450486'},
    softEggplant: {title:'控油经验：烧茄子前先蒸或干炒',url:'https://www.zhihu.com/pin/special/1216341228457140224'},
    leafOrder: {title:'如何把青菜炒得更美味？',url:'https://www.zhihu.com/question/479736840/answer/2067438212'},
    blanch: {title:'为什么要对食材进行焯水？有哪些小技巧？',url:'https://www.zhihu.com/question/40365482/answer/1275524836'},
    quickBeef: {title:'为什么有的肉越煮越烂，有的越煮越老？',url:'https://daily.zhihu.com/p/toutiao/7831713?tt_group_id=6247061055344918785'},
    stirBeef: {title:'小炒黄牛肉实测：锅温和翻炒',url:'https://zhuanlan.zhihu.com/p/647848915'},
    tomatoEgg: {title:'番茄炒蛋，先放番茄还是先放蛋？',url:'https://www.zhihu.com/question/581966794/answer/2881186038'},
    tomatoTexture: {author:'碗丸',title:'为什么西红柿炒鸡蛋只在中国十分常见？',url:'https://daily.zhihu.com/story/9787416'},
    steamEgg: {title:'做饭这件治愈的小事 · 水蒸蛋',url:'https://www.zhihu.com/pin/special/1487012476335775745'},
    firmTofu: {title:'《随园食单》：豆腐与“吃货”的自我修养',url:'https://zhuanlan.zhihu.com/p/607405786'},
    chooseTofu: {title:'卤水点豆腐好吃还是石膏点豆腐好吃？',url:'https://www.zhihu.com/question/633125835'}
  };
Object.assign(sourceMap,{
 beanKinds:{author:'卫小妖GOGOGO',title:'各种豆角都怎么叫？做法有什么区别？',url:'https://daily.zhihu.com/story/9747294'},
 porkStrips:{title:'青椒炒肉丝 · 猪里脊和配菜分先后下锅',url:'https://zhuanlan.zhihu.com/p/411985846'},
 tomatoPeel:{title:'番茄去皮的小技巧 · 划浅十字再烫',url:'https://zhuanlan.zhihu.com/p/695432722'},
 potatoRinse:{title:'炒土豆丝用什么土豆？',url:'https://www.zhihu.com/question/24395913/answer/2038710449726821171'},
 potatoWok:{title:'知乎讨论 · 酸辣土豆丝',url:'https://www.zhihu.com/pin/special/1309118750059200512'},
 chickenPan:{title:'切薄片煎鸡胸肉，再用酱汁裹匀',url:'https://www.zhihu.com/question/290342892/answer/1693664629'},
 chickenPotato:{title:'美食百科之鸡腿 · 鸡腿炖土豆',url:'https://zhuanlan.zhihu.com/p/339581929'}
});
const spice=(unit,step,max)=>({unit,step,max});
const seasonings={
 大蒜:spice('克',1,24),生抽:spice('毫升',1,24),盐:spice('克',0.5,5),食用油:spice('毫升',1,25),小米椒:spice('根',0.5,4),
 醋:spice('毫升',1,24),蚝油:spice('克',1,20),糖:spice('克',1,16),料酒:spice('毫升',1,20),豆瓣酱:spice('克',1,20),
 香菇酱:spice('克',1,25),番茄酱:spice('克',1,30),姜:spice('克',1,12),葱:spice('克',1,16),花椒:spice('克',0.25,3),香菜:spice('克',1,12)
};
const flavors={garlic:{大蒜:6,生抽:5},light:{盐:1},soy:{生抽:8},spicy:{小米椒:0.5,生抽:5}};
const createDish=()=>({items:[],flavor:'',name:'',style:'anime'});
const round=n=>Math.round(n*100)/100;
function cleanBoardMixture(value,kind){
 if(!Array.isArray(value?.ingredients))return null;
 const rows=new Map();
 for(const row of value.ingredients){
  const spice=window.FlavorPanel?.seasoning?.(row?.id),amount=row?.amount;
  if(!spice||(spice.kind&&spice.kind!==kind)||!Number.isFinite(amount)||amount<=0||!Number.isSafeInteger(amount*10))continue;
  rows.set(spice.id,{id:spice.id,name:spice.name,amount,unit:spice.unit});
 }
 if(!rows.size)return null;
 return {ingredients:[...rows.values()],mixed:Number.isFinite(value.mixed)?Math.max(0,Math.min(100,Math.round(value.mixed))):0};
}
function copyBoardFlavor(raw,d){
 const original=new Map((Array.isArray(raw?.items)?raw.items:[]).filter(Boolean).map(i=>[i.id,i]));
 for(const item of d.items){
  const marinade=cleanBoardMixture(original.get(item.id)?.marinade,'marinade');
  if(marinade&&ingredients[item.id]?.preps.some(p=>p.id==='marinate'))item.marinade=marinade;
 }
 const dip=cleanBoardMixture(raw?.dip,'dip');
 if(dip&&d.items.length)d.dip=dip;
 return d;
}
function boardFlavorings(dish){
 if(dish?.vessel==='cup'||dish?.vessel==='dessert'||!dish?.items?.length)return [];
 const result=[];
 for(const i of dish.items){
  if(i.prep!=='marinate'||!ingredients[i.id]?.preps.some(p=>p.id==='marinate'))continue;
  const mix=cleanBoardMixture(i.marinade,'marinade');
  if(mix)result.push({kind:'marinade',item:i.id,...mix});
 }
 const dip=dish.vessel!=='pot'&&cleanBoardMixture(dish.dip,'dip');
 if(dip)result.push({kind:'dip',...dip});
 return result;
}
const mixtureText=m=>m.ingredients.map(r=>r.name+' '+r.amount+' '+r.unit).join('、');
// A bowl is measured once at the workbench and retains that quantity on the table.
function addBowlGroceries(groceries,mixes){
 const marketName={ginger:'姜',garlic:'大蒜',scallion:'葱',pepper:'白胡椒粉',sugar:'糖'};
 for(const mix of mixes)for(const row of mix.ingredients){
  if(row.id==='water')continue;
  const name=marketName[row.id]||row.name;
  const existing=groceries.find(g=>g.name===name&&g.unit===row.unit);
  if(existing)existing.qty=round(existing.qty+row.amount);
  else groceries.push({name,unit:row.unit,qty:row.amount});
 }
}
function marinadeStep(item,mix){
 const name=ingredients[item.id].name;
 return {title:name+' · 自调腌料',text:'在生食专用碗中放入'+mixtureText(mix)+'，和'+name+'抓匀，盖好冷藏约 10 分钟。取出食材继续烹调，倒掉剩余生腌汁。',minutes:10};
}
function recommendedFlavor(dish={}){
 const items=Array.isArray(dish.items)?dish.items:[],has=id=>items.some(i=>i?.id===id);
 if(items.length&&items.every(i=>i?.method==='whitecut'))return 'light';
 if(has('tomato')||has('egg')||has('shrimp'))return 'light';
 if(items.some(i=>i&&['beef','pork','chicken'].includes(i.id)))return 'soy';
 if(has('bokchoy')||has('eggplant')||has('beans'))return 'garlic';
 return 'light';
}
function validAmount(id,amount){
 const cap=ingredients[id]?.unit==='个'?60:10000;
 return Number.isInteger(amount)&&amount>=1&&amount<=cap?amount:undefined;
}
function selectedItems(dish){
 const seen=new Set(),result=[];
 for(const item of Array.isArray(dish?.items)?dish.items:[]){
  if(!Object.hasOwn(ingredients,item?.id)||seen.has(item.id))continue;
  const entry=ingredients[item.id];
  const c=entry.cuts.find(o=>o.id===item.cut)||entry.cuts[0];
  result.push({id:item.id,amount:validAmount(item.id,item.amount),cut:c.id,shape:c.shape,cutText:c.prep,
   method:(entry.methods.find(o=>o.id===item.method)||entry.methods[0]).id,
   prep:(entry.preps.find(o=>o.id===item.prep)||entry.preps[0]).id});
  seen.add(item.id);
 }
 return result;
}
function ingredientAmounts(items,people,dish){
 const share=Math.min(1,2.4/items.length);
 return items.map(i=>{
  const entry=ingredients[i.id],target=entry.base*share*people/2;
  const suggested=entry.unit==='个'?Math.max(1,Math.round(target)):Math.max(5,Math.round(target/5)*5);
  const qty=i.amount??suggested;
  const cut=dish.items?.find(item=>item.id===i.id)?.part||'';
  const braised=i.id==='brisket'||i.id==='beef'&&(dish.technique==='braise'||/牛腩|牛腱/.test(cut));
  return {name:entry.name,foodId:i.id,qty,unit:entry.unit,buy:braised?'选肥瘦相间带筋膜的牛腩，切块焯水后再慢炖更软烂':entry.shop};
 });
}
function quantities(dish,items,effectiveFlavor){
 const salted=items.some(i=>i.prep==='salt'),marinated=items.filter(i=>i.prep==='marinate'&&!i.marinade).length;
 const needsOil=items.some(i=>['sear','stir','pan','roast'].includes(i.method)||i.prep==='brown');
 const amounts=Object.fromEntries(Object.keys(seasonings).map(k=>[k,0]));
 Object.assign(amounts,{食用油:needsOil?6:0},flavors[effectiveFlavor]);
 if(!dish.flavor&&items.every(i=>i.method==='whitecut'))amounts.盐=0;
 if(salted)amounts.盐+=0.5;
 if(marinated)amounts.料酒+=3*marinated;
 for(const k of Object.keys(seasonings)){
  if(Object.hasOwn(dish.seasonings||{},k)&&Number.isFinite(dish.seasonings[k]))amounts[k]=Math.max(0,dish.seasonings[k]);
 }
 const prepSalt=salted?Math.min(0.5,amounts.盐):0;
 const prepWine=Math.min(3*marinated,amounts.料酒);
 return {amounts,prepSalt,prepWine,marinated,taste:{...amounts,盐:round(amounts.盐-prepSalt),料酒:round(amounts.料酒-prepWine)}};
}
function actualFlavor(chosen,a){
 if(a.大蒜>=12&&a.生抽>=16)return '浓蒜酱香';
 if(a.豆瓣酱&&a.花椒&&a.小米椒)return '麻辣';
 if(a.醋>=4&&a.糖>=3)return '糖醋';
 if(a.番茄酱>=5)return '茄汁';
 if(a.豆瓣酱>=3)return '酱辣';
 if(a.小米椒)return '微辣';
 if(a.大蒜>=12)return '浓蒜香';
 if(a.大蒜&&(chosen!=='soy'||!a.生抽))return '蒜香';
 if(a.香菇酱>=3)return '香菇酱香';
 if(a.蚝油>=3)return '蚝香';
 if(a.生抽)return '酱香';
 if(a.醋>=4)return '醋香';
 if(a.葱||a.姜)return a.葱&&a.姜?'葱姜香':a.姜?'姜香':'葱香';
 return '清鲜';
}
function prepSteps(items,q,count){
 const cutText=items.map(i=>{
  if(i.method==='whitecut')return ingredients[i.id].name+'先留整，浸熟后再用干净的刀按选定形状分切。';
  const peel=i.prep==='peel'?'先在整只番茄表皮划浅十字，用开水烫至皮边翘起，放凉剥皮，再按选定形状切。':'';
  return ingredients[i.id].name+'：'+peel+i.cutText+'。';
 });
 const steamFish=items.some(i=>i.id==='seabass'&&i.method==='steam');
 const aromatics={大蒜:'蒜切末',姜:steamFish?'姜切薄片，放在蒸盘里垫在鱼身下':'姜切细丝',葱:'葱白和葱绿分开切',小米椒:'小米椒切圈',香菜:'香菜洗净切段'};
 const garnish=Object.keys(aromatics).filter(k=>q.amounts[k]).map(k=>aromatics[k]);
 if(garnish.length)cutText.push(garnish.join('，')+'。');
 const steps=[{title:'洗切备料',text:cutText.join(' ')}];
 const factor=count/2;
 for(const i of items){
  const shape=i.shape;
  if(i.prep==='marinate'&&i.marinade){steps.push(marinadeStep(i,i.marinade));continue}
  const prep={
   salt:q.prepSalt?(i.cut==='whole'?'整根茄子沿长边划开一道口，保留底部相连。':'')+'从清单中取 '+round(q.prepSalt*factor)+' 克盐，抹在露出的茄肉上，出水后轻轻沥去水分。处理用盐已算入清单。':'这盘没有加盐，茄子直接沥干再做。',
   rinse:'用清水轻轻冲掉表面淀粉，沥干再下锅。细丝想留一点脆感时尤其适合。',
   blanch:i.id==='beans'?'烧一锅水，把豆角煮透再沥出。以四季豆为例，可煮约 20 分钟，并检查豆粒中心也已熟透。':i.id==='pork'?'把猪肉放进清水中加热至水开，撇去浮沫，用干净漏勺捞出沥水，接着完成后续加热。':'将'+shape+'放进沸水中短暂焯烫，捞出沥水，留到后面合菜。',
   brown:'用'+(q.amounts.食用油?'清单里的一点油润锅':'不粘锅，中小火温锅')+'，豆腐贴锅的一面定形再轻轻翻，煎到两面浅金色。',
   marinate:q.prepWine?'从清单里分出 '+round(q.prepWine*factor/q.marinated)+' 毫升料酒，和'+shape+'抓匀，盖好冷藏约 10 分钟。倒掉剩余生腌汁。':'这盘料酒用量为零，给'+shape+'抓入少量清水，盖好冷藏约 10 分钟。',
   coat:'用清单里的淀粉薄薄裹住鸡肉表面，厚处抖掉浮粉。'
  };
  if(i.prep!=='none'&&i.prep!=='peel')steps.push({title:ingredients[i.id].name+' · '+prepLabels[i.prep],text:prep[i.prep]});
 }
 return steps;
}
function cookStep(i,withOil){
 const {id,shape,cut,method,prep}=i;
 const title=id==='tomato'&&method==='simmer'?'煮出番茄底汁':ingredients[id].methods.find(m=>m.id===method).name+shape;
 const pan=withOil?'锅里铺一层薄油，':'用干净的不粘锅，';
 let text='',source;
 if(method==='cold'&&(ingredients[id].category==='meat'||['beans','egg'].includes(id)||ingredients[id].aisle==='mushroom')){
  text='选已经彻底熟制并妥善冷却的'+ingredients[id].name+'，用洁净刀板切配，拌入调味后上桌。';
 }else if(method==='whitecut'){
  text='用能没过'+ingredients[id].name+'的清水煮开，转小火后放入，保持水面微动。用温度计测最厚处'+(id==='wings'?'并避开骨头':'')+'，中心达到 74℃ 后捞到干净盘中。'+(id==='chicken'?'稍晾后逆纹分切成选好的形状，摆盘。':cut==='whole'?'沥净水，整只摆盘。':'稍晾后沿关节分段摆盘。');
 }else if(ingredients[id].aisle){
  text=expandedCookStep(i,withOil);
 }else if(id==='beans'){
  const cooked=prep==='blanch'?'取出刚才已煮透的豆角。':'先把豆角放进足量沸水里煮到里外熟透。四季豆可煮约 20 分钟，确认里面的豆粒也熟透后再进行下一步。';
  const finish=method==='stir'?pan+'倒入熟豆角炒到表面水汽散开。':method==='steam'?'沥水装入浅盘，水开后上屉蒸至软嫩。':'保留少量热汤，小火焖软，再收至锅底留少量汁。';
  text=cooked+finish;
 }else if(id==='egg'){
  if(method==='steam'){
   text=(cut==='beaten'?'给蛋液兑入约等体积的温水，搅匀撇去浮沫。':'把磕好的整蛋轻轻滑入耐热浅碟，保持蛋黄完整。')+'水开后上屉，在碗上盖小碟，以中小火蒸到蛋白、蛋黄或蛋羹中心凝固。';
   if(cut==='beaten')source='steamEgg';
  }else if(method==='poach'){
   text=cut==='beaten'?'让清水保持微沸，缓缓淋一圈蛋液，等蛋花凝固再轻轻搅散。':'水开转小火，把整蛋轻轻滑入微沸的清水，煮到蛋白蛋黄凝固再捞出。';
  }else{
   text=pan+(cut==='beaten'?'倒蛋液，边缘凝住后向中间轻推成块，等蛋液凝固盛出。':'把整蛋逐个滑入，底面定形后翻面，或添少量水盖盖，煎到蛋白、蛋黄凝固。');
  }
 }else if(id==='bokchoy'){
  if(prep==='blanch'&&method==='blanch')text='取刚焯过的青菜，检查厚梗也已变透，沥干摆盘。若粗梗仍硬就回沸水继续加热。';
  else{
   const stem=cut==='separate'||cut==='segments'?'先放菜梗，等边缘变透再加嫩叶。':'把较厚的梗部先贴近热源，再让整片叶子一起受热。';
   if(method==='stir'){text=(withOil?'锅内薄薄铺油，烧热后下菜。':'锅里煮开一小勺水，再下菜。')+stem+'叶片刚软就盛出。';source='leafOrder'}
   if(method==='blanch'){text='水沸腾后下菜。'+stem+'等菜梗断生就捞出沥水。';source='blanch'}
   if(method==='simmer')text='加少量水煮开。'+stem+'把菜梗煮到你喜欢的软度，最后收住汤汁。';
  }
 }else if(id==='tomato'){
  if(method==='cold')text='用洗净的盘子盛切好的'+shape+'，留住自然渗出的汁，合菜时再拌。';
  if(method==='simmer')text='把'+shape+'连切出的汁放进锅里，加少量清水，小火压炒到边缘散开。留住锅底番茄汁。';
  if(method==='stir')text=pan+'放入'+shape+'，翻炒到边缘稍软、盘中还能看到切好的形状时先盛出。';
 }else if(id==='tofu'){
  if(method==='sear')text=prep==='brown'?'刚才已经把豆腐煎到两面定形。把较厚的块回锅热透，保持金黄表面。':pan+'擦干'+shape+'表面的水，单层摆进锅。底面能轻轻推动时翻面，煎到中心也热透。';
  if(method==='stir')text=pan+'放入'+shape+'，用铲背从锅底轻推，翻到各面都热透后盛出。';
  if(method==='steam')text='把'+shape+'排进浅盘，水开上屉，蒸到中间热透，沥掉盘底多余水分。';
  if(method==='simmer')text='把'+shape+'平铺在锅中，添水约到半高。小火加盖煨到芯里热透，轻晃锅身后收掉多余水分。';
  if(method==='sear')source='firmTofu';
 }else if(id==='eggplant'||id==='potato'){
  const whole=id==='eggplant'&&cut==='whole';
  const done=id==='eggplant'?'筷子能轻松穿过茄肉最厚处':'土豆中心熟透，夹开没有生硬的芯';
  if(method==='steam')text='水开后把'+shape+'铺进蒸盘，盖盖蒸到'+done+'，取出沥水。';
  if(method==='roast')text='烤箱预热至 200℃。'+(withOil?'用清单里的油薄薄刷匀表面。':'烤盘铺烘焙纸。')+'将'+shape+'摊成单层，中途翻面，烤到边缘上色、'+done+'。';
  if(method==='simmer')text='将'+shape+'放进锅里，加水至食材半高，加盖小火焖到'+done+'。揭盖收到锅底有少量汁。';
  if(method==='sear'||method==='stir'){
   text=pan+`把${shape}${method==='sear'?'平铺，底面微黄后再翻面':'下锅，边翻动边加热'}。`;
   if(whole)text+='整根比较厚，沿锅边分次添水盖盖焖软，翻几次面，确认'+done+'再收干。';
   else if(id==='potato'&&cut==='strips')text+='土豆丝相互拨散，锅干时添少量水，炒到断生再盛出。';
   else text+='添少量水盖盖焖到'+done+'，开盖收干。';
  }
  if(id==='eggplant'&&method==='steam')source='steamedEggplant';
 }else{
  const done={chicken:'鸡胸肉最厚处中心达到 74℃',pork:cut==='mince'?'肉末充分炒散烧透，中心至少达到 71℃':'猪肉最厚处也熟透',beef:'最厚的牛肉也熟透',shrimp:'虾肉中心呈不透明的白色，最厚处也已熟透'}[id];
  if(method==='roast')text='烤箱预热到 200℃。把'+shape+'摊在铺好烘焙纸的烤盘上，'+(withOil?'薄刷一点油，':'')+'烤到'+done+'。';
  if(method==='simmer'||method==='poach')text=(method==='simmer'?'锅里添水至刚好没过食材，小火带盖炖煮':'水开后转小火，分批把食材滑进微沸的水里拨散')+'，到'+done+'后用干净的碗盛出。';
  if(method==='steam')text='把'+shape+'在浅盘里铺成薄层，水开后上屉，盖盖蒸到'+done+'。';
  if(method==='sear'||method==='stir')text=pan+'把'+shape+'分批下锅。'+(cut==='mince'?'先用铲子把肉末划散，炒到颗粒分明。':method==='sear'?'单面贴锅煎到可以推动，再翻面。':'把肉拨散翻炒，让相互重叠的部分分开受热。')+'等到'+done+'再盛入干净盘子。';
  if(id==='beef'&&(method==='stir'||method==='sear'))source='stirBeef';
 }
 return {title,text,...(source?{source}:{})};
}
function expandedCookStep(item,withOil){
 const {id,method,shape,cut}=item,entry=ingredients[id];
 const pan=withOil?'用清单中的油润锅。':'用干净的不粘锅。';
 const layered=cut==='separate'?'先下厚梗，等边缘变透明再加叶子。':'把'+shape+'分批铺开。';
 const smallFish=id==='seabass'&&cut==='whole';
 const finish=entry.done;
 switch(method){
  case 'cold':return '确认食材已洗净，用干净案板切好后放入干净碗，临上桌再加调味。';
  case 'steam':return '水开后放入蒸盘，把'+shape+'铺开。'+(smallFish?'在鱼盘下垫蒸架，让蒸汽能从盘边通过。':'')+'盖盖蒸到'+finish+'。';
  case 'simmer':return '放入'+shape+'，加水至接近食材高度，煮开后转小火加盖，煮到'+finish+'。开盖收汁。';
  case 'poach':return '清水煮开后转至微沸，放入'+shape+'，煮到'+finish+'后盛出。';
  case 'blanch':return '把'+shape+'下入沸水，待'+finish+'后捞起，沥干再盛盘。';
  case 'roast':return '在烤盘上将'+shape+'排成单层，'+(withOil?'薄薄刷油，':'用烘焙纸垫盘，')+'烤至'+finish+'；带骨食材测最厚处时避开骨头。';
  case 'sear':return pan+'把'+shape+'平铺，底面定形、能推动时翻面，煎到'+finish+'再盛出。';
  case 'stir':return pan+layered+'翻炒到'+finish+'，用干净盘子盛出。';
 }
}
function cookingSteps(items,withOil){
 const tomato=items.find(i=>i.id==='tomato'&&['stir','simmer'].includes(i.method));
 const panEgg=items.find(i=>i.id==='egg'&&i.method==='pan'&&i.cut==='beaten');
 if(items.length===2&&tomato&&panEgg){
  return [cookStep(panEgg,withOil),{title:'番茄炒软出汁',text:'用原锅翻炒'+tomato.shape+'至变软出汁，留在锅里。把刚才盛出的蛋块放回番茄汁中，轻轻翻匀。'}];
 }
 const base=items.find(i=>i.id==='tomato'&&i.method==='simmer');
 const flow={roast:1,steam:2,simmer:3,whitecut:3,sear:4,pan:5,stir:6,blanch:7,poach:8,cold:9};
 const sorted=[...items].sort((a,b)=>Number(b.id==='beans')-Number(a.id==='beans')||flow[a.method]-flow[b.method]);
 if(!base||items.length===1){
  const byId=new Map(items.map(i=>[i.id,i]));
  const duck=byId.get('duck'),mushroom=byId.get('shiitake'),ribs=byId.get('ribs'),lotus=byId.get('lotus');
  const potato=byId.get('potato'),chicken=byId.get('chicken'),pork=byId.get('pork'),tofu=byId.get('tofu'),egg=byId.get('egg'),shrimp=byId.get('shrimp');
  let duo=[],shared=[];
  if(duck?.method==='simmer'&&mushroom?.method==='simmer'){
   duo=[duck,mushroom];
   shared=[{title:'同锅焖鸭腿和香菇',text:'先把'+duck.shape+'加水煮开，再转小火加盖焖。等鸭肉开始软，再加入'+mushroom.shape+'同煮。继续焖到香菇熟透、鸭腿最厚处达到 74℃，用温度计探测时避开骨头。揭盖收汁。'}];
  }else if(ribs?.method==='simmer'&&lotus?.method==='simmer'){
   duo=[ribs,lotus];
   shared=[{title:'同锅炖排骨和莲藕',text:'先把'+ribs.shape+'加水煮开，转小火带盖炖。肉开始变软后，再加'+lotus.shape+'。继续炖到排骨靠骨处熟透、筷子能扎进最厚的藕段。'}];
  }else if(potato?.method==='simmer'&&chicken?.method==='simmer'){
   duo=[potato,chicken];
   const potatoFirst=['cubes','slices'].includes(potato.cut);
   shared=[{title:'同锅炖鸡肉和土豆',text:(potatoFirst?'先把'+potato.shape+'放进锅，加水到将没过，煮到边缘稍软，再加'+chicken.shape:'先把'+chicken.shape+'加水煮开，再放入切得细小的'+potato.shape)+'。保持小火，炖到土豆中心熟透、鸡肉最厚处达到 74℃，一起留在炖汁里。'}];
  }else if(pork?.cut==='mince'&&tofu?.method==='simmer'&&['sear','stir'].includes(pork.method)){
   duo=[pork,tofu];shared=[cookStep(pork,withOil),{title:'用肉末汁烧豆腐',text:'把炒熟的肉末和少量热水放在同一锅。轻轻滑入'+tofu.shape+'，用小火煨到里面热透，时不时晃锅，让肉末汁裹住表面。'}];
  }else if(egg?.method==='pan'&&egg.cut==='beaten'&&shrimp&&['stir','sear'].includes(shrimp.method)){
   duo=[shrimp,egg];shared=[cookStep(shrimp,withOil),{title:'虾仁滑蛋',text:'把熟虾仁盛到干净盘里。用不粘锅倒入蛋液，边缘凝住时轻推成块，放回熟虾仁。等蛋液完全凝固就一起盛出。'}];
  }
  return [...sorted.filter(i=>!duo.includes(i)).map(i=>cookStep(i,withOil)),...shared];
 }
 const inSauce=sorted.filter(i=>i!==base&&i.id!=='beans'&&!ingredients[i.id].aisle&&(i.method==='simmer'||i.method==='poach'));
 const separate=sorted.filter(i=>i!==base&&!inSauce.includes(i));
 const steps=separate.map(i=>cookStep(i,withOil));
 steps.push(cookStep(base,withOil));
 const rank={chicken:0,pork:0,potato:1,eggplant:1,tofu:2,beef:3,shrimp:3,bokchoy:4,egg:5};
 inSauce.sort((a,b)=>(rank[a.id]??(ingredients[a.id].category==='meat'?0:2))-(rank[b.id]??(ingredients[b.id].category==='meat'?0:2)));
 for(const i of inSauce){
  let text;
  if(i.id==='tofu')text='沿锅边加些热水，轻轻放入'+i.shape+'。小火煨到中心热透，让番茄汁裹住豆腐，晃锅代替用力翻铲。';
  else if(i.id==='egg'){
   text=i.cut==='beaten'?'锅里留够能轻轻流动的番茄汤汁，煮到微沸。沿锅边缓慢淋入蛋液，等蛋花完全凝固，再轻轻推匀。':'让番茄汤汁保持微沸，给整蛋留出空隙，轻轻滑入，盖盖煮到蛋白蛋黄凝固。';
  }
  else if(i.method==='poach')text='给番茄汁添足清水烧开，保持微沸，分批滑入'+i.shape+'，拨散后煮到'+(i.id==='shrimp'?'中心不透明、虾肉熟透':'最厚的肉片中心也熟透')+'。';
  else if(i.id==='bokchoy')text='锅底保留一些番茄汤汁，先将较厚的梗部煮到有些透明，再放叶片，轻推一遍让青菜裹汁。';
  else text='把'+i.shape+'放入番茄底，添水至接近食材高度，小火加盖煨到'+({chicken:'鸡肉最厚处达到 74℃',pork:'猪肉中心也熟透',potato:'筷子能穿过最厚土豆块',eggplant:'茄肉从里到外柔软'}[i.id]||'食材里外都热透')+'。';
  steps.push({title:i.id==='egg'?(i.cut==='beaten'?'沿锅边淋蛋花':'把整蛋滑入汤汁'):(i.method==='poach'?'番茄汤汆':'借番茄汁煨')+i.shape,text});
 }
 return steps;
}
function notePool(items){
 const notes=[],seen=new Set(),has=id=>items.some(i=>i.id===id);
 function add(text,source,query){
  const key=source||query;if(seen.has(key))return;seen.add(key);
  notes.push(source?{text,source}:{text,query});
 }
 if(has('tomato')&&has('tofu'))add('想把这两样做成同一盘，可以把番茄先做成底汁，再用汁煨豆腐。也能点进去看看其他人的火候。',null,'番茄烧豆腐 家常 做法');
 if(has('tomato')&&has('beef'))add('薄牛肉片需要的加热时间比煮出一锅番茄汁短。想吃汤汁版，可以先把番茄煮好再下肉。',null,'番茄牛肉片 先煮番茄');
 if(items.length===2&&items.some(i=>i.id==='tomato'&&['stir','simmer'].includes(i.method))&&items.some(i=>i.id==='egg'&&i.cut==='beaten'&&i.method==='pan'))add('答主把两种食材分开处理，番茄可以多煮一会儿出汁，蛋块的形状更好保留。','tomatoEgg');
 if(has('egg')&&has('shrimp'))add('想做虾仁滑蛋，先让虾仁熟透，蛋液下锅后轻推成块再合在一起。',null,'虾仁滑蛋 家常 做法');
 if(has('potato')&&has('chicken'))add('原文的鸡腿先腌约 20 分钟、再焯水。土豆预煮 5 分钟，鸡块炒香后与土豆加水同炖，最后收汁。厨房用鸡胸肉，依据当前块形和熟度调整时间。','chickenPotato');
 if(has('eggplant')&&has('pork'))add('肉末和茄子各自受热后再合锅，肉末比较容易拨散。想做这一路，可以参考肉末茄子的步骤。',null,'肉末茄子 家常做法');
 for(const {id,method} of items){
  switch(id){
   case 'eggplant':
    if(method==='steam')add('锦绣V山东做烧椒茄子时先蒸熟茄条。想少放油，可以借用这个步骤，再配你选的调料。','steamedEggplant');
    add('有些做法会先把茄肉加热到软，再决定添多少油。这样更容易掌握锅底的用油量。','softEggplant');
    add('另一种路径是把茄子蒸熟，趁热拌上调味汁。','steamedEggplant');break;
   case 'potato':add('厨房做脆口土豆丝，会先冲洗切好的丝，带走表面淀粉。','potatoRinse');
    add('想做酸辣口，可以看看其他人怎样给土豆丝配醋。','potatoWok');break;
   case 'bokchoy':add('梗比叶子厚时，让梗先受热，再放叶片，两种口感更容易一起照顾。','leafOrder');add('小棵青菜焯过后沥水，也可以直接拌料。','blanch');break;
   case 'beans':add('卫小妖GOGOGO把油豆角写作肉厚、适合炖肉的一种豆角。另一种豆荚质地疏松的叫白不老。','beanKinds');add('豆角先煮透，再与其他已经熟的食材合锅。想看不同家庭怎么焖，可以搜这组做法。',null,'家常焖豆角 四季豆 熟透');break;
   case 'beef':add('较嫩的部位适合短时加热，肉片熟透就盛出可以少损失一些水分。','quickBeef');add('原帖小炒牛肉用全程大火，翻炒速度按阶段改变。换成家用小锅，厨房建议分批下肉。','stirBeef');break;
   case 'pork':add('一份青椒炒肉丝的做法把猪里脊和菜椒都切丝，先炒肉，再加较易熟的菜椒。想换配菜，也可以借这个顺序。','porkStrips');add('猪肉末适合先划散，肉片更适合摊开再翻。可以按你选的切法继续找家常做法。',null,'猪肉 '+ingredients.pork.methods.find(m=>m.id===method).name+' 家常 做法');break;
   case 'chicken':if(method==='whitecut'){add('整块浸熟后再切，用干净的小碟盛蘸料。',null,'白切鸡胸肉 浸熟 切片');break}add('知乎上的一种做法是把鸡胸肉切成薄片，先煎熟，再裹上酱汁。','chickenPan');add('酱汁放在后面可以自己控制咸淡，也能比较不同切法的手感。',null,'煎鸡胸肉 鸡丁 火候');break;
   case 'shrimp':add('汆虾仁时分批下锅，让每只虾仁都有足够空间受热。','blanch');add('也可以看看虾仁下锅时怎样沥水，减少翻炒时的积水。',null,'虾仁 沥干 滑炒 做法');break;
   case 'tomato':
    if(items.some(i=>i.id==='egg'&&i.method==='pan'))add('番茄和蛋在锅里相遇的时机不同，成菜里能看到的蛋块也会不同。','tomatoTexture');
    else {add('如果要用番茄汁裹住同盘的食材，可以从切小一点、保留切出的汁开始。',null,'番茄丁 煮出汁 做法');add('想把汤汁做得更细，可以先在番茄皮上划浅十字，烫到皮边翘起后剥掉，再切配。','tomatoPeel')}break;
   case 'egg':
    if(method==='steam')add('蒸蛋羹可以先把温水和蛋液混合。浅碗受热快些，最后确认中心已凝固。','steamEgg');
    if(!has('tomato')){add('你可以从不同的蛋块大小入手，比较滑炒、蒸或汆蛋花。',null,'鸡蛋 '+ingredients.egg.methods.find(m=>m.id===method).name+' 做法');add('想换成蒸蛋时，蛋液加温水后放进浅碗，有助于均匀受热。','steamEgg')}
    break;
   case 'tofu':add(method==='simmer'?'煨豆腐时，豆腐的软硬会影响能否保住块形，选购时可以先看凝固方式。':'煎炒时可以选质地结实的北豆腐，让切好的形状比较容易保住。','chooseTofu');if(method==='sear'||method==='stir')add('豆腐表面沥干，切得厚薄一致，再煎会更容易翻面。','firmTofu');else add('想留住豆腐的块形，用小火轻煨，起锅前用锅铲轻推。',null,'家常煨豆腐 怎么保持整块');break;
  }
 }
 return notes;
}
function servedName(i){
 if(i.id==='egg')return i.method==='steam'?(i.cut==='beaten'?'蛋羹':'蒸蛋'):i.method==='poach'?(i.cut==='beaten'?'蛋花':'荷包蛋'):(i.cut==='whole'?'煎蛋':'炒蛋');
 return i.id==='tomato'&&i.cut==='wedges'?'番茄':i.shape;
}
const namingOrder=['shrimp','beef','chicken','pork','egg','tomato','eggplant','potato','beans','bokchoy','tofu'];
function singleName(i){
 if(i.method==='whitecut')return '白切'+ingredients[i.id].name;
 const verb={sear:'香煎',pan:'香煎',stir:'小炒',steam:'清蒸',simmer:'家常烧',poach:'水汆',blanch:'白灼',roast:'烤',cold:'凉拌'}[i.method];
 if(i.id==='egg')return servedName(i);
 if(i.id==='tomato')return i.method==='simmer'?'炖番茄':verb+'番茄';
 if(i.id==='tofu')return i.method==='sear'?'香煎豆腐':verb+'豆腐';
 return verb+(i.id==='bokchoy'?'上海青':i.shape);
}
function menuBaseName(items){
 const [lead,second]=items;
 const byId=Object.fromEntries(items.map(i=>[i.id,i]));
 const {tomato,egg,tofu,shrimp,pork,beef,chicken,potato,eggplant,beans,duck,shiitake,ribs,lotus}=byId;
 const friedEgg=egg?.method==='pan'&&egg.cut==='beaten';
 const stir=i=>i&&['stir','sear','pan'].includes(i.method);
 if(items.length===1)return singleName(lead);
 if(items.length===2){
  if(duck?.method==='simmer'&&shiitake?.method==='simmer')return '香菇焖鸭腿';
  if(ribs?.method==='simmer'&&lotus?.method==='simmer')return '莲藕炖排骨';
  if(tomato&&egg)return tomato.method==='cold'?'鲜番茄配'+servedName(egg):'番茄'+servedName(egg);
  if(shrimp&&friedEgg&&stir(shrimp))return '虾仁滑蛋';
  if(tomato?.method==='simmer'&&tofu?.method==='simmer')return '番茄烧豆腐';
  if(tomato?.method==='simmer'&&beef?.method==='poach')return '番茄汆'+beef.shape;
  if(tomato?.method==='simmer'&&eggplant?.method==='simmer')return '番茄焖茄子';
  if(chicken&&potato)return '土豆'+(chicken.method==='simmer'&&potato.method==='simmer'?'炖':stir(chicken)&&stir(potato)?'炒':'配')+chicken.shape;
  if(pork&&eggplant&&pork.cut==='mince')return '肉末茄子';
  if(pork&&tofu&&pork.cut==='mince')return '肉末豆腐';
  if(pork&&beans&&stir(pork)&&stir(beans))return '豆角炒'+pork.shape.slice(1);
  return servedName(lead)+'配'+servedName(second);
 }
 if(items.length===3){
  if(tomato&&tofu&&egg){
   if(tomato.method==='simmer'&&tofu.method==='simmer'&&egg.method==='poach'&&egg.cut==='beaten')return '番茄豆腐烩蛋';
   return '番茄豆腐'+servedName(egg);
  }
  if(tomato&&tofu&&beef)return tomato.method==='simmer'&&beef.method==='poach'?'番茄豆腐汆'+beef.shape:'番茄牛肉豆腐';
  const names=items.map(i=>i.id==='egg'?servedName(i):ingredients[i.id].name.replace('鸡胸肉','鸡肉'));
  const suffix=items.every(stir)?'小炒':items.every(i=>i.method==='steam')?'蒸盘':'合菜';
  const trio=names.join('');
  return trio.length+suffix.length<=9?trio+suffix:trio;
 }
 return '什锦'+(lead.id==='egg'?servedName(lead):ingredients[lead.id].name)+(items.every(stir)?'小炒':'合菜');
}
function buildName(items,flavorName){
 const ordered=[...items].sort((a,b)=>(namingOrder.includes(a.id)?namingOrder.indexOf(a.id):100)-(namingOrder.includes(b.id)?namingOrder.indexOf(b.id):100)||a.id.localeCompare(b.id));
 const base=menuBaseName(ordered);
 const name=base.length<=9?base:'家常'+ingredients[ordered[0].id].name+'合菜';
 if(flavorName==='清鲜')return name;
 const compact=name.replace(/^香煎/,'煎').replace(/^小炒/,'炒').replace(/^清蒸/,'蒸').replace(/^家常烧/,'烧');
 if(flavorName.length+compact.length<=9)return flavorName+compact;
 return name;
}
function finishingStep(items,q){
 const a=q.taste,lines=[];
 const steamFish=items.some(i=>i.id==='seabass'&&i.method==='steam');
 const aromatics=['大蒜','姜','葱','小米椒','花椒'].filter(k=>a[k]&&!(k==='姜'&&steamFish)).map(k=>({大蒜:'蒜末',姜:'姜丝',葱:'葱白',小米椒:'椒圈',花椒:'花椒'}[k]));
 const paste=['豆瓣酱','番茄酱','香菇酱'].filter(k=>a[k]);
 const sauce=['生抽','蚝油','糖','盐'].filter(k=>a[k]);
 const hasSaucyTomato=items.some(i=>i.id==='tomato'&&i.method==='simmer');
 if(aromatics.length||paste.length||a.料酒){
  lines.push(a.食用油?'在干净锅里留一点油，小火调汁。':'小锅加一勺水，小火调汁。');
  if(aromatics.length)lines.push('先放'+aromatics.join('、')+(a.食用油?'，小火炒出香气。':'，加热到香味融进水里。')+(a.花椒?'花椒出香后捞出。':''));
  if(paste.length)lines.push('加'+paste.join('、')+'翻匀，再加一小勺水化开。');
  if(a.料酒)lines.push('加剩下的料酒煮开，让酒气散去。');
 }
 if(sauce.length)lines.push('把用于调味的'+sauce.join('、')+'加热水调开。');
 if(a.大蒜>=10)lines.push('这份蒜会比较抢味，让蒜末在小火上多受热一会儿，等辛辣的生蒜味转柔再起锅。');
 if(a.醋)lines.push('起锅前兑入醋，先尝再决定是否全加。');
 const cold=items.filter(i=>i.method==='cold'),fragile=items.filter(i=>i.id==='egg'&&i.method==='steam');
 const warm=items.filter(i=>!cold.includes(i)&&!fragile.includes(i));
 if(hasSaucyTomato&&warm.length>1&&warm.every(i=>i.id!=='beans'&&!ingredients[i.id].aisle&&['simmer','poach'].includes(i.method)))lines.push('轻晃原锅，让汤汁均匀裹住食材，趁热盛出。');
 else if(steamFish&&warm.length>1)lines.push('用宽铲轻托蒸好的鲈鱼，移到净盘中央，把其余的热菜沥干摆在盘边。');
 else if(warm.length>1)lines.push((hasSaucyTomato?'将做好的热食材轻轻拌进番茄底汁':'把做好的'+warm.map(servedName).join('、')+'放回同一锅轻轻拌匀')+'，趁热盛盘。');
 else if(warm.length)lines.push('把做好的'+(warm[0].id==='egg'?'鸡蛋':warm[0].shape)+'盛盘。');
 if(cold.length)lines.push('把'+cold.map(servedName).join('、')+'另放或最后摆盘，临上桌再拌。');
 if(fragile.length)lines.push('蒸蛋留在浅碗里端上桌，其他配料和汁可铺在蛋面。');
 if(aromatics.length||paste.length||sauce.length||a.料酒||a.醋){
  const salty=a.盐/2+a.生抽/16+a.蚝油/14+a.豆瓣酱/14+a.香菇酱/20;
  lines.push(salty>=1.3?'这碗汁咸味偏集中。先把约三分之一拌到成菜里，尝一口再添，碗底余汁可以留着。':'先淋上半份调味汁，再按口味添。');
 }
 if(a.食用油&&!aromatics.length&&!paste.length&&!items.some(i=>['pan','stir','sear','roast'].includes(i.method)||i.prep==='brown'))lines.push('把选好的油温热，少量淋在盘面。');
 if(a.葱||a.香菜)lines.push('临上桌撒'+[a.葱?'葱绿':'',a.香菜?'香菜':''].filter(Boolean).join('和')+'。');
 return {title:'合味上桌',text:lines.join('')};
}
function isMilkCustard(dish){
 if(dish?.milkCustard!==true||!Array.isArray(dish.items)||dish.items.length!==2)return false;
 const egg=dish.items.find(i=>i?.id==='egg'),tofu=dish.items.find(i=>i?.id==='tofu');
 return egg?.cut==='beaten'&&egg.method==='steam'&&tofu?.cut==='cubes'&&tofu.method==='steam'&&(tofu.prep||'none')==='none';
}
function custardSteps(groceries,amounts){
 const eggs=groceries.find(g=>g.name==='鸡蛋').qty,tofu=groceries.find(g=>g.name==='豆腐').qty,milk=groceries.find(g=>g.name==='纯牛奶').qty;
 const seasoning=['盐','糖'].filter(name=>amounts[name]>0).map(name=>name+' '+amounts[name]+' 克').join('和');
 return [
  {title:'豆腐切小块铺在碗底',text:'把 '+tofu+' 克嫩豆腐切成小块，沥去表面水分，铺在浅耐热碗里。'},
  {title:'打匀蛋液，再加牛奶',text:'把 '+eggs+' 个鸡蛋轻轻打匀，加入 '+milk+' 毫升纯牛奶'+(seasoning?'和'+seasoning:'')+'，搅匀过筛，沿碗边倒进去。',source:'milkEggMethod'},
  {title:'水开上锅，蒸至中心凝固',text:'碗口盖一只耐热小盘。水开后转中小火，蒸到中心完全凝固、轻晃碗只有微微颤动。浅碗可先在 12 分钟检查，分量大可分碗，未凝固就继续蒸。'},
  {title:'趁热上桌',text:'用隔热手套取出。豆腐在底下，奶香主要在蛋羹里。'+(Object.keys(amounts).some(name=>!['盐','糖'].includes(name)&&amounts[name]>0)?'自调的其他调料另起小锅加热到熟，少量淋在蛋羹表面。':'')}
 ];
}
function makePlan(dish={},people=2){
 const items=selectedItems(dish);
 if(!items.length)return {name:'我的新菜',flavorName:'',effectiveFlavor:recommendedFlavor(dish),steps:[],groceries:[],tips:[],seasoningAmounts:{},tasteAmounts:{}};
 const mixes=boardFlavorings(dish);
 for(const mix of mixes)if(mix.kind==='marinade'){const i=items.find(i=>i.id===mix.item);if(i)i.marinade=mix}
 const effectiveFlavor=Object.hasOwn(flavors,dish.flavor)?dish.flavor:recommendedFlavor(dish);
 const count=Math.max(1,Math.min(6,Math.round(Number(people))||2)),q=quantities(dish,items,effectiveFlavor),flavorName=actualFlavor(effectiveFlavor,q.taste);
 const milkCustard=isMilkCustard(dish);
 const groceries=ingredientAmounts(items,count,dish);
 if(milkCustard)groceries.push({name:'纯牛奶',qty:groceries.find(row=>row.name==='鸡蛋').qty*70,unit:'毫升',buy:'用无糖纯牛奶，按实际用量取。'});
 const seasoningAmounts={},tasteAmounts={};
 for(const [name,s] of Object.entries(seasonings)){
  seasoningAmounts[name]=round(q.amounts[name]*count/2);
  tasteAmounts[name]=round(q.taste[name]*count/2);
  if(seasoningAmounts[name]>0)groceries.push({name,qty:seasoningAmounts[name],unit:s.unit});
 }
 if(!milkCustard&&items.some(i=>i.prep==='coat'))groceries.push({name:'淀粉',qty:round(4*count/2),unit:'克',buy:'裹粉用，家里有玉米淀粉或土豆淀粉都可以。'});
 let steps;
 if(milkCustard)steps=custardSteps(groceries,seasoningAmounts);
 else{
  const cooked=cookingSteps(items,q.amounts.食用油>0),finish=finishingStep(items,q);
  if(cooked.some(step=>step.title==='番茄炒软出汁'))finish.text='蛋块和番茄已经合锅。按材料表调味，翻匀后盛盘。';
  steps=[...prepSteps(items,q,count),...cooked,finish];
 }
 const dip=mixes.find(m=>m.kind==='dip');
 if(dip)steps.push({title:'配上蘸料',text:'另取干净的小碟，放入'+mixtureText(dip)+'，拌匀后放在成菜旁，随吃随蘸。'});
 addBowlGroceries(groceries,mixes);
 const name=(typeof dish.name==='string'&&dish.name.trim())||(milkCustard?'奶香豆腐蒸蛋':buildName(items,flavorName));
 return {name,flavorName:milkCustard?'奶香':flavorName,effectiveFlavor,steps,groceries,tips:milkCustard?[{source:'milkEggMethod',text:'原文的牛奶蛋羹先把牛奶和蛋液拌匀、过筛。厨房在此基础上加入嫩豆腐，配料和用量按本盘调整。'}]:notePool(items),seasoningAmounts,tasteAmounts};
}
function variants(dish={}){
 const items=selectedItems(dish);
 if(!items.length)return [];
 const soft={eggplant:'steam',bokchoy:'blanch',beef:'poach',tomato:'simmer',egg:'steam',tofu:'simmer',potato:'simmer',beans:'simmer',pork:'steam',chicken:'simmer',shrimp:'poach'};
 const crisp={eggplant:'sear',bokchoy:'stir',beef:'sear',tomato:'stir',egg:'pan',tofu:'sear',potato:'stir',beans:'stir',pork:'sear',chicken:'sear',shrimp:'stir'};
 return [{title:'软嫩清爽',methods:soft},{title:'煎香下饭',methods:crisp}].flatMap(v=>{
  const methodFor=id=>v.methods[id]||ingredients[id].methods.find(m=>(v.methods===soft?['steam','simmer','poach','blanch','cold']:['sear','stir','roast']).includes(m.id))?.id||ingredients[id].methods[0].id;
  const changed=items.filter(i=>i.method!==methodFor(i.id));
  if(!changed.length)return [];
  const next=items.map(({id,cut,prep,amount})=>({id,cut,prep,amount,method:methodFor(id)}));
  const reason=changed.map(i=>ingredients[i.id].name+'改'+ingredients[i.id].methods.find(m=>m.id===methodFor(i.id)).name).join('，')+'。切法和调味照旧。';
  return [{title:v.title,reason,dish:{...dish,items:next}}];
 });
}
function localId(){
 if(globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
 const bytes=globalThis.crypto.getRandomValues(new Uint8Array(16));
 return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
}
window.KitchenDesign={localId,ingredients,createDish,makePlan,sourceMap,variants,seasonings,recommendedFlavor,validAmount,isMilkCustard,copyBoardFlavor,cleanBoardMixture,boardFlavorings,addBowlGroceries,marinadeStep};
})();
