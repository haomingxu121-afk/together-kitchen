// 看山在 DIY 全过程里说什么（v20）。
// 看案板前后两版差在哪：加了什么、改了哪样的切法做法、换了器皿、调了口味、添了给谁吃……
// 每次只挑最要紧的一两句，带上能一键照做的按钮。这里只出“话”，走动和气泡交给 kitchen-pet.js。
(() => {
'use strict';
const KD = window.KitchenDesign, KV = window.KitchenVessel, KP = window.KitchenPairing;
const {ingredients} = KD;
const nm = id => ingredients[id]?.name || id;
const mName = (id,m) => ingredients[id]?.methods.find(x=>x.id===m)?.name || '';
const cutPhrase = n => /^(切|拍|手|掰|保留|留|纵|整|梗)/.test(n)?n:'切'+n;
const short = (s,n=72) => { s=String(s||''); if(s.length<=n)return s; const cut=s.slice(0,n); const at=Math.max(cut.lastIndexOf('。'),cut.lastIndexOf('；')); return at>24?cut.slice(0,at+1):cut+'…'; };

// 看山帮你记着的“待会儿再用”：拆菜时退回去的食材，下一道开始时它会主动提起。
const laterKey='together-kitchen.later.v1';
const Later={
 list(){try{const r=JSON.parse(localStorage.getItem(laterKey));return Array.isArray(r)?r.filter(x=>ingredients[x?.id]&&Date.now()-(x.at||0)<3*864e5):[]}catch{return []}},
 save(l){try{localStorage.setItem(laterKey,JSON.stringify(l.slice(-6)))}catch{}},
 add(items,from){const ids=new Set(items.map(i=>i.id));this.save([...this.list().filter(x=>!ids.has(x.id)),...items.map(i=>({id:i.id,cut:i.cut,method:i.method,from:from||[],at:Date.now()}))])},
 take(id){this.save(this.list().filter(x=>x.id!==id))},
 has(id){return this.list().some(x=>x.id===id)}
};
window.KitchenLater=Later;
function snapshot(d){
 return {items:(d?.items||[]).map(i=>({id:i.id,cut:i.cut,method:i.method,prep:i.prep||'none'})),vessel:KV.vesselOf(d),flavor:d?.flavor||'',
  seasonings:JSON.stringify(d?.seasonings||{}),sauce:JSON.stringify(d?.sauce||d?.labSauce||null),forWhom:(d?.forWhom||[]).map(p=>p.id).join(),
  addins:(d?.addins||[]).join(),tips:(d?.tips||[]).join(),sweet:!!window.KitchenSweet?.active(d),table:0,later:Later.list().map(x=>x.id).join()};
}
function diff(a,b){
 const out={added:[],removed:[],changed:[],vessel:false,flavor:false,seasonings:false,sauce:false,forWhom:false,addins:false,tips:false};
 if(!a)return {...out,fresh:true};
 const ai=new Map(a.items.map(i=>[i.id,i])),bi=new Map(b.items.map(i=>[i.id,i]));
 for(const [id,i] of bi){const o=ai.get(id);if(!o)out.added.push(id);else for(const f of ['cut','method','prep'])if(o[f]!==i[f])out.changed.push({id,field:f,from:o[f],to:i[f]})}
 for(const id of ai.keys())if(!bi.has(id))out.removed.push(id);
 for(const k of ['vessel','flavor','seasonings','sauce','forWhom','addins','tips'])out[k]=a[k]!==b[k];
 out.sweet=a.sweet!==b.sweet;
 return out;
}
const pairActions=(list)=>list.map(s=>({label:s.label+(s.note?'（'+s.note+'）':''),patch:s.patch,chips:s.chips,mode:s.mode}));
function routeMessage(dish,ctx,key){
 const route=KP.pairingRoute(dish,ctx.profile);
 return {key,from:'rule',mood:route.blocked?'alert':'happy',pose:'release',target:['touch','method','art'],
  title:route.label,text:route.why,chips:route.chips,actions:route.blocked?[]:[{label:'用这版做法',patch:route.patch}]};
}
function auditFor(dish,ctx,id){
 return KP.audit(dish,{...ctx.profile,table:ctx.table}).filter(x=>!id||x.item===id);
}
function zhihuFor(dish,ctx,id){
 const K=window.KitchenKnowledge;if(!K?.tipsFor)return null;
 const tips=K.tipsFor(dish,id).filter(t=>!ctx.shownTips?.has(t.card.id)&&!(dish.tips||[]).includes(t.card.id));
 if(!tips.length)return null;
 const {card,patch}=tips.find(t=>t.patch)||tips[0];
 const actions=[];
 if(patch)actions.push({label:'照这个做：'+patch.label,patch:{op:'set',id:patch.id,field:patch.field,value:patch.value,tip:card.id}});
 else actions.push({label:'记进做法',patch:{op:'tip',id:card.id}});
 if(card.source?.url)actions.push({label:'看原帖',href:card.source.url});
 return {key:'zhihu:'+card.id,tipId:card.id,from:'zhihu',mood:'think',pose:'release',target:'method',
  title:card.question,text:short(card.advice,80),actions,author:card.source?.author||''};
}
function conflictMsg(dish){
 const D=window.KitchenDiners;if(!D?.conflicts)return null;
 const list=D.conflicts(dish);if(!list.length)return null;
 const c=list.find(x=>x.type==='allergy')||list[0];
 const actions=[...c.items.map(id=>({label:'拿走'+nm(id),patch:{op:'do',action:'dropConflict',val:'item:'+id}})),...c.jars.map(j=>({label:'碗里去掉'+(window.KitchenSauce.jars[j]?.name||j),patch:{op:'do',action:'dropConflict',val:'jar:'+j}})),...c.addins.map(a=>({label:'杯里去掉'+(KV.addins[a]?.name||a),patch:{op:'do',action:'dropConflict',val:'addin:'+a}}))].slice(0,2);
 return {key:'conflict:'+JSON.stringify([c.items,c.jars,c.addins]),mood:'alert',pose:'lift',target:'forwhom',text:short(D.conflictText(c),80),actions,priority:9};
}

// 案板变了，看山说什么
function react({prev,dish,event,ctx}){
 const now=snapshot(dish);now.table=ctx.table?.dishes?.length||0;
 const d=diff(prev,now),msgs=[],items=dish.items||[],v=KV.vesselOf(dish);
 if(d.fresh||now.sweet)return msgs;
 if(d.sweet)return msgs;
 const push=m=>m&&msgs.push(m);
 // 0 忌口和过敏，优先说
 if(d.added.length||d.forWhom||d.sauce||d.addins)push(conflictMsg(dish));
 // 1 加了食材
 if(d.added.length===1){
  const id=d.added[0];
  const rm=routeMessage(dish,ctx,'current:'+items.map(i=>i.id).join('|')+':'+v);
  // v24：说出这两样为什么合得来，再举一反三
  if(rm&&items.length>=2&&v!=='cup'){const ls=KP.lesson(dish,ctx.profile,id);if(ls)rm.lesson={name:ls.name,text:ls.text,analogs:ls.analogs}}
  const clash=v!=='cup'&&items.filter(i=>i.id!==id).map(i=>KP.clashOf(i.id,id,v)).find(Boolean);
  if(clash){
   const keep=items.find(i=>i.id!==id&&KP.clashOf(i.id,id,v)),pr=KP.principles.map(p=>p.id);
   const alts=pr.flatMap(pid=>KP.analogs(keep.id,pid,{...dish,items:items.filter(i=>i.id!==id)},ctx.profile,2)).filter((x,i,a)=>a.indexOf(x)===i&&x!==id).slice(0,2);
   push({key:'clash:'+keep.id+'|'+id,mood:'think',pose:'bend',target:['touch','art'],priority:6,title:'这两样不太搭',
    text:clash.why+'。'+(alts.length?'和'+nm(keep.id)+'更搭的是'+alts.map(nm).join('、')+'。':''),
    actions:alts.map(x=>({label:'把'+nm(id)+'换成'+nm(x),patch:{op:'swap',from:id,to:x}}))});
  }else push(rm);
  push(auditMsg(dish,ctx,id,true));
  push(zhihuFor(dish,ctx,id));
 }else if(d.added.length>1){
  const desc=KP.describe(dish,ctx.profile);
  push({key:'combo:'+items.map(i=>i.id).sort().join('|')+':'+v,mood:'happy',pose:'lower',target:'art',title:desc.title,text:short(desc.text,70),actions:[]});
  push(auditMsg(dish,ctx,null,true));
 }
 if(now.later!==prev.later&&d.removed.length&&items.length&&d.removed.every(id=>Later.has(id))){
  push({key:'aside:'+now.later,mood:'happy',pose:'release',target:['tile:'+d.removed[0],'touch'],priority:8,
   text:'好，'+d.removed.map(nm).join('、')+'先退回篮子里，我记着呢。这道做完再找它。',actions:[]});
 }
 for(const id of d.added)if(Later.has(id))Later.take(id);
 if(now.table>prev.table&&d.removed.length&&items.length){
  const last=ctx.table?.dishes?.at(-1);
  push({key:'split:'+now.table+items.map(i=>i.id).join(),mood:'cheer',pose:'cheer',target:['art','touch'],priority:8,text:'拆好了：'+(last?last.items.map(i=>nm(i.id)).join('、'):'另一拨')+'已经在餐桌上等着，案板上留下'+items.map(i=>nm(i.id)).join('、')+'。',actions:[{label:'去餐桌看看',patch:{op:'do',action:'nav',val:'table'}}]});
 }
 // 2 改了切法、做法、备料
 if(d.changed.length&&!d.added.length){
  const c=d.changed[d.changed.length-1],a=auditMsg(dish,ctx,c.id,false);
  const solved=(ctx.lastWarn||[]).filter(k=>k.startsWith('thick:'+c.id)||k.startsWith('lowfat-oil:'+c.id)||k.startsWith('spinach')).filter(k=>!KP.audit(dish,{...ctx.profile}).some(x=>x.key===k));
  if(a)push(a);
  else if(solved.length)push({key:'solved:'+c.id+c.to,mood:'cheer',pose:'cheer',target:c.field==='cut'?'cut':'method',text:'这样就对了：'+nm(c.id)+(c.field==='cut'?cutPhrase(ingredients[c.id].cuts.find(x=>x.id===c.to)?.name||''):mName(c.id,c.to))+'，熟得匀'+((ctx.profile.needs||[]).length?'，也更合你的要求':'')+'。',actions:[]});
  else if(c.field==='prep'&&c.to!=='none')push({key:'prep:'+c.id+c.to,mood:'cheer',pose:'cheer',target:'method',text:'加上「'+(ingredients[c.id].preps.find(p=>p.id===c.to)?.name||'')+'」了，做法里已经多了这一步。',actions:[{label:'看做法',patch:{op:'do',action:'recipe'}}]});
  else push(zhihuFor(dish,ctx,c.id));
 }
 // 3 换了器皿
 if(d.vessel&&items.length){
  if(v==='pot'){
   const desc=KP.describe(dish,ctx.profile);
   push({key:'pot:'+items.map(i=>i.id).sort().join('|'),mood:'happy',pose:'lower',target:'art',title:'改成一锅汤',text:short(desc.text,80),actions:[{label:'看下锅顺序',patch:{op:'do',action:'recipe'}}]});
   push(auditMsg(dish,ctx,null,true));
  }else if(v==='cup'){
   const s=KV.cupState(dish);
   push({key:'cup:'+items.map(i=>i.id).sort().join('|'),mood:s.left.length?'think':'happy',pose:'release',target:'art',
    text:s.left.length?s.left.map(i=>nm(i.id)).join('、')+'不适合进杯，这杯先不放；'+(s.inCup.length?s.inCup.map(i=>nm(i.id)).join('、')+'可以打。':'杯里还没有能打的，可以加南瓜、胡萝卜或番茄。'):'这杯能打。'+(s.inCup.some(i=>KV.cupFoods[i.id]?.cook)?'有要煮熟的，用加热程序。':'可以冷打。'),
    actions:[{label:'加点红枣',patch:{op:'do',action:'addin',val:'dates'}}].filter(()=>!(dish.addins||[]).includes('dates'))});
  }
 }
 // 4 口味
 if((d.flavor||d.seasonings||d.sauce)&&items.length&&v==='plate'){
  const need=new Set(ctx.profile.needs||[]);
  if(need.has('nospicy')&&dish.flavor==='spicy')push({key:'nospicy-flavor',mood:'alert',pose:'lift',target:'flavor',text:(ctx.profile.from?.nospicy&&ctx.profile.from.nospicy!=='ask'?ctx.profile.from.nospicy+'不吃辣':'你说过不要辣')+'，这盘却选了微辣。',actions:[{label:'换成清淡盐味',patch:{op:'flavor',value:'light'}}]});
  const taste=ctx.taste?.();
  if(taste?.level==='strong')push({key:'taste:'+taste.title,mood:'worry',pose:'lower',target:'flavor',text:taste.title+'。'+short(taste.text,46),actions:taste.fix?[{label:taste.fix.label||'帮我收一收',patch:{op:'do',action:'tasteFix'}}]:[]});
  else if(ctx.lastTaste==='strong'&&taste?.level!=='strong')push({key:'taste-ok:'+now.seasonings,mood:'cheer',pose:'cheer',target:'flavor',text:'这一口刚好了。',actions:[]});
  if(d.sauce&&dish.sauce)push({key:'sauce:'+now.sauce,mood:'cheer',pose:'lower',target:'art',text:'这碗自调酱用上了，成品图也淋上了它的颜色。',actions:[]});
 }
 // 5 给谁吃
 if(d.forWhom&&items.length&&!msgs.some(m=>m.target==='forwhom')){
  const sum=window.KitchenDiners?.summary?.(dish);
  if(sum)push({key:'forwhom:'+now.forWhom,mood:'happy',pose:'release',target:'forwhom',text:short(sum,70),actions:[]});
 }
 // 6 记进做法
 if(d.tips&&(dish.tips||[]).length&&!d.changed.length)push({key:'tips:'+now.tips,mood:'cheer',pose:'cheer',target:'art',text:'记进做法了，看做法和下厨模式里，那一步都会带着这条经验。',actions:[{label:'看做法',patch:{op:'do',action:'recipe'}}]});
 const rank=m=>m.priority??(m.mood==='alert'?7:m.from==='zhihu'?3:m.mood==='cheer'?4:5);
 msgs.sort((a,b)=>rank(b)-rank(a));
 return msgs;
}
function auditMsg(dish,ctx,id,warnOnly){
 const list=auditFor(dish,ctx,id).filter(x=>!warnOnly||x.level==='warn');
 const a=list[0];if(!a)return null;
 return {key:'audit:'+a.key,mood:a.level==='warn'?'alert':'think',pose:a.level==='warn'?'lift':'bend',target:[a.target,'prep','touch'],text:short(a.text,84),actions:a.actions.slice(0,2),audit:a.key};
}

// 进案板时打个招呼
function hello(dish,ctx){
 const items=dish.items||[];
 if(window.KitchenSweet?.active(dish))return {key:'hello-sweet',mood:'happy',pose:'release',target:'self',text:'做甜品啦。果肉和奶底选好，我帮你看甜度。',actions:[]};
 if(!items.length){
  const later=Later.list();
  if(later.length){
   const x=later[later.length-1],served=(ctx.table?.dishes||[]).length;
   return {key:'hello-later:'+x.id+':'+served,mood:'happy',pose:'release',target:['tile:'+x.id,'pantry'],
    text:(served?'刚才那道我们做好了。':'')+'接下来要试试你刚才想加入的'+nm(x.id)+'吗？'+(later.length>1?'还有'+later.slice(0,-1).map(i=>nm(i.id)).join('、')+'也在等着。':''),
    actions:[{label:'用'+nm(x.id)+'开一道',patch:{op:'add',id:x.id,cut:x.cut,method:x.method}},{label:'先不了',patch:{op:'laterDrop',id:x.id}}]};
  }
  const gap=KP.tableGap(ctx.table);
  if(gap)return {key:'hello-gap:'+gap.gap,mood:'happy',pose:'release',target:'pantry',text:'桌上已经有 '+gap.count+' 道了，'+gap.gap+'。从这几样开始？',
   actions:gap.picks.map(id=>({label:'从'+nm(id)+'开始',patch:{op:'add',id}}))};
  return {key:'hello-empty',mood:'happy',pose:'release',target:'pantry',text:'今天想吃什么？从食材篮挑一样，我帮你找搭档。也可以先跟我说说想吃成什么样。',
   actions:[{label:'拿今日灵感试试',patch:{op:'do',action:'sample'}},{label:'跟看山说说',patch:{op:'chat'}}]};
 }
 const warn=auditFor(dish,ctx,null).find(x=>x.level==='warn');
 if(warn)return {...auditMsg(dish,ctx,null,true),key:'hello-'+warn.key};
 return routeMessage(dish,ctx,'hello-dish:'+items.map(i=>i.id).join());
}

// 这一道是什么：一盘菜 / 一锅汤 / 一杯饮 / 一碗甜品。用来说清楚“加进这一道”指的是哪里。
function where(dish){
 const v=window.KitchenSweet?.active(dish)?'dessert':KV.vesselOf(dish);
 return {v,...{plate:{here:'这盘',how:'一起炒、一起装盘',tag:'同盘配菜'},pot:{here:'这锅',how:'一起下锅煮',tag:'同锅配料'},cup:{here:'这杯',how:'一起打进杯里',tag:'同杯配料'},dessert:{here:'这碗',how:'一起装进碗里',tag:'同碗配料'}}[v]};
}
// 聊天面板里的三个快捷：配搭档、检查这盘、知乎怎么说
function pairs(dish,ctx,offset=0){
 const items=dish.items||[];
 if(!items.length)return {key:'pairs-empty',text:'案板上还没有食材。先挑一样，我按它来找搭档。',actions:[]};
 const profile={...ctx.profile,table:ctx.table,editing:ctx.editing};
 const route=KP.pairingRoute(dish,profile);
 if(route.blocked)return routeMessage(dish,ctx,'pairs-conflict');
 const sweet=window.KitchenSweet;
 const choices=sweet?.active(dish)?sweet.partner(dish).filter(id=>KP.allowed(id,dish,profile)).map(id=>{
  const next=structuredClone(dish);next.items.push(sweet.item(id));
  const label='加'+nm(id);
  return {label,mode:'add',why:sweet.pantry[id].prep,chips:[sweet.groups[sweet.pantry[id].group]],patch:{op:'usePairing',key:JSON.stringify(dish),dish:next,label}};
 }):KP.pairOptions(dish,profile);
 const count=Math.min(2,choices.length);
 const extras=Array.from({length:count},(_,i)=>choices[(offset*2+i)%choices.length]);
 const lines=[route,...extras];
 // v27：说清楚这些是“加进这一道、一起做”的，不是另配一道上桌
 const W=where(dish);
 return {key:'pairs:'+offset+':'+items.map(i=>i.id).join(),from:'rule',mood:'happy',pose:'release',target:'art',title:'往'+W.here+'里加点什么',
  text:(items.length===1?W.here+'可以只用'+nm(items[0].id)+'。':'先按'+W.here+'里的'+items.map(i=>nm(i.id)).join('、')+'来做。')+(extras.length?'下面这些都是加进'+W.here+'、'+W.how+'的；想另做一道和它一起上桌，点「配一道上桌」。':''),
  list:lines.map((s,i)=>({label:s.label,why:short(s.why,82),chips:s.chips,note:s.note,mode:s.mode,tag:i===0?'就按现在':s.kind==='addin'?'杯里配料':W.tag,tagKind:i===0?'keep':'in'})),actions:pairActions(lines),more:choices.length>count,
  lesson:(()=>{const first=extras[0];if(!first?.dish||sweet?.active(dish)||KV.vesselOf(dish)==='cup')return null;const added=first.dish.items.find(i=>!items.some(x=>x.id===i.id));const ls=added&&KP.lesson(first.dish,profile,added.id);return ls?{name:ls.name,text:ls.text,analogs:ls.analogs}:null})()};

}
function check(dish,ctx){
 const items=dish.items||[];
 if(!items.length)return [{key:'check-empty',text:'案板还空着，先挑一样。',actions:[]}];
 const list=KP.audit(dish,{...ctx.profile,table:ctx.table});
 const conflict=conflictMsg(dish);
 const out=[];if(conflict)out.push({...conflict,key:conflict.key+':check'});
 for(const a of list.slice(0,3))out.push({key:'check:'+a.key,mood:a.level==='warn'?'alert':'think',pose:a.level==='warn'?'lift':'bend',target:a.target,text:short(a.text,90),actions:a.actions.slice(0,2)});
 if(!out.length){
  const est=KV.estimate(dish);
  out.push({key:'check-ok:'+snapshot(dish).items.map(i=>i.id+i.cut+i.method).join(),mood:'cheer',pose:'cheer',target:'art',text:'这盘没毛病：切法和做法都对得上'+(est?'，大约 '+est+' 分钟能上桌':'')+'。'+((ctx.profile.chips||[]).length?'你说的要求也都照顾到了。':''),actions:[]});
 }
 return out;
}
function zhihu(dish,ctx){
 const K=window.KitchenKnowledge,items=dish.items||[];
 if(!items.length)return [{key:'zhihu-empty',text:'先放食材，我再去翻知乎上别人怎么做。',actions:[]}];
 const tips=(K?.tipsFor?.(dish)||[]).filter(t=>!(dish.tips||[]).includes(t.card.id)).slice(0,2);
 const out=tips.map(({card,patch})=>({key:'zhihu-list:'+card.id,tipId:card.id,from:'zhihu',mood:'think',pose:'release',target:'method',title:card.question,text:short(card.advice,90),author:card.source?.author||'',
  actions:[patch?{label:'照这个做：'+patch.label,patch:{op:'set',id:patch.id,field:patch.field,value:patch.value,tip:card.id}}:{label:'记进做法',patch:{op:'tip',id:card.id}},card.source?.url&&{label:'看原帖',href:card.source.url}].filter(Boolean)}));
 const labels=(ctx.profile.chips||[]).map(c=>c.label.split(' · ')[0]).slice(0,2);
 out.push({key:'zhihu-search:'+items.map(i=>i.id+i.method).join()+labels.join(),from:'zhihu',mood:'think',pose:'release',target:'self',
  text:tips.length?'想看更多人的做法，我把这道菜和你的要求拼成了一条知乎搜索。':'经验库里还没收这一组。我把这道菜和你的要求拼成了一条知乎搜索，去看看别人怎么做。',
  actions:[{label:'去知乎搜「'+items.slice(0,2).map(i=>nm(i.id)).join(' ')+(labels.length?' '+labels.join(' '):'')+'」',href:K.searchLink(dish,labels)}]});
 return out;
}
// 卡点：动作在当前案板上是否还有意义（已经加过的、已经是这个做法的就灰掉）
function actionState(patch,dish,ctx={}){
 if(patch?.op==='tasteMemory' && patch.key!==JSON.stringify(dish))return '案板已更新';
 if(!patch)return '';
 if(patch.op==='usePairing')return JSON.stringify(dish)===patch.key?'':'案板已更新';
 if(patch.op==='mealAdd')return window.KitchenMealPair?.unavailableReason(patch,dish,ctx)??'已不可用';
 if(patch.op==='mealRepair')return window.KitchenMealPair?.repairAvailable(patch,dish,ctx)?'':'请重新配餐';
 const has=id=>(dish.items||[]).find(i=>i.id===id);
 if(patch.op==='add')return has(patch.id)?'已加上':'';
 if(patch.op==='set'){const i=has(patch.id);if(!i)return '已不在案板上';return i[patch.field]===patch.value?'已经是了':''}
 if(patch.op==='remove')return has(patch.id)?'':'已拿走';
 if(patch.op==='swap')return has(patch.from)&&!has(patch.to)?'':'已换过';
 if(patch.op==='tip')return (dish.tips||[]).includes(patch.id)?'已记进做法':'';
 if(patch.op==='flavor')return dish.flavor===patch.value?'已经是了':'';
 if(patch.op==='split'||patch.op==='setAside')return patch.move.every(id=>!has(id))?'已退回':'';
 if(patch.op==='laterDrop')return Later.has(patch.id)?'':'好的';
 return '';
}
window.KitchenCoach={react,hello,pairs,check,zhihu,snapshot,diff,actionState,where};
})();
