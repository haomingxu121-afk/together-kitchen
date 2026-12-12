(() => {
'use strict';
const {ingredients, createDish, makePlan, variants, sourceMap, seasonings} = window.KitchenDesign;
const Tech=window.KitchenTechnique;
const Engine=window.KitchenLocalEngine,Copy=window.KanshanCopyPack.uiCopy;
const root = document.querySelector('#studio');
const dialog = document.querySelector('#studio-dialog');
const opening = document.querySelector('#kitchen-opening');
// v26：开场动画和主页在 kitchen-title.js；没加载到时退回原来的厨房总览
const Title = window.KitchenTitle;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let openingStarted=false;
const draftKey = 'together-kitchen.studio-draft.v1';
const bookKey = 'together-kitchen.studio-book.v1';
const flavors = {garlic:'蒜香',light:'清淡盐味',soy:'酱香',spicy:'微辣'};
const sample = {items:[{id:'eggplant',cut:'strips',method:'steam'},{id:'bokchoy',cut:'separate',method:'stir'}],flavor:'garlic',name:'',style:'anime'};
const cutIcons = {strips:'strips',slices:'slices',slabs:'slices',dice:'dice',cubes:'dice',wedges:'wedges',separate:'leaf',halves:'halves',whole:'egg',beaten:'whisk'};
const iconPaths = {
 plus:'M12 5v14M5 12h14',minus:'M5 12h14',check:'m4 12 5 5L20 6',arrow:'M4 12h15m-6-6 6 6-6 6',back:'M19 12H5m6-6-6 6 6 6',close:'m6 6 12 12M18 6 6 18',spark:'m12 3 2 6 6 2-6 2-2 6-2-6-6-2 6-2zM20 3v4m-2-2h4',book:'M4 4h7q2 0 2 2 1-2 3-2h5v15h-6q-2 0-2 2-1-2-3-2H4zM13 7v13',plate:'M2 17h20M4 15a8 8 0 0 1 16 0zm8-10V3',basket:'m3 9 2 11h14l2-11zM2 9h20M7 9l4-6m6 6-4-6',pan:'M3 11h14a7 7 0 0 1-14 0zm13 0 6-3M7 7q-2-2 0-4m4 4q-2-2 0-4',leaf:'M5 20C0 6 9 3 20 3c-1 10-3 16-13 15M5 20 16 8',rotate:'M4 9a8 8 0 1 1-1 6M4 3v6h6',save:'M5 3h14v18l-7-5-7 5z',pen:'m4 16 11-11 4 4L8 20l-5 1zm10-10 4 4',down:'m6 9 6 6 6-6',share:'M12 15V3m-5 5 5-5 5 5M5 13v7h14v-7',camera:'M3 7h4l2-3h6l2 3h4v13H3zm9 3a3 3 0 1 0 .1 0',strips:'m4 6 13 0M4 11h15M6 16h13M8 20h10',slices:'m4 16 6-11 3 2-6 11zm7 1 6-11 3 2-6 11z',dice:'M3 4h6v6H3zm12 0h6v6h-6zM8 14h7v7H8z',wedges:'m3 17 6-12 4 13zm10 1 6-9 3 10z',halves:'M4 20 7 5q5-2 6 1l-3 14zm11-2 3-13 3 1-3 13z',egg:'M5 14c0-5 4-12 7-12s7 7 7 12a7 7 0 1 1-14 0z',whisk:'m3 20 8-8m-3 2c-5-5 6-12 10-9s-2 15-8 11m0-3 7-7',steam:'M3 16h18M5 20h14M7 12q-3-3 0-6m5 6q-3-3 0-7m5 7q-3-3 0-6',link:'m10 7 3-3a5 5 0 0 1 7 7l-3 3m-3 3-3 3a5 5 0 0 1-7-7l3-3m1 6 8-8',utensil:'M5 3v6q0 5 4 5t4-5V3M9 3v18m9 0V4q4 4 2 10h-2'
};
function icon(key,size=18){return `<svg class="ui-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${iconPaths[key]||iconPaths.plate}"/></svg>`}
function esc(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const Sweet=window.KitchenSweet, Lab=window.KitchenExperience, Pastry=window.KitchenSweetStudio, SweetRecipes=window.KitchenSweetRecipes;
function button(action,label,value='',cls='quiet',attrs=''){return `<button type="button" class="${cls}" data-do="${action}" data-val="${esc(value)}" ${attrs}>${label}</button>`}
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function peopleCount(n){return Math.max(1,Math.min(6,Math.round(Number(n)||2)))}
function cleanDish(raw){
 raw=window.KitchenZhihu?.repairLegacy?.(raw)??raw;
 const d=createDish();
 if(Object.hasOwn(Tech.labels,raw?.technique)){d.technique=raw.technique;if(raw.techniqueManual)d.techniqueManual=true;}
 if(raw?.reading?.quote){const q=String(raw.reading.quote).slice(0,12000);d.reading={technique:raw.reading.technique,quote:q,...Tech.measures(q,{items:(raw.items||[]).filter(i=>ingredients[i?.id])})};}
 if(raw?.swaps)d.swaps=Object.fromEntries(Object.entries(raw.swaps).filter(([id,n])=>Engine.valid(Number(id),n)));
 if(Engine.schools.includes(raw?.school))d.school=raw.school;
 if(raw?.challenge===true)d.challenge=true;
 if(raw?.demoSimmer===true)d.demoSimmer=true;
 if(raw?.source&&raw?.baseDoses&&typeof raw.baseDoses==='object')d.baseDoses=Object.fromEntries(Object.entries(raw.baseDoses).filter(([k,n])=>Object.hasOwn(seasonings,k)&&Number.isFinite(n)&&n>=0));
 d.name=String(raw?.name||'').slice(0,32);
 if(raw?.loggedAt>0&&typeof raw.journalId==='string')d.journalId=raw.journalId.slice(0,90);
 // v29：从知乎链接摆上桌的菜，记着原文链接（只认 zhihu.com）
 if(raw?.source&&typeof raw.source.url==='string'&&/^https:\/\/([a-z0-9-]+\.)*zhihu\.com\//i.test(raw.source.url))d.source={url:raw.source.url.slice(0,300),title:String(raw.source.title||'').slice(0,80),basis:['excerpt','pasted'].includes(raw.source.basis)?raw.source.basis:'title',author:String(raw.source.author||'').slice(0,80),snapshot:String(raw.source.snapshot||'').slice(0,1200),dishName:String(raw.source.dishName||'').slice(0,32)};d.style=raw?.style==='fun'?'fun':'anime';d.flavor=Object.hasOwn(flavors,raw?.flavor)||(raw?.flavor==='braise'||raw?.flavor==='redbraise'&&d.technique==='braise')?raw.flavor:'';
 if(d.source&&raw.origin){const origin=window.KitchenOrigin?.clean(raw.origin);if(origin)d.origin=origin;}
 const incomingBake=raw?.bake;
 const converted=incomingBake&&(['crepe','pudding','basque'].includes(incomingBake.id)||['texture','tone','sweet'].some(k=>Number.isInteger(incomingBake[k])))?
   SweetRecipes?.clean({...incomingBake,base:({cake:'pound',cookies:'cookie'})[incomingBake.id]||incomingBake.id,name:d.name}):null;
 if(converted||SweetRecipes?.valid(raw?.sweet)){
  const spec=converted||SweetRecipes.clean(raw.sweet),id=typeof raw.sweetId==='string'?raw.sweetId.slice(0,100):window.KitchenDesign.localId();
  return {...SweetRecipes.dish(spec,id),...(raw?.forWhom?{forWhom:window.KitchenDiners.cleanFor(raw.forWhom)}:{}),...(d.source?{source:d.source}:{}),...(d.origin?{origin:d.origin}:{})};
 }
 const ids=new Set();
 for(const item of (Array.isArray(raw?.items)?raw.items:[])){
  if(!Object.hasOwn(ingredients,item?.id)||ids.has(item.id))continue;
  const g=ingredients[item.id];
  const amount=window.KitchenDesign.validAmount(item.id,item.amount);
  d.items.push({id:item.id,...(['牛腩','牛腱','鸡胸','鸡腿'].includes(item.part)?{part:item.part}:{}),...(amount===undefined?{}:{amount}),cut:g.cuts.find(v=>v.id===item.cut)?.id||g.cuts[0].id,method:g.methods.find(v=>v.id===item.method)?.id||g.methods[0].id,prep:g.preps?.find(v=>v.id===item.prep)?.id||'none'});
  ids.add(item.id);
 }
 if(window.KitchenDesign.isMilkCustard(raw))d.milkCustard=true;
 if(raw?.vessel==='pot'||raw?.vessel==='cup'){d.vessel=raw.vessel;if(raw.plateMethods&&typeof raw.plateMethods==='object')d.plateMethods=Object.fromEntries(Object.entries(raw.plateMethods).filter(([k,v])=>Object.hasOwn(ingredients,k)&&typeof v==='string'));if(raw.vessel==='cup')d.addins=window.KitchenVessel.cleanAddins(raw.addins).filter(a=>!d.items.some(i=>i.id===a))}
 if(Array.isArray(raw?.forWhom)&&raw.forWhom.length)d.forWhom=window.KitchenDiners.cleanFor(raw.forWhom);
 {const sc=window.KitchenSauce.cleanSauce(raw?.sauce);if(sc)d.sauce=sc}
 if(raw?.seasonings){d.seasonings={};for(const k of Object.keys(seasonings))if(Object.hasOwn(raw.seasonings,k)&&Number.isFinite(raw.seasonings[k]))d.seasonings[k]=Math.min(100,Math.max(0,raw.seasonings[k]))}
 if(Sweet.active(raw))return Sweet.clean(raw,d);
 const lab=Lab.clean(raw?.labSauce,d);if(lab)d.labSauce=lab;
 if(Array.isArray(raw?.tips))d.tips=[...new Set(raw.tips.filter(x=>typeof x==='string'&&x.length<60))].slice(0,8);
 return window.KitchenDesign.copyBoardFlavor(raw,d);
}
function savedDish(raw,legacy){
 const dish=cleanDish(raw);if(legacy&&dish.items.length&&!dish.flavor)dish.flavor='garlic';return dish;
}
const legacySchema=s=>s!==2&&s!==3;
function cleanTable(raw,legacy=false){
 return {schema:3,name:String(raw?.name||'我的一桌菜').slice(0,32),people:peopleCount(raw?.people),dishes:(Array.isArray(raw?.dishes)?raw.dishes:[]).slice(0,8).map(d=>({...savedDish(d,legacy),loggedAt:Number.isFinite(d?.loggedAt)&&d.loggedAt>0?d.loggedAt:1})).filter(d=>d.items.length)};
}
const bakeKit=window.KitchenBaking;
function boardSlot(d){return d.bake?'oven':window.KitchenVessel.vesselOf(d)}
function fromLocal(){
 const raw=read(draftKey,{}),legacy=!!raw.table&&legacySchema(raw.table.schema);
 const source=Array.isArray(raw.table?.dishes)?raw.table.dishes.slice(0,8):[];
 const pending=d=>raw.table?.schema===3&&!(Number.isFinite(d?.loggedAt)&&d.loggedAt>0);
 const served=source.map((d,i)=>({d,i})).filter(row=>!pending(row.d));
 const t=cleanTable({...raw.table,people:raw.table?.people||1,dishes:served.map(row=>row.d)},legacy);
 const pastry=Pastry.initial(raw.pastry,cleanDish);
 // Native v30 kept waiting dishes in pastry.tray. Opus stores them after the
 // served dishes. prepId links the two views, including identical copies.
 const waiting=source.map((d,i)=>({d,i})).filter(row=>pending(row.d));
 for(const {d,i} of waiting){
  const id=d.prepId||d.sweetId||('import-'+i);
  if(pastry.tray.some(row=>row.id===id))continue;
  const dish=cleanDish(d);if(!dish.items.length)continue;
  pastry.tray.push({id,dish,run:raw.tableRuns?.[i]||null,memo:raw.tableMemos?.[i]||null});
 }
 const incomingEditing=Number.isInteger(raw.editing)?raw.editing:null;
 const editRow=waiting.find(({i})=>i===incomingEditing);
 const requestedEdit=raw.editTray||(editRow&&(editRow.d.prepId||editRow.d.sweetId||('import-'+editRow.i)));
 const editTray=pastry.tray.some(row=>row.id===requestedEdit)?requestedEdit:null;
 const onsite=served.findIndex(({i})=>i===incomingEditing);
 let draft=savedDish(raw.draft,legacy);
 if(raw.table&&raw.table.schema!==3&&draft.bake&&!draft.bake.materials?.length){
  // Pre-studio ovens saved their precise temperature, time and sugar. A full
  // stored recipe can finish its old five-stage session on the upgraded board.
  const complete=bakeKit.items(draft.bake.id).every(i=>draft.items.some(x=>x.id===i.id));
  if(complete){draft.bake.stage='ready';delete draft.bake.ends;}
 }
 if(raw.draft?.bake&&draft.sweet){
  pastry.draft=draft.sweet;
  if(onsite>=0||editTray)pastry.edit=editTray||t.dishes[onsite]?.sweetId;
  const cooking=raw.draft.bake.stage==='cooking',ready=raw.draft.bake.stage==='ready';
  const occupied=t.dishes.length+pastry.tray.length;
  if(cooking&&!pastry.job&&occupied<8){
   const end=Number(raw.draft.bake.ends)||Date.now();
   pastry.job={id:draft.sweetId,spec:draft.sweet,end:Math.min(Date.now()+3000,end)};
  }
  // A ready draft stays on the board so the player can place it exactly once.
  // The oven owns cooking drafts and restores its own timer, even after refresh.
  if(cooking&&pastry.job||(!ready&&pastry.edit))draft=createDish();
 }
 const boards={};
 for(const [key,slot] of Object.entries(raw.boards||{})){
  if((key!=='oven'&&!Object.hasOwn(window.KitchenVessel.vessels,key))||!slot?.draft)continue;
  const draft=cleanDish(slot.draft);
  if(boardSlot(draft)===key||key==='dessert'&&draft.bake)boards[boardSlot(draft)]={...slot,draft};
 }
 if(raw.parkedBoard?.draft){const slot=raw.parkedBoard, draft=cleanDish(slot.draft);boards[boardSlot(draft)]||={...slot,draft};}
 return {currentArchiveId:typeof raw.currentArchiveId==='string'?raw.currentArchiveId:'',mealTime:raw.mealTime||null,progress:raw.progress||{},servedPlans:Array.isArray(raw.servedPlans)?raw.servedPlans:[],planHistory:Array.isArray(raw.planHistory)?raw.planHistory:[],pastry,editTray,trayCollapsed:raw.trayCollapsed!==false,sourceRecipes:(Array.isArray(raw.sourceRecipes)?raw.sourceRecipes:[]).slice(0,120).map(cleanDish).filter(d=>d.source&&d.items.length),fridgeBatch:Array.isArray(raw.fridgeBatch)?raw.fridgeBatch.filter(id=>typeof id==='string').slice(0,8):[],boards,table:t,draft,draftRun:raw.draftRun||null,fridgeRun:raw.fridgeRun||null,fridgeRunDone:!!raw.fridgeRunDone,tableRuns:served.map(({i})=>raw.tableRuns?.[i]||null),fridge:window.KitchenFridge.initial(raw.fridge),fridgeServings:peopleCount(raw.fridgeServings||t.people),offeredBasket:typeof raw.offeredBasket==='string'?raw.offeredBasket:'',offeredTable:typeof raw.offeredTable==='string'?raw.offeredTable:'',draftMemo:raw.draftMemo||null,tableMemos:served.map(({i})=>raw.tableMemos?.[i]||null),onHand:Array.isArray(raw.onHand)?raw.onHand.filter(n=>Object.values(ingredients).some(g=>g.name===n)):[],active:raw.active||null,editing:onsite>=0?onsite:null,
  reference:raw.reference?.items?.length?savedDish(raw.reference,legacy):null,owned:Object.fromEntries(Object.entries(raw.owned||{}).filter(([k,v])=>k.length<30&&Number.isFinite(v)&&v>=0)),bookId:typeof raw.bookId==='string'?raw.bookId:null};
}
let state=fromLocal(),view='board',gift=null,helpOpen=false,spicesOpen=false,noteIndex=0,noteOpen=false,dialogMode='',recipeIndex=null,undo=null,expiry=0,pinned=state.reference;
const working=()=>state.draft;
const nPeople=()=>state.table.people;
let demoFridge=null,fridgePlan=null,dragStart=null,editReceipt=null;
const fridgePeople=()=>demoFridge?.people||state.fridgeServings;
const draftPlan=()=>makePlan(working(),nPeople());
const dishName=d=>makePlan(d,nPeople()).name;
function storeDraft(){state.reference=pinned;try{localStorage.setItem(draftKey,JSON.stringify({...state,
 table:{...state.table,schema:3,dishes:[...state.table.dishes,...state.pastry.tray.map(row=>({...row.dish,prepId:row.id}))]},
 tableRuns:[...state.table.dishes.map((_,i)=>state.tableRuns[i]||null),...state.pastry.tray.map(r=>r.run||null)],
 tableMemos:[...state.table.dishes.map((_,i)=>state.tableMemos[i]||null),...state.pastry.tray.map(r=>r.memo||null)],
 editing:state.editTray?state.table.dishes.length+state.pastry.tray.findIndex(r=>r.id===state.editTray):state.editing
 }))}catch{notice('浏览器储存已满，这次修改仅保留在当前页。')}}
function listBook(){const b=read(bookKey,[]);return Array.isArray(b)?b.filter(x=>typeof x?.id==='string'&&x?.table):[]}
function legacyBook(){const old=read('together-kitchen.plans.v1',[]);return Array.isArray(old)?old.filter(x=>x?.menu&&typeof x.menu==='object'):[]}
function notice(msg,revert){
 undo=revert||null;clearTimeout(expiry);
 const node=document.querySelector('#studio-notice');node.innerHTML=esc(msg)+(revert?button('undo','撤销','','undo-btn'):'');node.classList.add('visible');
 expiry=setTimeout(()=>{node.classList.remove('visible');undo=null},revert?15000:3000);
}
function combinedRows(){
 return [...state.table.dishes.map((dish,i)=>({dish,id:'served-'+i,served:true})),...state.pastry.tray];
}
function roomAvailable(){return Math.max(0,8-state.table.dishes.length-state.pastry.tray.length-(state.pastry.job?1:0));}
const isDessert=dish=>window.KitchenDine.isDessert(dish);
function dessertRemaining(){
 const used=combinedRows().filter(row=>isDessert(row.dish)).length+Number(!!state.pastry.job);
 return Math.max(0,window.KitchenDine.dessertLimit-used);
}
function dessertRoom(){return Math.min(roomAvailable(),dessertRemaining());}
function mealReadyRows(plannedIds=null){
 let slots=window.KitchenDine.dessertLimit-state.table.dishes.filter(isDessert).length;
 return state.pastry.tray.filter(row=>{
  if(plannedIds&&!plannedIds.includes(row.id))return false;
  if(!isDessert(row.dish))return true;
  if(slots<=0)return false;
  slots--;return true;
 }).slice(0,Math.max(0,8-state.table.dishes.length));
}
function servingCue(dish){
 if(isDessert(dish))return 'serve';
 const vessel=vesselOf(dish);
 if(vessel==='cup')return window.KitchenVessel.cupState(dish).hot?'drink-warm':'drink-cold';
 return vessel==='pot'?'soup-simmer':'dish-sizzle';
}
let stagedSoundId=null;
function soundForStagedRow(row){
 // A batch import is a single landing. Read the committed row after any rollback.
 if(stagedSoundId)return;
 stagedSoundId=row.id;
 queueMicrotask(()=>{
  const entry=state.pastry.tray.find(r=>r.id===stagedSoundId);
  stagedSoundId=null;
  if(entry)window.KitchenSound?.play(servingCue(entry.dish));
 });
}
let trayLanding=0;
function waitForMeal(dish,options={}){
 if(isDessert(dish)&&!dessertRoom())return false;
 if(!roomAvailable()||!dish?.items?.length)return false;
 const added=Pastry.stage(cleanDish(dish),options);
 if(added){soundForStagedRow(state.pastry.tray.at(-1));trayLanding=performance.now()+600;if(state.trayCollapsed)state.trayCollapsed=false;}
 return added;
}
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.target?.closest?.('input,textarea,select,[contenteditable="true"]'))return;
 if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'&&undo){e.preventDefault();const revert=undo;undo=null;editReceipt=null;closeDialog();revert();return;}
 if(dialog.open&&dialogMode==='tray'&&['ArrowLeft','ArrowRight'].includes(e.key)){
  const i=recipeIndex+(e.key==='ArrowLeft'?-1:1);if(combinedRows()[i]){e.preventDefault();openDialog('tray',i);}
 }
});
function startMeal(confirmed=false,plannedIds=null){
 const tray=state.pastry.tray;
 if(!tray.length){go('table');return false;}
 const rows=mealReadyRows(plannedIds);
 const count=rows.length;
 if(!count){notice('这桌没有合适的空位了。备好的菜会留下，可以另开一桌。');go('table');return false;}
 if(!confirmed){openDialog('mealTimeline');return false;}
 const prev=snapshot(),returnView=view,entries=[],now=Date.now();
 state.pastry.tray=tray.filter(row=>!rows.includes(row));
 for(const row of rows){
  const index=state.table.dishes.length,dish={...cleanDish(row.dish),loggedAt:now};
  state.servedPlans.push(freezeDish(row.dish,now));
  delete state.progress[row.id];
  state.table.dishes.push(dish);state.tableMemos[index]=row.memo;state.tableRuns[index]=row.run;
  if(row.run)metrics.mark(row.run,'served');
  const entry=logServed(dish,dish.source?'zhihu':'serve',dish.source?.url||'',row.id);if(entry){dish.journalId=entry.id;entries.push(entry);}
 }
 if(rows.some(r=>r.id===state.editTray)){state.editing=state.table.dishes.length-count+rows.findIndex(r=>r.id===state.editTray);state.editTray=null;}
 if(rows.some(r=>r.id===state.pastry.edit)){const row=rows.find(r=>r.id===state.pastry.edit);state.pastry.edit=row.dish.sweetId||null;}
 saveMealRecord();Pastry.clearHistory();closeDialog();storeDraft();window.KitchenSound?.play(servingCue(rows[0].dish));servedAt=Date.now();go('table');
 withUndo('本次端上 '+count+' 道，桌上共 '+state.table.dishes.length+' 道。已记入日记',prev,returnView,entries);return true;
}
function snapshot(){return structuredClone(state)}
function logServed(dish,src='serve',url='',prepId=''){
 return window.KitchenJournal?.record(dish,{name:dish.name||dishName(dish),people:nPeople(),src,url,prepId});
}
function withUndo(msg,previous,returnView=view,journalEntries=[]){notice(msg,()=>{window.KitchenJournal?.undoEntries(journalEntries);state=previous;pinned=previous.reference||null;Pastry?.clearHistory();storeDraft();if(returnView==='gift')paint();else go(returnView);notice('已撤销')})}
function editKey(){
 const s=state;return JSON.stringify([s.draft,s.draftMemo,s.table,s.editing,s.owned,s.onHand,s.fridge,s.fridgeServings,s.bookId]);
}
function receiptMarkup(){
 if(!editReceipt||view!=='board'||editReceipt.key!==editKey())return '';
 return '<div class="edit-receipt"><span>'+esc(editReceipt.text)+'</span>'+button('undoEdit','撤销这次','','text-btn')+'</div>';
}
function receipt(msg,prev,details=''){
 withUndo(msg,prev);if(view!=='board')return;
 editReceipt={key:editKey(),previous:prev,text:details||msg};
 const slot=root.querySelector('#edit-receipt');if(slot)slot.innerHTML=receiptMarkup();
}
function currentItem(){return working().items.find(i=>i.id===state.active)||working().items.at(-1)}
let demoRoute=false;
function go(to,modeSwitch=false){
 if(to==='demo')demoRoute=true;else if(['kitchen','opening'].includes(to))demoRoute=false;
 if(view===to){paint();return}
 if(view==='opening')previewHistory.replaceState(null,'','#'+to);
 else previewHistory.pushState(null,'','#'+to);
 pathChanged(modeSwitch);
}
function sourceLink(key){
 const src=sourceMap[key];if(!src)return '';
 const known=src.review?.status==='verified'&&src.review.quote;
 return `<a class="source-link" href="${esc(src.url)}" target="_blank" rel="noopener noreferrer">${known?'参考技法':'相关阅读'} · ${esc(src.author?src.author+' · ':'')}${esc(src.title)} ↗</a>`+(known?`<details class="pet-proof"><summary>查看依据原句</summary><blockquote>${esc(src.review.quote)}</blockquote></details>`:'');
}
function selectedAttrs(on){return `aria-pressed="${!!on}"`}
function personPicker(number=nPeople()){return `<div class="people-pick"><span>做几人份</span>${button('people',icon('minus',14),-1,'round',number===1?'disabled aria-label="减少人数"':'aria-label="减少人数"')}<b>${number} 人</b>${button('people',icon('plus',14),1,'round',number===6?'disabled aria-label="增加人数"':'aria-label="增加人数"')}</div>`}
function heading(name,desc,right=''){return `<header class="page-heading"><div><h1 tabindex="-1">${name}</h1>${desc?`<p>${desc}</p>`:''}</div>${right}</header>`}
function topbar(){
 const items=state.draft.items.length,dishes=state.table.dishes.length;
 const done={board:dishes>0,table:false};
 const sub={plan:state.pastry.tray.length+' 道待做',board:items?'正在配菜':'挑选食材',table:dishes?dishes+' 道菜':'摆一桌'};
 const step=(key,n,name)=>{const here=view===key||(key==='board'&&['choose','zhcook'].includes(view))||(key==='table'&&view==='gift');return '<li>'+button('nav','<i aria-hidden="true">'+(done[key]&&!here?icon('check',13):n)+'</i><span><b>'+name+'</b><small>'+sub[key]+'</small></span>',key,'step-tab'+(done[key]?' is-done':''),here?'aria-current="step"':'')+'</li>'};
 const side=(key,name,i)=>button('nav',icon(i,17)+'<span>'+name+'</span>',key,'side-tab',view===key?'aria-current="page"':'');
 const diary=side('diary','日记','pen');
 const primary=side('diy','看山挑战','pan')+side('garden','菜园','leaf')+diary;
 const chatButton=view==='garden'?'':button('chat','<img src="assets/chef-face.webp" alt=""><span>问看山</span>','','mast-chat','aria-label="问看山，打开聊天" aria-controls="pet-chat" aria-expanded="'+!!window.KitchenPet?.isOpen()+'"');
 const menu='<details class="mast-menu"><summary aria-label="厨房菜单">'+icon('strips',17)+'<span>菜单</span></summary><div class="mast-menu-list"><div class="mast-compact-links">'+diary+'</div>'+side('book','收藏册','book')+side('knowledge','经验库','spark')+'<button type="button" data-guide="tours">'+icon('book',17)+'新手指引</button>'+(window.KitchenMusic?.button()||'')+(window.KitchenSound?.button()||'')+'<details class="mast-settings"><summary>'+icon('rotate',17)+'<span>游玩记录</span></summary>'+button('clearHistory','清空本机游玩记录','','text-btn')+'</details></div></details>';
 return `<header class="mast"><div class="mast-in">${button('nav','<span class="brand-pot">'+icon('pan',27)+'</span><b>一起厨房</b>','kitchen','brand','aria-label="一起厨房，回到主页"')}<nav class="mainline" aria-label="做一顿饭的三步"><ol>${step('board',1,'案板')}${step('plan',2,'本餐计划')}${step('table',3,'餐桌')}</ol></nav><nav class="mast-side" aria-label="厨房入口">${primary}${chatButton}</nav>${menu}</div></header>`;
}
const noteQuestions={
 steamedEggplant:'茄条先蒸，口感会怎样？',softEggplant:'想少放油，茄子可以怎么处理？',leafOrder:'菜梗和叶子要一起下锅吗？',blanch:'这把青菜适合白灼吗？',
 quickBeef:'为什么有的牛肉越炒越韧？',stirBeef:'锅小，牛肉需要分几次炒？',tomatoEgg:'番茄和鸡蛋哪个先下锅？',tomatoTexture:'蛋液直接倒进番茄里会怎样？',
 steamEgg:'想吃嫩一点的蛋，还能怎么做？',firmTofu:'豆腐切片后，煎之前要做什么？',chooseTofu:'煎豆腐该买哪一种？'
};
function diffGroceries(first,second,people){
 const a=makePlan(first,people).groceries,b=makePlan(second,people).groceries;
 const ingredients=new Set([...a,...b].map(i=>i.name)),changes=[];
 for(const n of ingredients){const l=a.find(i=>i.name===n),r=b.find(i=>i.name===n),delta=Math.round(((r?.qty||0)-(l?.qty||0))*100)/100;if(delta)changes.push(`${n} ${delta>0?'多':'少'} ${Math.abs(delta)} ${esc((l||r).unit)}`)}
 return changes.length?'换成现在这盘，需要'+changes.join('、')+'。':'两版买菜用量相同，可以按想吃的口感选。';
}
function renderSources(plan){
 const tips=plan.tips||[];if(!tips.length)return '';
 const t=tips[noteIndex%tips.length],src=sourceMap[t.source];
 return `<div class="source-card"><div class="source-bar">${button('noteToggle',icon(noteOpen?'down':'book',16)+'<span class="note-question">'+esc(noteQuestions[t.source]||src?.title||t.query||'看看这一步的经验')+'<small class="source-eyebrow">'+(src?(src.review?.status==='verified'?'参考技法 · 原句已核':'相关阅读 · 厨房模板独立生成'):'相关做法 · 知乎搜索')+'</small></span>','','source-toggle',`aria-expanded="${noteOpen}"`)}${tips.length>1?button('noteNext',icon('rotate',14)+` 换一换 <small>${noteIndex%tips.length+1}/${tips.length}</small>`,'','swap'):''}</div>${noteOpen?`<div class="source-body"><p>${esc(t.text)}</p>${src?sourceLink(t.source):queryLink(t.query)}</div>`:''}</div>`;
}
function bowl(d,compact=false){return window.dishArtMarkup(d,{compact})}
function describeCuts(d){
 if(Pastry?.valid(d.sweet))return SweetRecipes.summary(d.sweet);
 if(Sweet.active(d))return Sweet.prepTitle(d);
 const v=window.KitchenVessel.vesselOf(d);
 if(d.technique)return d.items.map(i=>Tech.foodName(i)+' · '+ingredients[i.id].cuts.find(c=>c.id===i.cut).name+' · '+ingredients[i.id].methods.find(m=>m.id===i.method).name).join('，');
 if(v!=='plate')return d.items.map(i=>ingredients[i.id].name+' '+ingredients[i.id].cuts.find(c=>c.id===i.cut).name+'·'+(v==='pot'?'下锅炖':window.KitchenVessel.cupFoods[i.id]?'进杯':'不进杯')).join('，')+(v==='cup'&&d.addins?.length?'，加'+d.addins.map(a=>window.KitchenVessel.addins[a].short).join('、'):'');
 return d.items.map(i=>ingredients[i.id].name+' '+ingredients[i.id].cuts.find(c=>c.id===i.cut).name+'·'+prepareLabel(i)+ingredients[i.id].methods.find(m=>m.id===i.method).name).join('，');
}
function provenance(d,p,count){
 if(!d.source)return '';
 const original=p.sourceMeasured?p.measureNote:p.origin?'用量由厨房按人数估算':'厨房模板，未采用原文的用量和步骤';
 return ' <small class="src-tag" data-src="'+(p.sourceMeasured?'verified':'kitchen')+'">'+esc(original)+'</small>';
}
function authorPoints(d){
 if(!d.source||!d.reading?.quote)return '';
 return '<section class="origin-recipe" data-src="verified"><h3>答主的要点</h3><blockquote>'+esc(d.reading.quote)+'</blockquote><p>'+esc(d.source.author||'作者未提供')+' · '+window.KitchenSourceUI.sourceLink(d.source,d.source.title)+'</p></section>';
}
function otherAnswers(p){
 return p.otherAnswers?.length?'<details><summary>另一篇回答的经验</summary>'+p.otherAnswers.map(c=>'<p>'+esc(c.source.author||'作者未提供')+' · '+window.KitchenSourceUI.sourceLink(c.source,c.source.title)+'</p><blockquote>'+esc(c.quote)+'</blockquote>').join('')+'</details>':'';
}
function recipeSteps(p){
 if(p.origin&&window.KitchenSourceUI)return window.KitchenSourceUI.recipe(p);
 return `<ol class="recipe-steps">${p.steps.map(s=>{const m=window.KitchenCook.minutesOf(s);return `<li><strong>${esc(s.title)}${m?`<span class="step-time">${m} 分钟</span>`:''}</strong><p>${esc(s.text)}</p>${s.why?`<p class="step-why"><b>为什么</b>${esc(s.why)}</p>`:''}${s.source?sourceLink(s.source):''}${window.KitchenSourceUI?.stepSources?.(s)||''}</li>`}).join('')}</ol>`+(window.KitchenSourceUI?.templateReferences?.(p)||'');
}
function currentView(){
 const hash=previewRoute().slice(1);
 if(hash==='reset-game')return 'board';
 if(!hash){
  const params=new URLSearchParams(location.search);
  if(params.get('try')==='one-dinner')return 'board';
  if(params.get('open')==='ask'||suggestions.some(s=>s.id===params.get('try')))return 'board';
  return openingStarted?'kitchen':'opening';
 }
 if(hash.startsWith('gift=')){
  try{if(hash.length>56000)throw Error();const bytes=Uint8Array.from(atob(hash.slice(5).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
   const raw=JSON.parse(new TextDecoder().decode(bytes));gift=cleanTable(raw,legacySchema(raw.schema));if(!gift.dishes.length)throw Error();return 'gift'}catch{gift=null;notice('这份分享菜单没有读完整，可以从案板开始。')}
 }
 // 看山挑战的分享链接：#diy=编码 或 #diy=s.短码，菜在打开的人这边重新打分。
 if(hash.startsWith('diy=')){gift=null;window.KitchenDiy?.openShare?.(hash.slice(4));return 'diy'}
 gift=null;if(hash==='opening')return 'opening';if(hash==='saved')return 'book';
 if(hash==='demo')return 'demo';
 if(hash==='sweet'&&Pastry)return 'sweet';
 if(hash==='garden'&&window.KitchenGarden)return 'garden';
 return ['kitchen','room','choose','board','plan','table','book','knowledge','diy','diary','zhcook','fridge'].includes(hash)?hash:'board';
}
const recentKey='together-kitchen.recent-ingredients.v1';
let pantryQuery='';
function recentIngredients(){const rows=read(recentKey,[]);return Array.isArray(rows)?rows:[];}
function rememberIngredient(id){try{localStorage.setItem(recentKey,JSON.stringify([id,...recentIngredients().filter(x=>x!==id)].slice(0,16)));}catch{}}
let pantryGroup='all',pantryPage=0,boardPanel='',spiceGroup='usual',adjustedSpice='',tasteFrame=0;
const ingredientGroups=window.KitchenPantry.groups;
const spiceGroups={usual:['大蒜','生抽','盐','食用油','小米椒'],sauce:['醋','蚝油','糖','料酒','豆瓣酱','香菇酱','番茄酱'],aroma:['大蒜','姜','葱','小米椒','花椒','香菜']};
const spiceLabels={usual:'常用',sauce:'调味酱汁',aroma:'香辛配料'};
const suggestions=[
 {id:'pepper-egg',label:'青椒炒蛋',detail:'先将蛋液炒出嫩褶，再和断生的青椒翻匀。',items:[['pepper','strips','stir'],['egg','beaten','pan']],technique:'stirfry'},
 {id:'scallion-tofu',label:'葱烧豆腐',detail:'豆腐煎香，用葱段和酱汁烧入味。',items:[['tofu','cubes','simmer']],technique:'braise',flavor:'soy',seasonings:{葱:8}},
 {id:'tomato-brisket',label:'番茄牛腩汤',detail:'牛腩慢炖至软，番茄煮进汤底。',items:[['tomato','wedges','simmer'],['brisket','cubes','simmer']],technique:'soup',vessel:'pot'},
 {id:'tomato-tofu-beef',label:'番茄豆腐牛肉',detail:'番茄煮出汁，豆腐吸味，牛肉最后合锅。',items:[['tomato','wedges','simmer'],['tofu','cubes','simmer'],['beef','slices','poach']],flavor:'light'},
 {id:'potato-chicken',label:'土豆鸡丁',detail:'土豆软、鸡丁嫩，一勺能吃到两样。',items:[['potato','cubes','simmer'],['chicken','cubes','simmer']],flavor:'soy'},
 {id:'shrimp-egg',label:'虾仁滑蛋',detail:'虾仁和蛋分开处理，最后轻轻合在一起。',items:[['shrimp','whole','stir'],['egg','beaten','pan']],flavor:'light'},
 {id:'eggplant-pork',label:'肉末茄子',detail:'茄条先蒸软，肉末炒香后裹上去。',items:[['eggplant','strips','steam'],['pork','mince','stir']],flavor:'garlic'},
 {id:'beans-pork',label:'豆角炒肉丝',detail:'先让豆角熟透，最后和肉丝合炒。',items:[['beans','segments','simmer'],['pork','strips','stir']],flavor:'soy'}
];
const soupTaste={level:'balanced',title:'咸淡出锅前再定',text:'汤和饮品的咸甜，以出锅前尝一口为准，先少放再补。',signals:[],changed:''};
const getAdvice=(d=working(),people=nPeople(),change=adjustedSpice)=>{if(Pastry?.valid(d.sweet)){const p=SweetRecipes.plan(d.sweet,people);return {taste:{level:'balanced',title:p.flavorName,text:p.advice[0],signals:[]}};}if(Sweet.active(d))return {taste:Sweet.taste(d,people)};if(Lab.clean(d.labSauce,d))return {taste:{level:'balanced',title:d.labSauce.bowl.name,text:'采用了调料台试配，先淋 '+Math.round(d.labSauce.fraction*100)+'%。',signals:[]},pair:window.KitchenAdvisor.assess(d,people,state.table,change).pair};const r=window.KitchenAdvisor.assess(d,people,state.table,change);if(vesselOf(d)!=='plate')return {...r,taste:{...soupTaste,changed:r.taste?.changed||''}};
 const sc=window.KitchenSauce.cleanSauce(d.sauce);if(!sc)return r;
 const S=window.KitchenSauce,p=S.perceived(sc.spoons),top=Object.entries(p).filter(([k,x])=>k!=='thick'&&S.level(x)>=2).sort((a,b)=>b[1]-a[1]);
 return {...r,taste:{level:top.some(([,x])=>S.level(x)>=4)?'strong':'balanced',title:'我的'+(S.archetype(sc.spoons)||'自调酱'),text:S.describeBowl(sc.spoons),signals:top.slice(0,3).map(([k,x])=>({label:S.dims[k],word:S.word(x,k),value:S.meterPct(x)})),changed:''}};}
const presetDish=p=>cleanDish({items:p.items.map(([id,cut,method])=>({id,cut,method})),flavor:p.flavor,
 ...(p.technique ? {name:p.label,technique:p.technique,vessel:p.vessel||'plate',seasonings:p.seasonings} : {})});
const prettyQty=v=>Math.round(v*100)/100;
function queryLink(query){return query?`<a class="source-link" href="https://www.zhihu.com/search?type=content&amp;q=${encodeURIComponent(query)}" rel="noopener noreferrer" target="_blank">搜知乎相关做法 ↗</a>`:''}
function prepareLabel(i){const p=ingredients[i.id].preps?.find(v=>v.id===i.prep);return p&&p.id!=='none'?p.name+'·':''}
function tabs(action,opts,selected){return Object.entries(opts).map(([id,n])=>button(action,esc(n),id,'filter-chip',selectedAttrs(selected===id))).join('')}
function tasting(d=working(),people=nPeople(),allowFix=false,changed=''){
 const {taste}=getAdvice(d,people,changed);
 const signals=taste.signals.map(s=>`<span class="taste-signal"><span>${esc(s.label)}</span><b>${esc(s.word)}</b><i aria-hidden="true" style="--fill:${Math.max(0,Math.min(100,Number(s.value)||0))}%"></i></span>`).join('');
 const summary=taste.changed&&changed?`<p class="dose-echo">${esc(taste.changed)}</p>`:'';
 const pk=taste.peak||0,mood=pk>=2.4?'cry':pk>=1.6?'sweat':pk>=1||taste.level==='strong'?'surprised':taste.level==='balanced'?'happy':'calm';
 return `<section class="tasting tasting-${esc(taste.level)} mood-${mood}"><div class="taste-head"><span>${window.KitchenSauceTable?.face?window.KitchenSauceTable.face(mood):icon('utensil',15)} 看山试味 · 预计</span><strong>${esc(taste.title)}</strong></div><p class="taste-explain">${esc(Tech.warning(d)||taste.text)}</p>${summary}<div class="taste-signals" aria-label="预计风味">${signals}</div>${allowFix&&taste.fix?'<div class="fix-offer">'+button('tasteFix',esc(taste.fix.label)+' '+icon('arrow',14),'','taste-fix',`title="${esc(taste.fix.reason||'')}"`)+'<small>'+esc(taste.fix.reason||'')+'</small></div>':''}</section>`;
}
const pageSmall=matchMedia('(max-width: 610px)'),pageMedium=matchMedia('(max-width: 900px)');
function shelfSize(){return pageSmall.matches?4:pageMedium.matches?6:8}
for(const mq of [pageSmall,pageMedium])mq.addEventListener('change',()=>{if(view==='board'){pantryPage=0;paint()}});
function availableOnBoard(id,d){
 if(Sweet.active(d))return Sweet.pantry[id]?.kind==='board';
 if(Sweet.pantry[id])return vesselOf(d)==='cup' && Object.hasOwn(window.KitchenVessel.cupFoods,id);
 const v=vesselOf(d);
 return v==='plate'||Object.hasOwn(v==='cup'?window.KitchenVessel.cupFoods:window.KitchenVessel.potFoods,id);
}
function pantry(){
 const d=working(),sweet=Sweet.active(d),oven=!!d.bake;
 const available=id=>availableOnBoard(id,d)||(['plate','dessert'].includes(vesselOf(d))&&Sweet.pantry[id]?.kind==='board')||(oven&&bakeKit.materials.includes(id));
 const all=oven?bakeKit.materials:Object.keys(ingredients).filter(available);
 const seen=new Set(all.map(id=>window.KitchenPantry.aisle(id)));
 const groups={all:'全部',...Object.fromEntries(Object.entries(ingredientGroups).filter(([key])=>key!=='bake'&&seen.has(key)))};
 if(oven)pantryGroup='bake';
 if(!Object.hasOwn(groups,pantryGroup))pantryGroup='all';
 const recent=recentIngredients(),rank=id=>recent.includes(id)?recent.indexOf(id):100;
 const filtered=(pantryGroup==='bake'?[...bakeKit.materials]:all.filter(id=>pantryGroup==='all'||window.KitchenPantry.aisle(id)===pantryGroup)).sort((a,b)=>rank(a)-rank(b));
 const active=currentItem()?.id,q=pantryQuery.trim(),names=id=>[ingredients[id].name,...(ingredients[id].alias||[])].join(' ');
 const cards=filtered.map(id=>{
  const food=ingredients[id],on=d.items.some(i=>i.id===id);
  const forOven=pantryGroup==='bake'||['cakeFlour','butterBake'].includes(id);
  const forSweet=Sweet.pantry[id]?.kind==='board' && (sweet||!availableOnBoard(id,d));
  return button(forOven?'bakeMaterial':forSweet?'sweetToggle':'ingredient',`<img src="${esc(window.KitchenPantry.image(id))}" alt=""><b>${esc(food.name)}</b>${window.KitchenGarden?.has?.(id)?'<em class="home-grown" title="菜园里自己种的">自家种</em>':''}<i>${icon(on?'check':'plus',12)}</i>`,id,'ingredient'+(active===id?' editing':''),`${selectedAttrs(on)} data-name="${esc(names(id))}" ${q&&!names(id).includes(q)?'hidden':''} ${oven&&d.bake.stage!=='weigh'?'disabled':''} aria-label="${esc(food.name)}"`);
 }).join('');

 const picked=d.items.map(i=>{
  const name=esc(ingredients[i.id].name);
  const edit=button('editIngredient',`<img alt="" src="${esc(window.KitchenPantry.image(i.id))}"><span>${name}</span>`,i.id,'board-picked-chip',selectedAttrs(active===i.id));
  const removeAction=oven?'bakeMaterial':sweet?'sweetToggle':'removeItem';
  const remove=button(removeAction,'<span aria-hidden="true">×</span>',i.id,'picked-remove',`aria-label="移除${name}" ${oven&&d.bake.stage!=='weigh'?'disabled':''}`);
  return '<span class="picked-pill">'+edit+remove+'</span>';
 }).join('');
 return `<section class="pantry board-shelf" data-board-shelf aria-label="食材篮"><header class="card-top"><h2>${icon('basket',20)} 食材篮</h2><label class="pantry-search"><span class="visually-hidden">找食材</span><input type="search" id="pantry-search" value="${esc(q)}" placeholder="找食材，比如豆角" autocomplete="off"></label></header>
 <div class="filter-tabs" role="group" aria-label="食材小类">${oven?button('vessel','返回普通食材','plate','filter-chip')+button('vessel','冷拌甜品','dessert','filter-chip'):tabs('pantryGroup',groups,pantryGroup)}</div><div class="ingredient-grid" data-keep-scroll="pantry">${cards}</div><p class="pantry-none" ${q&&!filtered.some(id=>names(id).includes(q))?'':'hidden'}>没有找到这种食材。</p>
 <i class="shelf-sentinel" aria-hidden="true"></i><div class="board-picked" aria-label="已选食材">${picked?`<strong>${d.items.length} 种食材</strong>${picked}`:'<span class="board-empty-selection">点食材加入案板</span>'}</div></section>`;
}
function flavorChoices(d){
 const preset=controlAmounts({...d,seasonings:{}},2),now=controlAmounts(d,2),custom=Object.keys(d.seasonings||{}).some(k=>(now[k]||0)!==(preset[k]||0));
 const auto=window.KitchenDesign.recommendedFlavor(d);
 const pot=vesselOf(d)==='pot',slow=d.items.some(i=>['brisket','belly','ribs','lambribs','duck','wings'].includes(i.id));
 const recommended=pot?(slow&&d.technique!=='soup'?'braise':'auto'):auto;
 const options={...flavors,...(pot?{auto:'清汤',braise:'红烧'}:{})};
 const ids=[...new Set([recommended,d.flavor,pot?(slow?'soy':'light'):'light',...Object.keys(options)])].filter(id=>Object.hasOwn(options,id)).slice(0,4);
 return (d.technique==='braise'?button('flavor','红烧','redbraise','option',selectedAttrs(d.flavor==='redbraise')):'')+ids.filter(id=>!(d.technique==='soup'&&id==='braise')).map(id=>button('flavor',esc(options[id])+(id===recommended?'<em>看山推荐</em>':''),!pot&&id===recommended?'auto':id,'option'+(id===recommended?' is-recommended':''),selectedAttrs(!custom&&(d.flavor||(!pot?recommended:'auto'))===id))).join('')+(custom?'<span class="custom-flavor">自调</span>':'');

}
function guideReference(pair,d){
 const source=pair.source||makePlan(d,nPeople()).tips.find(t=>t.source)?.source;
 if(!source||!sourceMap[source])return '';
 const r=sourceMap[source],label=noteQuestions[source]||r.title;
 return `<a class="source-link" href="${esc(r.url)}" title="${esc(r.title)}" target="_blank" rel="noopener noreferrer">${r.review?.status==='verified'?'参考技法':'相关阅读'} · ${esc(label)} ↗</a>`;
}
const vesselOf=d=>window.KitchenVessel.vesselOf(d);
const vesselIcons={
 plate:'<svg viewBox="0 0 32 32" aria-hidden="true"><ellipse cx="16" cy="18" rx="13" ry="7"/><ellipse cx="16" cy="17" rx="7" ry="3.4"/></svg>',
 pot:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 14h22v4a11 7 0 0 1-22 0z"/><path d="M3 14h26M11 10q1-3 0-5M16 10q1-3 0-5M21 10q1-3 0-5"/></svg>',
 cup:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 7h14l-2 20h-10z"/><path d="M10 13h12M19 3l-2 10"/></svg>',
 dessert:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 15h24a12 9 0 0 1-24 0z"/><circle cx="12" cy="11" r="3"/><circle cx="19" cy="10" r="2.6"/><path d="M16 8q1-3 3-4"/></svg>'
};
function vesselSwitch(d){
 return `<div class="vessel-switch" role="group" aria-label="用什么装">${Object.entries(window.KitchenVessel.vessels).map(([id,v])=>button('vessel',vesselIcons[id]+'<span>'+(id==='dessert'?'甜品':v.name)+'</span>',id,'vessel-btn',selectedAttrs(!d.bake&&vesselOf(d)===id))).join('')}</div>`;
}
function vesselLine(selected,d,opts,g){
 const v=vesselOf(d);
 if(v==='plate'||d.technique==='soup')return `<div class="opt-line" data-pet="method"><h3>做法</h3><div>${opts('method',g.methods)}</div></div>`;
 const out=v==='cup'&&!window.KitchenVessel.cupFoods[selected.id];
 return `<div class="opt-line" data-pet="method"><h3>${v==='pot'?'下锅':'进杯'}</h3><p class="vessel-note${out?' is-out':''}">${esc(window.KitchenVessel.itemNote(selected,d))}</p></div>`;
}
function addinBox(d){
 const on=new Set(d.addins||[]);
 return `<div class="flavor-line"><div class="card-top"><h3>杯里再加点</h3><small>最多 4 样</small></div><div class="pills addin-pills">${Object.entries(window.KitchenVessel.addins).filter(([id])=>!d.items.some(i=>i.id===id)).map(([id,a])=>button('addin',esc(a.name),id,'pill',selectedAttrs(on.has(id))+(!on.has(id)&&on.size>=4?' disabled':''))).join('')}</div></div>`;
}
function sauceCard(d){
 const lab=Lab.carrier(d)?button('labApply',d.labSauce?'重调知识卡配方 · '+esc(d.labSauce.bowl.name):'试试知识卡：分碗、改一味','','secondary'):'';
 return lab+normalSauceCard(d);
}
function normalSauceCard(d){
 const sc=window.KitchenSauce.cleanSauce(d.sauce),S=window.KitchenSauce;
 if(!sc)return ''; 
 const p=makePlan(d,nPeople());
 return `<div class="sauce-owned"><span class="sauce-launch-art">${window.KitchenSauceTable.bowlSvg(sc.spoons)}</span><div><b>${esc(p.sauce?.type||'我的酱')}</b><small>备汁 ${p.sauce?.ml||0} 毫升${sc.use<1?'，先用 '+p.sauce.useMl+' 毫升':''}</small>${sc.story?`<p>${esc(sc.story)}</p>`:''}</div><div class="sauce-owned-actions">${button('sauce','接着调','','secondary')}${button('dropSauce','不用这碗','','text-btn')}</div></div>`;
}
function forWhomBar(){
 const d=working(),people=window.KitchenDiners.list(),on=new Set((d.forWhom||[]).map(p=>p.id));
 const plan=d.items.length?draftPlan():null,conf=plan?.forWhom?.conflicts||[];
 const chips=people.map(p=>button('forWhom',`<i aria-hidden="true">${esc(p.name.slice(0,1))}</i><span>${esc(p.name)}</span>${p.rules.length?`<small>${esc(p.rules.slice(0,2).map(r=>window.KitchenDiners.rules[r].short).join(' '))}</small>`:''}`,p.id,'diner-chip',selectedAttrs(on.has(p.id)))).join('');
 return `<section class="for-whom" aria-label="这道给谁吃"><div class="for-whom-row"><h2>这道给谁吃</h2><div class="diner-chips">${chips}${button('dinerAdd',icon('plus',14)+(people.length?'':'添一位家人或朋友'),'','diner-add',people.length?'aria-label="添一位"':'')}</div>${button('inspirations',icon('spark',16)+'搭配灵感','','text-btn for-whom-idea')}</div>${plan?.forWhom?.summary?`<p class="for-whom-note">${esc(plan.forWhom.summary)}</p>`:''}${conf.map(c=>`<p class="for-whom-warn${c.type==='allergy'?' is-allergy':c.type==='check'?' is-check':''}"><span>${esc(window.KitchenDiners.conflictText(c))}</span>${[...c.items.map(id=>button('dropConflict','拿走'+esc(ingredients[id].name),'item:'+id,'text-btn')),...c.jars.map(j=>button('dropConflict','碗里去掉'+esc(window.KitchenSauce.jars[j].name),'jar:'+j,'text-btn')),...c.addins.map(a=>button('dropConflict','杯里去掉'+esc(window.KitchenVessel.addins[a].name),'addin:'+a,'text-btn'))].join('')}</p>`).join('')}</section>`;
}
// v19 的三标签看山面板在 v20 换成了会走动的看山（kitchen-pet.js），问看山、搭配、知乎经验都进了它的聊天记录。
let expandedIngredient='';
root.addEventListener('toggle',e=>{if(e.target.id==='ingredient-controls'&&!e.target.open&&e.target.isConnected){const id=expandedIngredient;expandedIngredient='';paint();root.querySelector('[data-do="prepChip"][data-val="'+CSS.escape(id)+'"]')?.focus({preventScroll:true})}},true);
function ingredientDetails(selected,d){
 const g=ingredients[selected.id],opts=(kind,items)=>items.map(o=>button(kind,(kind==='prep'?'':kind==='cut'?icon(cutIcons[o.id]||'slices'):icon(['steam','blanch','poach','simmer'].includes(o.id)?'steam':'pan'))+esc(o.name),o.id,'option',selectedAttrs((selected[kind]||(kind==='prep'?'none':''))===o.id))).join('');
 return `<details open class="opt-more" id="ingredient-controls"><summary>更多调节 · ${esc(g.name)}</summary>${boardAmount(selected,d)}<div class="opt-line" data-pet="cut"><h3>切配</h3><div>${opts('cut',g.cuts)}</div></div>${g.preps?.length?`<div class="opt-line"><h3>备料</h3><div>${opts('prep',g.preps)}</div></div>`:''}${vesselLine(selected,d,opts,g)}${selected.prep==='marinate'&&['plate','pot'].includes(vesselOf(d))?button('marinade',selected.marinade?.ingredients?.length?'调整腌料 · '+selected.marinade.ingredients.length+' 味':'调腌料',selected.id,'secondary board-marinade'):''}${button('removeItem','拿走'+esc(g.name),selected.id,'text-btn')}</details>`;
}
function editor(){
 const d=working();if(!d.items.length) return `<section class="empty-board"><img src="assets/diy-board.webp" alt=""><div><span class="board-cross">＋</span><h3>案板空着呢</h3><p>先挑一样想吃的，看山帮你找搭档。</p><div class="empty-board-go"><button type="button" class="secondary" data-empty-pick>自己挑食材</button></div></div></section>`;
 const selected=d.items.find(i=>i.id===expandedIngredient&&i.id===state.active);
 const chips=d.items.map(i=>{
  const g=ingredients[i.id],open=i===selected;
  const treatment=[g.cuts.find(x=>x.id===i.cut)?.name,g.methods.find(x=>x.id===i.method)?.name].filter(Boolean).join(' · ');
  return '<li class="prep-chip'+(open?' is-editing':'')+'"><img alt="" src="'+esc(window.KitchenPantry.image(i.id))+'"><b>'+esc(g.name)+'</b><span>'+esc(treatment)+'</span>'+button('prepChip',open?'收起':'调节',i.id,'prep-chip-more','aria-label="'+esc((open?'收起':'调节')+g.name)+'" aria-expanded="'+open+'"')+'</li>';
 }).join('');
 return '<section class="prep-strip" aria-label="备料">'+(d.items.length>1?'<h2 class="strip-title">备料</h2>':'')+'<ul class="prep-list">'+chips+'</ul>'+(selected?ingredientDetails(selected,d):'')+'</section><div id="edit-receipt" aria-live="polite">'+receiptMarkup()+'</div>';
}
function tasteFeedback(d){
 const profile=window.KitchenAdvisor.assess(d,nPeople(),state.table,adjustedSpice).taste;
 const meters=Object.entries(profile.meters).map(([key,[name,value]])=>'<li class="meter-row" data-meter="'+key+'"><span>'+name+'</span><i style="--v:'+value+'" aria-label="'+name+' '+Math.round(value*100)+'%" role="img"></i></li>').join('');
 const flavor=d.flavor||window.KitchenDesign.recommendedFlavor(d);
 const names=d.items.map(Tech.foodName).slice(0,2).join('和');
 const cause=({redbraise:'冰糖上色，老抽加深汤色，收汁后酱味会更集中。',garlic:'大蒜的用量决定蒜香的浓淡，搭配'+names+'时可以边尝边调。',spicy:'辣椒的用量会影响入口的辣感。',soy:'生抽带来咸鲜，调味汁收浓后味道会更重。',light:'轻手放盐，更容易尝出'+names+'本身的滋味。'})[flavor]||'加水会稀释调味，出锅前再尝一次。';
 return '<p class="taste-why">'+esc(cause+' '+profile.text)+'</p><ul class="taste-meter" aria-label="预计风味">'+meters+'</ul>';
}
function dishSeasoning(d){
 if(vesselOf(d)==='cup')return '<section class="taste-block">'+addinBox(d)+'</section>';
 return '<section class="taste-block dish-seasoning"><h2 class="strip-title">味道</h2><div class="taste-caps" id="flavor-choices">'+flavorChoices(d)+'</div>'+(flavorConfirm?'<p role="status">'+esc(flavorConfirm.split('\u0001')[0])+'</p>':'')+tasteFeedback(d)+button('spices','<span>'+doseText(d)+'</span><i>'+(spicesOpen?'收起':'微调')+'</i>','','dose-summary','aria-expanded="'+spicesOpen+'" aria-controls="seasoning-sliders"')+spiceBox()+'</section>';
}
function previewTaste(d){
 const flavor=d.flavor||window.KitchenDesign.recommendedFlavor(d);
 return {taste:({soy:'sauce',redbraise:'sauce',braise:'sauce',garlic:'garlic',spicy:'spicy'})[flavor]||'light',doneness:d.flavor==='redbraise'||d.technique==='braise'?'deep':['steam','cold','soup'].includes(d.technique)?'light':'medium'};
}
function boardAmount(item,d){
 if(vesselOf(d)==='cup'&&!window.KitchenVessel.cupFoods[item.id])return '';
 const food=ingredients[item.id],qty=makePlan(d,nPeople()).groceries.find(g=>g.name===Tech.foodName(item))?.qty??0;
 return '<div class="ingredient-amount"><label for="board-amount-'+item.id+'">这'+({plate:'盘',pot:'锅',cup:'杯'})[vesselOf(d)]+'用量</label>'+
  window.KitchenFridge.amountInput(item.id,qty,'board')+amountControl('board',item.id,item.amount!==undefined)+'</div>';
}
function amountControl(scope,id,edited){
 return edited?button(scope==='fridge'?'fridgeResetAmount':'boardResetAmount','恢复推荐量',id,'text-btn'):'<small>推荐</small>';
}
function controlAmounts(d,count){
 const p=makePlan(d,count);return p.seasoningAmounts||Object.fromEntries(p.groceries.filter(x=>Object.hasOwn(seasonings,x.name)).map(x=>[x.name,x.qty]));
}
function doseText(d){const p=makePlan(d,nPeople()),units=new Map(p.groceries.map(g=>[g.name,g.unit]));return Object.entries(controlAmounts(d,nPeople())).filter(([,q])=>q>0).map(([k,q])=>esc(k)+' '+prettyQty(q)+' '+esc(units.get(k)||seasonings[k]?.unit||'')).join(' · ')||'尚未加调料';}
function spiceBox(){
 const d=working(),amounts=controlAmounts(d,2),people=nPeople(),names=spiceGroups[spiceGroup].filter(n=>Object.hasOwn(seasonings,n));
 return `<div class="mixing" id="seasoning-sliders" ${spicesOpen?'':'hidden'}><div id="inline-taste" aria-live="polite">${tasting(d,people,true,adjustedSpice)}${memory.hint(d,people,state.draftMemo)}</div><div class="mix-caption"><b>这盘的调料</b><small>全桌 ${people} 人份</small></div><div class="filter-tabs">${tabs('spiceGroup',spiceLabels,spiceGroup)}</div>
 <div class="dose-list">${names.map(name=>{
  const s=seasonings[name],base=amounts[name]||0,qty=prettyQty(base*people/2),step=prettyQty(s.step*people/2),max=prettyQty(Math.max((s.max||30)*2,base)*people/2),normal=prettyQty((s.max||30)*people/2);
  return `<div class="dose-row${qty>normal?' is-over':''}" data-normal="${normal}"><label for="dose-${esc(name)}">${esc(name)}</label><input type="range" id="dose-${esc(name)}" data-dose="${esc(name)}" style="--dose-pct:${max?100*qty/max:0}%" min="0" max="${max}" step="${step}" value="${qty}" aria-valuetext="${qty} ${esc(s.unit)}"><div class="dose-values">${button('lessSpice',icon('minus',12),name,'round',`aria-label="减少${esc(name)}" ${qty<=0?'disabled':''}`)}<b data-dose-value>${qty} ${esc(s.unit)}</b><small class="over-tag">超出常用量</small>${button('moreSpice',icon('plus',12),name,'round',`aria-label="增加${esc(name)}" ${qty>=max?'disabled':''}`)}</div></div>`;
 }).join('')}</div>${button('resetSpices','恢复这个口味的用量','','text-btn')}</div>`;
}
function pairNext(){
 const d=working(),pair=getAdvice().pair;if(!pairOffset)return pair.next;
 const avoid=new Set((d.forWhom||[]).flatMap(p=>p.rules.flatMap(r=>window.KitchenDiners.rules[r]?.ids||[])));
 const all=window.KitchenAdvisor.partners(d,state.table).filter(x=>!x.dish.items.some(i=>avoid.has(i.id)&&!d.items.some(j=>j.id===i.id)));
 const tech=pair.next.filter(x=>!x.label.startsWith('加'));
 if(!all.length)return pair.next;
 const start=(pairOffset*2)%all.length;
 return [...all.slice(start,start+2),...(all.length>2&&start+2>all.length?all.slice(0,start+2-all.length):[]),...tech.slice(0,1)];
}
function assistantCard(){
 const d=working();if(!d.items.length)return '';
 const {pair,taste}=getAdvice(),partnerCount=window.KitchenAdvisor.partners(d,state.table).length;
 const next=pairNext().map((v,i)=>helpOpen&&v.dish.items.length===d.items.length?'':button('pairAdvice',esc(v.label)+icon('arrow',13),i,'pair-action',`title="${esc(v.reason)}"`)).join('');
 const options=helpOpen?variants(d).map((v,i)=>button('applyIdea',`<strong>${esc(v.title)} ${icon('arrow',15)}</strong><small>${esc(v.reason)}</small>`,i,'idea')).join(''):'';
 return `<section id="dish-guide" class="kanshan dish-guide"><div class="kanshan-line"><img src="assets/chef-face.webp" alt=""><div><small>看山帮我搭 · 整盘搭配</small><h3>${esc(pair.title)}</h3></div></div><p class="pair-text">${esc(pair.text)}</p>
 <div class="pair-actions">${next}${partnerCount>2?button('pairShuffle',icon('rotate',13)+' 换一组搭档','','text-btn'):''}${variants(d).length?button('help',helpOpen?'收起换做法':'换个做法','','text-btn',`aria-expanded="${helpOpen}"`):''}</div>${helpOpen?`<div class="ideas">${options}</div>`:''}
 <div class="guide-ref">${guideReference(pair,d)}${pair.query?queryLink(pair.query):''}</div>
 ${(taste.level!=='balanced'||adjustedSpice)?`<div class="guide-taste">${icon('utensil',14)}<b>${esc(taste.title)}</b>${button('openMix','看用量','','text-btn')}</div>`:''}${memoryHint(d)}</section>`;
}
const journalKey='together-kitchen.meal-notes.v1';
const saltyNames=['生抽','盐','蚝油','豆瓣酱','香菇酱'];
const memory=window.KitchenMemory,metrics=window.KitchenMetrics;
let feedback={};
const cookedRecipeKey='together-kitchen.cooked-recipes.v1';
let askText='',askResult=null,flavorConfirm='',pairOffset=0,summaryLine=0;
function dishSignature(d){return d.items.map(i=>i.id).sort().join('|')}
function journalEntries(){const r=read(journalKey,[]);return Array.isArray(r)?r.filter(x=>typeof x?.signature==='string'&&x?.salt).slice(0,60):[]}
function recall(d){return journalEntries().find(x=>x.signature===dishSignature(d))}
function rememberedChange(d,entry){
 if(entry?.salt!=='偏咸')return null;
 const base=controlAmounts(d,2),next=structuredClone(d);let changed=false;
 for(const name of saltyNames){
  const before=entry.salty?.[name],now=base[name]||0,step=seasonings[name]?.step;
  if(!before||!step||!now)continue;
  const target=prettyQty(Math.floor((before*.8+.000001)/step)*step);
  if(now>target){(next.seasonings??={})[name]=target;changed=true}
 }
 return changed?next:null;
}
function memoryHint(d){
 const latest=memory.hint(d,nPeople(),state.draftMemo);if(latest)return latest;
 const n=recall(d);if(!n)return '';
 return `<div class="memory-note"><b>上次的你说</b> 这组食材「${esc(n.salt)}」。${rememberedChange(d,n)?button('rememberSalt','少放上次的咸味料','','text-btn'):''}</div>`;
}
function journalBody(d){
 return '<div class="table-summary">'+esc(dishName(d))+'</div>'+memory.choiceFields(d,feedback.choice,nPeople());
}
function tasteProfile(){
 const entries=journalEntries();if(!entries.length)return memory.profile();
 return memory.profile()+`<details class="legacy-book"><summary>以前的饭后记 · ${entries.length} 次</summary>${entries.slice(0,8).map(n=>`<p><b>${esc(n.name)}</b>　${[n.enjoy,n.salt,n.again].filter(Boolean).map(esc).join(' · ')}</p>`).join('')}</details>`;
}
function recordJournal(){
 const d=state.table.dishes[recipeIndex];if(!d||!feedback.choice)return;
 try{memory.record(d,feedback.choice)}catch{dialog.querySelector('.dialog-body').insertAdjacentHTML('beforeend','<p role="alert">这次没存下来，请检查本机储存空间。</p>');return}
 window.KitchenJournal?.noteTaste(d.journalId,feedback.choice);rememberCooked(d);window.KitchenSound?.play('stamp');
 metrics.mark(state.tableRuns[recipeIndex],'tasted');closeDialog();paint();notice('记住了。下次用这组食材，新配方会按这一口调。');
}
function rememberCooked(dish){
 const entry={dish:cleanDish(dish),people:nPeople(),at:Date.now()};
 const old=read(cookedRecipeKey,[]),rows=Array.isArray(old)?old:[];
 try{localStorage.setItem(cookedRecipeKey,JSON.stringify([entry,...rows.filter(r=>JSON.stringify(r?.dish)!==JSON.stringify(entry.dish))].slice(0,60)))}catch{}
}
function matchPrevious(dish){
 const signature=dishSignature(dish),history=read(cookedRecipeKey,[]);
 const cooked=(Array.isArray(history)?history:[]).filter(r=>r?.dish).map(r=>({...r,dish:cleanDish(r.dish),label:'做过的版本'}));
 const saved=listBook().flatMap(row=>{
  const table=cleanTable(row.table,legacySchema(row.table?.schema));
  return table.dishes.map(dish=>({dish,people:table.people,label:'收藏里的版本'}));
 });
 const onTable=state.table.dishes.flatMap((dish,i)=>i===state.editing?[]:[{dish,people:nPeople(),label:'这桌上的版本'}]);
 return [...cooked,...saved,...onTable].find(r=>dishSignature(r.dish)===signature);
}
function askDish(){return view==='sweet' ? Pastry.currentDish() : working()}
function askKey(){return JSON.stringify([view,askDish(),nPeople()])}
// v20：问看山搬进看山的聊天记录里。表单和当前这一版推荐由这里出，看山负责放进聊天面板。
function petAskResponse(){
 if (askResult?.key===askKey() && askResult.thinking) return '<p class="ask-thinking" role="status">'+esc(askResult.stage||'正在读取案板食材和用餐偏好')+'… '+button('cancelAsk','不等了','','text-btn')+'</p>';
 const current=askResult?.key===askKey()?askResult.result:null;
 return current?askResultMarkup(current):'';
}
function askResultMarkup(result){
 if(result.pairingBlocked)return '<div class="ask-recommendation"><small class="pet-src">看山搭配规则</small><p class="ask-reply">'+esc(result.reply)+'</p></div>';
 const past=matchPrevious(working());
 const foods=result.foods.map(f=>'<li><strong>'+esc(f.name+' · '+f.cut+' · '+f.method)+'</strong><span>'+esc(f.texture)+'</span></li>').join('');
 const matches=window.KitchenKnowledge.references(result.dish);
 const sources=matches.filter((card,i)=>matches.findIndex(previous=>previous.source.url===card.source.url)===i).slice(0,2);
 const refs=result.agent?'':result.pairingRule?'<small class="pet-src">看山搭配规则 · 按本盘食材和做法给出的建议</small>':window.KitchenDesign.isMilkCustard(result.dish)?'<p>厨房用牛奶拌蛋，豆腐和克重按本盘估量。</p>'+sourceLink('milkEggMethod'):sources.length?sources.map(({source,question})=>'<a href="'+esc(source.url)+'" target="_blank" rel="noopener noreferrer">'+esc((source.author?source.author+' · ':'')+question)+' ↗</a>').join(''):
 queryLink(result.foods.map(f=>f.name+' '+f.method).join(' ')+' 家常做法');
 const history=past?pastRecipeMarkup(past):'';
 const recallFirst=history&&/上次|做过|之前|以前|旧配方/.test(askText);
 const ingredientsList=result.showRecipe?'<p class="ask-ingredients"><strong>这盘用量</strong> '+esc(result.plan.groceries.map(g=>g.name+' '+g.qty+' '+g.unit).join('、'))+'</p>':'';
 const adjustments=result.amountChange.map(v=>v.name+' '+v.qty+' '+v.unit).join('、');
 const swap=result.swap?button('askSwap','把'+esc(ingredients[result.swap.from].name)+'换成'+esc(ingredients[result.swap.to].name),'','secondary ask-swap'):'';
 return (recallFirst?history:'')+'<div class="ask-recommendation">'+(result.reply?'<p class="ask-reply"><img src="assets/chef-face.webp" alt="">'+esc(result.reply)+'</p>':'')+(askResult?.thinking?'<p class="ask-thinking">看山还在细想你这句话…</p>':'')+'<h3 tabindex="-1">'+esc(result.plan.name)+'</h3>'+
 (result.tags.length?'<p class="ask-intent">按你说的 '+esc(result.tags.join('、'))+'</p>':'<p class="ask-intent">先按这组食材给你一个家常做法。你也可以补充想要的口感。</p>')+
 '<div class="ask-plate">'+bowl(result.dish,true)+'</div><ul class="ask-foods">'+foods+'</ul>'+(adjustments?'<p class="ask-intent">这次调味 '+esc(adjustments)+'</p>':'')+
 result.caveats.map(s=>'<p class="ask-intent ask-caveat">'+esc(s)+'</p>').join('')+swap+
 ingredientsList+'<details '+(result.showRecipe?'open':'')+'><summary>具体怎么做</summary>'+recipeSteps(result.plan)+'</details><div class="ask-references">'+refs+'</div>'+
 '<div class="ask-actions">'+button('askApply','用这版做法','','primary')+button('askAgain',icon('rotate',14)+' 换一版','','secondary')+(result.version?'<small>第 '+(result.version+1)+' 版</small>':'')+'</div></div>'+(recallFirst?'':history);
}
function pastRecipeMarkup(past){
 const plan=makePlan(past.dish,past.people);
 const amounts=plan.groceries.map(g=>g.name+' '+g.qty+' '+g.unit).join('、');
 return '<aside class="ask-history"><small>'+esc(past.label)+'</small><h3 tabindex="-1">'+esc(plan.name)+'</h3><p>'+esc(describeCuts(past.dish))+'</p>'+
 '<details><summary>查看旧配方和用量</summary><p>'+past.people+' 人份 · '+esc(amounts)+'</p>'+recipeSteps(plan)+'</details>'+
 button('askReuse','把旧做法放回案板','','secondary')+'</aside>';
}
function focusAsk(){
 if(view==='board'||view==='sweet')window.KitchenPet.openChat(true);
}
let agentRequest=0,agentController=null;
function cancelAsk(){
 agentRequest++;agentController?.abort();agentController=null;
 window.KitchenSound?.thinking?.(false,'pet-ask');
 if(askResult?.thinking){askResult=null;window.KitchenPet?.renderAsk();}
}
function planFromEmptyBoard(text,draft,people){
 if(draft.items.length||vesselOf(draft)!=='plate'||/为什么|为何|原理|出处|知乎|烤箱|蛋糕|饼干|饮|果汁|豆浆|奶昔|汤/.test(text))return null;
 if(!/想吃|想做|帮我做|要做|推荐|搭一|配一|酸辣|分钟能好|分钟内/.test(text))return null;
 const needs=window.KitchenNeeds.profile(draft),avoid=new Set(needs.avoid||[]),veggie=needs.needs.includes('veg'),spicy=/辣/.test(text)&&!/不辣|不要辣|不吃辣|忌辣/.test(text);
 const allowed=id=>availableOnBoard(id,draft)&&!avoid.has(id)&&(!veggie||ingredients[id].category!=='meat');
 const foodText=text.replace(/香菇酱/g,' ');
 const named=Object.keys(ingredients).filter(id=>allowed(id)&&[ingredients[id].name,...(ingredients[id].alias||[])].some(n=>n&&foodText.includes(n)));
 const choices=named.length?[named.slice(0,3)]:[/酸|辣|凉|快|分钟/.test(text)?['cucumber']:['tomato','egg'],['bokchoy'],['tofu']];
 const ids=choices.find(xs=>xs.length&&xs.every(allowed));if(!ids)return null;
 const d=dishFromIds(ids,ids.every(id=>id==='cucumber')?'cold':'stir');
 if(spicy)d.flavor='spicy';if(/酸/.test(text)&&!/不酸|不要酸|不吃酸/.test(text))d.seasonings={醋:6};
 const mushroom=window.KitchenSauce?.mushroomSauceRequest(text);
 if(mushroom)(d.seasonings??={}).香菇酱=mushroom.grams;
 if(d.flavor==='spicy'&&d.seasonings?.醋&&ids.length===1&&ids[0]==='cucumber')d.name='酸辣拍黄瓜';
 const plan=makePlan(d,people),budget=needs.budget,requested=budget&&plan.minutes>budget;
 return {dish:d,plan,foods:d.items.map(i=>{const f=ingredients[i.id];return {name:f.name,cut:f.cuts.find(c=>c.id===i.cut).name,method:f.methods.find(m=>m.id===i.method).name,texture:''};}),
  amountChange:[],tags:[spicy?'微辣':'',d.seasonings?.醋?'醋香':''].filter(Boolean),caveats:requested?['厨房估算约 '+plan.minutes+' 分钟，比你说的 '+budget+' 分钟长。']:[],showRecipe:true,
  reply:'可以做'+plan.name+'。'+(plan.minutes?'厨房估算约 '+plan.minutes+' 分钟。':'')+'点「用这版做法」，就把食材和调味放上案板。'};
}
async function askFor(text,mode='ask'){
 const asked=String(text||'').trim().slice(0,180);
 if(!asked)return;
 agentController?.abort();agentController=new AbortController();
 const request=++agentRequest,key=askKey(),draft=structuredClone(askDish()),people=nPeople(),P=window.KitchenPet;
 const previous=askResult?.key===key ? askResult.result : null;
 askText=asked;window.KitchenNeeds.remember(asked);
 if(!P.isOpen())P.openChat(false);
 P.logAsk(asked);
 const field=document.querySelector('#ask-query');if(field)field.value='';
 const proposal=view==='sweet'?draft:window.KitchenAsk.followupDraft(draft,previous,asked);
 const options=[];
 if(view!=='sweet'&&mode==='ask'){const seed=planFromEmptyBoard(asked,draft,people);if(seed)options.push(seed);}
 const supported=view!=='sweet' && mode!=='zhihu' && !Sweet.active(proposal) && !proposal.bake && !proposal.baking && proposal.items.length &&
  proposal.items.every(i=>ingredients[i.id] && ingredients[i.id].category!=='dessert');
 if(supported){
  const first=window.KitchenAsk.recommendation(proposal,people,asked);
  if(first?.plan && !first.pairingBlocked){
   options.push(first);
   const alt=window.KitchenAsk.alternative(proposal,people,asked,1);
   if(alt?.plan && !alt.pairingBlocked && JSON.stringify(alt.dish)!==JSON.stringify(first.dish))options.push(alt);
  }
 }
 askResult={key,proposal,thinking:true};
 P.renderAsk();
 window.KitchenSound?.thinking?.(true,'pet-ask');
 let answer;
 try{answer=await window.KitchenAI.consult({signal:agentController.signal,text:asked,draft,people,choices:options,mode,onProgress:stage=>{if(agentRequest===request && askResult?.key===key){askResult.stage=stage;P.renderAsk()}},currentPlan:draft.items.length?makePlan(draft,people):null});}
 catch(error){if(request!==agentRequest||error?.name==='AbortError')return;throw error;}
 finally{if(request===agentRequest){agentController=null;window.KitchenSound?.thinking?.(false,'pet-ask')}}
 if(request!==agentRequest||key!==askKey())return;
 window.KitchenAI.rememberTurn(asked,answer);
 askResult={key,proposal,question:asked,result:answer.recipe?{...answer.recipe,agent:true,reply:''}:null};
 if(askText===asked)askText='';P.agentReply(answer);P.renderAsk();
}
function applyAskedDish(reuse){
 const current=askResult?.key===askKey()?askResult.result:null;
 if(!current||current.pairingBlocked)return;
 const prior=reuse?matchPrevious(working()):null;
 if(reuse&&!prior)return;
 const prev=snapshot(),d=cleanDish(prior?.dish||current.dish);
 if(prior){
  const amounts=new Map(working().items.map(i=>[i.id,i.amount]));
  for(const i of d.items)if(amounts.get(i.id)!==undefined)i.amount=amounts.get(i.id);
 }
 state.draft=d;state.draftMemo=null;adjustedSpice='';askResult=null;
 if(view==='board'||view==='sweet')updateDraft();else{storeDraft();go('board')}
 receipt(prior?'已放回旧做法，可继续改':'已用看山推荐的做法',prev);
}
function matchingIdeas(){
 return window.DishNotebook.matches(suggestions,working());
}
function inspirationDraft(p){
 const current=working(),base=presetDish(p);
 if(!current.items.length)return base;
 const items=base.items.map(item=>{
  const old=current.items.find(i=>i.id===item.id);
  return old?.amount===undefined?item:{...item,amount:old.amount};
 });
 if(p.technique) return cleanDish({...base,items,seasonings:{...current.seasonings,...base.seasonings}});
 return cleanDish({...current,items,milkCustard:false,flavor:current.flavor||base.flavor});
}
function inspirationDialog(){
 const selected=working().items, ids=new Set(selected.map(i=>i.id));
 const featured=new URLSearchParams(location.search).get('try');
 const options=matchingIdeas().sort((a,b)=>Number(b.id===featured)-Number(a.id===featured));
 const header=selected.length?'<p>案板上有 '+esc(selected.map(i=>ingredients[i.id].name).join('、'))+'。</p>':'';
 const rows=options.map(p=>{
  const dish=inspirationDraft(p),added=dish.items.filter(i=>!ids.has(i.id)).map(i=>ingredients[i.id].name);
  const info=(added.length?'搭配 '+added.join('、'):'用已有食材')+' · '+p.detail;
  return button('chooseCombo','<div class="inspo-art">'+bowl(dish,true)+'</div><span><strong>'+esc(p.label)+'</strong><small>'+esc(info)+'</small></span>'+icon('arrow',17),p.id,'inspo-choice');
 });
 return header+(rows.length?'<div class="inspo-list">'+rows.join('')+'</div>':'<p>这组食材暂时没有收录搭配。看山可以保留你选的每一样，另外搭一版。</p>')+
  (selected.length?button('askFromIdeas','让看山用这些食材搭一版','','primary'):'');
}
function pastrySources(plan) {
 const src=plan.source;
 return src?'<a class="source-link" target="_blank" rel="noopener noreferrer" href="'+esc(src.url)+'">'+esc(src.author+' · '+src.title)+' ↗</a>'+Pastry.communityReferences(src):'';
}
function dishStory(d,count){
 if(Pastry?.valid(d.sweet)){const p=makePlan(d,count);return '<article class="dish-story"><figure>'+bowl(d)+'</figure><h3>'+esc(p.name)+'</h3><p>'+esc(p.flavorName)+'</p><p>'+esc(p.advice[0])+'</p>'+recipeSteps(p)+pastrySources(p)+'</article>';}
 if(Sweet.active(d)){const p=makePlan(d,count);return '<article class="dish-story"><figure>'+bowl(d)+'</figure><h3>'+esc(p.name)+'</h3><p>'+esc(Sweet.prepTitle(d))+'</p><h4>成品口感</h4><p>'+esc(Sweet.taste(d,count).text)+'</p>'+recipeSteps(p)+Sweet.sourceLink(Sweet.contextSource(d))+'</article>';}
 const plan=makePlan(d,count),summary=window.DishNotebook.describe(d,plan);
 const card=window.KitchenKnowledge.references(d)[0];
 return '<article class="dish-story">'+(plan.sauce?.story?'<p class="story-mine">'+esc(plan.sauce.story)+'</p>':'')+'<figure>'+bowl(d)+'</figure><small>'+count+' 人份 · '+esc(plan.flavorName)+'</small><h3>'+esc(plan.name)+'</h3><p>'+esc(describeCuts(d))+'</p>'+
 (plan.sauce?'<h4>我的'+esc(plan.sauce.type)+'</h4><p>备汁 '+plan.sauce.ml+' 毫升'+(plan.sauce.useMl<plan.sauce.ml?'，先用 '+plan.sauce.useMl+' 毫升':'')+'。'+esc(window.KitchenSauce.recipeText(window.KitchenSauce.cleanSauce(d.sauce).spoons,count/window.KitchenSauce.cleanSauce(d.sauce).people))+'。</p>':'')+
 '<h4>搭在一起的口感</h4><p>'+esc(summary.contrast)+summary.textures.map(esc).join('；')+'。</p>'+
 '<h4>这盘的营养</h4><p>'+esc(summary.nutrition)+'</p>'+
 '<h4>如果经常这样吃</h4><p>'+esc(summary.habit)+'</p>'+
 '<h4>下锅记一件事</h4><p>'+esc(summary.cooking.text)+'</p>'+
 (card?'<a class="source-link" href="'+esc(card.source.url)+'" target="_blank" rel="noopener noreferrer">'+esc(card.question)+' · 来源原文 ↗</a>':'')+
 '<footer><a href="https://www.who.int/news-room/fact-sheets/detail/healthy-diet" target="_blank" rel="noopener noreferrer">膳食搭配参考 · WHO ↗</a>'+
 (summary.iron?' · <a href="https://ods.od.nih.gov/factsheets/Iron-Consumer/" target="_blank" rel="noopener noreferrer">铁与维生素 C · NIH ↗</a>':'')+'</footer></article>';
}
function changeDose(name,baseAmount,fromSlider=false){
 const s=seasonings[name];if(!s||!Number.isFinite(baseAmount))return;
 const d=working(),old=controlAmounts(d,2)[name]||0;
 const limit=Math.max(old,(s.max||30)*2),newQty=prettyQty(Math.max(0,Math.min(limit,baseAmount)));
 if(newQty===old)return;
 const prev=fromSlider?(dragStart??=snapshot()):snapshot();
 (d.seasonings??={})[name]=newQty;adjustedSpice=name;
 if(!fromSlider){if(newQty>old)window.KitchenMaterialSounds?.add(name);else window.KitchenSound?.play('unpick');updateDraft();showChangedArt();receipt(name+'改为 '+prettyQty(newQty*nPeople()/2)+' '+s.unit,prev);return}
 storeDraft();
 const range=root.querySelector(`[data-dose="${CSS.escape(name)}"]`);if(!range)return;
 const row=range.closest('.dose-row'),qty=prettyQty(newQty*nPeople()/2);
 range.style.setProperty('--dose-pct',(100*qty/Number(range.max))+'%');row.querySelector('[data-dose-value]').textContent=qty+' '+s.unit;range.setAttribute('aria-valuetext',qty+' '+s.unit);
 row.querySelector('[data-do=lessSpice]').disabled=newQty===0;row.querySelector('[data-do=moreSpice]').disabled=newQty>=limit;
 if(!tasteFrame)tasteFrame=requestAnimationFrame(paintTasteEdits);
}
function paintTasteEdits(){
 const summary=document.querySelector(".dose-summary span");if(summary)summary.textContent=doseText(working());
  tasteFrame=0;if(view!=='board'||!working().items.length)return;
  const replace=(selector,markup)=>{const target=root.querySelector(selector);if(target)target.innerHTML=markup};
  replace('#edit-receipt',receiptMarkup());
  const why=root.querySelector('.taste-why');if(why){why.nextElementSibling?.remove();why.outerHTML=tasteFeedback(working())}
  replace('#flavor-choices',flavorChoices(working()));replace('#inline-taste',tasting(working(),nPeople(),true,adjustedSpice)+memory.hint(working(),nPeople(),state.draftMemo));replace('[data-art]',bowl(working()));replace('.preview-caption h3',esc(draftPlan().name));replace('.prep-art-button',bowl(working(),true));
  const guide=root.querySelector('#dish-guide');if(guide)guide.outerHTML=assistantCard();
}
function applyPair(index){
 const s=pairNext()[Number(index)];if(!s)return;pairOffset=0;
 const prev=snapshot(),d=cleanDish(s.dish),added=d.items.find(i=>!working().items.some(x=>x.id===i.id));
 if(added){seasonNewDraft(memory.release(d,state.draftMemo));state.active=added.id}else state.draft=d;adjustedSpice='';updateDraft();withUndo(s.label,prev);
}
function sourceTag(type){return '<span class="src-tag" data-src="'+type+'">'+({verified:'已核原句',example:'示例',kitchen:'厨房自拟'})[type]+'</span>'}
function schoolPanel(d){
 if(d.items?.length!==2||!['tomato','egg'].every(id=>d.items.some(i=>i.id===id)))return '';
 const copy=Copy.schoolSwitch;
 return '<details class="school-switch"><summary>'+copy.entryButton+'</summary><h3>'+copy.panelTitle+'</h3><p>这两版分别取自同一篇回答中的炒蛋和收汁技法。用量和用时由厨房换算。</p>'+Engine.schools.map(k=>{const ref=Engine.info(k),sep=k==='tomatoEgg';return '<article>'+sourceTag('verified')+'<blockquote>'+esc(ref.quote)+'</blockquote><a href="'+esc(ref.url)+'" target="_blank" rel="noopener noreferrer">'+esc(ref.author)+' · '+esc(ref.title)+'</a><p>'+copy.dimensions.order+' · '+(sep?'蛋块先盛出，再与番茄合锅':'先煨番茄，再炒蛋合锅')+'</p><p>'+sourceTag('kitchen')+' '+copy.dimensions.seasoning+' · '+(sep?'盐随蛋块调入':'番茄收汁时加糖，再尝咸淡')+'；'+copy.dimensions.texture+' · '+(sep?'分明的软蛋块':'浓稠的番茄汁裹住蛋块')+' · '+copy.dimensions.duration+' '+makePlan({...d,school:k},nPeople()).minutes+' 分钟（厨房估时）'+'</p>'+button('setSchool',copy.applyButton,k,'secondary',d.school===k?'disabled':'')+'</article>'}).join('')+'</details>';
}
function demoPage(){
 return `<div class="demo-itinerary">
  <header class="route-heading"><h1 tabindex="-1">${esc(Copy.demo.routeTitle)}</h1><p>从两菜一汤开始，也可以挑感兴趣的一站。全程可离线体验。</p></header>
  <ol class="demo-route" aria-label="三个体验站点">
   <li class="route-stop route-kitchen">
    <div class="route-art" aria-hidden="true"><img class="route-scene" src="assets/scenes/hearth-interior.webp" alt=""><img class="route-plate" src="assets/food/plates/tomato-egg.webp" alt=""></div>
    <div class="route-copy"><small class="route-caption">第一站 · 本餐计划</small><h2>一起做两菜一汤</h2><p>先炖番茄牛腩汤，等汤时炒蛋、白灼上海青。试试三道菜并行跟做。</p>
    <div class="route-actions">${button('demoMenu','跟做示例菜单','','primary')}${button('demoSchool','对比两种炒蛋做法','','text-btn')}</div></div>
   </li>
   <li class="route-stop route-harvest">
    <div class="route-art" aria-hidden="true"><img class="route-scene" src="assets/scenes/garden-yard.webp" alt=""></div>
    <div class="route-copy"><small class="route-caption">第二站 · 看山的菜园</small><h2>去院子里收菜</h2><p>看看哪块菜畦熟了。收成可以带回案板，小铺里还能给看山挑件配饰。</p>
    <div class="route-actions">${button('nav','走进菜园','garden','secondary')}</div></div>
   </li>
   <li class="route-stop route-guess">
    <div class="route-art" aria-hidden="true"><img class="route-pal" src="assets/challenge/reactions/taste.webp" alt=""><img class="route-beans" src="assets/diy-beans.webp" alt=""></div>
    <div class="route-copy"><small class="route-caption">第三站 · 好友盲猜</small><h2>猜猜豆角里加了什么</h2><p>试一局蒜香烧豆角。挑出你觉得用过的调料，交给看山核对，只猜种类。</p>
    <div class="route-actions">${button('demoBlind','挑战蒜香烧豆角','','secondary')}</div></div>
   </li>
  </ol></div>`;
}
function demoMenu(){
 const prev=snapshot(),dishes=[{...dishFromIds(['bokchoy'],'blanch'),name:'白灼上海青'}, {...dishFromIds(['tomato','egg'],'stir'),school:'tomatoEgg',name:'番茄炒蛋'}, {...dishFromIds(['tomato','brisket'],'simmer','pot'),demoSimmer:true,name:'番茄牛腩汤'}].filter(d=>!combinedRows().some(r=>dishName(r.dish)===d.name));
 if(dishes.length>roomAvailable()){notice('需要 '+dishes.length+' 个空位才能加入这份菜单。');return}
 for(const d of dishes){
 if(d.school){const r=Engine.info(d.school);d.source={url:r.url,title:r.title,author:r.author,basis:'excerpt',dishName:d.name,snapshot:window.KitchenSourceUI.snapshot(d)};d.baseDoses=controlAmounts(d,2);}
 waitForMeal(cleanDish(d));}storeDraft();launchMeal();if(dishes.length)withUndo('已加入示例菜单。',prev,'demo');
}
function swapPanel(name,where){
 const id=Engine.find(name);if(id<0)return '';const c=Copy.substitute,s=window.KanshanCopyPack.substitutions[id];
 return '<details class="swap-panel"><summary>'+c.entryButton+' · '+esc(name)+'</summary><b>'+c.panelTitle+'</b>'+sourceTag('kitchen')+'<p>'+esc(s.use)+ ' · '+esc(s.ratio)+'</p>'+ (where==='plan'?'<p>应用到这次待做菜单中用到它的菜。</p>':'')+'<p>'+c.tasteNoteLabel+'：'+esc(s.tasteNote)+'</p>'+Engine.options[id].map((o,i)=>button('swapApply',c.confirmButton+' · '+o[0],[where,id,i].join('|'),'secondary')).join('')+'</details>';
}
function swapTag(d){return Object.keys(d.swaps||{}).length?'<span class="swap-tag">'+Copy.substitute.swappedTag+'</span>':''}
function boardExtras(d){
 if(!d.items.length)return '';return schoolPanel(d)+swapTag(d)+makePlan(d,nPeople()).groceries.map(g=>swapPanel(g.name,'board')).join('');
}
function tablePair(){
 const t=state.table;if(!t.dishes.length||!roomAvailable())return null;
 const ids=new Set(t.dishes.flatMap(d=>d.items.map(i=>i.id)));
 const family=d=>vesselOf(d)==='plate'?(d.items.every(i=>ingredients[i.id]?.category==='vegetable')?'青菜':d.items.some(i=>ingredients[i.id]?.category==='meat')?'荤菜':'蛋豆'):vesselOf(d);
 const kinds=new Set(t.dishes.map(family));
 const choices=[{dish:dishFromIds(['bokchoy'],'blanch'),why:'加道白灼上海青，配这桌菜吃。'}, {dish:dishFromIds(['tomato','tofu'],'simmer','pot'),why:'搭一碗番茄豆腐汤，添些汤水。'},...suggestions.map(o=>({dish:presetDish(o),why:'下一道可以做'+o.label+'。'})),{dish:dishFromIds(['pear'],'stir','cup'),why:'饭后来杯梨饮。'}];
 const pick=choices.find(o=>!kinds.has(family(o.dish))&&o.dish.items.every(i=>!ids.has(i.id)));
 return pick?{dish:cleanDish(pick.dish),why:pick.why}:null;
}
function boardSample(v){
 if(v==='pot')return {vessel:v,items:[{id:'tomato',cut:'wedges',method:'simmer'},{id:'tofu',cut:'cubes',method:'simmer'}]};
 if(v==='cup')return {vessel:v,items:[{id:'pumpkin',cut:'cubes',method:'steam'},{id:'carrot',cut:'cubes',method:'steam'}]};
 return sample;
}
function preview(serveButton){
 const d=working(),empty=!d.items.length,v=vesselOf(d),example=empty?cleanDish(boardSample(v)):d,p=makePlan(example,nPeople());
 const name=empty&&v==='plate'?'蒜香茄条配上海青':p.name;
 const partHints=empty?'':d.items.map(i=>window.KitchenTechnique.partHint(i,d.technique)).filter(Boolean).join('，');
 const graphic=bowl(example);
 const stylePills=empty?'':`<div class="style-pills" aria-label="成品图显示方式">${button('style','成品图','anime','',selectedAttrs(d.style!=='fun'))}${button('style','看山试吃','fun','',selectedAttrs(d.style==='fun')+' title="看山尝一口，用表情告诉你咸淡"')}</div>`;
 const noun=v==='pot'?(window.KitchenStew?.(d)?'这锅炖菜':'这锅汤'):v==='cup'?'这杯饮品':'这盘菜';
 return `<section class="preview-card vessel-${v}" data-taste="${previewTaste(example).taste}" data-doneness="${previewTaste(example).doneness}"><header class="preview-heading"><h2>${icon('plate',22)} ${empty?(v==='cup'?'饮品搭配':v==='pot'?'汤品搭配':'今日灵感菜'):noun+'的样子'}</h2>${v==='plate'?stylePills:''}</header><div class="art-window ${empty?'inspiration':'plated'}" data-art>${graphic}</div>
 <div class="preview-caption"><div><h3>${esc(name)}</h3><p>${empty?(v==='cup'?'南瓜和胡萝卜一起打成温饮。':v==='pot'?'番茄与豆腐同煮，等番茄软透再出锅。':'长条蒸软，菜梗和嫩叶分开炒。'):esc(v==='plate'&&!d.technique?d.items.map(i=>ingredients[i.id].name+' · '+ingredients[i.id].methods.find(m=>m.id===i.method).name).join(' ／ '):describeCuts(d))}</p>${partHints?'<p>'+esc(partHints)+'</p>':''}${!empty&&p.sauce?`<p class="preview-time preview-sauce">配我的${esc(p.sauce.type)} · 备汁 ${p.sauce.ml} 毫升</p>`:''}${!empty&&p.minutes?`<p class="preview-time">${icon('rotate',13)} 大约 ${p.minutes} 分钟${p.water?' · 加水 '+p.water+' 毫升'+(d.technique==='braise'?'，收到约四成':''):''}${p.hot===true?' · 加热程序':p.hot===false?' · 冷打':''}</p>`:''}</div>${empty?'':button('renameDish',icon('pen',17),'','round','aria-label="给这道菜起名"')}</div>
 ${!empty&&v==='plate'?`<div class="preview-sauce-slot">${sauceCard(d)}</div>`:''}
 ${empty?`<div class="preview-actions">${button('sample','拿这道试试 '+icon('arrow'),'', 'primary')}</div>`:`${p.warning?'<p class="source-caveat" role="status">看山试味 · '+esc(p.warning)+'</p>':''}<div class="preview-actions board-serving-actions">${serveButton}${button('recipe','看做法与用量','','secondary')}</div>`}
 ${!empty?`<div class="compare-line">${pinned?button('compare',icon('book',15)+' 和刚才那版比一比','','text-btn'):button('pin',icon('save',14)+' 留作对照','','text-btn')}<small title="${esc(paintingHint(d))}">AI 插画素材 · 随配方合成</small></div>`:''}</section>`;
}
function fridgePage(){
 return heading('把冰箱里这几样凑成一盘','',personPicker(fridgePeople()))+
  window.KitchenFridge.render(demoFridge?.basket||state.fridge,fridgePeople())+
  '<div class="direct-board">'+button('nav',state.draft.items.length?'继续案板上的菜 '+icon('arrow',15):'直接去案板设计一道菜 '+icon('arrow',15),'board','text-btn')+'</div>';
}
function boardAskShortcut(){
 const picked=working().items;
 return '<section class="board-guides" aria-label="菜品设计助手">'+
 button('inspirations',icon('spark')+'<span><b>搭配灵感</b><small>'+(picked.length?'找能加进'+(window.KitchenCoach?.where?.(working())?.here||'这盘')+'的食材':'看看食材可以怎么搭')+'</small></span>','','idea-launch')+
 button('focusAsk',icon('utensil')+'<span><b>问看山怎么做</b><small>'+(picked.length?'查做法、问出处':'也能先问菜谱或食材')+'</small></span>','','ask-launch')+'</section>';
}
// 厨房总览：开场动画停在看山把菜放上桌的那一刻，这一页从同一个画面接着往下走。
// 登记了 scenes.hub（提示词 S1）就换成整间厨房的图，热点按 KitchenAssets.hubSpots 摆。
function paintingHint(d){const k=window.KitchenAssets.dishKeys(Sweet.active(d)?'dessert':vesselOf(d),d.items);return k.length?'成品画登记键：'+k[0]+'　宽松写法：'+k[1]:''}
function hubPage(){
 const A=window.KitchenAssets,art=A.scene('hub'),d=working(),dishes=state.table.dishes.length;
 let name='';try{name=d.items.length?dishName(d):''}catch{}
 const spot=(key,n,name,hint,minor)=>{const p=A.hubSpots[key]||{x:50,y:50};return button('nav',(n?'<i aria-hidden="true">'+n+'</i>':icon(key==='book'?'book':'spark',16))+'<span><b>'+name+'</b><small>'+hint+'</small></span>',key,'hub-spot'+(minor?' is-minor':''),art?'style="left:'+p.x+'%;top:'+p.y+'%"':'')};
 const steps=spot('board',1,'上案板',d.items.length?'接着做'+(name?'「'+esc(name)+'」':''):'切、做、调味')+spot('table',2,'看餐桌',dishes?dishes+' 道菜在桌上':'把菜摆上桌');
 const shelf=spot('knowledge',0,'经验库','翻翻做菜经验',true)+spot('book',0,'收藏册','收着的菜单',true);
 const say=d.items.length&&name?'「'+esc(name)+'」还在案板上，接着做？':dishes?'桌上已经有 '+dishes+' 道了，再添一道？':'今晚吃什么？上案板挑几样，我帮你配。';
 const stage=art?`<img class="hub-scene" src="${esc(art)}" alt="看山的厨房：冰箱、案板、灶台和餐桌">`:
  `<img class="hub-scene" src="assets/scenes/dining-room.webp" alt="看山的厨房，木圆桌上放着一盘菜"><img class="hub-actor" src="assets/serving-cheer.webp" alt=""><div class="hub-table-front" aria-hidden="true"></div><img class="hub-dish" src="assets/serving-dish.webp" alt="">`;
 return `<section class="hub ${art?'is-painted':'is-fallback'}" aria-labelledby="hub-title"><h1 id="hub-title" class="visually-hidden" tabindex="-1">一起厨房</h1>
 <div class="hub-stage"><div class="hub-pic"><div class="hub-illustration">${stage}</div><p class="hub-say"><img src="${esc(A.mood('calm')||'assets/chef-face.webp')}" alt="">${say}</p>${art?steps+shelf:''}</div>${art?'':`<nav class="hub-steps" aria-label="做一顿饭的两步">${steps}</nav>`}</div>
 ${art?'':`<nav class="hub-shelf" aria-label="随时翻翻">${shelf}</nav>`}</section>`;
}
function boardModes(){
 const mode=(route,key,label)=>button('switchBoardMode',icon(key,19)+label,route,'mode-switch-btn',view===route?'aria-current="page"':'');
 return '<nav class="mode-switch" aria-label="做菜方式">'+mode('board','pan','自己设计')+mode('zhcook','book','从知乎导入')+'</nav>';
}
let choiceClock=0;
function refreshChoiceScene(){
 clearTimeout(choiceClock);
 const scene=document.querySelector('.mode-choice');
 if(!scene)return;
 const time=Title.timeOfDay(),mode=Title.modeNow();
 if(scene.dataset.time!==time||scene.dataset.mode!==mode){
  scene.dataset.time=time;scene.dataset.mode=mode;
  scene.querySelector('.choice-landscape').src=Title.backdropFor(time,mode);
 }
 const nextHour=new Date();nextHour.setMinutes(60,0,0);
 choiceClock=setTimeout(refreshChoiceScene,Math.max(100,nextHour.getTime()-Date.now()+30));
}
addEventListener('resize',refreshChoiceScene);
const pocketLayout=matchMedia('(max-width:760px), (orientation:landscape) and (max-height:500px) and (max-width:1000px)');
window.KitchenScrollRoot=()=>pocketLayout.matches?(root.querySelector('#main-content')||document.scrollingElement):document.scrollingElement;
pocketLayout.addEventListener('change',syncBoardLayout);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshChoiceScene();});
function chooseMode(){
 const time=Title.timeOfDay(),mode=Title.modeNow();
 const art='<span class="choice-art food-art" aria-hidden="true"><img class="pot-back" src="assets/vessels/pot-back.webp" alt=""><img class="veg" src="assets/diy-bokchoy.webp" alt=""><img class="fruit" src="assets/diy-tomato.webp" alt=""><img class="pot-front" src="assets/vessels/pot-front.webp" alt=""></span>';
 const recipe='<span class="choice-art recipe-art" aria-hidden="true"><i class="recipe-book">'+icon('book',54)+'</i><i class="recipe-link">'+icon('link',23)+'</i></span>';
 const tile=(route,picture,label,desc)=>button('nav',picture+'<strong>'+label+'</strong><span class="choice-desc">'+desc+'</span><i class="choice-arrow">'+icon('arrow',22)+'</i>',route,'mode-card');
 return '<section class="mode-choice" data-time="'+time+'" data-mode="'+mode+'"><img class="choice-landscape" alt="" src="'+Title.backdropFor(time,mode)+'"><div class="choice-body"><header class="choice-title"><img src="assets/serving-cheer.webp" alt="看山"><div><h1 tabindex="-1">这道菜，想怎么做？</h1><p>挑几样食材，或带一篇菜谱来，我陪你做。</p></div></header><div class="mode-options">'+
 tile('board',art,'自己设计','挑食材、切配、调味，做一道自己的菜。')+
 tile('zhcook',recipe,'从知乎导入','带上知乎菜谱链接，先看做法，再放进备菜台。')+'</div></div></section>';
}
function board(){
 const d=working(),v=vesselOf(d),sweet=Sweet.active(d),has=d.items.length>0;
 const row=state.editTray?state.pastry.tray.find(r=>r.id===state.editTray):null,existing=row?.dish||state.table.dishes[state.editing],editing=!!existing;
 const noun={plate:'盘菜',pot:window.KitchenStew?.(d)?'锅炖菜':'锅汤',cup:'杯饮品',dessert:'份甜品'}[v];
 const banner=existing?`<div class="edit-banner" role="status">正在改${row?'备菜台':'餐桌'}里的「${esc(dishName(existing))}」${button('discardEdit','放弃修改','','text-btn')}</div>`:'';
 const work=d.bake?bakeKit.panel(d,nPeople()):sweet?Sweet.panel(d,nPeople(),editing,'prep',currentItem()?.id):(has&&v==='plate'?'<div class="opt-line dish-technique" data-pet="technique"><h3>做法</h3><div>'+['braise','stirfry','steam','cold'].map(t=>button('technique',Tech.labels[t],t,'option','aria-pressed="'+(d.technique===t)+'"')).join('')+'</div></div>':'')+editor()+(has?dishSeasoning(d):'');
 const dip=has&&v==='plate'?button('dip',icon('plate',16)+(d.dip?.ingredients?.length?'调整蘸料 · '+d.dip.ingredients.length+' 味':'配上蘸料'),'','secondary'):'';
 const season=window.KitchenSeasons?.term(),full=!roomAvailable()&&!editing;
 const serveButton=has?button(full?'startMeal':'plate',editing?'更新这道':full?(state.pastry.tray.length?'备菜台已满，安排这桌菜':'餐桌已满，去餐桌'):'加入备菜台','','primary board-serve',d.bake&&d.bake.stage!=='ready'?'disabled':''):'';
 const previewArt=sweet?Sweet.panel(d,nPeople(),editing,'preview')+serveButton:preview(serveButton);
 const side=has?previewArt+forWhomBar():
   '<div class="board-season">'+(season?'<b>看山</b><small class="board-calendar">'+esc(season.label)+'</small><p>'+esc(season.line)+'</p>':'')+'</div><div class="board-hot" data-kitchen-hot hidden></div>'+previewArt;
 return `<div class="compact-board board-v31"><header class="page-heading board-heading"><h1 tabindex="-1">${d.bake?'烤一炉甜点':'设计这'+noun}</h1>${vesselSwitch(d)}${personPicker()}</header>${banner}${!has&&state.pastry.tray.length?window.KitchenNext.to('ready'):''}<div class="board-cols"><div class="board-main">${pantry()}<div class="board-links">${v==='dessert'?button('nav',icon('plate',16)+'回甜品台，选蛋糕、布丁、蛋挞','sweet','secondary sweet-back'):''}${dip}</div><div id="board-work-area" class="board-work-area" role="region" aria-label="制作案板">${work}</div></div><aside class="board-side" aria-label="成品">${side}</aside></div></div>`;
}
function applyFridgePlan(mode){
 if(!fridgePlan)return;
 const {plan,basket,people,run}=fridgePlan,prev=snapshot();
 const menu=plan.dishes.map(d=>cleanDish(d));if(!menu.length)return;
 const replaceable=mode==='swap'?new Set(state.fridgeBatch||[]):new Set();
 const replaceCount=state.pastry.tray.filter(r=>replaceable.has(r.id)).length;
 if(mode==='new'&&menu.length+state.pastry.tray.length+(state.pastry.job?1:0)>8){notice('这一餐还有待开饭的菜，请先开饭或取走一道。');return;}
 if(mode==='new'&&state.table.dishes.length&&!saveCurrent())return;
 if(mode==='new'){archiveMeal();state.table=cleanTable({name:'我的一桌菜',people});state.tableMemos=[];state.tableRuns=[];state.bookId=null;state.editing=null;}
 if(menu.length>roomAvailable()+replaceCount){state=prev;notice('这份菜单需要 '+menu.length+' 个备餐位置，请先腾出空位。');return;}
 if(!combinedRows().length)state.table.people=people;
 state.pastry.tray=state.pastry.tray.filter(r=>!replaceable.has(r.id));state.fridgeBatch=[];
 for(const dish of menu){waitForMeal(dish,{run});state.fridgeBatch.push(state.pastry.tray.at(-1).id);}
 state.fridgeRun=run;state.fridgeRunDone=true;state.onHand=[...new Set([...state.onHand,...plan.ownedNames])];
 state.fridge=window.KitchenFridge.initial(basket);state.fridgeServings=people;state.offeredBasket=[...basket.ids].sort().join('|');
 state.offeredTable=JSON.stringify(combinedRows().map(r=>r.dish));fridgePlan=null;clearFridgeDemo();Pastry.clearHistory();closeDialog();storeDraft();go('board');
 withUndo('菜单里的 '+menu.length+' 道菜已放进备菜台',prev,'board');
}
function clearFridgeDemo(){
 demoFridge=null;const url=new URL(location.href);
 if(url.searchParams.get('try')==='one-dinner'){url.searchParams.delete('try');previewHistory.replaceState(history.state,'',url)}
}
function fridgeAction(action,value){
 const basket=demoFridge?.basket||state.fridge,people=fridgePeople();
 if(action==='fridgeAsk'&&basket.ids.length){
  const items=basket.ids.map(id=>{const f=ingredients[id];return {id,cut:f.cuts[0].id,method:f.methods[0].id,prep:'none',amount:basket.amounts[id]}});
  launchDraft({items},'已把这篮食材放上案板',null,combinedRows().length?null:people);
  focusAsk();return;
 }
 const result=window.KitchenFridge.act(action,value,basket,people);
 if(action==='fridgeToggle'&&result.state.ids.includes(value)!==basket.ids.includes(value))window.KitchenSound?.play(result.state.ids.includes(value)?'pick':'unpick');
 const session=demoFridge||state;
 if(action==='fridgeToggle'&&session.fridgeRunDone){session.fridgeRun=null;session.fridgeRunDone=false}
 if(!result.state.ids.length)session.fridgeRun=null;
 else if(action!=='fridgeBack')session.fridgeRun||=metrics.start();
 if(result.state.stage==='menus'&&session.fridgeRun)metrics.mark(session.fridgeRun,'generated');
 if(result.plan){
  fridgePlan={plan:result.plan,basket:result.state,people,run:session.fridgeRun};
  const sameMenu=state.offeredBasket===[...result.state.ids].sort().join('|')&&state.offeredTable===JSON.stringify(combinedRows().map(r=>r.dish))&&state.editing===null;
  if(!combinedRows().length||sameMenu)applyFridgePlan('swap');
  else openDialog('placeMeal');
  return;
 }
 if(demoFridge)demoFridge.basket=result.state;else{state.fridge=result.state;storeDraft()}
 paint();
 if(action!=='fridgeToggle'&&action!=='fridgeAisle'){const title=root.querySelector('.fridge-menu-head h2,.fridge-shelf h2');if(title){title.tabIndex=-1;title.focus({preventScroll:true});title.scrollIntoView({block:'nearest'})}}
}
function tableGroceries(table){
 const rows=new Map();
 for(const [i,d] of table.dishes.entries()){
  for(const item of makePlan(d,table.people).groceries){
   const key=item.name+'\u0001'+item.unit;
   const row=rows.get(key)||{...item,qty:0,uses:[]};
   row.qty=Math.round((row.qty+item.qty)*100)/100;
   row.uses.push({id:i,qty:item.qty});rows.set(key,row);
  }
 }
 return [...rows.values()];
}
function tableDish(d,i,people,giftMode){
 const p=makePlan(d,people),taste=getAdvice(d,people,'').taste;
 return `<article class="table-dish" id="dish-card-${i}"><button class="tile-art" data-do="${giftMode?'readDish':'trayOpen'}" data-val="${i}" aria-label="查看${esc(p.name)}的详情">${bowl(d,true)}</button><div class="tile-name"><h2>${esc(p.name)}</h2><p>${esc(d.items.map(a=>ingredients[a.id].name).join(' · '))}</p>${d.source?`<a class="zh-src" href="${esc(d.source.url)}" target="_blank" rel="noopener noreferrer" title="${esc(d.source.title)}">${d.origin?'按知乎原文做法':d.source.basis==='excerpt'?'据知乎摘要识别':d.source.basis==='pasted'?'据粘贴片段识别':'据知乎标题识别'} ↗</a>`:''}${vesselOf(d)!=='plate'?`<small class="tile-vessel">${esc(d.sweet&&!SweetRecipes.bases[d.sweet.base]?.fridge||d.bake?'烤箱甜点':window.KitchenStew?.(d)?'一锅炖菜':window.KitchenVessel.vessels[vesselOf(d)].name)}</small>`:''}${p.sauce?`<small class="tile-vessel">我的${esc(p.sauce.type)}</small>`:''}${p.forWhom?.summary?`<small class="tile-for">${esc(p.forWhom.summary.split('：')[0])}</small>`:''}${taste.level!=='balanced'?'<small class="tile-taste">'+esc(taste.title)+'</small>':''}${window.KitchenDine?.chip(d,people)||''}</div><div class="tile-buttons">${button('cookDish','下厨',i,'secondary')+button('story','查看设计卡',i,'secondary')}<details><summary>更多</summary>${button('readDish','看做法',i,'text-btn')}${giftMode?'':button('editDish','回案板修改',i,'text-btn')+button('mealNote','饭后记一口',i,'text-btn')+button('removeDish',icon('close',15),i,'round',`aria-label="移除${esc(p.name)}"`)}</details></div>${giftMode?'':memory.hint(d,people,state.tableMemos[i],i)}</article>`;
}
// 我的餐桌：菜真的摆在一张木圆桌上（俯视）。登记了 scenes.table（提示词 S2）就用画好的桌面。
function seatSpots(n){
 if(n===1)return [[50,46]];
 if(n===2)return [[30,48],[70,48]];
 if(n===3)return [[50,26],[28,64],[72,64]];
 return Array.from({length:n},(_,i)=>{const a=-Math.PI/2+i*2*Math.PI/n;return [50+Math.cos(a)*(n>5?32:29),50+Math.sin(a)*(n>5?32:29)]});
}
function roundTable(t,giftMode=false){
 // v24：看山的小饭厅（kitchen-dine.js）；没加载到时退回原来的俯视圆桌
 if(window.KitchenDine)return window.KitchenDine.scene(t,{gift:giftMode,vacancies:dessertRoom(),room:roomAvailable()});
 const art=window.KitchenAssets.scene('table'),n=t.dishes.length,spots=seatSpots(n),size=n===1?44:n<=3?36:n<=5?30:25;
 return `<div class="round-table${art?' is-painted':''}" style="--plate:${size}%">${art?`<img class="round-table-top" src="${esc(art)}" alt="">`:'<div class="round-table-top" aria-hidden="true"></div>'}${t.dishes.map((d,i)=>{const p=makePlan(d,t.people),[x,y]=spots[i];return `<button type="button" class="table-plate" data-do="spotDish" data-val="${i}" style="left:${x}%;top:${y}%" aria-label="${esc(p.name)}：看这道的做法和按钮"><span class="plate-food">${bowl(d,true)}</span><span class="plate-name">${esc(p.name)}</span></button>`}).join('')}</div>`;
}
let zhihuDraftText='';
function zhihuRow(){
 const full=!roomAvailable();
 return (window.KitchenZhihu?.findForm?.(working())||'')+`<section class="zh-add">
  <label for="zh-link"><b>粘贴知乎回答或文章链接</b><small>${full?'这桌已放满 8 道，可去餐桌移走一道再添加。':'可连同菜名和原文步骤一起粘贴，预览后逐道勾选。'}</small></label>
  <div class="zh-example"><span>两道菜示例 · 青椒炒鸡蛋、孜然鸡胸肉</span>${button('zhihuCopyExample','复制示例','','secondary')}</div>
  <small data-zhihu-example-status role="status"></small>
  <div class="zh-row"><textarea id="zh-link" rows="2" maxlength="10000" autocomplete="off" placeholder="粘贴知乎链接，也可附上菜谱原文" ${full?'disabled':''}>${esc(zhihuDraftText)}</textarea>${button('zhihuAdd','预览这道菜','','primary',full?'disabled':'')}</div>
 </section>`;
}
function zhihuCookingPage(){
 return '<section class="import-only">'+heading('从知乎导入','先预览来源和做法，一篇有几道可以逐道勾选。陌生链接可补贴菜名或正文。')+zhihuRow()+(state.pastry.tray.some(r=>r.dish.source)?window.KitchenNext.to('ready'):'')+'</section>';
}
function isHot(d){if(d.sweet)return false;if(d.bake)return !['crepe','yogurt'].includes(d.bake.id);return vesselOf(d)==='pot'||vesselOf(d)==='cup'&&window.KitchenVessel.cupState(d).hot||vesselOf(d)==='plate'&&d.items.some(i=>i.method!=='cold');}
const dishFromIds=(ids,method,vessel='plate')=>({vessel,items:ids.map(id=>{const g=ingredients[id];return {id,cut:g.cuts[0].id,method:g.methods.find(m=>m.id===method)?.id||g.methods[0].id,prep:'none'};})});
const balanceOptions=[
 {id:'veg',title:'荤素搭配',text:'加一盘蒜香青菜，和肉菜换着吃。',cta:'把青菜放上案板',dish:()=>dishFromIds(['bokchoy'],'stir')},
 {id:'mild',title:'咸淡搭配',text:'搭一道少调味的清蒸豆腐，出锅前再按自己的口味调咸淡。',cta:'搭一道清蒸豆腐',dish:()=>({...dishFromIds(['tofu'],'steam'),flavor:'light'})},
 {id:'temp',title:'冷热搭配',text:'有热菜时配一份清爽黄瓜，有凉菜时可以配一道热菜。',cta:'补一个不同温度的菜',dish:()=>combinedRows().some(r=>isHot(r.dish))?dishFromIds(['cucumber'],'cold'):dishFromIds(['bokchoy'],'stir')},
 {id:'soup',title:'一锅汤',text:'番茄和豆腐同煮，等番茄软透就能出锅。',cta:'把汤料放上案板',dish:()=>boardSample('pot')},
 {id:'dessert',title:'饭后甜品',text:'选一款看山推荐的甜品，烤好或冷藏好就会放进备菜台。',cta:'去甜品台'}
];
function mealBalance(table){
 const b=window.KitchenTableSummary.balance(table,d=>getAdvice(d,nPeople(),'').taste);
 const hot=table.dishes.filter(isHot).length,states=[!!(b.cats.veg&&(b.cats.meat||b.cats.protein)),b.strong<table.dishes.length,hot>0&&hot<table.dishes.length,b.hasSoup,table.dishes.some(d=>d.sweet||vesselOf(d)==='dessert')];
 return '<nav class="tray-balance" aria-label="一桌的搭配">'+balanceOptions.map((o,i)=>button('balance','<i aria-hidden="true">'+(states[i]?'●':'○')+'</i>'+['荤素','咸淡','冷热','汤','甜品'][i],o.id,'', 'aria-label="'+o.title+'，'+(states[i]?'已搭配':'可补位')+'"')).join('')+'</nav>';
}
function mealSchedule(){
 const ready=mealReadyRows(),dishes=ready.map(r=>r.dish),rows=window.KitchenTableSummary.schedule({people:nPeople(),dishes}),occupied=new Map();
 // Work backward on separate equipment. Two stir-fries cannot start together in one wok.
 for(const row of rows.slice().sort((a,b)=>a.lead-b.lead||b.i-a.i)){
  if(row.unconfirmed)continue;
  const d=dishes[row.i],station={wok:'炒锅',poached:'汤锅',soup:'汤锅',slow:'汤锅',steam:'蒸锅',drink:'料理机',cold:'案板',dessert:'烤箱'}[row.kind];
  const tool=row.kind==='dessert'&&(d.sweet?SweetRecipes.bases[d.sweet.base]?.fridge:!d.bake)?'冷藏格':station;
  if(tool==='冷藏格')continue;
  const end=Math.max(0,row.lead-row.min,occupied.get(tool)||0);
  row.lead=end+row.min;occupied.set(tool,row.lead);
  row.note=tool+' · '+row.note;
 }
 for(const row of rows)row.i=state.pastry.tray.indexOf(ready[row.i]);
 return rows.sort((a,b)=>b.lead-a.lead||a.i-b.i);
}
let planTab='shop';
const trayKey=()=>JSON.stringify([nPeople(),state.pastry.tray.map(r=>[r.id,cleanDish(r.dish)])]);
function mealTimeline(picked){
 const rows=mealSchedule(),now=new Date(),key=trayKey();
 const target=new Date(state.mealTime?.key===key?state.mealTime.at:now.getTime()+Math.max(10,...rows.filter(r=>!r.unconfirmed).map(r=>r.lead))*60000);
 target.setSeconds(0,0);
 const clock=d=>[d.getHours(),d.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':');
 if(/^\d{2}:\d{2}$/.test(picked||'')){const [h,m]=picked.split(':').map(Number);target.setTime(now.getTime());target.setHours(h,m,0,0);if(target<now)target.setDate(target.getDate()+1);}
 if(state.mealTime?.key!==key||state.mealTime.at!==target.getTime()){state.mealTime={key,at:target.getTime()};storeDraft();}
 return '<label>预计开饭时间 <input type="time" id="meal-at" value="'+clock(target)+'"></label><ol class="meal-schedule">'+rows.map(r=>{const at=new Date(target-r.lead*60000);return '<li><b>'+(r.unconfirmed?'待核时间':(at.toDateString()===target.toDateString()?'':'前一天 ')+clock(at))+'</b> '+esc(r.name)+'<small>'+esc(r.note)+'</small></li>';}).join('')+'</ol>';
}
dialog.addEventListener('change',e=>{if(e.target.id==='meal-at'&&e.target.value)dialog.querySelector('.dialog-body').innerHTML=mealTimeline(e.target.value);});
 function trayBar(){
  const t={dishes:combinedRows().map(r=>r.dish)},n=t.dishes.length,waiting=state.pastry.tray.length,served=state.table.dishes.length;
  let cells='';
  for(let i=0;i<Math.max(n,8);i++){
   const d=t.dishes[i];
   if(!d){cells+=`<li><span class="tray-cell is-empty"><img class="tray-base" src="assets/tray/cell.webp" alt=""></span><b aria-hidden="true">&nbsp;</b></li>`;continue}
   const name=dishName(d),hot=isHot(d),roomTemp=!!d.sweet&&!SweetRecipes.bases[d.sweet.base].cold;
   cells+=`<li><button type="button" class="tray-cell${i<served?' is-served':''}" data-do="trayOpen" data-val="${i}" aria-label="${esc(name)}${i<served?'，已上桌':''}，看详情"><img class="tray-base" src="assets/tray/cell.webp" alt=""><span class="tray-dish">${bowl(d,true)}</span>${hot&&i>=served?'<svg class="tray-steam" viewBox="0 0 60 60" aria-hidden="true"><path d="M16 50c-6-9 6-13 0-22s6-12 1-19"/><path d="M30 52c-6-9 6-13 0-22s6-12 1-19"/><path d="M44 50c-6-9 6-13 0-22s6-12 1-19"/></svg>':''}${!hot?'<span class="tray-tag">'+(roomTemp?'常温':'冷')+'</span>':''}${i<served?'<span class="tray-tag is-ok" title="已经上桌">✓</span>':''}</button><b>${esc(name)}</b></li>`;
  }
  const sweetLink=n&&dessertRoom()&&Pastry?button('nav','＋饭后甜品','sweet','tray-sweet'):'';
   const go=!n?'':waiting?`<div class="tray-go">${sweetLink}<small>${n} / 8</small>${prepActions()}</div>`:`<div class="tray-go">${sweetLink}<small>${n} / 8</small>${button('nav','去餐桌','table','secondary')}</div>`;
  const balance=n?mealBalance(t):'';
  const folded=state.trayCollapsed;
  return `<footer class="tray-bar${folded?' is-folded':''}" aria-label="备菜台">${button('trayToggle',folded?'→':'←','','tray-toggle','aria-controls="tray-shelf" aria-label="'+(folded?'展开':'向左收起')+'备菜台" aria-expanded="'+!folded+'"')}<div id="tray-shelf" class="tray-shell" ${folded?'inert aria-hidden="true"':''}>${balance}<div class="tray-in${n?'':' tray-empty'}"><h2>备菜台<small>点蒸笼看详情</small></h2><ol class="tray-cells">${cells}</ol>${go}</div></div></footer>`;
 }
 function flyToTray(index,from){
  if(!from||reducedMotion.matches)return;
  const cell=root.querySelector(`[data-do="trayOpen"][data-val="${index}"]`);if(!cell)return;
  const dish=combinedRows()[index]?.dish;if(!dish)return;
  const to=cell.getBoundingClientRect(),ghost=document.createElement('div');ghost.className='tray-ghost';ghost.innerHTML=bowl(dish);
  Object.assign(ghost.style,{left:from.left+'px',top:from.top+'px',width:from.width+'px'});
  document.body.append(ghost);cell.style.visibility='hidden';
  const k=to.width*.7/from.width,dx=to.left+to.width/2-(from.left+from.width/2),dy=to.top+to.height/2-(from.top+from.height*.34);
  ghost.animate([{transform:'none',opacity:1},{transform:`translate(${dx}px,${dy}px) scale(${k})`,opacity:.9}],{duration:300,easing:'cubic-bezier(.5,0,.3,1)'}).finished.finally(()=>{ghost.remove();cell.style.visibility=''});
 }

function tableReturnLink(t){
 const link=new URL(location.href);link.search='';
  const bytes=new TextEncoder().encode(JSON.stringify(cleanTable(t)));
  link.hash='gift='+btoa(Array.from(bytes,b=>String.fromCharCode(b)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const localShare='file:'==='file:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
 return {link,localShare,value:localShare?link.hash.slice(1):link.href};
}
function courseSignature(row){
 return JSON.stringify([nPeople(),cleanDish(row.dish)]);
}
function courseProgress(row){
 const old=state.progress[row.id];
 return old?.signature===courseSignature(row)?old:null;
}
function launchMeal(){planTab='cook';go('plan');}
function mountMeal(){
 const tray=mealReadyRows();
 if(!tray.length){startMeal();return;}
 mealTimeline();
 const dishes=mealSchedule().map(r=>{
  const row=state.pastry.tray[r.i];
  return {plan:makePlan(row.dish,nPeople()),rowId:row.id,signature:courseSignature(row),lead:r.lead,
   minutes:r.unconfirmed?0:r.min,kind:r.kind,unknown:r.unconfirmed};
 });
 if(!document.querySelector('#inline-meal'))return;
 window.KitchenCook.openMeal(dishes,trayKey(),state.mealTime.at,()=>startMeal(true,tray.map(r=>r.id)),state.progress,rows=>{
  state.progress=rows;storeDraft();
 },()=>{planTab='shop';go('plan');});
}
function freezeDish(dish,at){
 const recipe=makePlan(dish,nPeople());
 return {name:recipe.name,at,people:nPeople(),steps:recipe.steps.map(s=>({title:s.title,text:s.text})),
  groceries:recipe.groceries.map(g=>({name:g.name,unit:g.unit,qty:g.qty,checked:isOwned(g)}))};
}
function servedRecords(){
 return state.servedPlans.length?state.servedPlans:state.table.dishes.map(d=>freezeDish(d,d.loggedAt>1?d.loggedAt:Date.now()));
}
function saveMealRecord(){
 const dishes=servedRecords();if(!dishes.length)return;
 const id=state.currentArchiveId||=window.KitchenDesign.localId();
 state.planHistory=[{id,at:dishes.at(-1).at,name:state.table.name,dishes:structuredClone(dishes)},...state.planHistory.filter(m=>m.id!==id)];
}
function archiveMeal(){
 saveMealRecord();state.currentArchiveId='';
 state.servedPlans=[];
 if(!state.pastry.tray.length){state.progress={};state.mealTime=null;}
}
function ingredientReview(dishes){
 const items=new Map();
 for(const d of dishes)for(const g of d.groceries){
  const key=JSON.stringify([g.name,g.unit]),row=items.get(key)||{...g,qty:0,checked:true};
  row.qty=Math.round((row.qty+g.qty)*100)/100;row.checked&&=g.checked;items.set(key,row);
 }
 return '<ul class="plan-items">'+Array.from(items.values(),g=>'<li><span>'+esc(g.name)+'</span><span>'+esc(g.qty)+' '+esc(g.unit)+(g.checked?' · 已备齐':'')+'</span></li>').join('')+'</ul>';
}
function stepsReview(dishes){
 return dishes.map(d=>'<details class="plan-recipe"><summary>'+esc(d.name)+' · '+d.steps.length+' 步</summary><ol>'+d.steps.map(s=>'<li><b>'+esc(s.title)+'</b><p>'+esc(s.text)+'</p></li>').join('')+'</ol></details>').join('');
}
function historyPanel(){
 if(!state.planHistory.length)return '';
 return '<section class="plan-box plan-history"><h2>历次本餐计划</h2><input type="search" aria-label="查找历史计划" placeholder="按日期或菜名查找">'+state.planHistory.map(m=>{
  const date=new Date(m.at),day=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  const names=m.dishes.map(d=>d.name).join('、');
  return '<details class="plan-recipe" data-search="'+esc(day+' '+date.toLocaleDateString()+' '+m.name+' '+names)+'"><summary>'+esc(day+' · '+m.name+' · '+names)+'</summary><h3>采购清单</h3>'+ingredientReview(m.dishes)+'<h3>制作步骤</h3>'+stepsReview(m.dishes)+'</details>';
 }).join('')+'</section>';
}
document.addEventListener('input',e=>{
 if(!e.target.matches('.plan-history input'))return;
 for(const row of e.target.closest('.plan-history').querySelectorAll('[data-search]'))row.hidden=!row.dataset.search.includes(e.target.value.trim());
});
function planPage(){
 const tray=state.pastry.tray,served=servedRecords(),shopping=planTab==='shop';
 const tabs='<nav class="mode-switch" aria-label="计划内容">'+[['shop','采购清单'],['cook','做菜进度']].map(([id,name])=>button('planTab',name,id,'mode-switch-btn',id===planTab?'aria-current="page"':'')).join('')+'</nav>';
 const intro=heading('本餐计划',nPeople()+' 人用餐 · '+tray.length+' 道待上桌 · '+served.length+' 道已上桌');
 let active='';
 if(tray.length&&shopping)active='<section class="plan-box"><h2>待做菜品的采购清单</h2>'+tray.map(r=>swapTag(r.dish)).filter(Boolean).slice(0,1).join('')+shopDialog()+'<div class="prep-actions">'+button('copyBasket','复制清单','','secondary')+button('resumePlan','按计划跟做','','primary')+button('serveNow','直接上桌给看山吃','','secondary')+'</div></section>';
 if(tray.length&&!shopping){
  active='<div id="inline-meal"></div><div class="prep-actions">'+button('startMeal','调整开饭时间','','secondary')+'</div>';
 }
 const past=served.length?'<section class="plan-box"><h2>已上桌 · '+served.length+' 道</h2>'+(shopping?ingredientReview(served):stepsReview(served))+'</section>':'';
 const empty=tray.length||served.length?'':'<section class="plan-box"><p>备菜台还空着。先加一道菜，就能在这里看清单和做法。</p>'+button('nav','去选菜','choose','primary')+'</section>';
 return '<div class="plan-view">'+intro+tabs+(!tray.length&&served.length?window.KitchenNext.to('cooked'):'')+(window.KitchenLocalSession.durable?'':'<p>当前浏览器仅能在本次打开期间保留计划。</p>')+active+past+empty+'</div>';
}
document.addEventListener('meal-console-closed',()=>{if(view==='plan')paint();});

function prepActions(){
 return '<div class="prep-actions">'+button('prepShopping','查看采购清单','','secondary')+
  button('resumePlan','按计划跟做','','primary')+button('serveNow','直接上桌给看山吃','','secondary')+'</div>';
}
function shoppingTable(){
 return (view==='plan'||dialogMode==='prepShopping')?{name:state.table.name,people:nPeople(),dishes:state.pastry.tray.map(r=>r.dish)}:tableShown();
}
function tablePage(giftMode=false){
 const t=giftMode?gift:state.table;
 const prepLink=!giftMode&&state.pastry.tray.length?button('backToPrep','回备菜台 · '+state.pastry.tray.length+' 道待上桌','','secondary'):'';
 if(!t?.dishes.length)return heading('我的餐桌','在案板设计好一道菜，再把它端到这儿。',personPicker())+(window.KitchenDine&&!giftMode?window.KitchenDine.scene({dishes:[],people:nPeople()},{vacancies:0}).replace('</section>',`<div class="dine-empty-cta">${state.pastry.tray.length?button('serveNow','把备菜台的 '+state.pastry.tray.length+' 道菜端上桌','','primary')+button('planTab','去本餐计划跟做','cook','secondary'):button('nav','回案板加一道','choose','primary')}</div></section>`):`<div class="empty-table"><img src="assets/diy-inspiration.webp" alt=""><div><h2>第一盘留给你</h2>${button('nav','去案板设计 '+icon('arrow'),'board','primary')}</div></div>`);
 const pair=giftMode?null:tablePair();
 return heading(giftMode?'朋友请你看菜单':'我的餐桌',giftMode?'点开任意一道菜，看看对方怎么切、怎么做。':'点盘子看做法，也可以把它拿回案板再改。',giftMode?`<span class="person-label">${t.people} 人份</span>`:personPicker())+
 `${giftMode?button('shopping','查看这桌用料','','secondary'):button('nav','回看本餐计划','plan','secondary')}<section class="table-paper"><header class="table-mast"><div><small>${giftMode?'朋友的菜单':'今晚的菜单'} · ${t.people} 人 / ${t.dishes.length} 道</small><h2>${esc(t.name)} ${giftMode?'':button('tableName',icon('pen',16),'','round','aria-label="给餐桌起名"')}</h2></div>${giftMode?'<div class="gift-paths">'+button('adopt','拿这桌改一版 '+icon('arrow'),'','primary')+button('nav','从我自己的食材开始','board','secondary')+'</div>':button('addAnother',icon('plus')+' 回案板加一道','','secondary',t.dishes.length>=8?'disabled':'')}</header>
 ${roundTable(t,giftMode)}${giftMode?'':window.KitchenNext.to('served')}<h3 class="table-list-title">这桌的菜</h3><div class="table-grid">${t.dishes.map((d,i)=>tableDish(d,i,t.people,giftMode)).join('')}</div></section>
 ${window.KitchenTableSummary.render(t,{served:!giftMode,recommendation:pair?.why,getTaste:d=>getAdvice(d,t.people,'').taste,line:summaryLine,groceryCount:tableGroceries(t).filter(r=>!pantryStaples.includes(r.name)).length})}
 ${pair?`<section class="pairing"><img src="assets/chef-face.webp" alt=""><div><strong>看山配下一道</strong><p>${esc(pair.why)}</p>${sourceLink(makePlan(pair.dish,t.people).tips[0]?.source)}</div>${button('pair','放上案板 '+icon('arrow',15),'','secondary')}</section>`:''}
 <div class="table-bottom">${prepLink}<div class="table-tools" role="group" aria-label="菜单操作">${window.KitchenZhihu?button('zhihuShare',icon('share')+' 分享到知乎','','secondary'):''}${giftMode?'':button('saveTable',icon('save')+' 收藏这桌','','secondary')+button('share','分享菜单','','secondary')}${button('poster','下载整桌图','','secondary')}${giftMode?'':button('newTable','另开一桌','','secondary')}</div></div>`;
}
const oldNames={cold:'凉拌牛肉',stir:'小炒黄牛肉',braise:'红烧牛腩',choy:'蒜蓉菜心',plain:'清炒菜心',soup:'番茄牛肉汤',cabbage:'香菇白菜煲',steamed:'清蒸鱼',rice:'米饭',egg:'番茄炒蛋'};
function library(){
 const books=listBook(),old=legacyBook(),source=window.KitchenMealStories.sourceBook(),album=window.KitchenSweetPlay.album();
 const stats='<div class="lib-stats">'+[['知乎菜谱本',source.match(/知乎菜谱本 · (\d+)/)?.[1]||'0','sources'],['甜品图鉴',(album.match(/甜品图鉴 · ([\d /]+)/)?.[1]||'0/33').replace(/ /g,''),'album']].map(([name,n,id])=>button('libOpen','<b>'+n+'</b><span>'+name+'</span>',id,'lib-stat')).join('')+'</div>';
 return heading('我的收藏册','保存在这台设备上的菜单，可以随时拿回来改。')+
 stats+button('nav','翻阅经验库','knowledge','text-btn')+(window.KitchenCommunity?.book()||'')+source+album+
 '<details class="sweet-presets"><summary>打开朋友发来的菜单码或对味码</summary><label>菜单码或对味码 <input id="kitchen-menu-code" type="text"></label> '+button('openMenuCode','打开','','secondary')+'</details>'+
 (books.length?`<div class="book-grid">${books.map(row=>{
  const t=cleanTable(row.table,legacySchema(row.table?.schema));return `<article class="book-card"><div class="book-art">${t.dishes[0]?bowl(t.dishes[0],true):''}</div><div><small>${t.people} 人 · ${t.dishes.length} 道</small><h2>${esc(t.name)}</h2><p>${esc(t.dishes.map(d=>makePlan(d,t.people).name).join('、'))}</p>${button('restoreBook','打开这桌 '+icon('arrow',14),row.id,'secondary')}</div></article>`;
 }).join('')}</div>`:`<div class="empty-book">${icon('book',35)}<h2>把喜欢的一桌收在这里</h2><p>在「我的餐桌」里点收藏，下次还能接着改。</p>${button('nav','回到案板','board','primary')}</div>`)+
 tasteProfile()+(old.length?`<details class="legacy-book"><summary>早期版本收藏 · ${old.length} 桌</summary>${old.map(row=>`<p><b>${peopleCount(row.people)} 人晚饭</b>　${esc(Object.keys(row.menu).map(k=>oldNames[k]||k).join('、'))}</p>`).join('')}</details>`:'');
}
const tableShown=()=>view==='gift'?gift:state.table;
let shelfObserver, layoutObserver;
function syncBoardLayout(){
 shelfObserver?.disconnect();
 layoutObserver?.disconnect();
 const main=root.querySelector('#main-content'), tray=root.querySelector('.tray-bar');
 const shelf=main?.querySelector('[data-board-shelf]');
 main?.querySelector('.shelf-dock')?.remove();
 // Keep the full basket in normal flow. Only the zero-height dock changes visibility.
 const dock=shelf && document.createElement('div');
 let updateShelf;
 if(dock){
  dock.className='shelf-dock';
  dock.innerHTML='<section class="pantry board-shelf is-stuck" aria-label="食材篮快捷栏"><div class="card-top"><button type="button" class="shelf-find" aria-label="回到食材篮搜索">'+(pantryQuery?esc(pantryQuery):'找食材<span class="shelf-find-example">，比如豆角</span>')+'</button></div>'+shelf.querySelector('.board-picked').outerHTML+'</section>';
  dock.inert=true;
  main.prepend(dock);
  dock.querySelector('.shelf-find').onclick=()=>{
   const input=shelf.querySelector('input');
   shelf.scrollIntoView({block:'start',behavior:'instant'});
   updateShelf();
   input.focus({preventScroll:true});
  };
  const marker=shelf.querySelector('.shelf-sentinel');
  const scroller=getComputedStyle(main).overflowY==='auto'?main:null;
  updateShelf=()=>{
   const pinned=marker.getBoundingClientRect().bottom<=(scroller?.getBoundingClientRect().top||0);
   dock.inert=!pinned;
   shelf.inert=pinned;
   dock.classList.toggle('is-visible',pinned);
  };
  shelfObserver=new IntersectionObserver(updateShelf,{root:scroller});
  shelfObserver.observe(marker);
  shelfObserver.observe(shelf);
 }
 const noticeBar=document.getElementById('studio-notice');
 const size=()=>{
  document.documentElement.style.setProperty('--notice-height',noticeBar.offsetHeight+'px');
  const wood=tray?.querySelector('.tray-in');
  if(wood&&!tray.classList.contains('is-folded')){
   const r=wood.getBoundingClientRect(),bar=tray.getBoundingClientRect();
   tray.style.setProperty('--tray-grip-x',(r.left-bar.left+6)+'px');
   tray.style.setProperty('--tray-grip-y',(bar.bottom-r.bottom+r.height/2)+'px');
  }
  const handleTop=tray?.querySelector('.tray-toggle').getBoundingClientRect().top;
  const top=tray && !tray.classList.contains('is-folded')?Math.min(handleTop,tray.getBoundingClientRect().top):handleTop;
  const height=tray?Math.max(0,innerHeight-top):0;
  document.documentElement.style.setProperty('--live-tray-height',height+'px');
  if(dock){
   dock.style.setProperty('--shelf-width',shelf.getBoundingClientRect().width+'px');
   shelf.style.setProperty('--shelf-dock-height',dock.firstElementChild.offsetHeight+'px');
   updateShelf();
  }
 };
 size();
 layoutObserver=new ResizeObserver(size);
 if(tray){layoutObserver.observe(tray);layoutObserver.observe(noticeBar)}
 if(shelf)layoutObserver.observe(shelf);
}
const motes='<div class="mote-layer" aria-hidden="true">'+'<i></i>'.repeat(12)+'</div>';
function paint(focusMain=false,modeSwitch=false){
 clearTimeout(choiceClock);
 root.dataset.time=Title?.timeOfDay()||"day";
 window.KitchenMusic?.setView(view);
 // 开场和主页是同一个画面：#opening 放开场，#kitchen（点 logo、从别的页退回来）直接给会动的那一帧
 const atDoor=!!Title&&(view==='opening'||view==='kitchen');if(atDoor)document.body.classList.remove('has-tray');
 if(!Title&&view==='opening'){finishOpening();return}
 opening.hidden=!atDoor;
 root.hidden=atDoor;
 root.inert=atDoor;
 if(atDoor)root.setAttribute('aria-hidden','true');else root.removeAttribute('aria-hidden');
 document.querySelector('.skip').hidden=atDoor;
 document.querySelector('#studio-notice').hidden=atDoor;
 if(atDoor){
  document.title='一起厨房';
  window.KitchenPet?.show(false);window.KitchenDine?.unmount?.();
  window.KitchenMotion?.roomChanged(view);
  showTitle(view==='opening'&&!openingStarted);
  return;
 }
 Title?.stop();
 const previous=document.activeElement,doKey=previous?.dataset?.do,val=previous?.dataset?.val;
 document.body.classList.toggle('has-tray',['board','zhcook'].includes(view));document.body.classList.toggle('tray-folded',state.trayCollapsed);
 const oldMain=root.querySelector('#main-content'), oldGrid=oldMain?.querySelector('[data-keep-scroll=pantry]');
 const sameRoom=!focusMain && oldMain?.dataset.room===view;
 const priorMain=sameRoom?oldMain.scrollTop:0;
 const priorScroll=sameRoom && oldGrid?[oldGrid.scrollLeft,oldGrid.scrollTop]:[0,0];
 const isBoardMode=['board','zhcook'].includes(view);
 const content=view==='demo'?demoPage():view==='table'||view==='gift'?tablePage(view==='gift'):view==='sweet'&&Pastry?Pastry.page():view==='book'?library():view==='fridge'?fridgePage():(view==='kitchen'||view==='room')?hubPage():view==='plan'?planPage():view==='choose'?chooseMode():view==='zhcook'?zhihuCookingPage():view==='knowledge'?window.KitchenKnowledge.page():view==='garden'&&window.KitchenGarden?window.KitchenGarden.page():view==='diary'&&window.KitchenJournal?window.KitchenJournal.page()+historyPanel():view==='diy'?window.KitchenDiy.page():board()+boardExtras(working());
 const main=root.querySelector('#main-content');
 if(modeSwitch&&main?.querySelector('.mode-switch')&&isBoardMode){
  main.dataset.room=view;
  for(const b of main.querySelectorAll('.mode-switch-btn')){
   if(b.dataset.val===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  }
  main.querySelector('.mode-content').innerHTML=content;
 }else{
  const inside=isBoardMode?boardModes()+'<div class="mode-content">'+content+'</div>':content;
  root.innerHTML=motes+topbar()+'<main id="main-content" data-room="'+esc(view)+'" tabindex="-1">'+inside+'</main>'+(isBoardMode?trayBar():'');
 }
 if(view==='table'||view==='garden'){
  const scene=root.querySelector(view==='table'?'[data-room="table"]':'#garden-root');
  if(scene){scene.dataset.time=root.dataset.time;scene.insertAdjacentHTML('afterbegin',motes)}
 }
 if(demoRoute&&['board','garden','plan','table','diy'].includes(view)){
 const next=view==='garden'?button('demoBlind','下一站 · 好友盲猜','','secondary'):['board','table','plan'].includes(view)?button('nav','下一站 · 收菜换装','garden','secondary'):'';
 root.querySelector('main').insertAdjacentHTML('beforeend','<nav class="route-continue" aria-label="快速体验路线">'+button('nav',Copy.demo.routeTitle,'demo','text-btn')+next+button('exitDemo','结束路线','','text-btn')+'</nav>');
 }
 const landed=root.querySelector('.tray-bar'),remaining=trayLanding-performance.now();
 if(landed&&remaining>0){landed.classList.add('is-landed');setTimeout(()=>landed.classList.remove('is-landed'),remaining)}
 root.querySelector('#main-content').scrollTop=priorMain;
 syncBoardLayout();
 if(view==='plan'&&planTab==='cook'&&state.pastry.tray.length)mountMeal();
 const shelf=root.querySelector('[data-keep-scroll=pantry]');if(shelf)shelf.scrollTo({left:priorScroll[0],top:priorScroll[1],behavior:'instant'});const hot=root.querySelector('[data-kitchen-hot]');if(hot)window.KitchenCommunity?.fillHot?.(hot);
 if(view==='choose')refreshChoiceScene();
 if(focusMain){root.querySelector('#main-content').scrollTop=0;root.querySelector('h1')?.focus({preventScroll:true});window.scrollTo({top:0,left:0,behavior:'instant'})}
 else if(doKey&&!previous.isConnected)root.querySelector(`[data-do="${CSS.escape(doKey)}"][data-val="${CSS.escape(val||'')}"]`)?.focus({preventScroll:true});
 window.KitchenMotion?.roomChanged(view);
 window.KitchenBaking.watchOven();
 petSync();
 if(previewRoute()==='#reset-game'){
  previewHistory.replaceState(history.state,'','#board');
  root.querySelector('.mast-menu').open=true;
  root.querySelector('.mast-settings').open=true;
  root.querySelector('[data-do="clearHistory"]').focus();
 }else window.KitchenGuide?.firstVisit(view);
 document.title=({garden:'看山的菜园',demo:'快速体验路线',plan:'本餐计划',choose:'选择做菜方式',sweet:'甜品台与备菜台',kitchen:'厨房',room:'手绘厨房',zhcook:'从知乎导入',knowledge:'看山的做菜经验',fridge:'我的冰箱',board:'菜品设计室',table:'我的餐桌',gift:'朋友的菜单',book:'收藏册',diy:'看山挑战',diary:'看山的厨房日记'})[view]+' · 一起厨房';
}
function pathChanged(modeSwitch=false){
 window.KitchenGuide?.endTour();
 window.KitchenZhihu?.cancelImport?.();
 if(dialog.open)dialog.close();
 // 换页时收起上一页的提示条，免得在别的页面点到“撤销”。
 clearTimeout(expiry);undo=null;document.querySelector('#studio-notice')?.classList.remove('visible');
 const next=currentView();if(next!==view){
  noteIndex=0;noteOpen=false;
  cancelAsk();window.KitchenPet?.closeChat(false);
 }
 view=next;paint(true,modeSwitch===true);window.KitchenPet?.resetDock?.();
}
function finishOpening(){
 if(view!=='opening')return;
 openingStarted=true;
 go('kitchen');
}
// 主页上的三个木牌：有没做完的菜就“接着做「……」”；看山挑战带星数；桌上有菜就去餐桌，没有就翻经验库
function serveShowcase(){
 const previous=snapshot();
 const preset=window.FlavorPresets.find(p=>p.id==='garlic-vinegar');
 const dip={ingredients:preset.ingredients,mixed:100};
 const sample=cleanTable({schema:2,name:'看山的双人晚餐',people:2,dishes:[
  {items:[{id:'chicken',cut:'cubes',method:'sear'},{id:'beans',cut:'segments',method:'simmer'}],dip},
  {vessel:'cup',items:[{id:'strawberry'},{id:'banana'}]}
 ]});
 const key=d=>JSON.stringify([vesselOf(d),d.items.map(i=>[i.id,i.cut,i.method]).sort(),d.dip||null]);
 const existing=new Set(combinedRows().map(r=>key(r.dish))),additions=sample.dishes.filter(d=>!existing.has(key(d)));
 if(!additions.length){go('zhcook');notice('这两道示范菜已经备好。');return;}
 if(additions.length>roomAvailable()){notice('试这份菜单需要 '+additions.length+' 个空位，请先腾个位置。');return;}
 if(!combinedRows().length){state.table.name=sample.name;state.table.people=sample.people;}
 for(const dish of additions)waitForMeal(dish);
 Pastry.clearHistory();storeDraft();go('zhcook');
 withUndo('示范菜已放在备菜台，可以逐道看做法。',previous,'zhcook');
}
function showTitle(intro){
 openingStarted=true;
 const d=working();let draft='';try{draft=d.items.length?dishName(d):''}catch{}
 let stars=null;try{stars=window.KitchenDiy?.stars?.()||null}catch{}
 Title.start({intro,draft,dishes:state.table.dishes.length,waiting:state.pastry.tray.length,fresh:!combinedRows().length&&!working().items.length&&!listBook().length&&!read('together-kitchen.journal.v1',[]).length,stars,
  // 开场演完就是主页：地址换成 #kitchen，之后点按钮进别的页，按返回会回到这里（不再放开场）
  onSettle:()=>{if(view==='opening'){view='kitchen';previewHistory.replaceState(null,'','#kitchen')}},
  onGo:where=>{if(where==='tray'){go('board');requestAnimationFrame(()=>{const bar=root.querySelector('.tray-bar');if(state.trayCollapsed)bar?.querySelector('[data-do=trayToggle]')?.click();root.querySelector('.tray-bar')?.scrollIntoView({block:'nearest'});bar?.querySelector('button:not(:disabled)')?.focus({preventScroll:true});});return}if(where==='dinner'){go('zhcook');serveShowcase();return}go(where==='board'?'choose':where);if(where==='zhcook')document.querySelector('#zh-link:not(:disabled)')?.focus({preventScroll:true})}});
}
document.addEventListener('keydown',event=>{
 if(view==='opening'&&Title?.key(event))return;
});
function isOwned(row){return (state.owned[row.name]||0)>=row.qty}
const shelves=['蔬菜与葱蒜','肉类与水产','蛋与豆制品','调料与干货','奶制品','新鲜水果','植物基底','甜品配料'];
const pantryStaples=['盐','生抽','醋','糖','食用油','料酒','蚝油','豆瓣酱','番茄酱','花椒','香油','辣椒油','花椒油','芝麻酱','白胡椒粉','淀粉','冰糖','蜂蜜'];
const stapleShelf='调料 · 家里一般都有，不计入采购';
// 小用量换成买菜时说得出口的单位：几瓣蒜、几片姜、几根葱。
function kitchenUnit(row){
 const per={大蒜:[4,'瓣'],姜:[3,'片'],葱:[10,'根'],香菜:[5,'根']}[row.name];
 if(!per||row.unit!=='克')return '';
 return '约 '+Math.max(1,Math.round(row.qty/per[0]))+' '+per[1];
}
function shelf(row){
 if(pantryStaples.includes(row.name))return stapleShelf;
 if(row.name==='纯牛奶')return '奶制品';
 if(['大蒜','姜','葱','香菜','小米椒'].includes(row.name))return shelves[0];
 const food=Object.values(ingredients).find(g=>g.name===row.name);
 if(food?.category==='dessert')return {orchard:'新鲜水果',dairy:'奶制品',plant:'植物基底',sprinkle:'甜品配料',bake:'甜品配料'}[food.aisle]||shelves[3];
 return food?shelves[{vegetable:0,meat:1,protein:2}[food.category]]:shelves[3];
}
function inFridge(row){return state.onHand.includes(row.name)&&state.owned[row.name]!==0}
function shopGroups(t,readonly){
 const groups=new Map([...shelves,stapleShelf,'冰箱已有 · 核对余量','已备齐'].map(label=>[label,[]]));
 for(const row of tableGroceries(t)){
  const label=readonly?shelf(row):isOwned(row)?'已备齐':inFridge(row)?'冰箱已有 · 核对余量':shelf(row);
  groups.get(label).push(row);
 }
 return [...groups].filter(([,rows])=>rows.length);
}
function shopRow(row,t,readonly){
 const name=esc(row.name),unit=esc(row.unit),prepared=!readonly&&isOwned(row);
 const id=row.foodId||Object.keys(ingredients).find(k=>ingredients[k].name===row.name);
 const rack=window.KitchenDiyRules;
 const aliases={大蒜:'garlic',葱:'scallion',白糖:'sugar',陈醋:'vinegar',酱油:'soy',香菜:'coriander',蚝油:'oyster',香菇酱:'shiitakeSauce',冰糖:'rocksugar',食用油:'neutraloil',白胡椒粉:'pepper',白砂糖:'sugar',糖:'sugar',姜:'ginger',料酒:'ricewine',淀粉:'starch',老抽:'soy',水:'water',花椒:'sichuanpepper',小米椒:'chili'};
 const jar=aliases[row.name]||Object.keys(rack.jars).find(k=>rack.jars[k].name===row.name);
 const stock=window.KitchenPortable.images;
 const pic=id?window.KitchenPantry.image(id):jar&&(rack.jarImage(jar)||['assets/jars/','assets/flavor-art/jars/'].map(dir=>dir+jar+'.webp').find(path=>stock[path]));
 const art=pic?'<img class="buy-ico" alt="" loading="lazy" src="'+esc(pic)+'">':'';
 const uses=row.uses.map(x=>'<li><span>'+esc(makePlan(t.dishes[x.id],t.people).name)+'</span><b>'+x.qty+' '+unit+'</b></li>').join('');
 let inventory='';
 if(!readonly&&state.onHand.includes(row.name)&&!prepared)inventory=inFridge(row)?button('buyMore','需要补买',row.name,'text-btn'):button('usePantry','家里还有',row.name,'text-btn');
 return '<div class="purchase-item"><label class="buy-row '+(prepared?'owned':'')+'">'+(readonly?'':'<input type="checkbox" data-owned="'+name+'" aria-label="已备齐'+name+'" '+(prepared?'checked':'')+'>')+'<span>'+art+'<strong>'+name+'</strong>'+(kitchenUnit(row)?' <small class="kitchen-unit">'+kitchenUnit(row)+'</small>':'')+'</span><b>'+row.qty+' '+unit+'</b></label>'+
 '<div class="purchase-meta">'+(row.uses.length>1?'<details><summary>查看'+row.uses.length+'道菜的用量</summary><ul>'+uses+'</ul>'+(row.buy?'<p>'+esc(row.buy)+'</p>':'')+'</details>':(row.buy?'<small>'+esc(row.buy)+'</small>':''))+inventory+(view==='plan'&&!readonly?swapPanel(row.name,'plan'):'')+'</div></div>';
}
function shopDialog(){
 const t=shoppingTable(),readonly=view==='gift',groups=shopGroups(t,readonly);
 const missing=groups.filter(([label])=>shelves.includes(label)).reduce((n,[,rows])=>n+rows.length,0);
 return (view==='plan'?'':'<div class="table-summary">'+t.people+' 人 · '+t.dishes.length+' 道菜 · '+missing+(readonly?' 项用料':' 项待采购')+'</div>')+'<div class="groceries">'+
 groups.map(([label,rows])=>label===stapleShelf?'<details class="shop-shelf staple-shelf"><summary><h3>'+label+'（'+rows.length+' 样）</h3></summary>'+rows.map(r=>shopRow(r,t,readonly)).join('')+'</details>':'<section class="shop-shelf"><h3>'+label+'</h3>'+rows.map(r=>shopRow(r,t,readonly)).join('')+'</section>').join('')+'</div>';
}
function renderDialog(){
 const t=tableShown();
 let title='',body='',foot='';
 if(dialogMode==='mealTimeline'){
  title='安排这桌菜的开做时间';body=mealTimeline();foot=button('confirmMeal','已做好，直接上桌','','secondary')+button('timelineCook','按时间表做完整桌','','primary');
 }else if(dialogMode==='balance'){
  const tip=balanceOptions.find(x=>x.id===recipeIndex);if(!tip)return;
  title=tip.title;body='<p>'+esc(tip.text)+'</p>';foot=button('close','留在这桌','','secondary')+button('balanceAdd',tip.cta,tip.id,'primary',roomAvailable()?'':'disabled');
 }else if(dialogMode==='story'){const dish=t?.dishes[recipeIndex];if(!dish)return;title='我的菜品设计卡';body=dishStory(dish,t.people)}else if(dialogMode==='recipe'){
  const d=recipeIndex===null?working():t?.dishes[recipeIndex];if(!d?.items.length)return;
  const count=recipeIndex===null?nPeople():t.people,p=makePlan(d,count);
  title=p.name;body=`<div class="recipe-cover">${bowl(d,true)}<div><strong>${count} 人份 · ${esc(p.flavorName)}</strong><p>${esc(describeCuts(d))}</p></div></div>${authorPoints(d)}${tasting(d,count,false,'')}<h3>这${({plate:'盘',pot:'锅',cup:'杯',dessert:'碗'})[vesselOf(d)]}用到的材料${provenance(d,p,count)}</h3><div class="recipe-groceries">${p.groceries.map(g=>`<span>${esc(g.name)} <b>${g.qty}${esc(g.unit)}</b></span>`).join('')}</div><h3>${p.origin?'按知乎原文的做法':'看山为你组合的做法'}${d.source&&!p.origin?' <small class="src-tag" data-src="kitchen">厨房模板步骤</small>':''}</h3>${recipeSteps(p)}${Pastry?.valid(d.sweet)?pastrySources(p):d.source?otherAnswers(p):window.KitchenKnowledge.render(d)+renderSources(p)}`;
  if(p.forWhom?.summary)body=`<p class="recipe-for">${esc(p.forWhom.summary)}</p>`+body;
  if(p.sauce?.story)body=`<p class="recipe-story">${esc(p.sauce.story)}</p>`+body;
  foot=button(recipeIndex===null?'cook':'cookDish','开始下厨',recipeIndex===null?'':recipeIndex,'secondary');
  if(recipeIndex===null)foot+=button('plate',icon('plus')+(state.editing===null&&!state.editTray?'加入备菜台':'更新这道菜'),'','primary');
 }else if(dialogMode==='tray'||dialogMode==='renameTray'){
  const rows=combinedRows(),r=rows[recipeIndex];if(!r){closeDialog();return;}
  const d=r.dish,p=makePlan(d,nPeople()),i=recipeIndex;
  if(dialogMode==='renameTray'){
   title='给这道菜起名';body='<form id="rename-form"><label class="rename-field">菜名<input name="newName" maxlength="32" required value="'+esc(dishName(d))+'"></label></form>';foot='<button form="rename-form" type="submit" class="primary">保存名字</button>';
  }else{
   title=dishName(d);
   const source=d.source?'<a href="'+esc(d.source.url)+'" target="_blank" rel="noopener noreferrer">'+esc((d.source.author?d.source.author+' · ':'')+(d.source.title||'知乎原文'))+' ↗</a>':'';
   const notes=Pastry.valid(d.sweet)?pastrySources(p):'';
   body=`<div class="tray-detail"><div class="tray-pic">${bowl(d)}<div class="tray-pager">${button('trayOpen','‹',i-1,'round',i===0?'disabled aria-label="上一道"':'aria-label="上一道"')}<span>${i+1} / ${rows.length}</span>${button('trayOpen','›',i+1,'round',i===rows.length-1?'disabled aria-label="下一道"':'aria-label="下一道"')}</div></div><div class="tray-info"><div class="tray-title"><b>${r.served?'已上桌':'待开饭'}</b>${button('renameTray','改名',i,'text-btn')}</div><p>${esc(describeCuts(d))}</p>${d.reading?authorPoints(d):source}<h3>用料 ${provenance(d,p,nPeople())}</h3><p>${p.groceries.map(g=>esc(g.name)+' '+esc(g.qty)+esc(g.unit)).join('、')}</p><h3>${p.origin?'按知乎原文的做法':'做法'} ${d.source&&!p.origin?' <small class="src-tag" data-src="kitchen">厨房模板步骤</small>':''}</h3>${recipeSteps(p)}${otherAnswers(p)}${notes}</div></div>`;
   foot=button('trayRemove',r.served?'从餐桌撤下':'从备菜台移出',i,'text-btn tray-remove')+'<span class="foot-gap"></span>'+button('trayCopy',isDessert(d)&&!dessertRemaining()?'甜品位已满':'复制一份',i,'secondary',roomAvailable()&&(!isDessert(d)||dessertRemaining())?'':'disabled')+button('trayCook','开始下厨',i,'secondary')+button('trayEdit',Pastry.valid(d.sweet)?'回甜品台改':'回案板改',i,'primary');
  }
 }else if(['shopping','prepShopping'].includes(dialogMode)){title='这桌要买什么？';body=shopDialog();foot=button('copyBasket','复制清单','','secondary')+button('close','收好清单','','primary')}
 else if(dialogMode==='renameDish'||dialogMode==='tableName'){
  const dish=dialogMode==='renameDish';title=dish?'给这盘菜起名':'给这桌饭起名';
  body=`<form id="rename-form"><label class="rename-field">${dish?'菜名':'菜单名'}<input name="newName" maxlength="32" required autocomplete="off" value="${esc(dish?dishName(working()):state.table.name)}"></label></form>`;
  foot='<button form="rename-form" type="submit" class="primary">就叫这个</button>';
 }else if(dialogMode==='share'){
  title='分享这桌菜单';const {link,localShare}=tableReturnLink(t);
  if(localShare){body='<p>把菜单码发给朋友，在同版厨房的「收藏册 → 打开朋友发来的菜单码」粘贴，就能查看配方和清单。</p><label>菜单码<input id="share-url" readonly value="'+esc(link.hash.slice(1))+'"></label>';foot=button('copyShare','复制菜单码','','primary');}
  else body=`<p>朋友打开后能看整桌、做法和清单，也可以复制一份自己改。</p><label class="share-field">菜单链接<input id="share-url" readonly value="${esc(link.href)}"></label>`;if(!localShare)foot=button('copyShare',icon('link')+' 复制链接','','primary');
   }else if(dialogMode==='inspirations'){
  title='搭配灵感';body=inspirationDialog();
 }else if(dialogMode==='mealNote'){
  const d=state.table.dishes[recipeIndex];if(!d)return;title='饭后记一口';body=journalBody(d);
  foot=button('recordMeal','记住这个口味','','primary',feedback.choice?'':'disabled');
 }else if(dialogMode==='placeMeal'&&fridgePlan){
  title='把这份菜单放到备菜台？';const {plan,people}=fridgePlan;
  body='<p>眼前这桌已有 '+state.table.dishes.length+' 道菜，新菜单有 '+plan.dishes.length+' 道。开新桌会先收藏眼前这桌，案板草稿也会保留。</p>';
  foot=button('appendMeal','加入当前备菜台','','secondary',plan.dishes.length>roomAvailable()?'disabled':'')+button('newMeal','收藏原桌，为 '+people+' 人备餐','','primary');
 }else if(dialogMode==='newTable'){
  title='另开一桌？';body='<p>把眼前这一桌收进收藏册，再腾出案板设计下一餐。</p>';foot=button('close','再想想','','secondary')+button('startFresh','收藏并开新桌','','primary');
 }else if(dialogMode==='compare'){
  if(!pinned)return;
  const current=working(),each=(d,label)=>`<article><div>${bowl(d,true)}</div><b>${label}</b><h3>${esc(dishName(d))}</h3><p>${esc(describeCuts(d))}</p><p>${esc(getAdvice(d,nPeople(),'').taste.title)}</p></article>`;
  title='两盘摆在一起看看';body=`<div class="duel">${each(pinned,'留住的版本')}${each(current,'现在的版本')}</div><p class="comparison-summary">${diffGroceries(pinned,current,nPeople())}</p>`;foot=button('usePin','用留住的版本','','secondary')+button('unpin','选现在这盘','','primary');
 }
 dialog.innerHTML=`<header class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2>${button('close',icon('close',20),'','round','aria-label="关闭窗口"')}</header><div class="dialog-body">${body}</div>${foot?`<div class="dialog-foot">${foot}</div>`:''}`;
}
let returnTarget=null;
function openDialog(mode,id=null){
 if(mode==='mealNote')feedback={};
 if(!dialog.open){const target=document.activeElement;returnTarget=target?.dataset?.do?{action:target.dataset.do,val:target.dataset.val||''}:null}
 dialogMode=mode;recipeIndex=id;noteIndex=0;noteOpen=false;
 renderDialog();dialog.setAttribute('aria-labelledby','dialog-title');if(!dialog.open)dialog.showModal();
 const nameInput=dialog.querySelector('#rename-form input');if(nameInput){nameInput.focus();nameInput.select()}
}
function closeDialog(){if(dialog.open)dialog.close()}
dialog.addEventListener('close',()=>{
 dialogMode='';const f=returnTarget;returnTarget=null;
 if(f)root.querySelector(`[data-do="${CSS.escape(f.action)}"][data-val="${CSS.escape(f.val)}"]`)?.focus({preventScroll:true});
});
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog()}});
dialog.addEventListener('kitchen-preview-form',e=>{
 if(e.target.id!=='rename-form')return;e.preventDefault();const value=e.target.elements.newName.value.trim().slice(0,32);if(!value)return;
 if(dialogMode==='renameTray'){
  const row=combinedRows()[recipeIndex];if(!row)return;
  const prev=snapshot();row.dish.name=value;if(row.dish.sweet)row.dish.sweet.name=value;
  Pastry.clearHistory();storeDraft();paint();openDialog('tray',recipeIndex);withUndo('菜名已更新',prev);return;
 }
 if(dialogMode==='tableName')state.table.name=value;else working().name=value;
 storeDraft();closeDialog();paint();notice('名字收好了');
});
document.addEventListener('change',e=>{
 const name=e.target.dataset.owned;if(!name||view==='gift')return;
 const row=tableGroceries(shoppingTable()).find(g=>g.name===name);if(!row)return;
 if(e.target.checked)state.owned[name]=row.qty;else delete state.owned[name];
 storeDraft();if(!dialog.open){paint();root.querySelector('[data-owned="'+CSS.escape(name)+'"]')?.focus({preventScroll:true});return;}const scroll=dialog.querySelector('.dialog-body').scrollTop;renderDialog();dialog.querySelector('.dialog-body').scrollTop=scroll;dialog.querySelector(`input[data-owned="${CSS.escape(name)}"]`)?.focus({preventScroll:true});
});
function newDraft(d=createDish()){
 state.editTray=null;
 window.KitchenAI?.resetConversation?.();askText='';askResult=null;state.draftRun=null;state.draftMemo=null;
 state.draft=cleanDish(d);state.active=state.draft.items[0]?.id||null;state.editing=null;adjustedSpice='';spiceGroup='usual';helpOpen=false;spicesOpen=false;noteIndex=0;noteOpen=false;pinned=null;
}
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||view!=='board'||!boardPanel||document.querySelector('dialog[open]')||e.defaultPrevented)return;
 const key=boardPanel;boardPanel='';paint();root.querySelector('[data-do="boardPanel"][data-val="'+key+'"]')?.focus({preventScroll:true});
});
function trackDraft(){
 if(!working().items.length)return;
 state.draftRun||=metrics.start();metrics.mark(state.draftRun,'generated');
}
function switchBoard(target) {
 const d=working(),mode=boardSlot(d);
 if(mode===target)return false;
 state.boards[mode]={draft:cleanDish(d),editTray:state.editTray,original:state.editing!==null&&state.table.dishes[state.editing]?JSON.stringify(cleanDish(state.table.dishes[state.editing])):null,run:state.draftRun,memo:state.draftMemo,active:state.active,reference:pinned,group:pantryGroup,page:pantryPage};
 restoreBoard(target);return true;
}
function restoreBoard(target) {
 const slot=state.boards[target];delete state.boards[target];
 newDraft(slot?.draft||{vessel:target==='oven'?'dessert':target,items:[]});
 if(slot){restoreParked(slot);pinned=slot.reference?.items?.length?cleanDish(slot.reference):null}
 pantryGroup=slot?.group||(target==='cup'?'orchard':'all');pantryPage=Number.isInteger(slot?.page)?slot.page:0;boardPanel=target==='oven'?'prep':'';
}
function restoreParked(parked){
 state.editTray=state.pastry.tray.some(r=>r.id===parked.editTray)?parked.editTray:null;
  state.editing=parked.original?state.table.dishes.findIndex(it=>JSON.stringify(cleanDish(it))===parked.original):null;
  if(state.editing===-1)state.editing=null;
  state.draftRun=parked.run||null;state.draftMemo=parked.memo||null;state.active=parked.active||state.draft.items[0]?.id||null;
}
function seasonNewDraft(d){
 state.draft=d;state.draftMemo=null;
}
function updateDraft(){noteIndex=0;pairOffset=0;storeDraft();paint()}
function removeDraftItem(id){
 const draft=working();
 if(!draft.items.some(item=>item.id===id))return;
 const previous=snapshot(),next=memory.release(draft,state.draftMemo);
 next.items=next.items.filter(item=>item.id!==id);
 delete next.milkCustard;
 if(next.items.length){
  if(next.technique&&!next.techniqueManual&&next.technique!==Tech.defaultFor(next))Tech.apply(next,Tech.defaultFor(next));
  seasonNewDraft(next);
  if(!next.items.some(item=>item.id===state.active))state.active=next.items.at(-1).id;
 }else{
  newDraft({...createDish(),vessel:vesselOf(draft)});
  state.editing=previous.editing;state.editTray=previous.editTray;
 }
 window.KitchenSound?.play('unpick');
 updateDraft();withUndo('已从这盘拿走'+ingredients[id].name,previous);
}
function launchDraft(d,msg,editing=null,people=null){
 const before=snapshot(),origin=view;if(people!==null)state.table.people=people;newDraft(d);state.editing=editing;if(editing===null)seasonNewDraft(state.draft);else state.draftMemo=state.tableMemos[editing]||null;if(editing!==null)state.draftRun=state.tableRuns[editing];trackDraft();storeDraft();go('board');withUndo(msg,before,origin);
}
function serve(){
 const d=working();if(!d.items.length)return;
 if(d.bake&&d.bake.stage!=='ready'){notice('请先在烤箱检查出炉。');return;}
 if((Sweet.active(d)||d.labSauce)&&window.KitchenDiners.conflicts(d).some(c=>c.type==='allergy')){notice('这道与已选食客的过敏原冲突，请换掉相关配料。');return;}
 const old=snapshot(),tableIndex=state.editing,trayId=state.editTray,updated=tableIndex!==null||!!trayId;
 const waiting=trayId&&state.pastry.tray.find(r=>r.id===trayId),dish=cleanDish(d);
 if(isDessert(dish)&&!dessertRemaining()&&!isDessert(waiting?.dish||state.table.dishes[tableIndex])){notice('每桌最多三份甜品，取走一份后可以再加。');return;}
 trackDraft();
 if(waiting){waiting.dish=dish;waiting.run=state.draftRun;waiting.memo=state.draftMemo;}
 else if(tableIndex!==null&&state.table.dishes[tableIndex]){
  const original=state.table.dishes[tableIndex];state.table.dishes[tableIndex]={...dish,loggedAt:original.loggedAt||1,journalId:original.journalId};
  state.tableMemos[tableIndex]=state.draftMemo;state.tableRuns[tableIndex]=state.draftRun;
 }else if(!waitForMeal(dish,{run:state.draftRun,memo:state.draftMemo})){notice('八个位置已满，请先开饭或取走一道。');return;}
 const from=root.querySelector('.board-side [data-board-art],.board-side [data-art],.board-side .sweet-art')?.getBoundingClientRect();
 const slot=boardSlot(d);closeDialog();delete state.boards[slot];restoreBoard(slot);
 Pastry.clearHistory();storeDraft();go('board');
 const index=tableIndex!==null?tableIndex:waiting?state.table.dishes.length+state.pastry.tray.indexOf(waiting):combinedRows().length-1;
 flyToTray(index,from);
 withUndo(updated?'「'+dishName(dish)+'」已更新':'「'+dishName(dish)+'」已放进备菜台',old,'board');
}
// v29：知乎链接摆一道。认出来就直接摆上桌（能撤销），认不出就说清楚差什么
document.addEventListener('kitchen-community-cook',event=>{
 const {title,url}=event.detail||{};
 const result=window.KitchenZhihu?.fromText(String(title||'')+' '+String(url||''));
 if(!result?.ok)return;
 launchDraft({...result.dish,name:result.name,source:{title:result.title,url:result.url,basis:'title'}},'已带上案板，可以继续调整食材和做法');
});
document.addEventListener('kitchen-find-select',e=>{const detail=e.detail;if(detail?.url)addFromZhihu((detail.title||'')+' '+detail.url);});
function addFromZhihu(text){
 const Z=window.KitchenZhihu,raw=String(text||'').trim();
 if(!Z||!raw)return false;
 if(!roomAvailable()){notice('备菜台已满，请先开饭或取走一道。');return false;}
 Z.previewImport(raw,selection=>{
  const rows=Array.isArray(selection)?selection:[selection];
  if(!rows.length||rows.length>roomAvailable()||!rows.every(r=>r?.ok))return false;
  const dishes=rows.map(r=>cleanDish({...r.dish,name:r.name,source:{url:r.url,title:r.title,basis:r.sourceBasis,dishName:r.name,author:r.author||'',snapshot:r.snapshot||''},baseDoses:controlAmounts(r.dish,2),origin:r.origin||r.dish.origin}));
  if(dishes.some(d=>!d.source||!d.items.length)||dishes.filter(isDessert).length>dessertRoom())return false;
  const prev=snapshot(),returnView=view;
  for(const dish of dishes){if(!waitForMeal(dish)){state=prev;return false;}}
  const key=d=>JSON.stringify([d.source.url,d.source.dishName||d.name]);
  const imported=new Set(dishes.map(key));
  state.sourceRecipes=[...structuredClone(dishes),...state.sourceRecipes.filter(d=>!imported.has(key(d)))].slice(0,120);
  Pastry.clearHistory();
  if(zhihuDraftText.trim()===raw)zhihuDraftText='';
  storeDraft();if(['zhcook','table','board'].includes(view))paint();else go('zhcook');
  withUndo((dishes.length===1?'「'+dishes[0].name+'」':'所选 '+dishes.length+' 道菜')+'已放进备菜台',prev,returnView);
  if(view==='zhcook')queueMicrotask(()=>document.querySelector('#zh-link:not(:disabled)')?.focus({preventScroll:true}));
  return true;
 },roomAvailable);
 return true;
}
document.addEventListener('input',e=>{if(e.target.id==='pantry-search'){
 pantryQuery=e.target.value;const shelf=e.target.closest('.board-shelf'),q=pantryQuery.trim();let hits=0;
 for(const node of shelf.querySelectorAll('.ingredient[data-name]')){node.hidden=!!q&&!node.dataset.name.includes(q);if(!node.hidden)hits++;}
 shelf.querySelector('.pantry-none').hidden=!!hits;return;
}if(e.target.id==='zh-link')zhihuDraftText=e.target.value});
document.addEventListener('paste',e=>{
 const t=e.target, main=t?.id==='zh-link', extra=t?.matches?.('[data-import-extra]');
 if(!main && !extra && (t?.closest?.('input,textarea,select,[contenteditable="true"]') || !['zhcook','table','board','kitchen','opening','diary','book'].includes(view)))return;
 const txt=window.KitchenZhihu?.clipboardInput(e.clipboardData);
 if(!txt || !extra && !window.KitchenZhihu.isLink(txt))return;
 if(main || extra){
  if(t.disabled)return;
  e.preventDefault();
  const clean=window.KitchenOrigin.sourceLayout(txt);
  t.setRangeText(clean,t.selectionStart,t.selectionEnd,'end');
  if(extra)return;
  zhihuDraftText=t.value;addFromZhihu(t.value);return;
 }
 e.preventDefault();addFromZhihu(txt);
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&e.target?.id==='zh-link'){e.preventDefault();addFromZhihu(e.target.value)}});
function saveCurrent(){
 if(!state.table.dishes.length)return;
 const list=listBook(),id=state.bookId||window.KitchenDesign.localId(),row={id,table:cleanTable(state.table),savedAt:Date.now()};
 try{localStorage.setItem(bookKey,JSON.stringify([row,...list.filter(r=>r.id!==id)]));state.bookId=id;storeDraft();window.KitchenSound?.play('stamp');notice('已收进收藏册，下次还能接着改');return true}
 catch{notice('收藏没存下来，请检查浏览器是否允许本地储存。')}
}
function replaceTable(t,id=null){
 if(t.dishes.length+state.pastry.tray.length+(state.pastry.job?1:0)>8){notice('备菜台还有菜，这份菜单放不下。请先开饭或移出几道。');return;}
 const prev=snapshot(),origin=view,next=cleanTable(t);archiveMeal();
 let slots=Math.max(0,window.KitchenDine.dessertLimit-state.pastry.tray.filter(r=>isDessert(r.dish)).length-Number(!!state.pastry.job));
 const deferred=[];
 next.dishes=next.dishes.filter(dish=>{
  if(!isDessert(dish))return true;
  if(slots>0){slots--;return true;}
  // The shared or archived menu stays intact. Keep any excess dessert for the following table.
  const prepId=window.KitchenDesign.localId();
  const waiting=cleanDish(dish);if(waiting.sweet)waiting.sweetId=prepId;
  deferred.push({id:prepId,dish:waiting,memo:null,run:null});return false;
 });
 state.table=next;state.pastry.tray.push(...deferred);
 state.tableRuns=[];state.tableMemos=[];state.onHand=[];state.owned={};state.offeredTable='';state.bookId=id;
 newDraft();storeDraft();go('table');
 withUndo(deferred.length?'已打开菜单，另有 '+deferred.length+' 份甜品留在备菜台':'已打开这桌菜单',prev,origin);
}
function flyIngredient(id,from){
 // v25：看山在场时，食材由看山的篮子来接（kitchen-pet.js），这里就不再飞一次
 if(!from||matchMedia('(prefers-reduced-motion: reduce)').matches||window.KitchenPet?.caught?.(id))return;
 const to=root.querySelector('.prep-head')?.getBoundingClientRect();if(!to||to.top>innerHeight)return;
 const ghost=document.createElement('img');ghost.src=window.KitchenPantry.image(id);ghost.alt='';ghost.className='fly-ingredient';document.body.append(ghost);
 ghost.style.left=from.left+from.width/2-25+'px';ghost.style.top=from.top+from.height/2-25+'px';
 const anim=ghost.animate([{transform:'translate(0,0) scale(.75)',opacity:1},{transform:`translate(${to.left+65-from.left-from.width/2}px,${to.top+15-from.top-from.height/2}px) scale(.3)`,opacity:0}],{duration:360,easing:'ease-out'});anim.onfinish=()=>ghost.remove();
}
function showChangedArt(){if(!matchMedia('(prefers-reduced-motion: reduce)').matches)root.querySelector('[data-art]')?.animate([{opacity:.78,transform:'scale(.985)'},{opacity:1,transform:'none'}],{duration:210})}
function setFlavor(v){
 const d=working(),custom=Object.entries(d.seasonings||{}).filter(([k,x])=>x!==(controlAmounts({...d,seasonings:{}},2)[k]||0)).map(([k])=>k);
 if(custom.length&&flavorConfirm.indexOf('\u0001'+v)<0){flavorConfirm='换成'+(v==='auto'?'按食材推荐':flavors[v]||'红烧')+'会替换你调过的'+custom.join('、')+'。再点一次确认。'+(d.sauce?'你调的那碗酱不受影响。':'')+'\u0001'+v;paint();return}
 flavorConfirm='';
 const prev=snapshot();working().flavor=v==='auto'?'':v;delete working().seasonings;state.draftMemo=null;adjustedSpice='';updateDraft();withUndo('口味换成'+(v==='auto'?'按食材推荐':flavors[v]||'红烧'),prev);
}
// ---------- v20：看山桌宠 ----------
// 每次重画案板后告诉看山“现在是什么样”，看山自己比对前后两版决定说什么；看山给的按钮通过 applyPatch 改案板，都能撤销。
let petEvent=null,petView='',servedAt=0,offeredMemory='';

