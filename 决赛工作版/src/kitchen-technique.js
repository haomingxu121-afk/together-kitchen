// Whole-dish presets write to the same per-ingredient editor used by saved dishes.
(()=>{
'use strict';
const D=window.KitchenDesign, foods=D.ingredients;
const labels={braise:'炖烧',stirfry:'快炒',steam:'清蒸',cold:'凉拌',soup:'煮汤'};
const long={beef:90,brisket:90,pork:60,belly:60,ribs:60,lamb:70,lambribs:70,duck:60,wings:30,carrot:20,potato:20,lotus:25,pumpkin:20};
const last=new Set(['bokchoy','napa','cabbage','spinach','lettuce','shrimp','prawn','chicken','egg']);
const parts={牛肉:{braise:'牛腩或牛腱',stirfry:'里脊或牛柳'},猪肉:{braise:'五花或排骨',stirfry:'里脊'},鸡肉:{braise:'鸡腿',stirfry:'鸡胸'}};
const animal=i=>['meat','poultry'].includes(window.KitchenPantry.aisle(i.id));
const thin=i=>animal(i)&&['strips','slices'].includes(i.cut);
for(const [id,g] of Object.entries(foods)){
 if(g.category==='dessert')continue;
 g.tier=long[id]?'long':last.has(id)?'last':'mid';g.stewMinutes=long[id]|| (g.tier==='last'?2:12);

 if((g.tier==='last'||animal({id}))&&!g.methods.some(m=>m.id==='poach'))g.methods.push({id:'poach',name:'最后滑熟'});
 if(!g.methods.some(m=>['stir','pan','sear'].includes(m.id)))g.methods.push({id:'stir',name:'快炒'});
 if(id==='lamb'&&!g.cuts.some(c=>c.id==='cubes'))g.cuts.push({...foods.beef.cuts.find(c=>c.id==='cubes'),shape:'羊肉块'});
 for(const [key,title] of [['simmer','慢炖'],['steam','隔水蒸'],['cold','熟料凉拌']]){
  if(!g.methods.some(m=>m.id===key))g.methods.push({id:key,name:title});
 }
}
const foodName=i=>i.part||foods[i.id].name;
function partHint(i,t){
 const name=foodName(i),part=parts[name]?.[t==='soup'?'braise':t];
 return part ? name+'可选'+part : '';
}
const pick=(options,...ids)=>ids.find(k=>options.some(o=>o.id===k))||options[0].id;
function defaultFor(d){return d.vessel==='pot'?'soup':d.items.some(i=>foods[i.id].tier==='long')?'braise':'stirfry';}
function apply(d,t,items=d.items){
 if(!Object.hasOwn(labels,t))return;
 d.technique=t;
 if(t!=='braise'&&d.flavor==='redbraise')d.flavor='';
 for(const i of items){
  const g=foods[i.id],wet=t==='braise'||t==='soup';
  if(wet){

   const breast=i.id==='chicken'&&i.part!=='鸡腿';
   i.cut=i.id==='tomato'?pick(g.cuts,'wedges','cubes'):breast?pick(g.cuts,'slices'):pick(g.cuts,'cubes','segments','wedges','pieces','separate','slabs');
   i.method=(g.tier==='last'&&i.part!=='鸡腿'||thin(i))?pick(g.methods,'poach'):pick(g.methods,'simmer');
  }else if(t==='stirfry'){
   i.cut=pick(g.cuts,'beaten','wedges','slices','strips','segments');
   i.method=pick(g.methods,'stir','pan','sear');
  }else{
   i.cut=pick(g.cuts,'whole','slabs','wedges','cubes','slices');
   i.method=t==='cold'?'cold':'steam';
  }
 }
}
function detect(title,body){
 const check=s=>{
  const clean=s.replace(/汤汁|汤色|汤底|收汤|翻拌|搅拌|抓拌/g,'');
  for(const [t,r] of [['braise',/红烧|糖色|炖|烧|焖|煨|卤/],['soup',/汤|羹/],['stirfry',/炒|爆|熘/],['steam',/蒸/],['cold',/拌|凉/]])if(r.test(clean))return t;
  return '';
 };
 return check(title)||check(body.slice(0,200));
}
function dishTitle(title,body,d){
 const names=d.items.map(foodName),ids=d.items.map(i=>i.id);
 if(ids.includes('tomato')&&ids.includes('beef')&&d.technique==='braise')return '番茄炖'+foodName(d.items.find(i=>i.id==='beef'));
 if(ids.length===2&&ids.includes('tomato')&&ids.includes('egg')&&d.technique==='stirfry')return '番茄炒蛋';
 if(title){
  const clean=title.replace(/西红柿/g,'番茄');
  if(/红烧|炖|烧|焖|煨|卤|汤|羹|炒|爆|熘|蒸|拌|凉/.test(clean))return clean;
 }
 if(d.technique==='soup')return names.join('')+'汤';
 if(d.technique==='braise'){
  const meat=d.items.filter(animal),veg=d.items.filter(i=>!animal(i));
  if(meat.length&&veg.length)return veg.map(foodName).join('')+(d.flavor==='redbraise'?'烧':'炖')+meat.map(foodName).join('');
  return (d.flavor==='redbraise'?'红烧':'慢炖')+names.join('');
 }
 if(d.technique==='steam'||d.technique==='cold')return labels[d.technique]+names.join('');
 if(d.technique==='stirfry'&&title)return '小炒'+names.join('');
 return '';
}
const alias={beef:['牛腱子肉','牛腱','牛腩','牛肉'],tomato:['西红柿','番茄'],belly:['五花肉','五花'],ribs:['猪排骨','排骨'],chicken:['鸡腿块','鸡腿','鸡胸肉','鸡胸','鸡肉'],potato:['马铃薯','土豆']};
function measures(text,d){
 const dictionary=new Map([['饮用水','water'],['清水','water'],['开水','water'],['水','water']]);
 for(const i of d.items)for(const name of alias[i.id]||[foods[i.id].name])dictionary.set(name,i.id);
 for(const key of [...Object.keys(D.seasonings),'冰糖','老抽'])dictionary.set(key,key);
 const tokens=[...text.matchAll(new RegExp([...dictionary.keys()].sort((a,b)=>b.length-a.length).join('|'),'g'))];
 const rows={};
 for(const [idx,token] of tokens.entries()){
  const k=dictionary.get(token[0]),start=token.index+token[0].length;
  const m=text.slice(start,tokens[idx+1]?.index).match(/^[^\d，。；、\n]{0,12}?(\d+(?:\.\d+)?)\s*(千克|毫升|克|斤|ml|g|升|个|根|勺)/i);
  if(!m||Object.hasOwn(rows,k)||Number(m[1])<=0||!Number.isFinite(Number(m[1])))continue;
  const u=m[2].toLowerCase(),qty=Number(m[1])*({千克:1000,斤:500,升:1000}[u]||1);
  rows[k]={qty,unit:({千克:'克',斤:'克',g:'克',升:'毫升',ml:'毫升'})[u]||u};
 }
 const m=text.match(/(?:小火|中火|大火|炖|焖|煮|蒸)[^\d。；，\n]{0,12}(\d+(?:\.\d+)?)\s*(分钟|小时)/);
 return {rows,minutes:m?Math.round(Number(m[1])*(m[2]==='小时'?60:1)):0,heat:m?.[0].match(/小火|中火|大火/)?.[0]||''};
}
function imported(d,title,body,name){
 if(d.vessel==='cup')return;
 const t=detect(title,body);
 if(t){d.vessel=t==='soup'?'pot':'plate';apply(d,t);d.name=dishTitle(name,body,d)||name;}
 if(t==='braise'&&/红烧|糖色/.test(title+body))d.flavor='redbraise';
}
function duration(i){
 if(i.part==='鸡腿'&&!thin(i))return 30;
 if(thin(i))return 2;
 return foods[i.id].stewMinutes;
}
function techniquePlan(d,n=1,groceries=[]){
 const items=d.items.map(i=>{
  const g=foods[i.id],row=groceries.find(r=>r.name===g.name);
  return {name:foodName(i),kind:animal(i)?'meat':undefined,grams:row?row.qty*(row.unit==='个'?50:1):undefined,
   tier:i.part==='鸡腿'?'long':g.tier,stewMinutes:duration(i),method:i.method,
   cut:g.cuts.find(c=>c.id===i.cut)?.name,leaf:window.KitchenPantry.aisle(i.id)==='leaf'};
 });
 return window.TechniquePlanner.planTechnique(items,d.technique,{people:n});
}
function warning(d){return labels[d.technique]?techniquePlan(d).hints[0]||'':'';}
function scaled(d,p,n){
 const r=d.reading;if(!r)return false;
 const measured=d.items.filter(i=>r.rows[i.id]);
 if(measured.length<2)return false;
 const main=measured.find(i=>animal(i)&&r.rows[i.id].unit==='克')||measured.find(i=>foods[i.id].unit===r.rows[i.id].unit);
 if(!main)return false;
 const at=p.groceries.find(g=>g.name===foods[main.id].name);
 if(!at)return false;
 const base=main.id==='beef'&&main.part?foods.brisket:foods[main.id];
 const weight=base.base*Math.min(1,2.4/d.items.length)/2;
 const baseline=base.unit==='个'?Math.max(1,Math.round(weight)):Math.max(5,5*Math.round(weight/5));
 const ratio=baseline*n/r.rows[main.id].qty;
 for(const [id,row] of Object.entries(r.rows)){
  const i=d.items.find(i=>i.id===id),name=i?foods[id].name:id==='water'?'水':id;
  const qty=i?.amount??Math.round(row.qty*ratio*100)/100;
  const g=p.groceries.find(g=>g.name===name);
  if(g)Object.assign(g,{qty,unit:row.unit});else p.groceries.push({name,qty,unit:row.unit});
  if(id==='water'&&row.unit==='毫升')p.water=qty;
  if(Object.hasOwn(p.seasoningAmounts||{},name))p.seasoningAmounts[name]=qty;
 }
 return true;
}
function wetSteps(d,p,total){
 const steps=[{title:'洗切备料',text:d.items.map(i=>foodName(i)+' · '+foods[i.id].cuts.find(c=>c.id===i.cut).name).join('，')+'。生熟食材分板处理。',minutes:0}];
 if(d.flavor==='redbraise'){
  steps.push({title:'炒糖色',text:'小火把冰糖炒到浅琥珀色、起小泡，颜色发黑、闻到苦味就倒掉重来。糖色合适时立刻下'+(d.items.filter(animal).map(foodName).join('、')||'主料')+'翻匀，拌入老抽、生抽。',minutes:0});
 }
 const times=new Map();
 for(const i of d.items){
  const late=i.method==='poach'||thin(i),explicitEarly=i.method==='simmer'&&foods[i.id].tier==='last'&&!thin(i);
  const stay=late?Math.min(2,total):explicitEarly?total:Math.min(duration(i),total);
  const rows=times.get(stay)||[];rows.push(foodName(i));times.set(stay,rows);
 }
 const sorted=[...times.keys()].sort((a,b)=>b-a),heat=d.reading?.heat||'小火';
 steps.push({title:'加水开锅',text:'加入 '+p.water+' 毫升水，烧开后转'+heat+'。',minutes:0});
 if(total>sorted[0])steps.push({title:'煮汤底',text:'保持微沸，再分批下料。',minutes:total-sorted[0]});
 sorted.forEach((stay,index)=>{
  const names=times.get(stay).join('、'),wait=stay-(sorted[index+1]||0);
  const colored=d.flavor==='redbraise'&&index===0&&stay===total;
  steps.push({title:(index===0&&stay===total?'先下':stay<=2?(d.items.some(i=>thin(i)&&times.get(stay).includes(foodName(i)))?'关火前滑熟':'关火前加入'):'后下')+names,text:(colored?'锅中已上色的'+names:'剩余 '+stay+' 分钟时加入'+names)+'，'+heat+'煮 '+wait+' 分钟'+(index+1<sorted.length?'后加入下一批。':'，确认最厚处熟透后出锅。'),minutes:wait});
 });
 steps.push({title:d.technique==='braise'?'调味收汁':'尝味盛汤',text:d.technique==='braise'?'待主料软烂，收汁到初始汤量约四成。易老食材在收汁将毕时加入。':'尝过汤再调盐，趁热盛碗。',minutes:0});
 return steps;
}
const inner=D.makePlan;
D.makePlan=(d={},n=2)=>{
 const p=inner(d,n);if(!d.items?.length||(!d.technique&&!d.reading))return p;
 const original=Boolean(p.origin),t=d.technique,r=d.reading;
 if(d.source&&!original){p.steps=p.steps.map(({source,zhihu,zhihuRefs,...s})=>s);p.braiseSources=[];}
 for(const i of d.items){
  if(i.id==='beef'&&['牛腩','牛腱'].includes(i.part)&&!i.amount){
   const row=p.groceries.find(g=>g.name===foods.beef.name);
   if(row)row.qty=Math.round(foods.brisket.base*n/2*Math.min(1,2.4/d.items.length)/5)*5;
  }
 }
 p.people=n;p.sourceMeasured=scaled(d,p,n);
 const wet=t==='braise'||t==='soup';
 const sourceMinutes=r&&(!d.techniqueManual||!r.technique||t===r.technique)?r.minutes:0;
 const calculated=labels[t]?techniquePlan(d,n,p.groceries):null;
 const total=sourceMinutes||(wet?calculated.minutes-(t==='braise'?10:0):Math.max(...d.items.map(duration)));
 if(wet){
  if(!p.sourceMeasured||r?.rows.water?.unit!=='毫升')p.water=calculated.waterMl;
  const waterRow=p.groceries.find(g=>g.name==='水');if(waterRow)waterRow.qty=p.water;
  if(!p.groceries.some(g=>g.name==='水'))p.groceries.push({name:'水',qty:p.water,unit:'毫升'});
  if(d.flavor==='redbraise'){
   p.flavorName='红烧';for(const [name,qty,unit] of [['冰糖',4,'克'],['老抽',2,'毫升'],['生抽',5,'毫升']]){let row=p.groceries.find(g=>g.name===name);if(!row){row={name,qty:qty*n,unit};p.groceries.push(row);}p.seasoningAmounts[name]=row.qty;}
  }
  if(!original){p.steps=wetSteps(d,p,total);p.minutes=sourceMinutes||total+(t==='braise'?10:0);}
 }else if(t==='cold'&&!original){
  p.steps=[{title:'备好凉拌食材',text:'用可生食的洁净食材，肉、蛋、豆角和菌菇等请取已经熟透并妥善冷却的食材。'},{title:'拌匀上桌',text:'按材料表调汁，和食材拌匀。'}];
 }else if(t==='steam'&&!original){
  p.steps=[{title:'洗切装盘',text:d.items.map(foodName).join('、')+'均匀铺盘，厚薄尽量一致。'},{title:'隔水蒸',text:'锅底加水，水面低于蒸架。水开上汽后放盘，蒸至中心熟透。',minutes:Math.max(1,p.minutes-5)}];
 }
 if(sourceMinutes)p.minutes=sourceMinutes;
 for(const i of d.items){const row=p.groceries.find(g=>g.name===foods[i.id].name);if(row&&i.part)row.name=i.part;}
 p.name=d.name||dishTitle('','',d)||p.name;
 p.technique=t;p.warning=warning(d);
 p.measureNote=p.sourceMeasured?'用量来自原文，按 '+n+' 人份等比换算。未列明的调味由厨房估算。':'';
 if(p.sourceMeasured&&d.items.some(i=>i.amount))p.measureNote='以原文为基准，已按案板调整用量。';
 return window.KitchenKnowledge.decorate(d,p);
};
window.KitchenTechnique={labels,apply,defaultFor,detect,imported,measures,warning,foodName,partHint};
})();
