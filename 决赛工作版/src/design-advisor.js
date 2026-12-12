(()=>{
'use strict';
const recipes=()=>window.KitchenDesign;
const ingredientName=id=>recipes().ingredients[id].name;
const joinNames=items=>items.map(i=>ingredientName(i.id)).join('、');
const methodsOf=(item)=>recipes().ingredients[item.id].methods;
const methodName=item=>(methodsOf(item).find(m=>m.id===item.method)||methodsOf(item)[0]).name;
const cutName=item=>(recipes().ingredients[item.id].cuts.find(c=>c.id===item.cut)||recipes().ingredients[item.id].cuts[0]).name;
const withNewItem=(dish,id)=>{
 const g=recipes().ingredients[id];
 return {...dish,items:[...dish.items,{id,cut:g.cuts[0].id,method:g.methods[0].id,...(g.preps?.length?{prep:g.preps[0].id}:{})}]};
};

// Each line explains what the two ingredients contribute. Titles describe the
// pairing, so choosing a different technique never silently renames a recipe.
const pairings=[
 ['lamb','onion','洋葱配羊肉','葱香和羊肉搭起来味道更饱满。','洋葱炒羊肉片 家常'],
 ['duck','shiitake','香菇配鸭腿','鸭腿适合焖软，香菇可以接住肉汁。','香菇焖鸭腿 家常'],
 ['seabass','broccoli','鲈鱼配西兰花','鲈鱼和西兰花可以分别加热，最后一同摆盘。','清蒸鲈鱼 配西兰花'],
 ['salmon','broccoli','三文鱼配西兰花','西兰花可以保留一点脆，搭配鱼肉的油润。','香煎三文鱼 西兰花'],
 ['brisket','tomato','番茄配牛腩','先把牛腩炖软，再用番茄带一点酸甜。','番茄炖牛腩 小火 做法'],
 ['ribs','lotus','莲藕配排骨','想吃汤菜可以用排骨带出肉香，再用莲藕增加软糯口感。','莲藕排骨汤 下锅顺序'],
 ['belly','pepper','青椒配五花肉','可以先把五花肉煎香，再添有脆感的青椒。','青椒炒五花肉 家常'],
 ['wings','shiitake','香菇配鸡翅','鸡翅和香菇可以分别做熟，最后拌一点焖汁。','香菇焖鸡翅 家常'],
 ['prawn','lettuce','生菜配鲜虾','虾做熟后盛出，生菜另外拌，吃起来清爽。','白灼虾 配生菜 家常'],
 ['tomato','egg','番茄配蛋','番茄的汁能裹住蛋块。想吃到各自的口感，可以把蛋先做熟，番茄出汁后再合在一起。','番茄炒蛋 分开炒 做法'],
 ['eggplant','pork','茄子配猪肉','软茄子能接住肉汁。先把猪肉炒熟，再让做软的茄子裹上锅里的汁。','猪肉 茄子 家常做法'],
 ['potato','pork','土豆配猪肉','让土豆先达到你喜欢的软硬，肉炒熟后再合锅，肉就不用陪土豆一直等。','土豆炒肉片 锅序'],
 ['tomato','beef','番茄配牛肉','番茄负责带汁。薄牛肉适合单独做熟，等番茄好了才合在一起，这样肉片还能留住口感。','番茄 牛肉片 家常做法'],
 ['tofu','pork','豆腐配猪肉','豆腐接肉香。猪肉先弄散炒熟，豆腐放进去后轻推，块形会留得更完整。','肉末豆腐 家常做法'],
 ['shrimp','egg','虾仁配鸡蛋','虾仁吃弹，鸡蛋吃嫩。把虾仁先做熟，再和凝固的蛋一起装盘，蛋也能保持成块。','虾仁滑蛋 家常做法'],
 ['beans','pork','豆角配猪肉','豆角比薄肉片更费火。豆角先彻底做熟，肉片另炒熟再合锅，能照顾两边的口感。','豆角炒肉 彻底做熟'],
 ['chicken','potato','土豆配鸡肉','土豆能吸到鸡汁。厚土豆先做软，再和鸡肉一起收汁，鸡肉最厚处也要熟透。','土豆 鸡胸肉 家常做法'],
 ['tomato','tofu','番茄配豆腐','番茄能给豆腐当汤底。番茄先出汁，豆腐入汁轻推几下，盘里的两样就有了同一个味道。','番茄烧豆腐 做法'],
 ['bokchoy','egg','上海青配鸡蛋','菜梗提供脆感，鸡蛋提供柔嫩。炒青菜时梗先于叶，和熟蛋合在一起会有两种口感。','青菜 鸡蛋 菜梗 怎么炒'],
 ['eggplant','tofu','茄子配豆腐','这两样都偏软。可以让豆腐先煎出一面薄壳，再和软茄子配在一起。','茄子豆腐煲 家常'],
 ['tomato','bokchoy','番茄配上海青','番茄的酸汁能衬出青菜的清甜。番茄容易出水，嫩菜叶最后才合进去。','番茄 青菜 怎么炒'],
 ['potato','eggplant','土豆配茄子','两样都做软会口感相近。想吃出层次，可以留住土豆块的形状，让茄子更软一些。','土豆 茄子 家常做法'],
 ['shrimp','tofu','虾仁配豆腐','虾仁的弹和豆腐的软很搭。豆腐块轻轻煨，虾仁单独做到中心熟透，最后合在一起。','虾仁 豆腐 家常做法']
];
const techniqueChoices={
 soft:{eggplant:['steam','simmer'],bokchoy:['blanch'],beans:['simmer','braise','stew'],potato:['simmer','steam'],pork:['poach','simmer'],chicken:['simmer','steam'],beef:['poach'],shrimp:['poach','steam'],tofu:['simmer'],tomato:['simmer'],egg:['steam']},
 browned:{eggplant:['sear'],bokchoy:['stir'],beans:['stir'],potato:['stir','sear'],pork:['sear','stir'],chicken:['sear','stir'],beef:['sear'],shrimp:['sear','stir'],tofu:['sear'],tomato:['stir'],egg:['pan']}
};
const trios=[
 {ids:['tomato','tofu','beef'],why:{tomato:'加番茄做一个能裹豆腐和牛肉的汁，两样食材就能接在一起。',tofu:'加几块豆腐，可以接住牛肉和番茄的汤汁。',beef:'让番茄给汁、豆腐吸味，再添牛肉片带来不同的口感。'}},
 {ids:['pork','beans','potato'],why:{pork:'土豆和豆角都能吸肉汁，加猪肉能把这两样合成一盘。',beans:'土豆搭猪肉已经很香，加些彻底做熟的豆角，多一种口感。',potato:'猪肉和豆角边上可以添土豆块，让它接住一部分汤汁。'}},
 {ids:['shrimp','tofu','tomato'],why:{shrimp:'软豆腐和番茄汁里加点虾仁，一软一弹。',tofu:'放几块豆腐接番茄汁，和弹嫩的虾仁搭在一起。',tomato:'虾仁和豆腐口味都清鲜，番茄出一点汁，整盘吃起来更有层次。'}}
];
function techniqueSuggestion(dish,mood){
 const changes=[];
 const items=dish.items.map(item=>{
  const methods=methodsOf(item),id=techniqueChoices[mood][item.id]?.find(k=>methods.some(m=>m.id===k));
  if(!id||id===(item.method||methods[0]?.id))return item;
  changes.push(ingredientName(item.id)+'改'+methods.find(m=>m.id===id).name);
  return {...item,method:id};
 });
 if(!changes.length)return null;
 return {label:changes.length===1?changes[0]:(mood==='soft'?'换成软嫩做法':'换成煎炒做法'),reason:changes.join('、')+'，保留原来的食材和切法。',dish:{...dish,items}};
}
function nextPartners(dish,table){
 const ids=new Set(dish.items.map(i=>i.id));
 const inOtherDishes=new Set((table?.dishes||[]).flatMap(d=>(d.items||[]).map(i=>i.id)));
 const candidates=new Map();
 for(const [a,b,,description] of pairings){
  const other=ids.has(a)&&!ids.has(b)?b:ids.has(b)&&!ids.has(a)?a:null;
  if(!other||!Object.hasOwn(recipes().ingredients,other))continue;
  const old=candidates.get(other);
  if(old)old.support++;
  else candidates.set(other,{id:other,support:1,reason:description});
 }
 for(const trio of trios){
  const missing=trio.ids.filter(id=>!ids.has(id));
  if(missing.length!==1||!Object.hasOwn(recipes().ingredients,missing[0]))continue;
  const id=missing[0],entry=candidates.get(id);
  candidates.set(id,{id,support:(entry?.support||0)+3,reason:trio.why[id]});
 }
 // Prefer an ingredient that connects to several things already on the board.
 // With equally good matches, favour a partner not already on the dinner table.
 return [...candidates.values()].sort((a,b)=>b.support-a.support||Number(inOtherDishes.has(a.id))-Number(inOtherDishes.has(b.id))).map(c=>({
  label:'加'+ingredientName(c.id),reason:c.reason,dish:withNewItem(dish,c.id)
 }));
}
function threeIngredientAdvice(items){
 const byId=Object.fromEntries(items.map(i=>[i.id,i]));
 const {tomato,tofu,beef,egg}=byId;
 if(tomato?.method==='simmer'&&tofu?.method==='simmer'&&egg?.method==='poach'&&egg.cut==='beaten'&&items.length===3){
  return '番茄先煮成底汁，加豆腐后轻轻晃锅。等豆腐热透，沿锅边淋蛋液，蛋花完全凝住再推开，这三样就能在同一口锅里做好。';
 }
 if(tomato&&tofu&&beef){
  if(tomato.method==='cold')return `你想把番茄做凉拌，就把它放在盘边。豆腐先${methodName(tofu)}，牛肉${methodName(beef)}至熟，把汁留在这两样上，上桌时再搭番茄。`;
  const t=tomato.method==='simmer'?'先让番茄煮出汁':tomato.method==='stir'?'番茄快炒到边缘出汁':'按选定做法备好番茄，留住汁水';
  const f=tofu.method==='sear'?'豆腐煎定形再裹汁':tofu.method==='simmer'?'把豆腐放进番茄汁里轻轻煨':'豆腐做好后轻轻裹上番茄汁';
  return `${t}，${f}。牛肉${methodName(beef)}至熟，最后放进来。这样豆腐入味，牛肉也不用久煮。`;
 }
 return '';
}
function chosenPairAdvice(row,items){
 const has=id=>items.find(i=>i.id===id);
 const tomato=has('tomato'),egg=has('egg'),tofu=has('tofu'),greens=has('bokchoy');
 const pork=has('pork'),chicken=has('chicken'),shrimp=has('shrimp'),potato=has('potato');
 if(tomato?.method==='cold'){
  const other=items.find(i=>i.id!=='tomato');
  if(other.method==='cold')return `番茄和${ingredientName(other.id)}按选好的切法凉拌，上桌前再拌入调味。`;
  return `番茄用${cutName(tomato)}做凉拌，保留新鲜口感。${ingredientName(other.id)}按你选的${methodName(other)}单独做熟，上桌前再配到一起。`;
 }
 if(tomato&&egg){
  if(egg.method==='steam')return '把蛋单独蒸到凝固，再把做好的番茄铺在旁边。番茄带汁，蒸蛋也能保持完整。';
  if(egg.cut==='whole')return '你留了完整的蛋，适合单独做到蛋白和蛋黄凝固，再浇上番茄汁或把番茄搭在旁边。';
  if(egg.method==='poach')return tomato.method==='simmer'?'在番茄底汁里沿锅边淋入蛋液，等蛋花全部凝固再搅动。':'番茄先炒软盛出。蛋液另外淋成蛋花，煮熟后再搭上带汁的番茄。';
 }
 if(tomato&&tofu&&tofu.method==='sear')return '让豆腐先在锅里煎定形，再裹番茄汁，就能同时吃到豆腐的焦香和番茄的酸甜。';
 if(greens?.method==='blanch')return `上海青按照你选的白灼做法，沥干再装盘，${ingredientName(items.find(i=>i.id!=='bokchoy').id)}的味道就不会被盘底的水冲淡。`;
 if(potato&&chicken&&potato.method==='simmer'&&chicken.method==='simmer')return '土豆和鸡肉可以共用一锅炖汁。按土豆切的大小安排下锅先后，等两样都熟透再收汁。';
 if(pork||chicken||shrimp||tofu){
  if(row?.[0]==='tofu'&&row[1]==='pork'&&pork?.cut==='mince'&&tofu?.method==='simmer'&&['stir','sear'].includes(pork.method))return row[3];
  const cooked=items.map(i=>ingredientName(i.id)+'用'+methodName(i)).join('，');
  return `${cooked}。${tofu?'豆腐容易碎，另一种食材做好后再放到豆腐旁，合汁时轻晃锅。':shrimp?'虾仁做到中心熟透就先盛出，另一种食材做好后再合盘。':'两样软硬不同，各自做到想要的口感，最后再合拢。'}`;
 }
 return row?.[3]||`${joinNames(items)}可以同盘。各自做到合适的熟度，最后用同一份调味把两样连在一起。`;
}
// v20：任何组合都由 KitchenPairing 给出具体说法和带理由的搭档，手写搭配仍然优先。
const GENERIC=/两样软硬不同|可以同盘。各自做到合适|容易碎，另一种食材做好后|做到中心熟透就先盛出，另一种/;
function partnerNext(dish,table,ctx,n){
 const P=window.KitchenPairing;
 return P.pairOptions(dish,{...ctx,table}).slice(0,n).map(s=>({label:s.label,reason:s.why,chips:s.chips,dish:s.dish,patch:s.patch}));
}
function pairingAssessment(dish,table,ctx={}){
 const P=window.KitchenPairing,items=dish.items,ids=new Set(items.map(i=>i.id)),names=joinNames(items);
 if(!items.length)return {title:'一起定第一样',text:'先放一种你想吃的食材，我会按它来找搭档。',query:'新手 家常菜 食材搭配',next:[]};
 if(items.length===1||window.KitchenVessel.vesselOf(dish)!=='plate'){
  const route=P.pairingRoute(dish,ctx);
  return {title:route.label,text:route.why,query:'',next:route.blocked?[]:[{label:'用这版做法',reason:route.why,dish:route.dish,patch:route.patch},...partnerNext(dish,table,ctx,1)]};

 }
 const matches=pairings.filter(([a,b])=>ids.has(a)&&ids.has(b));
 const isTrio=ids.has('tofu')&&ids.has('tomato')&&ids.has('beef');
 const desc=P.describe(dish,ctx);
 if(items.length===2){
  const candidate=matches[0]||P.pairOf(items[0].id,items[1].id);
  const match=candidate&&P.pairFits(candidate,items)?candidate:null;
  const special=chosenPairAdvice(match,items);
  const text=!GENERIC.test(special)?special:match?match[3]:desc.text;
  const next=partnerNext(dish,table,ctx,1),alternative=techniqueSuggestion(dish,'soft')||techniqueSuggestion(dish,'browned');
  if(alternative)next.push(alternative);
  return {title:match?match[2]+'，这两样搭得上':desc.title,text,query:match?.[4]||names.replaceAll('、',' ')+' 搭配 做法',next};
 }
 let body=threeIngredientAdvice(items);
 if(!body){
  const matched=matches.find(row=>P.pairFits(row,items.filter(i=>row.slice(0,2).includes(i.id))));
  if(matched&&items.length===3){
   const pairItems=items.filter(i=>matched.slice(0,2).includes(i.id)),others=items.filter(i=>!matched.slice(0,2).includes(i.id));
   const special=chosenPairAdvice(matched,pairItems);
   body=`${matched[2]}可以做这盘的主搭。${GENERIC.test(special)?matched[3]:special}${others.map(i=>ingredientName(i.id)+'按你定的'+methodName(i)+'做好').join('，')}，合盘时再拌匀。`;
  }else body=desc.text;
 }else if(items.length>3){
  const others=items.filter(i=>!['tofu','tomato','beef'].includes(i.id));
  body+=`另外的${joinNames(others)}按你选的做法做好后再合盘。`;
 }
 const next=[...(items.length<4?partnerNext(dish,table,ctx,1):[]),...['soft','browned'].map(m=>techniqueSuggestion(dish,m)).filter(Boolean)].slice(0,3);
 return {title:isTrio&&items.length===3?'番茄给汁，豆腐和牛肉各留口感':desc.title,
  text:body,query:(isTrio?'番茄 牛肉 豆腐':names.replaceAll('、',' '))+' 家常做法',next};
}
const round=n=>Math.round(n*100)/100;
const bounded=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
function tasteAssessment(dish,people,changed){
 const engine=recipes(),plan=engine.makePlan(dish,2),servings=bounded(Math.round(Number(people)||2),1,6);
 const quantities=Object.fromEntries(plan.groceries.filter(g=>Object.hasOwn(engine.seasonings,g.name)).map(g=>[g.name,g.qty]));
 const q=name=>Math.max(0,Number((plan.tasteAmounts||plan.effectiveSeasonings||quantities)[name])||0);
 const reserved=name=>Math.max(0,round((quantities[name]||0)-q(name)));
 const quantityText=(name,value)=>`${round(value*servings/2)} ${engine.seasonings[name]?.unit||'克'}`;
 const countText=name=>quantityText(name,q(name));
 const whole=name=>name+' '+countText(name);
 const weight=plan.groceries.filter(g=>!Object.hasOwn(engine.seasonings,g.name)).reduce((n,g)=>n+g.qty*(g.unit==='个'?50:1),0);
 // Relative guide marks for this board, not calculated sodium or a tasting score.
 const plateSize=bounded(0.85+weight/2400,0.86,1.12);
 const saltMix={盐:q('盐')/2.2,生抽:q('生抽')/14,蚝油:q('蚝油')/16,豆瓣酱:q('豆瓣酱')/14,香菇酱:q('香菇酱')/20};
 const salty=Object.values(saltMix).reduce((a,b)=>a+b,0)/plateSize;
 const garlic=q('大蒜')/(9*plateSize);
 const acidity=(q('醋')/12+q('番茄酱')/40)/plateSize;
 const sweet=(q('糖')/8+q('番茄酱')/48)/plateSize;
 const heat=(q('小米椒')/1.75+q('香菇酱')/50+q('豆瓣酱')/28+q('花椒')/2.5)/plateSize;
 const oil=q('食用油')/(16*plateSize);
 const meter=(label,strength,words)=>({
  label,value:Math.round(100*(1-Math.exp(-Math.max(0,strength)))),
  word:strength===0?words[0]:strength<0.5?words[1]:strength<1?words[2]:strength<1.6?words[3]:strength<2.4?(words[4]||words[3]):(words[5]||words[4]||words[3])
 });
 const meters=[
  ['咸鲜',salty,['未加','轻','适中','偏重','齁咸','咸到发苦']],['蒜香',garlic,['未加','轻','鲜明','浓','冲鼻','呛嗓子']],
  ['酸味',acidity,['未调酸','微酸','酸香','酸味突出','酸到皱眉','酸得倒牙']],['甜味',sweet,['未调甜','微甜','甜香','甜味突出','甜得发腻','像糖水']],
  ['麻辣',heat,['未加','一点','带劲','突出','辣到冒汗','辣到流泪']],['油润',oil,['未加','轻','油润','油感明显','很腻','油汪汪']]
 ];
 // Keep the two primary controls visible, then show the strongest secondary
 // flavours. If the cook is moving a slider, keep its corresponding meter.
 const secondary=meters.slice(2).sort((a,b)=>b[1]-a[1]);
 const currentMeter=({'醋':'酸味','番茄酱':'酸味','糖':'甜味','花椒':'麻辣','小米椒':'麻辣','豆瓣酱':'麻辣','食用油':'油润'})[changed];
 const picked=secondary.slice(0,2);
 if(currentMeter&&!picked.some(m=>m[0]===currentMeter))picked[1]=secondary.find(m=>m[0]===currentMeter);
 const signals=[...meters.slice(0,2),...picked].map(m=>meter(...m));
 const salted=Object.keys(saltMix).filter(k=>q(k)>0);
 const mixedSoy=garlic>=1.05&&q('生抽')>=10*plateSize;
 const saltStrong=salty>=1.16,garlicStrong=garlic>=1.12;
 const amountChanges={};
 function reduce(name,target){
  const step=engine.seasonings[name]?.step||0.5;
  const targetQty=round(Math.max(0,Math.round(target/step)*step));
  if(q(name)>targetQty)amountChanges[name]=round(targetQty+reserved(name));
 }
 let title,text,level='balanced',fixLabel,query='家常菜 调味 顺序';
 if(mixedSoy||saltStrong){
  if(salted.length>1&&saltStrong){
   title=mixedSoy?'蒜香和咸味都很突出':'几种咸味叠在一起了';
   text=`${salted.map(whole).join('、')}都给这盘添咸味。${mixedSoy?whole('大蒜')+'又很抢眼，主料的味道容易被盖住。':'先把调味汁留一半，尝过再决定要不要加。'}`;
   if(q('盐')>0)reduce('盐',0);
  }else{
   title=mixedSoy?'酱香和蒜香都很重':(salted[0]||'调味')+'的咸味会很突出';
   text=mixedSoy?`这盘有${whole('生抽')}和${whole('大蒜')}，入口先是酱香，接着是很明显的蒜味。喜欢浓口可以保留，想尝到主料就各留一点。`:`${whole(salted[0])}用在这盘里，尝起来可能偏咸。把碗汁分次加，先尝一口。`;
  }
  const targetRatio=.70*plateSize,ratio=targetRatio/Math.max(.01,salty*plateSize);
  for(const n of salted)if(!(n==='盐'&&salted.length>1))reduce(n,q(n)*Math.min(0.82,ratio));
  if(mixedSoy){reduce('大蒜',6*plateSize);if(amountChanges.生抽===undefined)reduce('生抽',8*plateSize)}
  level='strong';fixLabel=mixedSoy?'把蒜和咸味收一点':'把咸味调轻';query='生抽 盐 蚝油 豆瓣酱 调味 如何减量';
 }else if(garlicStrong){
  title='这盘蒜香会很抢眼';
  text=`${whole('大蒜')}会让蒜香排在主料前面。${salted.length&&salty>.65?'咸味也已经有了，先别追着补生抽。':'想吃浓蒜香就留着，想突出主料可以先减一半。'}`;
  reduce('大蒜',6*plateSize);level='strong';fixLabel='把蒜香调柔';query='大蒜 用量 蒜香 炒菜 调味';
 }else if(acidity>=1.1||sweet>=1.13){
  const sourSide=acidity>=sweet;
  title=sourSide?'酸味会先冒出来':'甜味会比较抢口';
  text=sourSide?(q('醋')&&q('番茄酱')?`${whole('醋')}和${whole('番茄酱')}都带酸味。想保留番茄香，可以先少放醋。`:`这份酸味会比较明显，先留一部分酸汁，最后尝过再添。`):`${q('糖')?whole('糖'):'番茄酱里的甜味'}${q('糖')&&q('番茄酱')?'还叠上了番茄酱的甜味':''}，调出来会偏甜。`;
  if(sourSide){reduce('醋',Math.min(q('醋')*.5,7*plateSize));if(!q('醋')||q('番茄酱')>22)reduce('番茄酱',14)}
  else{reduce('糖',Math.min(q('糖')*.5,4*plateSize));if(!q('糖')||q('番茄酱')>23)reduce('番茄酱',14)}
  level='strong';fixLabel=sourSide?'收一点酸味':'把甜味调轻';query='糖醋汁 酸甜 调味';
 }else if(heat>=1.05){
  title='这一口麻辣感明显';
  text=`${['小米椒','花椒','豆瓣酱'].filter(n=>q(n)).map(whole).join('、')}都在这里。想让主料也尝得出来，可以把麻辣料减一点。`;
  for(const name of ['小米椒','花椒','豆瓣酱'])reduce(name,q(name)*.5);
  level='strong';fixLabel='把麻辣调柔';query='家常菜 花椒 辣椒 用量';
 }else if(oil>=1.12||q('料酒')>12*plateSize){
  const oily=oil>=1.12,n=oily?'食用油':'料酒';
  title=oily?'这盘的油感会明显':'酒香可能盖过主料';
  text=`${whole(n)}对这盘来说${oily?'会偏油润，薄薄抹一层锅底再看情况补。':'酒味容易突出，先减少用量，趁热加进锅里让香气散开。'}`;
  reduce(n,(oily?9:5)*plateSize);level='notice';fixLabel=oily?'留一份薄油':'少放些料酒';query=n+' 家常菜 用量';
 }else if(q('姜')>=9*plateSize||q('香菜')>=10*plateSize||q('葱')>=13*plateSize){
  const name=q('姜')>=9*plateSize?'姜':q('香菜')>=10*plateSize?'香菜':'葱';
  title=name+'的香气会很明显';text=`${whole(name)}放进这盘，入口更容易先尝到${name==='姜'?'姜的辛香':name+'香'}。喜欢可以保留，也可以先放半份。`;
  reduce(name,q(name)*.5);level='notice';fixLabel='先用半份'+name;query=name+' 家常菜 用量';
 }else if(q('豆瓣酱')>0&&q('番茄酱')>=6){
  title='酱香里会带酸甜';
  text=`${whole('豆瓣酱')}偏咸辣，${whole('番茄酱')}会带来酸甜。想走酱香路线，可以先把番茄酱留在碗里。`;
  reduce('番茄酱',0);level='notice';fixLabel='只保留豆瓣酱';query='番茄酱 豆瓣酱 酸甜 咸辣 调味';
 }else if(q('番茄酱')>=22*plateSize){
  title='番茄酱会带出明显酸甜';
  text=`${whole('番茄酱')}拌在这盘里，会有较浓的番茄酱味。想留出主料的味道，可以先收掉一部分。`;
  reduce('番茄酱',12*plateSize);level='notice';fixLabel='番茄酱留一半左右';query='番茄酱 糖醋汁 调味';
 }else if(q('醋')>0&&sweet>.36){
  title='偏酸甜的口味';text=`${whole('醋')}带酸，${q('糖')?whole('糖'):whole('番茄酱')}带甜。喜欢清爽就先放一部分甜味料，汁水收浓后再尝。`;query='糖醋汁 酸甜 调味';
 }else if(q('豆瓣酱')&&q('花椒')&&q('小米椒')){
  title='咸香里带麻带辣';text=`豆瓣酱带底味，花椒和小米椒把麻与辣分开带出来。先留住这份配比，成菜时再决定是否补盐。`;query='家常菜 花椒 豆瓣酱 调味';
 }else if(salty>=.78){
  title='酱味已经很清楚';text=`${salted.map(whole).join('、')}已经能托住底味。这盘先按现量做，最后尝过再补咸味。`;level='notice';query='家常菜 生抽 盐 怎么搭配';
 }else if(garlic>=.42){
  title='入口会先闻到蒜香';text=`${whole('大蒜')}会给${joinNames(dish.items)}带来蒜香。${q('生抽')?whole('生抽')+'在后面托住咸鲜味。':'想吃清爽一点，按眼下的调味就好。'}`;query='蒜香 家常菜 调味';
 }else{
  // 不只说咸淡，也说口感：主料是怎么做的，吃起来就先是什么感觉。
  const lead=dish.items[0],feel={cold:'脆爽',stir:'带着锅气',steam:'软嫩',simmer:'软烂入味',sear:'外香里嫩',blanch:'清爽',poach:'滑嫩',roast:'焦香',pan:'嫩滑'}[lead?.method]||'',leadName=lead?window.KitchenDesign.ingredients[lead.id]?.name:'';
  title=feel&&leadName?leadName+feel+'，'+(salty>.12?'咸味刚好托住':'底味偏清淡'):salty>.12?'主料味道还能尝出来':'底味偏清淡';
  const using=Object.keys(engine.seasonings).filter(n=>q(n)&&n!=='食用油');
  text=using.length?`这盘用到${using.slice(0,3).map(whole).join('、')}。先用眼下的配方，调味汁可以分两次加。`:'主料本身的味道最明显。可以先保持原味，上桌前再决定要不要添一点底味。';
 }
 // 不止报第一个：所有越线的味道都要说出来，越得多，词越重。
 const over=[['咸',salty,['很冲','齁咸','咸到发苦']],['蒜',garlic,['很冲','冲鼻','呛嗓子']],['酸',acidity,['很冲','酸到皱眉','酸得倒牙']],['甜',sweet,['很冲','甜得发腻','像糖水']],['麻辣',heat,['很冲','辣到冒汗','辣到流泪']],['油',oil,['偏多','很腻','油汪汪']]]
  .filter(([,x])=>x>=1).sort((a,b)=>b[1]-a[1]);
 const tier=x=>x<1.6?0:x<2.4?1:2,say=([n,x,w])=>tier(x)?w[tier(x)]:n+'味'+w[0];
 const peak=over.length?over[0][1]:Math.max(salty,garlic,acidity,sweet,heat,oil);
 if(over.length>=2){
  const top=over.slice(0,3);
  title=top.length===2?(tier(top[0][1])||tier(top[1][1])?say(top[0])+'，'+say(top[1]):top[0][0]+'和'+top[1][0]+'都很冲'):top.map(x=>x[0]).join('、')+'一起冲上来';
  text=top.map(x=>x[0]+'味「'+(tier(x[1])?x[2][tier(x[1])]:x[2][0])+'」').join('，')+'。'+(top.length>=3?'几种重味叠在一起，主料基本尝不出来了。':'两种重味叠在一起，入口会很刺激。')+(peak>=2.4?'这样大多数人吃不下去，建议先用下面的按钮收一收。':'喜欢重口可以保留，想吃出主料就收一点。');
  level='strong';
  if(salty>=1)for(const n of salted)if(!(n==='盐'&&salted.length>1))reduce(n,q(n)*Math.min(.82,.7*plateSize/Math.max(.01,salty*plateSize)));
  if(garlic>=1)reduce('大蒜',6*plateSize);
  if(heat>=1)for(const n of ['小米椒','花椒','豆瓣酱'])reduce(n,q(n)*.5);
  if(acidity>=1)reduce('醋',Math.min(q('醋')*.5,7*plateSize));
  if(sweet>=1)reduce('糖',Math.min(q('糖')*.5,4*plateSize));
  if(oil>=1.12)reduce('食用油',9*plateSize);
  const ns=top.map(x=>x[0]);fixLabel='把'+(ns.length>2?ns.slice(0,-1).join('、')+'和'+ns.at(-1):ns.join('和'))+'都收一点';
 }else if(over.length===1&&tier(over[0][1])){
  // 只有一种味道过头，但已经远远过头：标题跟着加码。
  const [n,x,w]=over[0];
  title=w[tier(x)]+(n==='油'?'':'，'+(tier(x)===2?'这样很难入口':'比「很冲」还要重'));
  text=text+(tier(x)===2?' 现在大约是常用量的两倍多。':' 已经超过常用量。');
 }
 const changes=Object.entries(amountChanges);
 let fix=null;
 if(changes.length){
  fix={label:fixLabel,reason:changes.map(([name,v])=>`${name} ${quantityText(name,quantities[name])} → ${quantityText(name,v)}`).join('，'),
   dish:{...dish,seasonings:{...dish.seasonings,...amountChanges}}};
 }
 const traits={大蒜:'添蒜香',生抽:'添咸味和酱香',盐:'添咸味',食用油:'增加油润感',小米椒:'添辣味',醋:'添酸味',蚝油:'添咸鲜味',糖:'添甜味',料酒:'带酒香',豆瓣酱:'添咸辣味',番茄酱:'添番茄的酸甜',姜:'添姜的辛香',葱:'添葱香',花椒:'带花椒的麻香',香菜:'添清香'};
 let justChanged='';
 if(Object.hasOwn(engine.seasonings,changed)){
  justChanged=reserved(changed)>0
   ?`${servings} 人共备${changed} ${quantityText(changed,quantities[changed])}，其中 ${quantityText(changed,reserved(changed))} 用于预处理，盘内调味按 ${countText(changed)} 估算。`
   :`${servings} 人这盘${changed}${q(changed)?'用 '+countText(changed)+'，会'+traits[changed]+'。':'用量为 0。'}`;
 }
 const umami=(q('生抽')/16+q('蚝油')/12+q('香菇酱')/15)/plateSize+dish.items.filter(i=>['mushroom','shiitake','beef','brisket','shrimp','tomato'].includes(i.id)).length*.18;
 const strengths={salt:['咸',salty],umami:['鲜',umami],oil:['油润',oil],sour:['酸',acidity],spicy:['辣',heat]};
 const flavorMeters=Object.fromEntries(Object.entries(strengths).map(([key,[label,n]])=>[key,[label,Math.round(100*(1-Math.exp(-Math.max(0,n))))/100]]));
 return {title,text,level,query,changed:justChanged,meters:flavorMeters,signals,fix,peak,over:over.map(([n,x])=>({name:n,value:x}))};
}
function assess(raw,people=2,table,changedSeasoning,ctx){
 const engine=recipes();
 const items=(Array.isArray(raw?.items)?raw.items:[]).filter(i=>i&&Object.hasOwn(engine.ingredients,i.id));
 const dish={...raw,items};
 const pair=pairingAssessment(dish,table,ctx||window.KitchenNeeds?.profile(dish)||{});
 const taste=tasteAssessment(dish,people,changedSeasoning);
 return {pair,taste,persona:taste.level==='strong'?'看山尝味':items.length<2?'看山找搭档':'看山配菜'};
}
window.KitchenPairing?.seed(pairings,trios);
window.KitchenAdvisor={assess,partners:(dish,table)=>window.KitchenPairing?window.KitchenPairing.pairOptions(dish,{...(window.KitchenNeeds?.profile(dish)||{}),table}).map(s=>({label:s.label,reason:s.why,dish:s.dish})):nextPartners(dish,table)};
})();