function petCtx(){
 const d=askDish();
 return {room:view,onBoard:view==='board',people:nPeople(),table:{...state.table,dishes:combinedRows().map(r=>r.dish)},editing:state.editTray!==null?state.table.dishes.length+state.pastry.tray.findIndex(r=>r.id===state.editTray):state.editing,profile:window.KitchenNeeds.profile(d),
  taste:()=>{try{return vesselOf(d)==='plate'&&!Sweet.active(d)?getAdvice(d,nPeople(),'').taste:null}catch{return null}}};
}
function petSync(event){
 const P=window.KitchenPet;if(!P)return;
 if(view==='table'||view==='gift')window.KitchenDine?.mount(root,view==='gift'?gift:state.table,{fresh:petEvent?.a==='plate'||Date.now()-servedAt<6000});else window.KitchenDine?.unmount();
 const on=['board','diy','sweet'].includes(view);P.show(on);
 if(!on){petView=view;petEvent=null;return}
 if(view==='sweet'){if(petView!=='sweet'){petView='sweet';P.enterPage('sweet')}petEvent=null;return}
 if(view==='diy'){if(petView!=='diy'){petView='diy';P.enterPage('diy')}petEvent=null;return}
 if(petView!=='board'){petView='board';P.enter(working())}
 else P.observe(working(),event||petEvent);
 const board=working(),key=JSON.stringify(board);
 if(key!==offeredMemory){
  offeredMemory=key;
  const prior=state.draftMemo?null:memory.suggestion(board);
  if(prior){
   const c=prior.memo.changes[0],factor=nPeople()/2,qty=n=>+(n*factor).toFixed(2);
   P.say({key:'taste-memory:'+prior.stamp+':'+prior.memo.signature,mood:'think',target:'self',
    text:'上次吃「'+prior.origin+'」，你记了「'+prior.label+'」。今天也有'+prior.overlap+'，要照顾这个口味吗？例如'+c.name+'从 '+qty(c.before)+' 改成 '+qty(c.after)+' '+seasonings[c.name].unit+'。',
    actions:[{label:'采用这个口味',patch:{op:'tasteMemory',key,stamp:prior.stamp}}]},true);
  }
 }
 petEvent=null;
}
function applyPatch(p){
 if(!p||view!=='board')return;const d=working(),fields={cut:'cuts',method:'methods',prep:'preps'};
 switch(p.op){
 case 'tasteMemory':{
  if(JSON.stringify(d)!==p.key)return;
  const prior=memory.suggestion(d);if(!prior||prior.stamp!==p.stamp)return;
  const prev=snapshot();state.draft=prior.dish;state.draftMemo=prior.memo;
  updateDraft();withUndo('已按上次的反馈调味',prev);break;
 }
 case 'mealAdd':{
  const extra=window.KitchenMealPair.sideDish(p,d,petCtx());
  if(!extra){window.KitchenPet.refresh();return}
  const prev=snapshot();if(!waitForMeal(extra)){notice('备菜台已满，请先开饭或取走一道。');return;}
  Pastry.clearHistory();storeDraft();paint();window.KitchenPet.say({key:'meal-ready:'+Date.now(),mood:'happy',target:'self',text:'「'+extra.name+'」已放进备菜台，一会儿一起开饭。'});
  withUndo('已把「'+extra.name+'」放进备菜台',prev);break;
 }
 case 'mealRepair':{
  if(window.KitchenMealPair.repairAvailable(p,d,petCtx()))applyPatch(p.action);
  break;
 }
 case 'usePairing':{
  if(p.key!==JSON.stringify(d)||!p.dish||!p.dish.items?.length)return;
  const prev=snapshot();state.draft=cleanDish(p.dish);state.draftMemo=null;
  if(!state.draft.items.some(i=>i.id===state.active))state.active=state.draft.items[0]?.id;
  askResult=null;adjustedSpice='';trackDraft();updateDraft();showChangedArt();
  receipt(p.label||'已采用看山推荐的做法',prev);break;
 }
 case 'add':{
  if(!Object.hasOwn(ingredients,p.id)||d.items.some(i=>i.id===p.id)||Sweet.active(d))return;
  const g=ingredients[p.id],prev=snapshot(),next=memory.release(d,state.draftMemo);
  for(const a of p.also||[]){const it=next.items.find(i=>i.id===a.id);if(it&&ingredients[a.id][fields[a.field]]?.some(o=>o.id===a.value))it[a.field]=a.value}
  next.items.push({id:p.id,cut:g.cuts.some(c=>c.id===p.cut)?p.cut:g.cuts[0].id,method:g.methods.some(m=>m.id===p.method)?p.method:g.methods[0].id,prep:'none'});
  delete next.milkCustard;if(next.vessel)window.KitchenVessel.normalize(next);seasonNewDraft(next);
  if(['pot','plate'].includes(vesselOf(next))&&!next.sweet&&!next.bake){
   const t=next.techniqueManual?next.technique:Tech.defaultFor(next);
   Tech.apply(next,t,t===next.technique?[next.items.at(-1)]:next.items);
  }state.active=p.id;trackDraft();updateDraft();showChangedArt();
  withUndo('看山帮你加了'+g.name+((p.also||[]).length?'，顺手调了做法':''),prev);break;
 }
 case 'set':{
  const it=d.items.find(i=>i.id===p.id),opts=ingredients[p.id]?.[fields[p.field]],opt=opts?.find(o=>o.id===p.value);if(!it||!opt)return;
  const prev=snapshot();it[p.field]=p.value;if(p.tip)d.tips=[...new Set([...(d.tips||[]),p.tip])].slice(0,8);state.active=p.id;
  if(state.draftMemo){const changed=memory.refresh(d,state.draftMemo);state.draft=changed.dish;state.draftMemo=changed.memo}
  updateDraft();showChangedArt();receipt(ingredients[p.id].name+'：改成'+opt.name,prev);break;
 }
 case 'remove':removeDraftItem(p.id);break;
 case 'swap':{
  const i=d.items.findIndex(x=>x.id===p.from);if(i<0||!Object.hasOwn(ingredients,p.to)||d.items.some(x=>x.id===p.to))return;
  const prev=snapshot(),next=structuredClone(d),rest={...next,items:next.items.filter(x=>x.id!==p.from)};
  const fit=window.KitchenPairing.fitMethod(p.to,rest,window.KitchenNeeds.profile(d)),g=ingredients[p.to];
  next.items[i]={id:p.to,cut:g.cuts.some(c=>c.id===p.cut)?p.cut:fit.cut,method:g.methods.some(m=>m.id===p.method)?p.method:fit.method,prep:'none'};if(next.vessel)window.KitchenVessel.normalize(next);
  state.draft=cleanDish(next);state.active=p.to;askResult=null;updateDraft();showChangedArt();withUndo(ingredients[p.from].name+'换成了'+ingredients[p.to].name,prev);break;
 }
 case 'setAside':{
  // 退回：合不来的那几样回到篮子里，看山记在“待会儿再用”，下一道开始时会提起。
  const move=d.items.filter(i=>(p.move||[]).includes(i.id)),keepIds=new Set(p.keep||[]);
  if(!move.length||Sweet.active(d))return;
  const prev=snapshot(),next=memory.release(d,state.draftMemo);
  next.items=next.items.filter(i=>keepIds.has(i.id));
  if(p.add&&Object.hasOwn(ingredients,p.add.id)&&!next.items.some(i=>i.id===p.add.id)){const g=ingredients[p.add.id];next.items.push({id:p.add.id,cut:g.cuts.some(c=>c.id===p.add.cut)?p.add.cut:g.cuts[0].id,method:g.methods.some(m=>m.id===p.add.method)?p.add.method:g.methods[0].id,prep:'none'})}
  if(!next.items.length)return;
  window.KitchenLater.add(move,[...keepIds]);
  delete next.milkCustard;if(next.vessel)window.KitchenVessel.normalize(next);seasonNewDraft(next);
  if(['pot','plate'].includes(vesselOf(next))&&!next.sweet&&!next.bake){
   const t=next.techniqueManual?next.technique:Tech.defaultFor(next);
   Tech.apply(next,t,t===next.technique?[next.items.at(-1)]:next.items);
  }
  state.active=p.add?.id||next.items.at(-1).id;askResult=null;adjustedSpice='';updateDraft();showChangedArt();
  withUndo(move.map(i=>ingredients[i.id].name).join('、')+'先退回篮子，看山记着',prev);break;
 }
 case 'laterDrop':window.KitchenLater.take(p.id);window.KitchenPet.refresh();break;
 case 'split':{
  // 拆成两道：一拨留在案板（可以顺手加进看山推荐的那样），另一拨作为单独一道先端上餐桌。
  const move=d.items.filter(i=>(p.move||[]).includes(i.id)),keepIds=new Set(p.keep||[]);
  if(!move.length||Sweet.active(d))return;
  if(!roomAvailable()){notice('备菜台已满，先腾个位置再拆。');return}
  const prev=snapshot(),next=memory.release(d,state.draftMemo);
  const moved=cleanDish({items:next.items.filter(i=>(p.move||[]).includes(i.id)),flavor:next.flavor,vessel:next.vessel,forWhom:next.forWhom});
  next.items=next.items.filter(i=>keepIds.has(i.id));
  if(p.add&&Object.hasOwn(ingredients,p.add.id)&&!next.items.some(i=>i.id===p.add.id)){const g=ingredients[p.add.id];next.items.push({id:p.add.id,cut:g.cuts.some(c=>c.id===p.add.cut)?p.add.cut:g.cuts[0].id,method:g.methods.some(m=>m.id===p.add.method)?p.add.method:g.methods[0].id,prep:'none'})}
  if(!next.items.length||!moved.items.length)return;
  if(!waitForMeal(moved))return;Pastry.clearHistory();
  delete next.milkCustard;delete next.seasonings;delete next.sauce;if(next.vessel)window.KitchenVessel.normalize(next);seasonNewDraft(next);
  if(['pot','plate'].includes(vesselOf(next))&&!next.sweet&&!next.bake){
   const t=next.techniqueManual?next.technique:Tech.defaultFor(next);
   Tech.apply(next,t,t===next.technique?[next.items.at(-1)]:next.items);
  }
  state.active=p.add?.id||next.items.at(-1).id;askResult=null;adjustedSpice='';updateDraft();showChangedArt();
  withUndo('拆成两道：'+moved.items.map(i=>ingredients[i.id].name).join('、')+'先放进备菜台',prev);break;
 }
 case 'flavor':if(Object.hasOwn(flavors,p.value)||p.value==='braise'&&vesselOf(d)==='pot')setFlavor(p.value);break;
 case 'tip':{if(!window.KitchenKnowledge.card(p.id))return;const prev=snapshot();d.tips=[...new Set([...(d.tips||[]),p.id])].slice(0,8);updateDraft();withUndo('这条知乎经验记进做法了',prev);break}
 case 'do':{const t=document.createElement('button');t.type='button';t.hidden=true;t.dataset.do=p.action;t.dataset.val=p.val??'';document.body.append(t);t.click();t.remove();break}
 case 'chat':window.KitchenPet.openChat(true);break;
 }
}
window.KitchenDine?.configure({bowl:(d,c)=>bowl(d,c),plan:(d,p)=>makePlan(d,p),taste:(d,p)=>getAdvice(d,p,'').taste});
const slipPresets={lean:'减脂少油',kids:'给小朋友吃',bold:'下饭重口',fast:'15分钟搞定'};
function slipPartners(d){
 const profile=window.KitchenNeeds.profile(d);
 return window.KitchenPairing.pairOptions(d,profile).filter(r=>r.id&&availableOnBoard(r.id,d)&&!d.items.some(i=>i.id===r.id)).slice(0,3);
}
function suggestedTechnique(d){
 if(Tech.warning(d))return Tech.defaultFor(d);
 return d.techniqueManual&&d.technique?d.technique:Tech.defaultFor(d);
}
function slipModel(mode){
 const d=askDish(),actions=[],model=(tag,text,extra='')=>({tag,text,actions,extra});
 if(view!=='board'){
  actions.push({id:'board',label:'去案板',primary:true});
  return model('看山便签',view==='sweet'?'想问甜品做法，直接写给我。要搭一盘菜，也可以回来挑食材。':'想试一道自己的菜？去案板挑食材，我来帮你搭。');
 }
 if(!d.items.length){actions.push({id:'pick',label:'去挑食材',primary:true});return model('第一样食材','先挑一样今天想吃的，我再帮你找搭档。')}
 const plan=makePlan(d,nPeople()),savory=['plate','pot'].includes(vesselOf(d))&&!Sweet.active(d)&&!d.bake;
 if(mode==='source'){
  const ref=window.KitchenKnowledge.verifiedFor(d,plan)[0];
  const school=!!root.querySelector('.school-switch');
  if(school)actions.push({id:'school',label:'切换流派',primary:true});
  const proof=ref?{...ref.source,quote:ref.quote}:school&&vesselOf(d)==='plate'&&(!d.technique||d.technique==='stirfry')?Engine.info(d.school||Engine.schools[0]):null;
  return proof?model('已核知乎原句','“'+proof.quote+'”','<details><summary>完整原句</summary><blockquote>'+esc(proof.quote)+'</blockquote></details><a class="slip-source" target="_blank" rel="noopener noreferrer" href="'+esc(proof.url)+'">'+esc(proof.author)+' · '+esc(proof.title)+'</a>'):model('知乎经验','这道菜目前没有匹配的已核原句。');
 }
 if(!savory&&mode==='taste')return model('看山便签','这四种口味适用于盘菜和汤。你可以在下方问我这份饮品或甜点的做法。');
 if(mode==='taste'){
  for(const [id,label] of Object.entries(slipPresets))actions.push({id:'preset:'+id,label});
  return model('口味小签',Tech.warning(d)||'选一种，我会把做法和调料用量一起调好。');
 }
 if(mode==='partners'||d.items.length===1){
  if(!Sweet.active(d)&&!d.bake)for(const r of slipPartners(d))actions.push({id:'partner:'+r.id,label:'＋ '+(ingredients[r.id]?.name||r.label)});
  return model('食材搭档',actions.length?'这几样都能和案板上的食材一起做。点一下就加进去。':'这份搭配可以直接做。想换一种，告诉我你手边还有什么。');
 }
 if(!savory)return model('看山便签','这一份已经配好了。想调整口感或用量，可以直接问我。');
 const t=suggestedTechnique(d),next=structuredClone(d);Tech.apply(next,t);
 actions.push({id:'technique',label:'一键用到案板',primary:true});
 return model('看山推荐 · '+Tech.labels[t],Tech.warning(d)||describeCuts(next)+'。');
}
function slipAction(action){
 if(action==='board'){window.KitchenPet.closeChat(false);go('board');return}
 if(view!=='board')return;
 if(action==='pick'||action==='school'){
  window.KitchenPet.closeChat(false);
  const el=root.querySelector(action==='pick'?'#pantry-search':'.school-switch summary');
  if(action==='school'&&el)el.parentElement.open=true;
  el?.scrollIntoView({block:'center'});el?.focus({preventScroll:true});return;
 }
 const d=working();
 if(action.startsWith('partner:')){
  const r=slipPartners(d).find(r=>'partner:'+r.id===action);if(r)applyPatch(r.patch);return;
 }
 if(!d.items.length||!['plate','pot'].includes(vesselOf(d))||Sweet.active(d)||d.bake)return;
 const prev=snapshot(),priorWarning=Tech.warning(d);
 let message='';
 const originalTechnique=d.technique;
 if(action==='technique'){
  const t=suggestedTechnique(d);Tech.apply(d,t);d.techniqueManual=true;message='已按'+Tech.labels[t]+'调整切法和下锅方式';
 }else{
  const id=action.split(':')[1];if(!Object.hasOwn(slipPresets,id))return;
  if(id==='fast'){
   const tough=d.items.some(i=>['brisket','ribs','belly','lambribs'].includes(i.id)||/牛腩|牛腱|排骨|五花/.test(i.part||ingredients[i.id].name));
   Tech.apply(d,vesselOf(d)==='pot'?'soup':tough?'braise':'stirfry');
  }else if(id==='kids'&&vesselOf(d)==='plate'&&Tech.defaultFor(d)!=='braise')Tech.apply(d,'steam');
  if(!d.technique)Tech.apply(d,Tech.defaultFor(d));
  d.techniqueManual=true;d.flavor=id==='bold'?'soy':'light';d.seasonings={};
  const amounts=controlAmounts(d,2);
  d.seasonings={...amounts,...(id==='bold'?{生抽:10,大蒜:6}:id==='lean'?{食用油:2,盐:0.5,小米椒:0}:id==='kids'?{食用油:2,盐:0.5,小米椒:0,豆瓣酱:0}:{食用油:4,盐:1})};
  message='已调成「'+slipPresets[id]+'」'+(id==='fast'?'，这道预计 '+makePlan(d,nPeople()).minutes+' 分钟':'');
 }
 if(originalTechnique!==d.technique&&d.source&&d.name===d.source.dishName)d.name='';
 state.draftMemo=null;askResult=null;updateDraft();withUndo(message,prev);
 return {message,hint:Tech.warning(d)||(priorWarning?'原切法提醒：'+priorWarning:'')};
}
window.KitchenPet.configure({
 apply:applyPatch,dish:askDish,ctx:petCtx,slipModel,slipAction,ask:askFor,askResponse:petAskResponse,
 status:()=>window.KitchenAI.agentMode()==='model'?'在线模型 · 可查知乎经验':window.KitchenAI.agentMode()==='local'||!window.KitchenAI.agentEndpoint()?'本地资料模式 · 可查知乎经验':'可查知乎经验、结合案板回答',
 needsChanged:()=>{askResult=null;paint()}
});
document.addEventListener('keydown',e=>{
 const menu=root.querySelector('.mast-menu[open]');
 if(e.key==='Escape'&&menu){menu.open=false;menu.querySelector('summary').focus({preventScroll:true});e.preventDefault()}
});
document.addEventListener('click',async e=>{
 const menu=root.querySelector('.mast-menu[open]');
 if(menu&&(!menu.contains(e.target)||e.target.closest('[data-guide]')))menu.open=false;
 if(e.target.closest('.skip')){e.preventDefault();root.querySelector('#main-content')?.focus();return}
 const b=e.target.closest('button[data-do]');if(!b||b.disabled)return;
 if(b.matches('.mast-chat')){window.KitchenPet.openChat(false,b);return}
 if(b.matches('.picked-remove')){
  const list=b.closest('.board-picked');
  const index=Array.from(list.querySelectorAll('.picked-remove')).indexOf(b),offset=list.scrollLeft;
  queueMicrotask(()=>{
   const shelf=root.querySelector('.shelf-dock.is-visible .board-shelf')||root.querySelector('[data-board-shelf]');
   const row=shelf?.querySelector('.board-picked');if(!row)return;
   row.scrollLeft=offset;
   if(e.detail!==0)return;
   const buttons=row.querySelectorAll('.picked-remove');
   const next=buttons[Math.min(index,buttons.length-1)]||shelf.querySelector('.shelf-find,#pantry-search');
   next?.focus({preventScroll:true});
   if(buttons.length && next){
    const box=next.getBoundingClientRect(),limit=row.getBoundingClientRect();
    row.scrollLeft+=Math.min(0,box.left-limit.left)+Math.max(0,box.right-limit.right);
   }
  });
 }
 const a=b.dataset.do,v=b.dataset.val,d=working(),item=currentItem();petEvent={a,v};
 if(a==='bakeMaterial'||a==='bakePick'){
  const isMaterial=a==='bakeMaterial';
  if(isMaterial?!bakeKit.materials.includes(v):!Object.hasOwn(bakeKit.recipes,v))return;
  const before=snapshot(),priorEgg=d.items.length===1&&d.items[0].id==='egg';
  const switched=switchBoard('oven'),oven=working();
  if(oven.bake && oven.bake.stage!=='weigh'){
   storeDraft();paint();notice('已回到这炉甜点，出炉后可以再做下一份。');return;
  }
  if(isMaterial){
   const ids=oven.bake?oven.items.map(i=>i.id):priorEgg?['egg']:[];
   const remove=!switched&&ids.includes(v);
   bakeKit.setMaterials(oven,remove?ids.filter(id=>id!==v):[...ids,v]);
   if(remove)window.KitchenSound?.play('unpick');else window.KitchenMaterialSounds?.add(v);
  }else bakeKit.setup(oven,v);
  pantryPage=0;pantryGroup='bake';boardPanel='prep';state.active=oven.items.at(-1)?.id||null;
  trackDraft();updateDraft();withUndo(isMaterial?'烘焙案板已更新':'已按配方取好烘焙原料',before);return;
 }
 if(a==='sweetToggle'&&!Sweet.active(d)&&Sweet.pantry[v]?.kind==='board'){
  const before=snapshot();switchBoard('dessert');const bowl=working();
  if(!bowl.items.some(it=>it.id===v))bowl.items.push(Sweet.item(v));
  window.KitchenMaterialSounds?.add(v);state.active=v;boardPanel='prep';trackDraft();updateDraft();withUndo('已把'+Sweet.pantry[v].name+'放进甜品碗',before);return;
 }
 if(d.bake && ['bakeMix','bakeStart','bakeFinish'].includes(a)){
  if(window.KitchenBaking.transition(d,a,v)){trackDraft();updateDraft();}return;
 }
 if(a==='vessel'&&v==='dessert'&&Pastry){go('sweet');return}
 if(a==='vessel'||a==='sweetMode'||(view!=='fridge'&&a==='fridgeAisle'&&Object.hasOwn(Sweet.groups,v))){
  const target=a==='vessel'?(v==='mix'?'dessert':v):a==='sweetMode'&&Sweet.active(d)?'plate':'dessert';
  if(!Object.hasOwn(window.KitchenVessel.vessels,target))return;
  const previous=snapshot(),switched=switchBoard(target);
  if(a==='fridgeAisle'){pantryGroup=v;pantryPage=0}
  storeDraft();go('board');if(switched)withUndo('已切换到'+(target==='dessert'?'一碗甜品':window.KitchenVessel.vessels[target].name),previous);return;
 }

 if(view==='fridge'&&a.startsWith('fridge')){fridgeAction(a,v);return}
 switch(a){
 case 'browsePublic':Sweet.browse(v);break;
 case 'labBrowse':Lab.open(null);break;
 case 'labApply':Lab.open(d,sc=>{const prev=snapshot();d.labSauce=sc;delete d.sauce;delete d.dip;updateDraft();withUndo('用量和步骤已带回案板',prev)});break;
 case 'sweetGroup':if(Object.hasOwn(Sweet.groups,v)){pantryGroup=v;pantryPage=0;paint()}break;
 case 'sweetToggle':{const f=Sweet.pantry[v];if(!Sweet.active(d)||f?.kind!=='board')break;const prev=snapshot(),has=d.items.some(i=>i.id===v);state.active=has?d.items.find(i=>i.id!==v)?.id||null:v;d.items=has?d.items.filter(i=>i.id!==v):[...d.items,Sweet.item(v)];if(has)window.KitchenSound?.play('unpick');else window.KitchenMaterialSounds?.add(v);trackDraft();updateDraft();withUndo((has?'移除':'加上')+f.name,prev);break;}
 case 'sweetPreset':{const pick=Sweet.sets.find(s=>s.id===v);if(!pick||!Sweet.active(d))break;const prev=snapshot();d.items=pick.items.map(Sweet.item);delete d.sweetSauce;d.sweetDose=1;d.name='';trackDraft();updateDraft();withUndo('已采用'+pick.name,prev);break;}
 case 'sweetSauce':{if(!Sweet.active(d)||v&&!Sweet.sauces.some(s=>s.id===v))break;const prev=snapshot();if(v!==d.sweetSauce){if(v)window.KitchenMaterialSounds?.add(v,v==='passionmango'?'liquid':'paste');else window.KitchenSound?.play('unpick');}d.sweetSauce=v;d.sweetDose=1;updateDraft();withUndo('淋酱与采购量已更新',prev);break;}
 case 'pantryPage':pantryPage+=Number(v)||0;paint();break;
 case 'boardPanel':boardPanel=v;window.KitchenSound?.play(boardPanel==='preview'&&vesselOf(d)==='cup'&&d.items.length?'blend':'paper');paint();break;
 case 'marinade':case 'dip':{
  const target=a==='marinade'?d.items.find(i=>i.id===v):d;
  if(!target||(a==='marinade'?target.prep!=='marinate':vesselOf(d)!=='plate'||!d.items.length))break;
  const item=a==='marinade'?{id:v,cut:target.cut,name:ingredients[v].name,image:window.KitchenPantry.image(v)}:{id:'dish',name:dishName(d)};
  window.KitchenBoardFlavor.open({kind:a,item,saved:target[a],trigger:b,onSave:raw=>{
   const prev=snapshot(),mix=window.KitchenDesign.cleanBoardMixture(raw,a);
   if(mix){target[a]=mix;if(a==='dip'){delete d.sauce;delete d.labSauce}}else delete target[a];
   updateDraft();withUndo(a==='dip'?'蘸料已更新':'腌料已更新',prev);
  }});break;
 }

 case 'addin':{
  if(vesselOf(d)!=='cup'||!Object.hasOwn(window.KitchenVessel.addins,v)||d.items.some(i=>i.id===v))return;
  const prev=snapshot(),set=new Set(d.addins||[]);if(set.has(v))set.delete(v);else set.add(v);
  if(set.has(v))window.KitchenMaterialSounds?.add(v);else window.KitchenSound?.play('unpick');d.addins=window.KitchenVessel.cleanAddins([...set]);updateDraft();showChangedArt();withUndo((set.has(v)?'杯里加了':'杯里拿掉了')+window.KitchenVessel.addins[v].name,prev);break;
 }
 case 'forWhom':{
  const p=window.KitchenDiners.list().find(x=>x.id===v);if(!p)break;const prev=snapshot(),list=d.forWhom||[];
  const on=list.some(x=>x.id===v);d.forWhom=on?list.filter(x=>x.id!==v):[...list,window.KitchenDiners.snapshot(p)];if(!d.forWhom.length)delete d.forWhom;
  updateDraft();withUndo(on?'这道不算'+p.name+'的了':'这道按'+p.name+'的口味来',prev);break;
 }
 case 'dinerAdd':window.KitchenDiners.open();break;
 case 'sauce':{
  if(!d.items.length)break;
  window.KitchenSauceTable.open(d,nPeople(),{name:dishName(d),onApply:sauce=>{const prev=snapshot();working().sauce=sauce;delete working().labSauce;delete working().dip;flavorConfirm='';updateDraft();showChangedArt();withUndo('这碗酱用在菜上了，设计卡也记下了',prev)}});break;
 }
 case 'dropSauce':{const prev=snapshot();delete d.sauce;updateDraft();withUndo('不用这碗酱了',prev);break}
 case 'dropConflict':{
  const [kind,id]=String(v).split(':'),prev=snapshot();
  if(kind==='item'){removeDraftItem(id);break}
  if(kind==='jar'&&d.sauce?.spoons?.[id]){delete d.sauce.spoons[id];if(!Object.keys(d.sauce.spoons).length)delete d.sauce;else d.sauce.story=''}
  if(kind==='addin')d.addins=(d.addins||[]).filter(a=>a!==id);
  updateDraft();withUndo('已去掉',prev);break;
 }
 case 'cook':{if(!d.items.length&&vesselOf(d)!=='cup')break;window.KitchenCook.open(draftPlan());break}

 case 'cookDish':{const t=tableShown(),dish=t?.dishes[Number(v)];if(dish)window.KitchenCook.open(makePlan(dish,t.people));break}
 case 'askSwap':{
  const cur=askResult?.result;if(!cur?.swap)break;const g=ingredients[cur.swap.to],dish=structuredClone(cur.dish);
  const i=dish.items.findIndex(x=>x.id===cur.swap.from);if(i<0||dish.items.some(x=>x.id===cur.swap.to))break;
  dish.items[i]={id:cur.swap.to,cut:g.cuts[0].id,method:(g.methods.find(m=>['stir','poach','sear'].includes(m.id))||g.methods[0]).id,prep:'none'};
  if(dish.vessel)window.KitchenVessel.normalize(dish);
  const prev=snapshot();state.draft=cleanDish(dish);state.active=cur.swap.to;askResult=null;updateDraft();withUndo('换成了'+g.name+'，快多了',prev);askFor(askText);break;
 }
 case 'holdDish':serve();break;
 case 'switchBoardMode':if(v!==view&&['board','zhcook'].includes(v))go(v,true);break;
 case 'nav':go(v);break;
 case 'spotDish':{if(view==='table'||view==='gift'){const card0=document.getElementById('dish-card-'+v);card0?.classList.remove('is-flash');void card0?.offsetWidth;card0?.classList.add('is-flash');if(window.KitchenDine?.eat(Number(v)))break}const card=document.getElementById('dish-card-'+v);if(card){card.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});card.classList.remove('is-flash');void card.offsetWidth;card.classList.add('is-flash');card.querySelector('button')?.focus({preventScroll:true})}break;}
 case 'browseKnowledge':{window.KitchenKnowledge.chooseFrom(b);go('knowledge');break}
 case 'appendMeal':applyFridgePlan('append');break;
 case 'newMeal':applyFridgePlan('new');break;
 case 'close':closeDialog();break;
 case 'clearHistory':{
  if(!confirm('清空这台浏览器里一起厨房的草稿、日记、收藏、挑战进度和偏好？'))break;
  try{window.KitchenLocalSession.clearGame()}catch{notice('浏览器没有允许清理本地存储。');break}
  const fresh=new URL(location.href);fresh.search='';fresh.hash='kitchen';previewHistory.replaceState(null,'',fresh.href);location.reload();break;
 }
 case 'undo':{const previous=undo;undo=null;editReceipt=null;previous?.();break}
 case 'undoEdit':{if(editReceipt?.key!==editKey())break;state=editReceipt.previous;editReceipt=null;pinned=state.reference;storeDraft();paint();notice('已撤销这次调整');break}
 case 'people':{
  if(view==='fridge'){const count=peopleCount(fridgePeople()+Number(v));if(demoFridge)demoFridge.people=count;else{state.fridgeServings=count;storeDraft()}paint();break}
  const prev=snapshot();state.table.people=peopleCount(nPeople()+Number(v));storeDraft();paint();receipt('这餐改为 '+nPeople()+' 人份',prev);break;
 }
 case 'ingredient':{
  if(!Object.hasOwn(ingredients,v)||!availableOnBoard(v,d))return;const wasIn=d.items.some(i=>i.id===v),from=b.getBoundingClientRect(),g=ingredients[v];
  if(wasIn){removeDraftItem(v);break}
  const prev=snapshot(),next=memory.release(d,state.draftMemo);
  next.items.push({id:v,cut:g.cuts[0].id,method:g.methods[0].id,prep:'none'});delete next.milkCustard;if(next.vessel)window.KitchenVessel.normalize(next);seasonNewDraft(next);
  if(['pot','plate'].includes(vesselOf(next))&&!next.sweet&&!next.bake){
   const t=next.techniqueManual?next.technique:Tech.defaultFor(next);
   Tech.apply(next,t,t===next.technique?[next.items.at(-1)]:next.items);
  }
  state.active=v;boardPanel='prep';rememberIngredient(v);trackDraft();updateDraft();withUndo((next.vessel==='cup'?'杯里加了':'这盘加了')+g.name,prev);
  window.KitchenMaterialSounds?.add(v);
  flyIngredient(v,from);
  break;
 }
 case 'prepChip':{expandedIngredient=expandedIngredient===v&&state.active===v?'':v;state.active=v;paint();break}
 case 'editIngredient':if(d.items.some(i=>i.id===v)){state.active=v;expandedIngredient=v;boardPanel='prep';updateDraft()}break;
 case 'removeItem':removeDraftItem(v);break;
 case 'sample':launchDraft(boardSample(vesselOf(d)),'这份搭配已放上案板');break;
 case 'technique':{
  if(!Object.hasOwn(Tech.labels,v)||vesselOf(d)!=='plate'||v==='soup')break;
  const prev=snapshot();Tech.apply(d,v);d.techniqueManual=true;
  if(d.source&&d.name===d.source.dishName)d.name='';
  updateDraft();withUndo('已按'+Tech.labels[v]+'调整切配和做法',prev);break;
 }
 case 'cut':case 'prep':case 'method':{
  if(!item||item[a]===v)break;
  const g=ingredients[item.id],opts=g[{cut:'cuts',method:'methods',prep:'preps'}[a]],option=opts.find(x=>x.id===v);if(!option)break;
  const prev=snapshot(),before=opts.find(x=>x.id===item[a])?.name||'',oldPlan=draftPlan();
  if(a==='cut')window.KitchenSound?.play('chop');
  if(a==='method'){const cue={sear:'sizzle',stir:'sizzle',pan:'sizzle',roast:'oven-in',simmer:'simmer',blanch:'simmer',poach:'simmer',whitecut:'simmer',steam:'simmer'}[v]||'paper';window.KitchenSound?.play(cue);}
  item[a]=v;if(a==='cut'&&['soup','braise'].includes(d.technique)&&['strips','slices'].includes(v)&&['pork','beef','chicken','lamb','belly'].includes(item.id))item.method='poach';if(a==='prep'&&v!=='marinate')delete item.marinade;if(state.draftMemo){const changed=memory.refresh(d,state.draftMemo);state.draft=changed.dish;state.draftMemo=changed.memo}updateDraft();showChangedArt();const plan=draftPlan(),delta=plan.steps.find(step=>!oldPlan.steps.some(s=>s.title===step.title&&s.text===step.text));
  const msg=g.name+'：'+before+' → '+option.name;
  const from=oldPlan.seasoningAmounts.食用油||0,to=plan.seasoningAmounts.食用油||0;
  const line=a==='method'?(from!==to?'这盘用油 '+from+' → '+to+' 毫升':'这盘仍用 '+to+' 毫升油'):(delta?.title||'');
  receipt(msg,prev,msg+(line?' · '+line:''));break;
 }
 case 'flavor':setFlavor(v);break;
 case 'boardResetAmount':{const target=d.items.find(i=>i.id===v);if(target){const prev=snapshot();delete target.amount;updateDraft();receipt('已恢复推荐用量',prev)}break}
 case 'spices':spicesOpen=!spicesOpen;paint();break;
 case 'resetSpices':{const prev=snapshot();adjustedSpice='';delete d.seasonings;state.draftMemo=null;updateDraft();withUndo('已恢复这盘口味的默认用量',prev);break}
 case 'moreSpice':case 'lessSpice':{
  if(!seasonings[v])return;
  const qty=controlAmounts(d,2)[v]||0,delta=(a==='moreSpice'?1:-1)*seasonings[v].step;
  changeDose(v,qty+delta);break;
 }
 case 'pantryGroup':pantryQuery='';if(Object.hasOwn(ingredientGroups,v)){
  if(v==='bake'&&state.boards.oven?.draft.bake){switchBoard('oven');storeDraft()}
  pantryGroup=v;pantryPage=0;paint()
 }break;
 case 'spiceGroup':if(Object.hasOwn(spiceGroups,v)){spiceGroup=v;paint()}break;
 case 'openMix':boardPanel='seasoning';spicesOpen=true;paint();root.querySelector('#inline-taste')?.scrollIntoView({block:'center'});break;
 case 'pairAdvice':applyPair(v);break;
 case 'tasteFix':{
  const f=getAdvice().taste.fix;if(!f)break;const prev=snapshot();state.draft=cleanDish(f.dish);adjustedSpice='';updateDraft();withUndo(f.label,prev);break;
 }
 case 'rememberSalt':{
  const next=rememberedChange(d,recall(d));if(!next)break;const prev=snapshot();state.draft=cleanDish(next);adjustedSpice='';updateDraft();withUndo('按上次的口味减了一点咸味料',prev);break;
 }
 case 'mealNote':openDialog('mealNote',Number(v));break;
 case 'pickTaste':{
  if(!memory.choices(state.table.dishes[recipeIndex]).some(c=>c.id===v&&!c.disabled))break;
  feedback.choice=v;renderDialog();dialog.querySelector('[data-do="pickTaste"][data-val="'+CSS.escape(v)+'"]')?.focus({preventScroll:true});break;
 }
 case 'restoreTaste':{
  const prev=snapshot();
  if(view==='table'&&v!==''){const i=Number(v);if(!state.tableMemos[i])break;state.table.dishes[i]={...memory.restore(state.table.dishes[i],state.tableMemos[i]),loggedAt:state.table.dishes[i].loggedAt||1};state.tableMemos[i]=null}
  else{if(!state.draftMemo)break;state.draft=memory.restore(d,state.draftMemo);state.draftMemo=null}
  updateDraft();withUndo('已还原这次调味',prev);break;
 }
 case 'recordMeal':recordJournal();break;
 case 'inspirations':if(Sweet.active(d)){const list=root.querySelector('.sweet-presets');if(list){list.open=true;list.scrollIntoView({block:'center'});list.querySelector('summary')?.focus();}}else openDialog('inspirations');break;
 case 'chooseCombo':{
  const p=matchingIdeas().find(c=>c.id===v);if(!p)break;
  const next=inspirationDraft(p);closeDialog();
  if(!d.items.length){launchDraft(next,'已把搭配放上案板');break}
  const before=snapshot();seasonNewDraft(memory.release(next,state.draftMemo));trackDraft();updateDraft();withUndo('已采用'+p.label,before);break;
 }
 case 'buyMore':case 'usePantry':{
  if(view==='gift'||!state.onHand.includes(v))break;
  if(a==='buyMore')state.owned[v]=0;else delete state.owned[v];
  storeDraft();if(view==='plan'&&!dialog.open){paint();break;}renderDialog();dialog.querySelector('[data-owned="'+CSS.escape(v)+'"]')?.focus({preventScroll:true});break;
 }
 case 'copyBasket':{
  const copyHost=dialog.open?dialog:root.querySelector('.plan-view .plan-box');
   const t=shoppingTable(),groups=shopGroups(t,view==='gift').filter(([label])=>shelves.includes(label));
  const text=[t.name+' · '+t.people+' 人'+(view==='gift'?'用料':'待采购'),...groups.flatMap(([label,rows])=>[label,...rows.map(r=>r.name+' '+r.qty+' '+r.unit+(kitchenUnit(r)?'（'+kitchenUnit(r)+'）':''))]),...(groups.length?[]:['清单已备齐或家中有余量待核对'])].join('\n');
  try{await navigator.clipboard.writeText(text);b.textContent='✓ 已复制'}catch{let area=copyHost.querySelector('.copy-list');if(!area){area=document.createElement('textarea');area.className='copy-list';area.setAttribute('aria-label','复制采购清单');(copyHost.querySelector('.dialog-body')||copyHost).append(area)}area.value=text;area.select();b.textContent='已选中，可手动复制'}break;
 }
 case 'askFromIdeas':returnTarget=null;closeDialog();askFor(askText.trim()||'用当前食材搭一份家常菜');break;
 case 'focusAsk':focusAsk();break
 case 'askZhihu':{
  const question=document.querySelector('#ask-query')?.value.trim();
  askFor(question || (view==='sweet'?Pastry.context().name+'怎么做？':working().items.length?working().items.map(i=>ingredients[i.id].name).join('配')+'怎么做好吃？':'家常菜怎么摆盘？'),'zhihu');break;
 }
 case 'cancelAsk':cancelAsk();document.querySelector('#ask-query')?.focus();break;
 case 'askPreset':askFor(v);break;
 case 'askApply':applyAskedDish(false);break;
 case 'askAgain':{
  const cur=askResult?.key===askKey()?askResult.result:null;if(!cur)break;
  const proposal=askResult.proposal||working(),question=askResult.question||askText;let k=(cur.version||0)+1,alt=window.KitchenAsk.alternative(proposal,nPeople(),question,k);
  if(!alt){k=0;alt=window.KitchenAsk.alternative(proposal,nPeople(),question,0);notice('看山想到的版本都给你看过了，回到第一版')}
  if(!alt)break;alt.version=k;askResult={key:askKey(),proposal,question,result:alt};
  const box=document.querySelector('#ask-response');if(box){box.innerHTML=askResultMarkup(alt);box.querySelector('[data-do="askAgain"]')?.focus({preventScroll:true})}if(alt.reply)window.KitchenPet.say({key:'alt:'+Date.now(),mood:'happy',pose:'release',target:'self',text:alt.reply,actions:[]});break;
 }
 case 'summaryNext':summaryLine++;{const c=root.querySelector('.table-summary-card .sum-say');if(c){const tmp=document.createElement('div');tmp.innerHTML=window.KitchenTableSummary.render(tableShown(),{served:view!=='gift',getTaste:x=>getAdvice(x,tableShown().people,'').taste,line:summaryLine,groceryCount:0});c.textContent=tmp.querySelector('.sum-say').textContent}}break;
 case 'pairShuffle':pairOffset++;{const g=root.querySelector('#dish-guide');if(g){g.outerHTML=assistantCard();root.querySelector('[data-do="pairShuffle"]')?.focus({preventScroll:true})}}break;
 case 'askReuse':applyAskedDish(true);break;
 case 'help':helpOpen=!helpOpen;paint();break;
 case 'applyIdea':{
  const suggestion=variants(d)[Number(v)];if(!suggestion)return;const prev=snapshot();state.draft=cleanDish(suggestion.dish);helpOpen=false;updateDraft();withUndo('已采用「'+suggestion.title+'」',prev);break;
 }
 case 'style':d.style=v==='fun'?'fun':'anime';storeDraft();paint();showChangedArt();break;
 case 'pin':pinned=cleanDish(d);storeDraft();paint();notice('已留住这一版。换个切法，再来对照。');break;
 case 'compare':openDialog('compare');break;
 case 'usePin':if(pinned){state.draft=cleanDish(pinned);state.active=state.draft.items[0]?.id}pinned=null;closeDialog();updateDraft();break;
 case 'unpin':pinned=null;storeDraft();closeDialog();paint();break;
 case 'renameDish':case 'tableName':case 'recipe':case 'share':case 'shopping':openDialog(a);break;
 case 'exitDemo':demoRoute=false;paint();break;
 case 'demoMenu':demoMenu();break;
 case 'demoBlind':go('diy');window.KitchenDiy.startBlindExample();break;
 case 'demoSchool':{const row=state.pastry.tray.find(r=>r.dish.school);if(row){state.editTray=row.id;state.draft=cleanDish(row.dish);state.editing=null;state.active='egg';go('board');}else launchDraft(cleanDish({...dishFromIds(['tomato','egg'],'stir'),school:'tomatoEgg'}),'比较两个回答的下锅顺序');root.querySelector('.school-switch').open=true;root.querySelector('.school-switch').scrollIntoView({block:'center'});break;}
 case 'setSchool':{if(!Engine.schools.includes(v))break;const prev=snapshot();d.school=v;
 const row=state.pastry.tray.find(r=>r.id===state.editTray);if(row)row.dish=cleanDish(d);storeDraft();paint();withUndo(row?Copy.schoolSwitch.appliedToast:'已切换案板做法，加入备菜台后可跟做。',prev);break;}
 case 'swapApply':{const [scope,id,choice]=v.split('|');if(!Engine.valid(+id,+choice))break;const prev=snapshot();
 const targets=scope==='plan'?state.pastry.tray.map(r=>r.dish):[d];for(const target of targets){if(makePlan(target,nPeople()).groceries.some(g=>Engine.find(g.name)===+id))(target.swaps??={})[id]=+choice;}
 if(state.editTray){const row=state.pastry.tray.find(r=>r.id===state.editTray);if(row){if(scope==='plan')state.draft=cleanDish(row.dish);else row.dish=cleanDish(d);}}
 storeDraft();paint();withUndo(Copy.substitute.swappedTag,prev);break;}
 case 'libOpen':{const el=root.querySelector(v==='album'?'.ks-play-panel:has(.ks-collection)':'.jr-source-book');if(el){el.open=true;el.scrollIntoView({block:'center'});}break;}
 case 'prepShopping':planTab='shop';go('plan');break;
 case 'noteToggle':case 'noteNext':{
  const holder=b.closest('.source-card');if(!holder)break;
  if(a==='noteToggle')noteOpen=!noteOpen;else noteIndex++;
  const current=dialog.open&&recipeIndex!==null?tableShown().dishes[recipeIndex]:working();
  const template=document.createElement('template');template.innerHTML=renderSources(makePlan(current,tableShown().people));
  const next=template.content.firstElementChild;holder.replaceWith(next);next.querySelector(`[data-do="${a}"]`)?.focus({preventScroll:true});break;
 }
 case 'backToPrep':state.trayCollapsed=false;storeDraft();go('board');break;
 case 'serveNow':startMeal(true);break;
 case 'startMeal':startMeal();break;
 case 'trayToggle':{
  const bar=b.closest('.tray-bar'),shelf=bar?.querySelector('.tray-shell');
  if(!shelf)break;
  const folded=state.trayCollapsed=!state.trayCollapsed;
  storeDraft();bar.classList.toggle('is-folded',folded);document.body.classList.toggle('tray-folded',folded);
  shelf.inert=folded;shelf.setAttribute('aria-hidden',String(folded));
  syncBoardLayout();requestAnimationFrame(()=>window.KitchenPet?.resetDock?.());b.textContent=folded?'→':'←';b.setAttribute('aria-expanded',String(!folded));b.setAttribute('aria-label',(folded?'展开':'向左收起')+'备菜台');break;
 }
 case 'balance':openDialog('balance',v);break;
 case 'balanceAdd':{
  const tip=balanceOptions.find(x=>x.id===v);if(!tip||!roomAvailable())break;closeDialog();
  if(v==='dessert'){go('sweet');break;}
  launchDraft(cleanDish(tip.dish()),'看山把补位搭配放上案板了');break;
 }
 case 'planTab':planTab=v==='cook'?'cook':'shop';if(view==='plan')paint();else go('plan');break;
 case 'resumePlan':if(state.pastry.tray.length)launchMeal();break;
 case 'timelineCook':if(dialogMode==='mealTimeline'){closeDialog();launchMeal();}break;
 case 'confirmMeal':if(dialogMode==='mealTimeline')startMeal(true);break;
 case 'discardEdit':{const prev=snapshot(),slot=boardSlot(d);delete state.boards[slot];restoreBoard(slot);storeDraft();paint();withUndo('已放弃修改',prev);break;}
 case 'trayOpen':case 'renameTray':{const i=Number(v);if(combinedRows()[i])openDialog(a==='trayOpen'?'tray':'renameTray',i);break;}
 case 'trayCook':{const row=combinedRows()[Number(v)];if(row){closeDialog();window.KitchenCook.open(makePlan(row.dish,nPeople()));}break;}
 case 'trayEdit':{
  const i=Number(v),row=combinedRows()[i];if(!row)break;closeDialog();
  if(Pastry.valid(row.dish.sweet)){Pastry.startEdit(row.dish,row.served?row.dish.sweetId:row.id);break;}
  if(row.served){launchDraft(row.dish,'正在修改桌上这道菜',i);break;}
  const prev=snapshot(),from=view;newDraft(row.dish);state.editTray=row.id;state.draftMemo=row.memo;state.draftRun=row.run;
  boardPanel='prep';storeDraft();go('board');withUndo('可以修改这道备餐',prev,from);break;
 }
 case 'trayCopy':{
  const row=combinedRows()[Number(v)];if(!row||!roomAvailable())break;
  if(isDessert(row.dish)&&!dessertRoom()){notice('每桌最多三份甜品，取走一份后可以再加。');break;}
  const prev=snapshot(),copy=cleanDish(row.dish);if(copy.sweet)copy.sweetId=window.KitchenDesign.localId();
  if(waitForMeal(copy)){Pastry.clearHistory();closeDialog();storeDraft();paint();withUndo('已复制一份到备菜台',prev);}
  break;
 }
 case 'trayRemove':{
  const i=Number(v),row=combinedRows()[i];if(!row)break;
  const prev=snapshot();if(row.served){
   state.table.dishes.splice(i,1);state.tableRuns.splice(i,1);state.tableMemos.splice(i,1);
   if(state.editing===i)state.editing=null;else if(state.editing!==null&&state.editing>i)state.editing--;
  }else{state.pastry.tray=state.pastry.tray.filter(r=>r.id!==row.id);if(state.editTray===row.id)state.editTray=null;if(state.pastry.edit===row.id)state.pastry.edit=null;}
  Pastry.clearHistory();closeDialog();storeDraft();paint();withUndo('已移出这道菜',prev);break;
 }
 case 'plate':serve();break;
 case 'showcaseDinner':serveShowcase();break;
 case 'zhihuCopyExample':await window.KitchenZhihu.copyImportExample(b.closest('.zh-add'));break;
 case 'zhihuAdd':{const el=document.querySelector('#zh-link');if(el&&!addFromZhihu(el.value))el.focus();break}
 case 'zhihuShare':{const t=tableShown();if(!t?.dishes.length)break;window.KitchenZhihu?.shareTable(t,{returnLink:tableReturnLink(t),people:t.people,dishName:x=>x.name||makePlan(x,t.people).name,taste:x=>{try{return getAdvice(x,t.people,'').taste.title||''}catch{return ''}}});break}
 case 'zhihuDiary':window.KitchenZhihu?.shareDiary(window.KitchenJournal?.day(v));break;
 case 'editDish':{const dish=state.table.dishes[Number(v)];if(Pastry?.valid(dish?.sweet))Pastry.startEdit(dish,dish.sweetId);else launchDraft(dish,'正在修改桌上这道菜',Number(v));break;}
 case 'story':openDialog('story',Number(v));break;
 case 'readDish':openDialog('recipe',Number(v));break;
 case 'addAnother':go('choose');break;
 case 'pair':{const pair=tablePair();if(pair)launchDraft(pair.dish,'下一道搭配已放上案板');break}
 case 'removeDish':{
  const prev=snapshot(),i=Number(v);state.table.dishes.splice(i,1);state.tableMemos.splice(i,1);state.tableRuns.splice(i,1);
  if(state.editing===i)state.editing=null;else if(state.editing!==null&&state.editing>i)state.editing--;
  storeDraft();paint();withUndo('已从餐桌撤下这道菜',prev);break;
 }
 case 'adopt':replaceTable(gift);break;
 case 'saveTable':saveCurrent();break;
 case 'newTable':openDialog('newTable');break;
 case 'startFresh':if(saveCurrent()){archiveMeal();closeDialog();state.table=cleanTable({people:nPeople()});state.tableRuns=[];state.tableMemos=[];state.onHand=[];state.owned={};state.offeredTable='';state.bookId=null;newDraft();storeDraft();go('board');notice('上一桌收好了，新案板已腾出来')}break;
 case 'restoreBook':{const row=listBook().find(r=>r.id===v);if(row)replaceTable(cleanTable(row.table,legacySchema(row.table?.schema)),row.id);break}
 case 'openMenuCode':{
  const input=document.querySelector('#kitchen-menu-code')?.value.trim()||'';
  const sauce=input.match(/(?:^|#)sauce=([A-Za-z0-9_-]+)$/);
  if(sauce){if(!window.KitchenSauceTable?.openCode(sauce[1]))notice('对味码无效，请粘贴完整的对味码。');break;}
  const code=input.replace(/^.*#gift=/,'').replace(/^gift=/,'');
  if(!code||code.length>55990||!/^[A-Za-z0-9_-]+$/.test(code)){notice('菜单码格式不对，请粘贴完整菜单码。');break;}
  location.hash='gift='+code;break;
 }
 case 'copyShare':{
  const input=dialog.querySelector('#share-url');try{await navigator.clipboard.writeText(input.value);b.textContent='✓ 已复制'}catch{input.select();b.textContent='已选中，可手动复制'}break;
 }
 case 'poster':{
  const old=b.innerHTML;b.disabled=true;b.textContent='正在绘制…';
  try{await window.downloadKitchenPoster(tableShown());notice('整桌菜单图已生成')}catch{notice('这次图片下载失败，请再试一次')}
  finally{if(b.isConnected){b.disabled=false;b.innerHTML=old}}break;
 }
 }
});
window.addEventListener('hashchange',pathChanged);
Pastry?.bind({
 switcher:()=>vesselSwitch({vessel:'dessert',items:[]}),roomLeft:()=>roomAvailable(),allRows:combinedRows,get:()=>state.pastry,set:v=>{state.pastry=v;},people:nPeople,save:storeDraft,paint,onPage:()=>view==='sweet',open:()=>go('sweet'),notice,
 replaceTable(id,dish){
  const index=state.table.dishes.findIndex(d=>d.sweetId===id);
  if(index<0){state.pastry.edit=null;storeDraft();paint();notice('原菜已经取走，这份可以重新制作。');return false;}
  const prev=snapshot();state.table.dishes[index]={...cleanDish(dish),loggedAt:state.table.dishes[index].loggedAt||1,journalId:state.table.dishes[index].journalId};state.pastry.edit=null;storeDraft();go('table');withUndo('桌上的甜品已更新',prev,'sweet');return true;
 },
 dessertRoom,available:roomAvailable,refreshTray:()=>{if(view==='board'||view==='zhcook'||view==='table')paint();},
 prepActions,openRow(id){const idx=combinedRows().findIndex(row=>row.id===id);if(idx>=0)openDialog('tray',idx);},startMeal

});
window.KitchenRoom={navigate:go,cancelAsk,sourceRecipes:()=>structuredClone(state.sourceRecipes),mealRows:()=>combinedRows().map(r=>structuredClone(r.dish)),
 adoptDish(dish,msg){launchDraft(cleanDish(dish),msg)},
 dinersChanged(id,profile,isNew){
  const d=working(),list=d.forWhom||[];
  if(!profile)d.forWhom=list.filter(x=>x.id!==id);
  else if(list.some(x=>x.id===id))d.forWhom=list.map(x=>x.id===id?window.KitchenDiners.snapshot(profile):x);
  else if(isNew&&d.items.length)d.forWhom=[...list,window.KitchenDiners.snapshot(profile)];
  if(!d.forWhom?.length)delete d.forWhom;
  storeDraft();paint();if(profile)notice(isNew&&d.items.length?'记住'+profile.name+'了，这道按'+profile.name+'的口味来':'记住'+profile.name+'了');
 }
};
window.addEventListener('storage',e=>{if(e.key===bookKey&&view==='book')paint()});
function saveIngredientAmount(input){
 const scope=input.dataset.fridgeAmount?'fridge':'board',id=input.dataset.fridgeAmount||input.dataset.boardAmount;
 if(!id||!input.validity.valid)return;
 const qty=window.KitchenDesign.validAmount(id,input.valueAsNumber);
 if(qty===undefined)return;
 if(scope==='fridge'){
  const basket=demoFridge?.basket||state.fridge;
  if(!basket.ids.includes(id))return;
  basket.amounts[id]=qty;
 }else{
  const item=working().items.find(i=>i.id===id);
  if(!item)return;
  item.amount=qty;
 }
 input.parentElement.lastElementChild.outerHTML=amountControl(scope,id,true);
 if(!demoFridge||scope==='board')storeDraft();
}
root.addEventListener('change',e=>{
 const el=e.target,d=working();if(!Sweet.active(d))return;
 if(d.bake && el.dataset.bakeSet){if(window.KitchenBaking.transition(d,el.dataset.bakeSet,el.value))updateDraft();return;}
 const id=el.dataset.sweetQty||el.dataset.sweetCut;
 if(id){const i=d.items.find(x=>x.id===id);if(!i)return;if(el.dataset.sweetQty){const q=window.KitchenDesign.validAmount(id,el.valueAsNumber);if(q===undefined){paint();notice('请输入 1 至 10000 的整数');return;}i.amount=q;}
 else if(ingredients[id].cuts.some(c=>c.id===el.value))i.cut=el.value;updateDraft();}
 else if(el.hasAttribute('data-sweet-dose')){d.sweetDose=Number(el.value);updateDraft();}
});
root.addEventListener('kitchen-preview-form',e=>{
 if(!e.target.matches('.sweet-wish'))return;
 e.preventDefault();root.querySelector('.sweet-answer').innerHTML=Sweet.consult(working(),nPeople(),e.target.querySelector('input').value);
});
root.addEventListener('focusout',e=>{
 const input=e.target,id=input.dataset.fridgeAmount||input.dataset.boardAmount;
 if(!id||window.KitchenDesign.validAmount(id,input.valueAsNumber)!==undefined)return;
 const basket=demoFridge?.basket||state.fridge;
 const dish=input.dataset.fridgeAmount?{items:basket.ids.map(item=>({id:item,amount:basket.amounts[item]}))}:working();
 input.value=makePlan(dish,input.dataset.fridgeAmount?fridgePeople():nPeople()).groceries.find(g=>g.name===ingredients[id].name)?.qty??'';
});
document.addEventListener('input',e=>{if(e.target.id==='ask-query')askText=e.target.value});
root.addEventListener('input',e=>{
 saveIngredientAmount(e.target);
 const name=e.target.dataset.dose;if(name&&Object.hasOwn(seasonings,name)){changeDose(name,Number(e.target.value)*2/nPeople(),true);const row=e.target.closest('.dose-row');if(row)row.classList.toggle('is-over',Number(e.target.value)>Number(row.dataset.normal))}
});
root.addEventListener('change',e=>{
 const name=e.target.dataset.dose;if(!name||!dragStart)return;
 const prev=dragStart;dragStart=null;if(tasteFrame){cancelAnimationFrame(tasteFrame);paintTasteEdits()}
 receipt(name+'改为 '+e.target.value+' '+seasonings[name].unit,prev);petSync({a:'dose',v:name});
});
view=currentView();
if(view==='fridge'&&new URLSearchParams(location.search).get('try')==='one-dinner'){
 demoFridge={people:1,basket:window.KitchenFridge.act('fridgeExample','',null,1).state};
}
paint();
if(view==='board'&&new URLSearchParams(location.search).get('open')==='ask')focusAsk();
if(view==='board'&&suggestions.some(x=>x.id===new URLSearchParams(location.search).get('try'))){
 openDialog('inspirations');
 const url=new URL(location.href);url.searchParams.delete('try');if(!url.hash)url.hash='board';previewHistory.replaceState(history.state,'',url);
}
})();

document.addEventListener('click',e=>{if(!e.target.closest('[data-empty-pick]'))return;const s=document.getElementById('pantry-search');if(s){s.scrollIntoView({block:'center',behavior:'smooth'});s.focus({preventScroll:true})}});
