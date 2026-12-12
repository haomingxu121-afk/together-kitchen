// Offline only. The review ledger is the authority for quotation status.
(()=>{
'use strict';
const D=window.KitchenDesign,C=window.KanshanCopyPack;
const review=window.KitchenPortable.knowledge.review;
const ledger=new Map(Object.entries(review));
const alias={'小米椒':'小米辣','淀粉':'玉米淀粉','醋':'陈醋'};
const options=[
 [['葱姜水',1],['啤酒',.5]], [['香菇酱',1]], [['干辣椒',.5],['香菇酱',1]],
 [['生抽',1,'糖',.25]], [['白砂糖',1]], [['米醋',2/3],['白醋',.5]],
 [['土豆淀粉',1],['低筋面粉',.5]], [['洋葱碎',1],['大葱白',1]]
];
const find=name=>C.substitutions.findIndex(s=>s.missing===(alias[name]||name));
const valid=(id,option)=>Number.isInteger(id)&&Number.isInteger(option)&&!!options[id]?.[option];
const variants={tomatoEgg:'tomato-egg-separate',tomatoTexture:'tomato-reduce-juice'};
const info=id=>({...ledger.get(variants[id]),author:window.KitchenPortable.knowledge.sourceReview.tomatoEgg.author});
const schools=Object.keys(variants).filter(id=>{const v=info(id);return v.status==='verified'&&v.quote&&v.url&&v.author});
function memory(trigger){
 const lines=C.memoryBubbles.find(m=>m.trigger===trigger)?.lines;
 return lines?.[new Date().getDate()%lines.length]||'';
}
function suggest(dish={},context={}){
 const h=new Date().getHours(), lighter=window.KitchenJournal.list().slice(-6).some(r=>r.tasteNote==='淡一点');
 const harvest=window.KitchenGarden.has('bokchoy'),ids=new Set((dish.items||[]).map(i=>i.id));
 const trigger=context.wait?'simmer_wait':context.thunder?'challenge_thunder':lighter?'diary_lighter':harvest?'garden_harvest':h>=22||h<5?'late_night':'';
 const cards=window.KitchenKnowledge.agentCards().filter(c=>ledger.has(c.id)&&c.match?.items?.length&&c.match.items.every(id=>D.ingredients[id]));
 const ranked=cards.map(c=>({c,score:c.match.items.filter(id=>ids.has(id)).length*5+(harvest&&c.match.items.includes('bokchoy')?3:0)+(lighter&&/少油|清蒸|白灼/.test(c.question)?2:0)+((h>=22||h<5)&&/汤|汤汁/.test(c.question)?2:0)})).sort((a,b)=>b.score-a.score);
 const proposals=ranked.slice(0,3).map(({c})=>{
 const r=ledger.get(c.id),verified=r.status==='verified'&&!!r.quote,items=c.match.items.map(id=>({id,cut:c.match.cuts?.[id]?.[0]||D.ingredients[id].cuts[0].id,method:c.match.methods?.[id]?.[0]||D.ingredients[id].methods[0].id}));
 return {badge:verified?'已核原句':'厨房建议',title:c.question,reason:c.advice,zhihuQuoteRef:verified?{url:r.url||c.source?.url,author:r.author||c.source?.author||'',quote:r.quote,id:c.id}:null,applyPayload:{items,tips:[c.id],...(lighter?{flavor:'light'}:{})}};
 });
 return {bubbleText:memory(trigger)||'案板上的食材，还可以这样做。',sourceType:'kitchen',proposals};
}
function originalPlan(d,n){return previous({...d,school:undefined,swaps:undefined},n);}
const previous=D.makePlan;
D.makePlan=(d={},n=2)=>{
 const variant=schools.includes(d.school)&&d.items?.length===2&&['tomato','egg'].every(id=>d.items.some(i=>i.id===id));
 let p=previous(variant?{...d,seasonings:{糖:d.school==='tomatoTexture'?2:0,...d.seasonings}}:d,n);
 if(!d.school&&!Object.keys(d.swaps||{}).length&&!d.demoSimmer)return p;
 p={...p,steps:p.steps.map(s=>({...s})),groceries:p.groceries.map(g=>({...g})),seasoningAmounts:{...(p.seasoningAmounts||Object.fromEntries(p.groceries.filter(g=>D.seasonings[g.name]).map(g=>[g.name,g.qty])))}};
 if(schools.includes(d.school)&&d.items?.length===2&&['tomato','egg'].every(id=>d.items.some(i=>i.id===id))){
 const ref=info(d.school),sep=d.school==='tomatoEgg';
 p.minutes=sep?12:18;
 const quantities=p.groceries.filter(g=>D.seasonings[g.name]&&g.qty>0).map(g=>g.name+' '+g.qty+' '+g.unit).join('、');
 p.steps=[{title:'洗切备料',text:'番茄洗净切块，鸡蛋磕入碗里搅散。'},
 {title:sep?'先炒蛋块':'先炒番茄',text:sep?'热锅炒蛋，凝成软块后盛出。':'番茄先下锅，炒软后加糖小火收浓，再把番茄汁移出锅。'},
 {title:sep?'合锅':'炒蛋合锅',text:(sep?'炒软番茄，再放回蛋块。':'另炒蛋液至凝固，把浓番茄汁回锅裹匀蛋块。')+(quantities?'按当前配方调味：'+quantities+'。':'')}];
 p.schoolRef=ref;if(p.origin){p.originalSteps=p.steps;p.origin=null;}
 }
 if(d.demoSimmer&&d.vessel==='pot'&&d.items.some(i=>i.id==='brisket')){
 p.steps=[{title:'备料',text:'牛腩切块焯水，番茄切块。'},{title:'小火慢炖',text:'炒软番茄，放入牛腩和热水，盖盖小火炖 60 分钟，留意水量。',minutes:60},{title:'检查软硬再出锅',text:'检查牛腩是否熟透软烂，按实际情况续炖，尝味后盛汤。'}];p.minutes=75;
 }
 for(const [key,index] of Object.entries(d.swaps||{})){
 const id=Number(key);if(!valid(id,index))continue;
 const sub=C.substitutions[id],val=options[id][index];
 const input=p.groceries.find(g=>find(g.name)===id);if(!input)continue;
 p.groceries.splice(p.groceries.indexOf(input),1);delete p.seasoningAmounts[input.name];
 const list=[[val[0],val[1]],...(val.length===4?[[val[2],val[3]]]:[])];
 const adjusted=list.map(([name,f])=>{
 let qty=Math.round(input.qty*f*100)/100,unit=input.unit;
 if(id===7&&unit==='克'){qty=Math.round(input.qty/8*(index===0?15:8)*10)/10;unit='克';}
 if(id===2){qty=Math.round(input.qty*f*100)/100;unit=index===0?'段':'小勺';}
 if(id===3&&name==='生抽'){unit='毫升';}
 if(id===3&&name==='糖'){qty=Math.round(input.qty/15*.25*4*100)/100;unit='克';}
 let row=p.groceries.find(g=>g.name===name&&g.unit===unit);if(row)row.qty=Math.round((row.qty+qty)*100)/100;else p.groceries.push({name,unit,qty});
 p.seasoningAmounts[name]=(p.seasoningAmounts[name]||0)+qty;return name+' '+qty+' '+unit;
 });
 const replacement=adjusted.join('、');
 const escaped=input.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const pattern=new RegExp(escaped+'(?:\\s*\\d+(?:\\.\\d+)?\\s*(?:克|毫升|勺|根|瓣))?','g');
 p.steps=p.steps.map(s=>({...s,text:s.text.replace(pattern,replacement)}));
 p.steps.unshift({title:'备好平替用料',text:'这次以'+replacement+'替换'+input.name+'。'+sub.ratio+'。'+sub.tasteNote});
 if(p.origin){p.originalSteps=p.steps;p.origin=null;}
 }
 return p;
};
function doses(d){
 const p=D.makePlan(d,2);
 return Object.fromEntries(Object.entries(p.seasoningAmounts||Object.fromEntries(p.groceries.filter(g=>D.seasonings[g.name]).map(g=>[g.name,g.qty]))).filter(([,n])=>n>0));
}
function comparison(d,row={}){
 const current=doses(d),before=d.baseDoses,edits=[];
 if(before)for(const name of new Set([...Object.keys(before),...Object.keys(current)])){
 const a=before[name]||0,b=current[name]||0;if(a===b)continue;
 const unit=D.seasonings[name]?.unit||D.makePlan(d,2).groceries.find(g=>g.name===name)?.unit||'';
 edits.push({kind:'seasoning',origin:name+' '+a+' '+unit,mine:name+' '+b+' '+unit});
 }
 for(const [k,i] of Object.entries(d.swaps||{}))if(valid(Number(k),i))edits.push({kind:'swap',origin:C.substitutions[k].missing,mine:options[k][i][0]});
 for(const id of row.home||[])if(D.ingredients[id])edits.push({kind:'garden',origin:D.ingredients[id].name,mine:'自家菜园的'+D.ingredients[id].name});
 return {known:!!before,edits};
}
function blindCode(d){
 const R=window.KitchenDiyRules,F=window.KitchenFriendRules;
 const jarOf=name=>({姜:'ginger',白砂糖:'sugar',玉米淀粉:'starch'}[name]||Object.keys(R.jars).find(id=>[R.jars[id].name,R.jars[id].item].includes(name)));
 const names=Object.keys(doses(d)),missing=names.filter(name=>!jarOf(name));
 if(missing.length)return {error:'调料架上还缺 '+missing.join('、')+'，暂时无法完整出题。'};
 const target=[...new Set(names.map(jarOf))];
 if(target.length>8)return {error:'这一版用了 '+target.length+' 种调料，好友单最多容纳 8 种。'};
 const items=d.items.filter(i=>F.foodIds().includes(i.id)&&D.ingredients[i.id]?.methods.some(m=>m.id===i.method)).slice(0,8).map(({id,method})=>({id,method}));
 if(!items.length)return {error:'这道菜的食材目前还未收入挑战食材篮。'};
 const jars=[...new Set([...target,'soy','vinegar','shiitakeSauce','garlic','salt','sugar','scallion','ginger'])].slice(0,8).sort();
 const order={version:4,scope:'seasonings',title:'盲猜我改了哪一味',description:'我做了自己的版本。选一组选用的调料，看看能否还原这一盘。',foods:items.map(i=>i.id),jars,
 answer:{vessel:['plate','cup','pot'].includes(d.vessel)?d.vessel:'plate',heat:d.vessel==='cup'&&!!d.heat,items,sweets:[],jars:Object.fromEntries(target.map(id=>[id,1]))}};
 const err=F.referenceError(order);return err?{error:err}:{code:'#diy='+window.KitchenDiyShare.encodeOrder(order)};
}
window.KitchenLocalEngine={comparison,blindCode,suggest,memory,find,options,valid,info,schools,originalPlan,ledgerSize:ledger.size};
})();
