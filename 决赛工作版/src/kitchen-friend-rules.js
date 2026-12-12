// Compile a handwritten order against the same score table used at the counter.
// Version 3 codes carry the draft. Keep this compiler deterministic for existing codes.
(() => {
'use strict';
const W=window, S=W.KitchenDiyScore, R=W.KitchenDiyRules, L=W.KitchenDiyLevels;
const ing=W.KitchenDesign.ingredients, addins=W.KitchenVessel.addins;
const pantry=new Set(W.KitchenPairing.covered().filter(id=>ing[id]));
const sweet=id=>!pantry.has(id)&&R.sweets.includes(id);
const foodIds=()=>[...new Set([...pantry,...R.sweets])];
const allowed=new Set(foodIds());
const name=id=>ing[id]?.name||addins[id]?.name||id;
const methods=id=>ing[id].methods;
const cleanText=(s,min,max)=>typeof s==='string'&&s.trim().length>0&&[...s.trim()].length>=min&&[...s].length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s);
function validateDraft(d){
 if(!d||!cleanText(d.title,1,32))return '给关卡写一个 1–32 字的名字。';
 if(!cleanText(d.description,1,120))return '用 1–120 字写下想让朋友做的这道菜。';
 if(!Array.isArray(d.foods)||d.foods.length<1||d.foods.length>8||new Set(d.foods).size!==d.foods.length||d.foods.some(id=>!allowed.has(id)))return '请为朋友选 1–8 样不同的食材。';
 if(d.jars!==undefined&&(!subset(d.jars,Object.keys(R.jars))||d.jars.length>8))return '请从调料架选 0–8 种不同的调料。';
 return '';
}
const aliases={egg:['炒蛋','蒸蛋','蛋花','煎蛋'],pear:['梨'],tomato:['西红柿'],milk:['牛奶'],oats:['燕麦'],walnut:['核桃'],soy:['豆浆'],ribs:['排骨'],lotus:['藕片','藕丁']};
const foodWords=new Map(foodIds().flatMap(id=>[name(id),...(aliases[id]||[])].map(word=>[word,id])));
const ingredientWords=new RegExp([...foodWords.keys()].sort((a,b)=>b.length-a.length).join('|'),'g');
function requestedFoods(d){
 // Mark whole ingredient names before reading lists, so “不要洋葱和胡萝卜”
 // applies to both, and a dish name such as “鱼香茄子” never implies fish.
 let text=(d.title+'。'+d.description).replace(/#|凤梨|梨花|番茄酱|香菇酱|苹果醋|鸡蛋果/g,' ');
 // A selected condiment may share its name with a food (蜂蜜) or contain one (番茄酱).
 if(d.jars){
  const labels=d.jars.map(id=>R.jars[id].name).filter(label=>!d.foods.includes(foodWords.get(label)));
  for(const label of labels.sort((a,b)=>b.length-a.length))text=text.split(label).join(' ');
 }
 const marked=text.replace(ingredientWords,word=>'#'+foodWords.get(word)+';');
 const token='#[a-z]+;',foodList=token+'(?:(?:[、和与及或]|还有|以及|\\s)+'+token+')*';
 const negative='(?:不(?:想|要|能|可|许)?(?:吃|加|放|用)|不要|没有|别(?:加|放|用)|避开|去掉|去除|忌用|不用|免放)(?:任何|一点|一些|上)?\\s*';
 const avoided=new Set();
 function omit(match,words){for(const item of words.matchAll(/#([a-z]+);/g))avoided.add(item[1]);return ' ';}
 const positive=marked.replace(new RegExp(negative+'('+foodList+')','g'),omit)
  .replace(new RegExp('('+foodList+')\\s*(?:过敏|(?:也|都)?(?:不要|不吃|不放|不加|不用)(?=$|[。，、,！!？?\\s]))','g'),omit)
  .replace(/(?:好)?像#[a-z]+;(?:那样|一样|似的)/g,' ');
 const mentioned=new Set([...positive.matchAll(/#([a-z]+);/g)].map(m=>m[1]).filter(id=>!avoided.has(id)));
 const missing=[...mentioned].filter(id=>!d.foods.includes(id));
 if(missing.length)throw new Error('点单写了'+missing.map(name).join('、')+'，食材篮里还没有。请补选，或在名称和描述里换一道菜。');
 return {must:d.foods.filter(id=>mentioned.has(id)),avoided};
}
const numerals={一:1,两:2,二:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9,十:10};
function scoreBounds(text,label){
 const pattern=new RegExp(label+'(?:分[数值]?|值)?\\s*(不超过|不高于|不多于|不低于|至少|最多|达到|小于|低于|大于|高于|<=|>=|[<>≤≥])?\\s*(\\d{1,3})\\s*分?\\s*(以下|以内|以上)?','g');
 let low=null,high=null;
 for(const [,op='',n,suffix] of text.matchAll(pattern)){
  const value=Number(n);
  if(['不超过','不高于','不多于','最多','小于','低于','<','<=','≤'].includes(op)||suffix==='以下'||suffix==='以内'){
   high=Math.min(high??100,value-Number(['<','小于','低于'].includes(op)));
  }else low=Math.max(low??0,value+Number(['>','大于','高于'].includes(op)));
 }
 return {low,high};
}
function intent(d){
 const text=d.title+'。'+d.description;
 const {must:mentioned,avoided}=requestedFoods(d);
 const cup=/饮料|饮品|热饮|冷饮|冰饮|梨饮|梨汁|豆浆|果汁|奶昔|果茶|奶茶|一杯|杯里|打成饮/.test(text);
 const pot=/一锅|锅里|煲|汤|炖|羹|粥/.test(text);
 const dessert=/甜品|甜点|糖水|布丁|奶冻|甜碗/.test(text);
 const pureSweet=d.foods.filter(id=>!avoided.has(id)).every(sweet);
 const vessel=cup?'cup':pot?'pot':dessert?'bowl':pureSweet?'cup':'plate';
 const noJars=/(?:不(?:放|用|加|要|许(?:加|放|用)?)|别(?:放|用|加)|无|禁用|免)(?:(?:任何|加|放|用|所有|一滴|一勺|一点)\s*)*(?:调料|调味料|调味品|调味|佐料|酱料)|(?:调味料|调料)(?:一[勺滴点])?(?:也|都)?不(?:放|加|用)/.test(text);
 const noHeat=/冷打|冰饮|冷饮|冰的|冷的|凉的|冰镇|(?:别|不(?:要|用|许)?)加热/.test(text);
 const hot=!noHeat&&/热饮|热的|暖乎乎|热乎|热梨|热豆浆|热奶|加热|喝热|趁热/.test(text);
 const mild=/不(?:要|能|想|许|吃)?辣|微辣|少辣|清淡|(?:别|不(?:要|许)?)(?:放|加)辣|怕辣|忌辣|吃不了辣/.test(text);
 const gentle=/不想(?:让.*)?流泪|(?:不要|不许|别)(?:让.{0,4})?流泪/.test(text);
 const noSugar=/无糖|免糖|不额外加糖|不要糖|(?:别|不(?:要|许|能|用)?)(?:再|额外)?(?:放|加)(?:任何|一点)?糖/.test(text);
 const lowSugar=!noSugar&&/少糖|低糖|微甜|不太甜|别太甜|少(?:加|放)(?:点|一点)?糖/.test(text);
 const wantSugar=!noSugar&&/甜辣|加(?:一勺|些|点|一点|上)?(?:白糖|砂糖|糖)|放(?:一勺|点|一点)?(?:白糖|砂糖|糖)/.test(text);
 const spicy=!mild&&/辣哭|很辣|麻辣|辣到|辣味|重辣|超辣|甜辣/.test(text);
 const thunderRange=scoreBounds(text,'雷霆'),tasteRange=scoreBounds(text,'好吃');
 const shock=!gentle&&(/流泪|辣哭|离谱|冒汗|晕倒|打雷|怪饮料/.test(text)||text.includes('雷霆')&&thunderRange.high===null);
 const desired=spicy||shock;
 const thunder=thunderRange.low??(desired?(/晕倒/.test(text)?90:/打雷/.test(text)?75:/冒汗|离谱|怪饮料/.test(text)&&!/流泪|辣哭/.test(text)?40:60):0);
 const tasty=tasteRange.low??(tasteRange.high===null&&/美味|好吃|好喝|鲜美|鲜香/.test(text)?60:0);
 const step=text.match(/(\d{1,2}|[一二两三四五六七八九十])\s*步(?:以?内|完成|做好|做成|做)/);
 const maxSteps=step?Number(numerals[step[1]]??step[1]):null;
 const forbidSweets=d.foods.filter(id=>sweet(id)&&(noSugar&&['honey','rocksugar'].includes(id)||avoided.has(id)));
 const must=mentioned.filter(id=>!forbidSweets.includes(id));
 const jars=noJars?[]:desired&&!mild?['chili','chilioil','soy','vinegar']:vessel==='cup'||vessel==='bowl'?(noSugar?[]:['sugar']):mild?['scallion','garlic']:['soy','garlic','scallion'];
 if(wantSugar&&!noJars&&!jars.includes('sugar'))jars.push('sugar');
 const jarGroups=[...((spicy||/甜辣/.test(text)&&!mild)?[['chili','chilioil']]:[]),...(wantSugar?[['sugar']]:[])];
 if(d.jars===undefined&&jarGroups.some(group=>group.every(id=>!jars.includes(id))))throw new Error('点单同时要求使用和避开同一种调料。可以保留「不放调料」，或改写想要的调味。');
 return {vessel,jars,must,thunder,tasty,thunderMax:thunderRange.high,tastyMax:tasteRange.high,jarGroups,forbidSweets,avoided,lowSugar,maxSteps,heat:vessel==='cup'?(noHeat?false:hot?true:null):null};
}
const bounded=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
const subset=(list,bag)=>Array.isArray(list)&&new Set(list).size===list.length&&list.every(id=>bag.includes(id));
const band=v=>Array.isArray(v)&&v.length===2&&bounded(v[0],0,100)&&bounded(v[1],v[0],100);
function validate(o){
 const problem=validateDraft(o);
 if(problem)return problem;
 if(o.version!==3||!Object.hasOwn(R.vessels,o.vessel)||!subset(o.jars,Object.keys(R.usual))||o.jars.length>5||
    !subset(o.must,o.foods)||!subset(o.pair,o.foods)||!o.pair.length||o.pair.length>3||
    (o.jarGroups!==undefined&&(!Array.isArray(o.jarGroups)||o.jarGroups.length>3||o.jarGroups.some(g=>!subset(g,o.jars)||!g.length)))||
    (o.forbidSweets!==undefined&&(!subset(o.forbidSweets,o.foods.filter(sweet))||o.forbidSweets.some(id=>o.must.includes(id)||o.pair.includes(id))))||(o.jarCap!==undefined&&o.jarCap!==1)||
    !band(o.zone?.tasty)||!band(o.zone?.thunder)||!bounded(o.par,1,40)||
    !(o.heat===null||typeof o.heat==='boolean'&&o.vessel==='cup')||
    typeof o.finish!=='string'||(o.finish&&(!pantry.has(o.pair[0])||!methods(o.pair[0]).some(m=>m.id===o.finish))))return '这张好友单的规则没有读完整。';
 return '';
}
function stepCost(d){return d.items.reduce((n,i)=>n+1+Number(i.method!==methods(i.id)[0].id),0)+d.sweets.length+Number(d.heat)+Object.values(d.jars).reduce((a,b)=>a+b,0);}
function findWitness(d,p){
 // Search baskets of up to three ingredients, plus every explicitly named ingredient.
 // A witness must fit the real controls (including the four-add-in limit and heating step).
 let best=null;
 const ids=d.foods.filter(id=>!p.forbidSweets.includes(id)),pool=ids.filter(id=>!p.must.includes(id)),goalCount=Math.min(3,ids.length);
 function evaluate(combo){
  if(!combo.length||combo.filter(sweet).length>4)return;
  const sweets=combo.filter(sweet),savory=combo.filter(id=>!sweet(id));
  const defaultItems=savory.map(id=>({id,method:methods(id)[0].id}));
  const heat=p.heat??(p.vessel==='cup'&&combo.some(id=>id==='soy'||id==='egg'));
  const condimentSets=[{}];
  if(p.jars.includes('garlic'))condimentSets.push({garlic:1});
  if(p.jars.includes('sugar'))condimentSets.push({sugar:1});
  if(p.jars.includes('chili'))for(const n of [1,2,4,6,8,10])condimentSets.push({chili:n});
  if(p.jars.includes('chilioil'))condimentSets.push({chili:10,chilioil:8},{chili:10,chilioil:10});
  for(const condiments of condimentSets){
   const jars=p.jarGroups.some(g=>g.includes('sugar'))?{...condiments,sugar:1}:condiments;
   if(p.lowSugar&&Object.entries(jars).some(([k,v])=>v>R.usual[k]))continue;
   if(p.jarGroups.some(group=>!group.some(jar=>jars[jar]>0)))continue;
   const dish={vessel:p.vessel,items:defaultItems,jars,sweets,heat};
   const steps=stepCost(dish);
   if(p.maxSteps!==null&&steps>p.maxSteps)continue;
   const result=S.score(dish);
   if(result.quadrant==='red'||result.thunder<p.thunder||result.tasty<p.tasty||result.thunder>(p.thunderMax??100)||result.tasty>(p.tastyMax??100))continue;
   // Prefer a memorable pair and a short solution over piling on every condiment.
   const rank=(combo.length===Math.min(2,ids.length)?12:0)-steps+(p.thunder?-.045*(result.thunder-p.thunder):.12*result.tasty);
   if(!best||rank>best.rank)best={dish,steps,result,rank,combo};
  }
 }
 function search(i,combo){
  evaluate(combo);
  if(combo.length>=Math.max(goalCount,p.must.length))return;
  for(let j=i;j<pool.length;j++)search(j+1,[...combo,pool[j]]);
 }
 search(0,p.must);
 return best;
}
function thresholdText(z,key,label){
 if(z[key][0]>0&&z[key][1]<100)return label+' '+z[key][0]+'–'+z[key][1];
 if(z[key][0])return label+' ≥ '+z[key][0];
 if(z[key][1]<100)return label+' ≤ '+z[key][1];
 return '';
}
function goal(o){
 return [thresholdText(o.zone,'thunder','雷霆'),thresholdText(o.zone,'tasty','好吃'),!o.jars.length?'不放调料':'',
  o.jarCap?'每罐至多用常用量（白糖 1 勺）':'',
  ...(o.jarGroups||[]).map(group=>'加'+group.map(id=>W.KitchenSauce.jars[id].name).join('或')),
  ...(o.forbidSweets?.length?['不加'+o.forbidSweets.map(name).join('、')]:[]),
  o.heat===null?'':o.heat?'打成热饮':'冷打',o.must.length?'要有'+o.must.map(name).join('、'):''].filter(Boolean).join('，');
}
function level(o){
 const finish=o.finish&&methods(o.pair[0]).find(m=>m.id===o.finish).name;
 const combo=o.pair.map(name).join('和');
 return {id:'好友',title:o.title,order:o.description,goal:goal(o),zone:o.zone,foods:o.foods.filter(id=>!sweet(id)),sweets:o.foods.filter(sweet),jars:o.jars,vessels:[o.vessel],wild:false,par:o.par,
  limits:{noJars:!o.jars.length,must:o.must.filter(id=>!sweet(id)),mustSweets:o.must.filter(sweet),jarGroups:o.jarGroups||[],forbidSweets:o.forbidSweets||[],jarCap:o.jarCap,...(o.heat!==null?{heat:o.heat}:{})},
  secret:{name:finish?finish+combo:combo+'搭档',hint:finish?'试试让'+combo+'用上「'+finish+'」的做法。':'让'+combo+'一起出现在成品里。',
   test:d=>o.pair.every(id=>sweet(id)?d.sweets.includes(id):d.items.some(i=>i.id===id))&&(!o.finish||d.items.some(i=>i.id===o.pair[0]&&i.method===o.finish))}};
}
function compile(input){
 const problem=validateDraft(input);if(problem)throw new Error(problem);
 const d={title:input.title.trim(),description:input.description.trim(),foods:[...input.foods]};
 const p=intent(d);
 d.foods=d.foods.filter(id=>sweet(id)||!p.avoided.has(id));
 if(!d.foods.some(id=>!p.forbidSweets.includes(id)))throw new Error('单子避开了篮子里的所有食材。请再选一样朋友能用的食材。');
 const w=findWitness(d,p);
 if(!w)throw new Error('按这段点单还没试出能通关的做法。'+(p.maxSteps!==null?'可以放宽步数，或减少点名的食材。':!p.jars.length&&p.thunder?'要让看山流泪又不放调料，可以在杯里试试三文鱼、洋葱和猪肉。也可以改成温和一点的目标。':'试试调整食材或描述里的目标，并留意食客的忌口。'));
 const pair=w.combo.slice(0,Math.min(2,w.combo.length));
 const zone={thunder:[p.thunder,p.thunderMax??(p.thunder?100:Math.min(100,Math.max(25,Math.ceil(w.result.thunder/5)*5)))],tasty:[p.tasty||(!p.thunder&&p.tastyMax===null?Math.max(0,Math.min(85,Math.floor(w.result.tasty/5)*5-5)):0),p.tastyMax??100]};
 const order={version:3,...d,vessel:p.vessel,jars:p.jars,must:p.must,heat:p.heat,zone,par:p.maxSteps??Math.min(40,w.steps+1),pair,finish:pair.length===1&&!sweet(pair[0])?w.dish.items.find(i=>i.id===pair[0]).method:''};
 if(p.jarGroups.length)order.jarGroups=p.jarGroups;
 if(p.forbidSweets.length)order.forbidSweets=p.forbidSweets;
 if(p.lowSugar&&p.jars.length)order.jarCap=1;
 if(validate(order)||!Object.values(L.judge(level(order),w.dish,w.steps).stars).every(Boolean))throw new Error('这一单的三星条件还需调整，请换一种搭配。');
 return {order,witness:w.dish,steps:w.steps};
}
// The author's actual dish is the answer. Both players use the same basket and controls.
function referenceConfig(draft){
 const problem=validateDraft(draft);
 if(problem)throw new Error(problem);
 const p=intent(draft);
 const ids=draft.foods.filter(id=>!p.avoided.has(id)&&!p.forbidSweets.includes(id));
 if(!ids.length)throw new Error('请在食材篮里加一样这道菜可以用的食材。');
 return {foods:ids.filter(id=>!sweet(id)),sweets:ids.filter(sweet),jars:draft.jars??p.jars,
  vessels:[p.vessel,...Object.keys(R.vessels).filter(id=>id!==p.vessel)],cap:p.lowSugar?1:5,maxItems:8,wild:false};
}
function referenceError(order,allowDraft=false){
 try{
  const c=referenceConfig(order),a=order.answer;
  if(order.version!==4)return '挑战码版本有误。';
  if(!a&&allowDraft)return '';
  if(!a||!c.vessels.includes(a.vessel)||typeof a.heat!=='boolean'||(a.vessel!=='cup'&&a.heat)||
   !Array.isArray(a.items)||a.items.length>8||!subset(a.items.map(i=>i.id),c.foods)||
   a.items.some(i=>!methods(i.id).some(m=>m.id===i.method))||!subset(a.sweets,c.sweets)||a.sweets.length>4||
   !a.jars||typeof a.jars!=='object'||Array.isArray(a.jars)||
   Object.entries(a.jars).some(([id,n])=>!c.jars.includes(id)||!bounded(n,1,R.usual[id]*c.cap)))return '答案里有这张单子无法使用的食材或做法。';
  if(!a.items.length&&!a.sweets.length)return '先放入至少一样食材，再定下答案。';
  const r=S.score(a);
  return r.quadrant==='red'?r.red[0].why:'';
 }catch(e){return e.message||'这张单子没有读完整。'}
}
function compareAnswer(answer,dish,scope){
 const foods=d=>[...d.items.map(i=>i.id),...d.sweets];
 const target=foods(answer),actual=foods(dish);
 const union=new Set([...target,...actual]);
 const shared=target.filter(id=>actual.includes(id)).length;
 const foodScore=shared/union.size;
 const techniques=d=>new Map(d.items.map(i=>[i.id,i.method]));
 const expected=techniques(answer),current=techniques(dish);
 const ids=new Set([...expected.keys(),...current.keys()]);
 const methodsScore=ids.size?[...ids].filter(id=>expected.has(id)&&expected.get(id)===current.get(id)).length/ids.size:1;
 // Older challenge codes stored spoon counts. Each used jar now contributes one choice.
 const used=d=>Object.keys(d.jars).filter(id=>d.jars[id]>0);
 const wanted=new Set(used(answer)),chosen=used(dish);
 const jarCount=new Set([...wanted,...chosen]).size;
 const seasoning=jarCount?chosen.filter(id=>wanted.has(id)).length/jarCount:1;
 if(scope==='seasonings'){const percent=Math.round(100*seasoning);return {percent,stars:Number(percent>=65)+Number(percent>=85)+Number(percent===100),hint:percent===100?'调料种类完全对上了。':chosen.some(id=>!wanted.has(id))?'有多选的调料，再尝试拿掉一种。':'还有调料没猜到，再添一种试试。'};}
 const vessel=answer.vessel===dish.vessel,heat=vessel&&(answer.vessel!=='cup'||answer.heat===dish.heat);
 const exact=foodScore===1&&methodsScore===1&&seasoning===1&&heat;
 const percent=exact?100:shared?Math.min(99,Math.round(60*foodScore+20*methodsScore+15*seasoning+3*Number(vessel)+2*Number(heat))):0;
 let hint='食材、做法和调味都对上了。';
 if(!shared)hint='先从食材篮里换一样试试。';
 else if(foodScore<1)hint=actual.length<target.length?'再添一样食材试试。':actual.length>target.length?'试着拿掉一样食材。':'食材数量对了，换一种搭配试试。';
 else if(!vessel)hint='食材选对了，可以换个器皿试试。';
 else if(!heat)hint='食材选对了，试试杯子的另一种程序。';
 else if(methodsScore<1)hint='食材选对了，点开食材换个做法试试。';
 else if(seasoning<1)hint='食材和做法都对了，再看看少选或多选了哪种调料。';
 return {percent,hint,stars:Number(percent>=65)+Number(percent>=85)+Number(exact)};
}
W.KitchenFriendRules={referenceConfig,referenceError,compareAnswer,foodIds,validateDraft,generate:d=>compile(d).order,validate,level,compile};
})();
