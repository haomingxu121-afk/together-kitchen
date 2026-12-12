// A harvest can go to dinner or to 看山's seed exchange. The journal owns the meal receipt.
(() => {
'use strict';
const KEY='together-kitchen.garden.v1', HOUR=3600000;
const decor=window.KitchenGardenDecor;
const ledger=()=>window.KitchenJournal;
const demo=()=>ledger()?.demo===true;
const cropRows=[
 ['bokchoy',6,2,2,true],['cucumber',10,2,2,true],['tomato',20,3,3,true],['potato',44,4,4,true],
 ['napa',16,2,2],['eggplant',24,3,3],['pepper',24,3,3],['broccoli',30,3,3],['carrot',30,3,3],['pumpkin',60,4,4]
];
const crops=Object.fromEntries(cropRows.map(([id,hours,price,yieldCount,starter])=>[id,{id,hours:hours/2,price,yieldCount,starter}]));
const names={gold:'金色',giant:'巨型',rainbow:'彩虹'}, prices={gold:3,giant:2,rainbow:6};
const word=id=>window.KitchenDesign?.ingredients?.[id]?.name||id;
const picture=(id,cls='')=>'<img class="'+cls+'" src="assets/garden/'+id+'.webp" alt="" draggable="false">';
const day=(now=Date.now())=>{const d=new Date(now);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const lucky=now=>Math.floor((now+8*HOUR)/86400000)%3===0;
const seasonal=()=>ledger()?.seasonalCropIDs?.()||[];
const entries=()=>ledger()?.list?.()||[];
const stars=()=>Number(window.KitchenDiy?.stars?.().have)||0;
function stamps(){try{return JSON.parse(localStorage.getItem('together-kitchen.guide.v1'))?.stamps|0}catch{return 0}}
const epoch=p=>Number(p.at)||0;
const duration=p=>p.quick?300000:crops[p.id].hours*HOUR*(p.season?.75:1);
const end=p=>epoch(p)+duration(p)-(Number(p.boost)||0);
const fraction=(p,now)=>Math.max(0,Math.min(1,1-(end(p)-now)/duration(p)));
const state=(p,now)=>{const n=fraction(p,now);return n>=1?3:n>=.5?2:n>=.15?1:0};
const labels=['刚播种','已发芽','长叶中','可采收'];
const formatLeft=(p,now)=>{const m=Math.max(1,Math.ceil((end(p)-now)/60000)),h=Math.floor(m/60);return h?(h+' 小时'+(m%60?' '+(m%60)+' 分':'')):m+' 分钟'};
let st, persisted='',selected=0,tab='seeds',notice='',timer=0;
const count=v=>Math.min(99999999,Math.max(0,Math.trunc(Number(v)||0)));
function cleanCounts(data,valid){
 const result={};
 for(const [k,n] of Object.entries(data||{}))if(valid(k)&&count(n))result[k]=count(n);
 return result;
}
const known=id=>Object.hasOwn(crops,id);
const knownMut=k=>{const [id,kind]=k.split(':');return known(id)&&Object.hasOwn(names,kind)};
function load(){
 let raw=''; if(!demo())try{raw=localStorage.getItem(KEY)||''}catch{}
 if(st&&(!raw||raw===persisted))return;
 let value;
 try{value=JSON.parse(raw)}catch{}
 if(value?.v!==1){
  const list=entries();
  st={v:1,growthVersion:2,tickets:80,seeds:{bokchoy:1},quick:1,plots:Array(6).fill(null),basket:{},mbasket:{},dex:{},pick:'bokchoy',daily:{day:day(),acted:0,table:0},
   base:{stamps:stamps(),stars:stars(),seen:list.map(r=>r.id)},receipts:{},log:[]};
  // One welcome harvest makes the first visit playable while the player's seeds grow.
  st.plots[0]={id:'bokchoy',at:Date.now()-6*HOUR,boost:0,waters:0,roll:1,kind:'gold',done:1,mut:'',gift:true};
  if(demo()){
   const now=Date.now();
   for(const [i,id,age] of [[1,'tomato',1.1],[2,'pumpkin',1.1],[3,'cucumber',.7]])
    st.plots[i]={id,at:now-age*crops[id].hours*HOUR,boost:0,waters:0,roll:.9,kind:'gold'};
  }
  save();return;
 }
 persisted=raw;st=value;st.tickets=count(st.tickets);
 st.plots=Array.from({length:6},(_,i)=>known(value.plots?.[i]?.id)?value.plots[i]:null);
 // Old boosts were recorded in milliseconds against the longer growing cycle.
 if(!st.growthVersion||st.growthVersion<2){
  for(const plot of st.plots)if(plot)plot.boost=Math.max(0,Number(plot.boost)||0)/2;
  st.growthVersion=2;
 }
 st.seeds=cleanCounts(st.seeds,known);st.basket=cleanCounts(st.basket,known);st.mbasket=cleanCounts(st.mbasket,knownMut);
 st.dex=Object.fromEntries(Object.entries(st.dex||{}).filter(([id,d])=>known(id)&&d&&Array.isArray(d.mut)));
 st.receipts=st.receipts||{};st.log=Array.isArray(st.log)?st.log:[];st.daily=st.daily||{};
 st.base=st.base||{stamps:stamps(),stars:stars()};if(!Array.isArray(st.base.seen))st.base.seen=entries().map(r=>r.id);
}
function save(){if(demo())return;try{decor.model(st);const next=JSON.stringify(st);if(next!==persisted){localStorage.setItem(KEY,next);persisted=next}}catch{}}
function today(){if(st.daily.day!==day())st.daily={day:day(),table:0,acted:0};return st.daily}
function credit(n,reason){
 if(n<=0)return;st.tickets+=n;st.log.unshift({why:reason,n,t:Date.now()});st.log=st.log.slice(0,12);
}
function settle(p,now){
 if(!p||p.done||state(p,now)<3)return;
 const chance=.12+(p.season?.05:0)+.03*Math.min(3,count(p.waters))+(lucky(end(p))?.15:0);
 p.done=1;p.mut=p.roll<chance&&Object.hasOwn(names,p.kind)?p.kind:'';
}
function sync(){
 load();const base=st.base,stamp=stamps(),star=stars(),list=entries(),now=Date.now(),d=today();
 if(stamp>base.stamps){credit(stamp-base.stamps,'今日心愿');base.stamps=stamp}
 if(star>base.stars){credit(star-base.stars,'挑战新星');base.stars=star}
 const seen=new Set(base.seen),newRows=list.filter(r=>!seen.has(r.id));
 for(const p of st.plots){
  if(!p)continue;
  const help=Math.min(3,newRows.filter(r=>r.t>=p.at&&r.t<end(p)).length);
  if(help&&end(p)>now)p.boost=(p.boost||0)+duration(p)*.05*help;
  settle(p,now);
 }
 if(newRows.length)base.seen=[...seen,...newRows.map(r=>r.id)].slice(-1000);
 if(!d.table){
  const mine=list.filter(r=>day(r.t)===d.day);
  if(mine.some(r=>r.vessel==='pot')&&mine.some(r=>r.vessel==='plate')&&mine.some(r=>r.vessel==='dessert'||r.recipe?.sweet||r.recipe?.bake)){credit(1,'一桌有菜、汤和甜品');d.table=1}
 }
 save();
}
const cooked=id=>entries().filter(r=>r.items?.some(x=>x.id===id)).length;
const canBuy=c=>c.starter||!!st.dex[c.id]||cooked(c.id)>=2;
const picked=()=>st.seeds[st.pick]?st.pick:Object.keys(st.seeds)[0];
function useFor(ids,receipt){
 if(!receipt)return [];
 load();if(Object.hasOwn(st.receipts,receipt))return [...st.receipts[receipt]];
 const used=[...new Set(ids)].filter(id=>known(id)&&st.basket[id]>0);
 if(used.length){(st.receiptPlots??={})[receipt]=used.map(id=>st.harvestPlots?.[id]?.shift()||null);for(const id of used)if(!--st.basket[id])delete st.basket[id];st.receipts[receipt]=used;
  if(Object.keys(st.receipts).length>410){const oldest=Object.keys(st.receipts)[0];delete st.receipts[oldest];delete st.receiptPlots[oldest];}
  save()}
 return used;
}
function restoreFor(receipt){load();const used=st.receipts[receipt];if(!Array.isArray(used))return;for(const id of used)st.basket[id]=(st.basket[id]||0)+1;used.forEach((id,i)=>((st.harvestPlots??={})[id]??=[]).unshift(st.receiptPlots?.[receipt]?.[i]||null));if(st.receiptPlots)delete st.receiptPlots[receipt];delete st.receipts[receipt];save()}
function buy(id){
 const c=crops[id];if(!c||!canBuy(c)||st.tickets<c.price)return;
 st.tickets-=c.price;st.seeds[id]=(st.seeds[id]||0)+1;st.pick=id;tab='seeds';notice='换到一包'+word(id)+'种子。选一块空地就能播种。';
}
function plant(i,id=picked()){
 if(!Number.isInteger(i)||i<0||i>=st.plots.length||st.plots[i]||!known(id)||!st.seeds[id])return false;
 if(!--st.seeds[id])delete st.seeds[id];
 const r=Math.random();
 st.plots[i]={id,at:Date.now(),boost:0,waters:0,water:'',roll:Math.random(),kind:r<.55?'gold':r<.9?'giant':'rainbow',season:seasonal().includes(id),quick:st.quick?1:0};
 st.quick=0;today().acted=1;notice=word(id)+'种在第'+numbers[i]+'畦了。';window.KitchenSound?.play?.('sprout');return true;
}
function water(i){const p=st.plots[i];if(!p||p.water===day()||state(p,Date.now())===3)return;
 p.water=day();p.waters=count(p.waters)+1;p.boost=(p.boost||0)+duration(p)*.1;today().acted=1;notice='浇好了，'+word(p.id)+'的生长时间缩短了一成。';}
let harvestNext=null;
function harvest(i){
 const p=st.plots[i];if(!p||state(p,Date.now())<3)return;
 settle(p,Date.now());const n=crops[p.id].yieldCount*(p.mut==='giant'?2:1);
 if(!p.mut){const q=((st.harvestPlots??={})[p.id]??=[]);while(q.length<(st.basket[p.id]||0))q.push(null);for(let j=0;j<n;j++)q.push(i+1);}
 const bag=p.mut?st.mbasket:st.basket,k=p.mut?p.id+':'+p.mut:p.id;bag[k]=(bag[k]||0)+n;
 const d=st.dex[p.id]||{n:0,mut:[]};d.n++;if(p.mut&&!d.mut.includes(p.mut))d.mut.push(p.mut);st.dex[p.id]=d;
 harvestNext={id:p.id,mutated:!!p.mut};st.plots[i]=null;today().acted=1;tab='basket';notice='收下 '+n+' 份'+(names[p.mut]||'')+word(p.id)+'。';window.KitchenSound?.voice?.('happy');
}
function sell(k){const mut=knownMut(k);if(!known(k)&&!mut)return;
 const b=mut?st.mbasket:st.basket;if(!b[k])return;
 if(!mut)st.harvestPlots?.[k]?.shift();if(!--b[k])delete b[k];const [id,kind]=k.split(':'),n=prices[kind]||1;
 credit(n,'送给看山');harvestNext={sold:true};window.KitchenSound?.voice?.('happy');notice='送了 1 份'+(names[kind]||'')+word(id)+'，收下 '+n+' 张种子券。';
}
// Coordinates in the garden painting, measured at the centre of each earthen bed.
const beds=[[49,41],[25,52],[73,52],[49,67],[18,75],[80,74]];
const numbers=['一','二','三','四','五','六'];
function button(action,label,extras=''){return '<button type="button" class="gd-action" data-gd="'+action+'" '+extras+'>'+label+'</button>'}
function tile(i,now){
 const p=st.plots[i],s=p?state(p,now):-1,[x,y]=beds[i];
 const art=p?(s===0||s===1?'seedling':s===2?'leaves':p.id):'';
 const status=p?(names[p.mut]||'')+word(p.id)+'，'+labels[s]:'空地';
 const plants=p?'<span class="gd-plants gd-stage-'+s+'" aria-hidden="true">'+[0,1,2].map(()=>picture(art)).join('')+'</span>':'';
 return '<button class="gd-bed" data-gd="bed" data-i="'+i+'" type="button" aria-pressed="'+(selected===i)+'" aria-label="第'+numbers[i]+'畦，'+status+'" style="--x:'+x+'%;--y:'+y+'%;--order:'+i+'">'+plants+'<span class="gd-marker'+(s===3?' gd-ready':'')+'">'+(s===3?'✓':numbers[i])+'</span></button>';
}
function detail(now){
 if(harvestNext){
  const {id,mutated,sold}=harvestNext;
  if(sold)return window.KitchenNext.card('种子券收好了，咱们去小铺挑点东西吧。',button('tab','逛看山小铺 →','data-id="shop"'));
  if(mutated)return window.KitchenNext.card('这次收到了变异作物，收获篮里可以把它送给我换券。',button('tab','打开收获篮 →','data-id="basket"'));
  return window.KitchenNext.card(word(id)+'刚从地里摘下来，带上案板做道菜吧。','<button type="button" class="next-action" data-story="season" data-value="'+id+'">带'+word(id)+'上案板 →</button>');
 }
 if(tab==='decor')return '<div><small>菜园布置</small><p>'+decor.message()+'</p></div>'+button('tab','种菜','data-id="seeds"');
 if(window.KitchenGardenMap?.region()==='meadow')return '<div><small>树荫草坪</small><p>摆件可以放在树下，也可以沿小路挪回菜地。</p></div>'+button('tab','布置草坪','data-id="decor"');
 const p=st.plots[selected],s=p?state(p,now):-1,id=picked();
 const name=p?(names[p.mut]||'')+word(p.id):'空地';
 let info,act;
 if(!p){info=id?(st.quick?'下一包新种下的种子约 5 分钟可收。':'已选'+word(id)+'种子。'):'用种子券到小铺换一包种子。';
  act=id?button('plant','种下'+word(id)):button('shelf','去换种子','data-id="seeds"');}
 else if(s===3){info=p.mut?names[p.mut]+'收成，每份可换 '+prices[p.mut]+' 张券。':p.gift?'看山留了一畦上海青给你，收下就能带回厨房。':'这畦成熟了，可以带回厨房。';act=button('harvest','收获 '+crops[p.id].yieldCount*(p.mut==='giant'?2:1)+' 份');}
 else{info=labels[s]+' · 约 '+formatLeft(p,now)+' 可收';act=button('water',p.water===day()?'今天已浇水':'浇一次水',p.water===day()?'disabled':'');}
 return '<div><small>第'+numbers[selected]+'畦</small><h2>'+name+'</h2><p>'+info+'</p>'+(p&&cooked(p.id)?'<button type="button" class="gd-read" data-story="crop" data-value="'+p.id+'">看做过的菜 →</button>':'')+'</div>'+act;
}
const tabs={seeds:'种子袋',shop:'小铺',basket:'收获篮',decor:'布置',book:'图鉴'};
function toolsHTML(){
 if(tab==='seeds'){
  const seeds=Object.entries(st.seeds);
  return seeds.length?'<p class="gd-seed-hint">把种子拖到空地，或依次点选种子、菜畦和「种下」。</p><div class="gd-seed-list">'+seeds.map(([id,n])=>'<button class="gd-seed" type="button" data-gd="pick" data-id="'+id+'" aria-pressed="'+(picked()===id)+'">'+picture(id)+'<span>'+word(id)+'种子<small>'+n+' 包</small></span></button>').join('')+'</div>':'<p class="gd-muted">种子袋空了。'+button('shelf','去换种子','data-id="seeds"')+'</p>';
 }
 if(tab==='decor')return decor.storage(st);
 if(tab==='shop')return decor.shelf(st,'<ul class="gd-stock">'+cropRows.map(([id])=>{
  const c=crops[id],unlocked=canBuy(c),n=cooked(id);
  return '<li>'+picture(id)+'<div><strong>'+word(id)+'</strong><small>'+(unlocked?(c.hours+' 小时 · 收 '+c.yieldCount+' 份'+(seasonal().includes(id)?' · 当季快 25%':'')):'做过 '+Math.min(n,2)+'/2 次解锁')+'</small></div>'+button('buy',c.price+' 券','data-id="'+id+'" '+(unlocked&&st.tickets>=c.price?'':'disabled'))+'</li>';
 }).join('')+'</ul>');
 if(tab==='basket'){
  const goods=Object.entries({...st.basket,...st.mbasket});
  if(!goods.length)return '<p class="gd-muted">收下来的蔬菜会放在这里。</p>';
  return '<p class="gd-muted">普通收成在案板上标为「自家种」，开饭时扣一份。</p><ul class="gd-stock">'+goods.map(([key,n])=>{
   const [id,kind]=key.split(':');return '<li>'+picture(id)+'<div><strong>'+(names[kind]||'')+word(id)+' × '+n+'</strong><small>送给看山换 '+(prices[kind]||1)+' 券</small>'+(!kind?'<button class="gd-read" type="button" data-story="season" data-value="'+id+'">带上案板 →</button>':'')+'</div>'+button('sell','送 1 份','data-id="'+key+'"')+'</li>';
  }).join('')+'</ul>';
 }
 return '<p class="gd-muted">已收获 '+Object.keys(st.dex).length+' / '+cropRows.length+' 种。金色、巨型、彩虹收成会记在作物名下。</p><ul class="gd-dex-list">'+cropRows.map(([id])=>{
  const d=st.dex[id];return '<li class="'+(d?'':'gd-unseen')+'">'+picture(id)+'<b>'+word(id)+'</b><small>'+(d?'收过 '+d.n+' 次':'未收获')+'</small>'+(d?.mut.length?'<small>'+d.mut.map(k=>names[k]).filter(Boolean).join('、')+'</small>':'')+'</li>';
 }).join('')+'</ul>';
}
function tabButtons(){return Object.entries(tabs).map(([k,name])=>'<button data-gd="tab" data-id="'+k+'" type="button" aria-pressed="'+(tab===k)+'" aria-controls="gd-tools">'+name+'</button>').join('')}
function wallet(){return '<span>种子券</span><b>'+st.tickets+'</b><button type="button" data-gd="tab" data-id="shop" class="gds-shop-link" aria-controls="gd-tools">看山小铺 ›</button>'}
function banner(){const t=window.KitchenSeasons?.term?.()?.name;return (t?t+' · ':'')+(lucky(Date.now())?'今天成熟的作物更容易变异':'当季作物长得更快')}
function assetHTML(){return '<div class="gd-scenery" aria-hidden="true"><img class="gd-land" src="assets/scenes/garden-yard.webp" alt="" width="1536" height="1024" draggable="false"><img class="gd-land" src="assets/scenes/garden-meadow.webp" alt="" width="1536" height="1024" draggable="false"></div>'}
const smallGarden=matchMedia('(max-width:760px), (max-width:1000px) and (max-height:500px) and (orientation:landscape)');
let shedOpen=!smallGarden.matches,hintDone=false;
function shedLabel(){return shedOpen?'收起园艺工具':'打开园艺工具'}
function setShed(open){
 shedOpen=open;
 const shed=document.getElementById('gd-shed');
 if(!shed)return;
 const toggle=shed.parentElement.querySelector('.gd-shed-toggle');
 toggle.setAttribute('aria-expanded',String(open));
 toggle.textContent=shedLabel();
 if(!open&&shed.contains(document.activeElement))toggle.focus({preventScroll:true});
 shed.inert=!open;
 shed.dataset.open=String(open);
}
smallGarden.addEventListener('change',()=>setShed(!smallGarden.matches));
function hintSeen(){try{return hintDone||localStorage.getItem('kitchen.garden.hint')==='1'}catch{return hintDone}}
function dismissHint(event){if(!event.target.closest('#gd-view'))return;
 const hint=document.querySelector('.gd-hint');if(!hint)return;hintDone=true;hint.classList.add('is-seen');try{localStorage.setItem('kitchen.garden.hint','1')}catch{}}
document.addEventListener('pointerdown',dismissHint);document.addEventListener('click',dismissHint);
document.addEventListener('click',event=>{
 const toggle=event.target.closest('.gd-shed-toggle'),quick=event.target.closest('.gds-shop-link');if(!toggle&&!quick)return;
 setShed(quick?true:!shedOpen);
});
// The drawer handle owns its drag. Tabs, tools and the scenery keep their own gestures.
let handleDrag=null;
document.addEventListener('pointerdown',e=>{
 const handle=e.target.closest('.gd-shed-toggle');
 if(!handle||!smallGarden.matches||!e.isPrimary||e.button!==0)return;
 handleDrag={id:e.pointerId,start:e.clientY,handle};
 handle.setPointerCapture(e.pointerId);
});
document.addEventListener('pointercancel',e=>{if(handleDrag?.id===e.pointerId)handleDrag=null});
document.addEventListener('pointerup',e=>{
 if(handleDrag?.id!==e.pointerId)return;
 const {start,handle}=handleDrag;
 handleDrag=null;
 const dy=e.clientY-start;
 if(Math.abs(dy)<24)return;
 setShed(dy<0);
 const suppress=event=>{if(event.detail>0){event.stopImmediatePropagation();event.preventDefault()}};
 handle.addEventListener('click',suppress,{once:true,capture:true});
 setTimeout(()=>handle.removeEventListener('click',suppress,true),0);
});
function gardenMap(now){
 const editing=tab==='decor';
 return '<nav class="gd-locations" aria-label="移动菜园视野"><button type="button" data-garden-zone="beds" aria-controls="gd-view" aria-pressed="true">← 六畦菜地</button><button type="button" data-garden-zone="meadow" aria-controls="gd-view" aria-pressed="false">树荫草坪 →</button></nav>'+
 '<div id="gd-view" class="gd-map-view" role="region" aria-label="菜园全景，可左右平移" tabindex="0"><div class="gd-map" data-editing="'+editing+'">'+assetHTML()+'<div class="gd-herbs" aria-hidden="true">'+[[6,88],[55,86],[91,74]].map(([x,y])=>'<span style="left:'+x+'%;top:'+y+'%"><svg class="sway" viewBox="0 0 30 34"><path fill="#71925d" d="M15 34Q1 28 2 15Q15 18 15 34M15 31Q9 11 17 5Q23 20 15 31M16 33Q19 18 29 16Q28 29 16 33"/></svg></span>').join('')+'</div>'+
 '<div id="gd-beds" '+(editing?'inert':'')+' aria-label="选择菜畦">'+beds.map((_,i)=>tile(i,now)).join('')+'</div><div id="gd-ground">'+decor.stage(st,editing,true)+'</div><div id="gd-life">'+decor.stage(st,editing)+'</div><div id="gd-speech"></div></div></div>'+(!hintSeen()?'<p class="gd-hint">看山 · 拖动换地方，点一下陪它逛逛</p>':'')+'';
}
function mountMap(now){
 const map=document.querySelector('#garden-root .gd-map');if(!map)return;
 const fresh=window.KitchenGardenMap?.mount(map,()=>render('gd-detail',detail(Date.now())));
 const life=window.KitchenGardenLife;if(!life)return;
 const {placed,owned,petHome=[]}=decor.model(st);
 const paths=[[55,46],[28,60],[75,60],[55,73],[25,80],[81,80]];
 const plots=st.plots.map((p,i)=>p?{id:p.id,name:word(p.id),stage:state(p,now),x:beds[i][0]/2,y:beds[i][1],path:{x:paths[i][0]/2,y:paths[i][1]}}:null);
 const pets=owned.filter(id=>['cat','dog','chick','finch','butterfly'].includes(id)&&!petHome.includes(id));
 const anchors={entry:{x:24,y:55},eaves:{x:18,y:23},fence:{x:70,y:28},tree:{x:91,y:28},shade:placed.shadeUmbrella||{x:83.5,y:53},seat:placed.bench||{x:89,y:53},meadow:{x:60.5,y:82}};
 const model={plots,pets,anchors,editing:tab==='decor'};
 if(fresh)life.mount(map,model);else life.sync(map,model);
}
function page(){
 if(!document.querySelector('#garden-root'))shedOpen=!smallGarden.matches;
 sync();decor.applyOutfit(decor.model(st));const now=Date.now();notice='';selected=Math.max(0,Math.min(5,selected));
 harvestNext=null;
 const html='<div id="garden-root"><header class="gd-heading"><div><h1 tabindex="-1">看山的菜园</h1><p>'+banner()+'</p></div><div id="gd-wallet" class="gd-wallet">'+wallet()+'</div></header>'+
 '<div class="gd-workspace"><section class="gd-yard" aria-label="菜园">'+gardenMap(now)+'<div class="gd-detail" id="gd-detail">'+detail(now)+'</div></section>'+
 '<button type="button" class="gd-shed-toggle" aria-controls="gd-shed" aria-expanded="'+shedOpen+'">'+shedLabel()+'</button><aside class="gd-shed" id="gd-shed" data-open="'+shedOpen+'" '+(shedOpen?'':'inert')+' aria-label="园艺工具"><div class="gd-tabs" id="gd-tabs">'+tabButtons()+'</div><div id="gd-tools">'+toolsHTML()+'</div><details class="gd-rules"><summary>种子券从哪里来？</summary><p>心愿每盖一个章、挑战每添一颗星，各得一张。同一天做齐一道菜、一锅汤和一份甜品，还能得一张。</p><p>每天可给每畦浇一次水。金色收成每份换 3 券，巨型收成翻倍、每份换 2 券，彩虹收成每份换 6 券。</p></details></aside></div><p class="gd-note" id="gd-note" role="status" aria-live="polite"></p></div>';
 queueMicrotask(()=>mountMap(Date.now()));clearTimeout(timer);timer=setTimeout(tick,1000);return html;
}
function render(id,html){const el=document.getElementById(id);if(!el||el._gdContent===html)return;el.innerHTML=html;el._gdContent=html}
function refresh(){
 const host=document.getElementById('garden-root');if(!host)return;
 const focus=document.activeElement,inGarden=host.contains(focus),key=focus?.dataset;
 const now=Date.now();render('gd-wallet',wallet());render('gd-beds',beds.map((_,i)=>tile(i,now)).join(''));render('gd-detail',detail(now));render('gd-tabs',tabButtons());if(!seedDrag&&!decor.dragging())render('gd-tools',toolsHTML());
 const map=host.querySelector('.gd-map'),editing=tab==='decor';
 map.dataset.editing=String(editing);host.querySelector('#gd-beds').inert=editing;
 const focusedPiece=focus?.dataset?.piece;
 if(!decor.dragging()){const layer=document.getElementById('gd-life'),html=decor.stage(st,editing);if(layer&&layer._pieces!==html){layer.querySelectorAll(':scope > [data-piece]').forEach(el=>el.remove());layer.insertAdjacentHTML('afterbegin',html);layer._pieces=html;}render('gd-ground',decor.stage(st,editing,true));}
 mountMap(now);
 if(focusedPiece&&!focus.isConnected)host.querySelector('[data-piece="'+CSS.escape(focusedPiece)+'"]')?.focus({preventScroll:true});
 const note=document.getElementById('gd-note');if(note.textContent!==notice)note.textContent=notice;
 if(inGarden&&!focus.isConnected&&key?.gd){
  const fallback=host.querySelector('#gd-detail button:not(:disabled)')||host.querySelector('.gd-bed[aria-pressed="true"]');
  const matching=[...host.querySelectorAll('[data-gd]')].find(b=>b.dataset.gd===key.gd&&b.dataset.i===key.i&&b.dataset.id===key.id&&!b.disabled);
  (matching||fallback)?.focus({preventScroll:true});
 }
}
function tick(){clearTimeout(timer);if(!document.getElementById('garden-root')||document.hidden)return;sync();refresh();badges();timer=setTimeout(tick,15000)}
function badges(){if(!st)return;document.querySelectorAll('[data-gd-count]').forEach(e=>{const t=badge();if(e.textContent!==t)e.textContent=t})}
function badge(){const ripe=st.plots.filter(p=>p&&state(p,Date.now())===3).length;return ripe?ripe+' 畦可收':st.tickets+' 券'}
// The six hit regions follow the soil in the original 768 × 512 reference grid.
const seedBedEdges=[
 [[243,208],[380,154],[510,207],[381,273]],
 [[37,262],[189,199],[335,266],[188,335]],
 [[410,272],[553,198],[717,259],[551,335]],
 [[211,345],[356,274],[524,346],[373,419]],
 [[10,356],[113,311],[294,398],[181,453],[90,409],[30,380]],
 [[452,400],[654,300],[761,338],[690,387],[562,446]]
];
let seedDrag=null, consumeSeedClick=false;
function showSeedDrag(d){
 if(window.KitchenGardenMap?.region()==='meadow')window.KitchenGardenMap.navigate('beds');
 d.zones=document.createElement('div');
 d.zones.className='gd-dropzones';d.zones.setAttribute('aria-hidden','true');
 for(const [index,points] of seedBedEdges.entries()){
  const zone=document.createElement('i');zone.dataset.seedBed=index;
  zone.className=st.plots[index]?'gd-taken':'gd-empty';
  zone.style.clipPath='polygon('+points.map(([x,y])=>x/768*100+'% '+y/512*100+'%').join(',')+')';
  d.zones.append(zone);
 }
 d.host.querySelector('.gd-map').append(d.zones);
 d.ghost=document.createElement('div');d.ghost.className='gd-seed-ghost';d.ghost.setAttribute('aria-hidden','true');
 d.label=document.createElement('span');d.ghost.append(d.button.querySelector('img').cloneNode(),d.label);
 document.body.append(d.ghost);d.button.classList.add('gd-picked-up');
 d.host.setPointerCapture(d.pointerId);
}
function seedTarget(d){
 const hit=document.elementFromPoint(d.x,d.y);
 return hit?.parentElement===d.zones?Number(hit.dataset.seedBed):-1;
}
function drawSeedDrag(d){
 const index=seedTarget(d),occupied=index>=0&&!!st.plots[index];
 if(d.index!==index||d.occupied!==occupied){
  d.zones.children[d.index]?.classList.remove('gd-target');
  d.zones.children[index]?.classList.add('gd-target');
  d.index=index;d.occupied=occupied;
  d.label.textContent=index<0?'拖到空地':occupied?'这畦已种了'+word(st.plots[index].id):'松手种到第'+numbers[index]+'畦';
  d.ghost.classList.toggle('gd-invalid',occupied);
  d.width=d.ghost.offsetWidth;
 }
 const left=Math.min(innerWidth-d.width-4,Math.max(4,d.x-24));
 d.ghost.style.transform='translate3d('+left+'px,'+Math.max(2,d.y-55)+'px,0)';
}
function edgeSpeed(y){
 const edge=Math.min(78,innerHeight*.13);
 if(y<edge)return -Math.ceil(Math.min(1,(edge-y)/edge)*12);
 if(y>innerHeight-edge)return Math.ceil(Math.min(1,(y-innerHeight+edge)/edge)*12);
 return 0;
}
function scrollSeedDrag(d){
 if(seedDrag!==d)return;
 if(!d.host.isConnected){endSeedDrag();return}
 d.frame=0;const speed=edgeSpeed(d.y),scroller=window.KitchenScrollRoot(),before=scroller.scrollTop;
 const moved=window.KitchenGardenMap?.edgeScroll(d.host.querySelector('.gd-map'),d.x,d.y);
 if(speed)scroller.scrollBy({top:speed,behavior:'instant'});
 if(!moved&&scroller.scrollTop===before)return;
 drawSeedDrag(d);d.frame=requestAnimationFrame(()=>scrollSeedDrag(d));
}
function endSeedDrag(){
 const d=seedDrag;if(!d)return;
 seedDrag=null;cancelAnimationFrame(d.frame);d.zones?.remove();d.ghost?.remove();
 d.button.classList.remove('gd-picked-up');
 if(d.host.hasPointerCapture(d.pointerId))d.host.releasePointerCapture(d.pointerId);
}
function dropSeed(d,index){
 withGardenLock(()=>{
  sync();
  if(plant(index,d.id)){
   selected=index;if(st.seeds[d.id])st.pick=d.id;
  }else notice=st.plots[index]?'这畦已经种了'+word(st.plots[index].id)+'，请换一块空地。':'这包种子已经用完了。';
  save();refresh();badges();
 });
}
document.addEventListener('pointerdown',event=>{
 consumeSeedClick=false;
 const button=event.target.closest?.('#gd-tools [data-gd="pick"]');
 if(!button||button.disabled||!event.isPrimary||event.button!==0||seedDrag)return;
 seedDrag={button,id:button.dataset.id,host:button.closest('#garden-root'),pointerId:event.pointerId,
  startX:event.clientX,startY:event.clientY,frame:0};
 button.setPointerCapture(event.pointerId);
});
document.addEventListener('pointermove',event=>{
 const d=seedDrag;if(d?.pointerId!==event.pointerId)return;
 d.x=event.clientX;d.y=event.clientY;
 if(!d.host.isConnected||!d.button.isConnected){endSeedDrag();return}
 if(!d.ghost){
  if(Math.hypot(d.x-d.startX,d.y-d.startY)<7)return;
  showSeedDrag(d);
 }
 drawSeedDrag(d);
 if(!d.frame)d.frame=requestAnimationFrame(()=>scrollSeedDrag(d));
});
document.addEventListener('pointerup',event=>{
 const d=seedDrag;if(d?.pointerId!==event.pointerId)return;
 d.x=event.clientX;d.y=event.clientY;
 const index=d.ghost?seedTarget(d):-1;
 consumeSeedClick=!!d.ghost;endSeedDrag();
 if(index>=0)dropSeed(d,index);
 else if(d.ghost&&d.host.isConnected)refresh();
});
document.addEventListener('click',event=>{
 if(consumeSeedClick&&event.detail>0){
  consumeSeedClick=false;event.preventDefault();event.stopImmediatePropagation();
 }
},true);
document.addEventListener('pointercancel',event=>{if(seedDrag?.pointerId===event.pointerId)endSeedDrag()});
document.addEventListener('lostpointercapture',event=>{if(event.target===seedDrag?.host)endSeedDrag()});
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&seedDrag){consumeSeedClick=!!seedDrag.ghost;endSeedDrag()}
});
window.addEventListener('blur',endSeedDrag);
window.addEventListener('hashchange',endSeedDrag);
document.addEventListener('visibilitychange',()=>{if(document.hidden)endSeedDrag()});
const ico='<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M11 21v-9m0 3C4 15 3 10 3 6c6 0 9 4 8 9Zm0-3c0-6 4-10 10-10 0 6-3 10-10 10Z"/></svg>';
function link(home){load();return '<button type="button" class="'+(home?'tt-note tt-gd':'side-tab gd-tab')+'" data-do="nav" data-val="garden" data-gd="go">'+ico+'<span>菜园</span><i data-gd-count>'+badge()+'</i></button>'}
function dispatch(b,point){
 const fromWallet=!!b.closest?.('.gd-wallet'),fromReceipt=!!b.closest?.('.next-stop');
 sync();harvestNext=null;const {gd:a,id}=b.dataset;let idx=Number(b.dataset.i),reveal='';
 notice='';
 if(a==='bed'&&Number.isInteger(idx)&&idx>=0&&idx<6)selected=idx;
 else if(a==='tab'&&Object.hasOwn(tabs,id)){if(tab!==id)decor.selectNone();tab=id;}
 else if(a==='pick'&&st.seeds[id])st.pick=id;
 else if(a==='plant')plant(selected);else if(a==='water')water(selected);else if(a==='harvest')harvest(selected);
 else if(a==='buy')buy(id);else if(a==='sell')sell(id);
 else if(a==='cancelDecor'){decor.selectNone();}
 else if(a==='visit'){decor.selectNone();tab='seeds';}
 else {const r=decor.mutate(st,a,id,point);if(r.tab)tab=r.tab;if(r.note)notice=r.note;if(r.reveal)reveal=r.reveal;}
 save();refresh();badges();
 if(a==='visit'){const piece=document.querySelector('.gds-piece[data-piece="'+CSS.escape(id)+'"]');if(piece)window.KitchenGardenLife?.visit(piece)}
 if(reveal){window.KitchenGardenMap.navigate(reveal);document.querySelector('.gd-map-view')?.scrollIntoView({block:'nearest'});}
 if((fromWallet&&tab==='shop')||(fromReceipt&&a==='tab')){setShed(true);const target=document.querySelector('#gd-tabs [aria-pressed="true"]');target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest'});}
 if(a==='pick'||(a==='tab'&&id==='seeds'))window.KitchenGardenMap?.navigate('beds');
 if(a==='choose'){const view=document.querySelector('.gd-map-view');view?.focus({preventScroll:true});view?.scrollIntoView({block:'nearest'});}
}
function withGardenLock(action){
 if(navigator.locks&&!demo())return navigator.locks.request(KEY,action).catch(err=>{if(err.name==='SecurityError')return action();console.error(err)});
 return action();
}
document.addEventListener('click',e=>{
 const b=e.target.closest?.('[data-gd]');if(!b||b.disabled)return;
 if(b.dataset.gd==='go'){if(!b.hasAttribute('data-do'))document.querySelector('[data-do="nav"][data-val="garden"]')?.click();return}
 if(!b.closest('#garden-root'))return;
 withGardenLock(()=>dispatch(b));
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(timer);else tick()});
window.addEventListener('storage',e=>{if(!demo()&&(e.key===KEY||e.key===null)){if(!e.newValue)st=null;load();decor.applyOutfit(decor.model(st));refresh();badges()}});
decor.connect((action,id,point)=>withGardenLock(()=>{if(document.querySelector('.gd-map[data-editing="true"]'))dispatch({dataset:{gd:action,id}},point);}));
try{if(!demo())decor.applyOutfit(decor.model(JSON.parse(localStorage.getItem(KEY)||'{}')));}catch{}
window.KitchenGarden={receiptPlots:id=>(st?.receiptPlots?.[id]||[]).filter(Boolean),page,button:()=>link(false),homeButton:()=>link(true),useFor,restoreFor,
 has:id=>{load();return known(id)&&!!st.basket[id]},actedToday:()=>{load();return !!today().acted}};
})();
