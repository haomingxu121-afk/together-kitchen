// 看山小铺 shares the garden wallet. Positions are percentages of the whole garden painting.
(() => {
'use strict';
const catalog={
 pinwheel:{name:'竹柄小风车',price:3,kind:'yard',detail:'插在田埂边的四色纸风车'},
 lamp:{name:'溪边石灯',price:6,kind:'yard',detail:'青灰石座里透出一盏暖灯'},
 planter:{name:'雏菊花箱',price:4,kind:'yard',detail:'装满白雏菊的旧木箱'},
 bench:{name:'枣木长凳',price:8,kind:'yard',detail:'树荫下歇脚的小长凳'},
 shadeUmbrella:{name:'竹叶凉伞',price:9,kind:'yard',detail:'看山可以来伞下躲太阳'},
 bookcart:{name:'午后书车',price:7,kind:'yard',detail:'小小书架上摊开了一本书'},
 birdbath:{name:'青石鸟浴盆',price:6,kind:'yard',detail:'盛一汪水，给来客歇脚'},
 picnic:{name:'格纹野餐垫',price:5,kind:'yard',detail:'草地上的藤篮与茶杯'},
 swing:{name:'藤蔓秋千',price:10,kind:'yard',detail:'木架下垂着一张秋千椅'},
 birdhouse:{name:'蓝顶鸟屋',price:7,kind:'yard',detail:'在园里添一个落脚处'},
 arch:{name:'紫藤花门',price:10,kind:'yard',detail:'开满淡紫色花串的竹门'},
 sunflower:{name:'向日葵陶盆',price:4,kind:'yard',detail:'给草坪添两朵金黄的花'},
 cat:{name:'橘猫团团',price:12,kind:'pet',detail:'找一块暖草地，蜷起来打盹'},
 dog:{name:'小狗栗子',price:12,kind:'pet',detail:'沿着草坪散步，累了趴下歇歇'},
 chick:{name:'绒绒小鸡',price:7,kind:'pet',detail:'抬起小脚，在草尖旁啄一啄'},
 finch:{name:'青羽小雀',price:8,kind:'pet',detail:'飞上枝头，也喜欢停在篱笆边'},
 butterfly:{name:'杏黄小蝶',price:5,kind:'pet',detail:'在花与树荫间轻轻扑翅'},
 ...window.KitchenGardenWardrobe.items
};
function itemArt(id){
 const item=catalog[id];
 if(item?.kind==='yard')return '<img loading="lazy" decoding="async" class="gds-prop-art" alt="" draggable="false" src="assets/garden/props/'+id+'.webp">';
 if(item?.kind==='pet')return window.KitchenGardenLife?.icon(id)||'';
 return window.KitchenGardenWardrobe.icon(id);
}
const has=id=>Object.hasOwn(catalog,id);
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
function model(st){
 if(!st.decor||typeof st.decor!=='object'||Array.isArray(st.decor))st.decor={};
 const d=st.decor;
 if(!Array.isArray(d.owned))d.owned=[];
 if(!Array.isArray(d.petHome))d.petHome=[];
 if(!d.placed||typeof d.placed!=='object')d.placed={};
 if(d.mapVersion==null || d.mapVersion===1){
  // Existing positions were percentages of the left-hand painting alone.
  for(const pos of Object.values(d.placed))if(Number.isFinite(pos?.x))pos.x/=2;
  d.mapVersion=2;
 }
 window.KitchenGardenWardrobe.normalize(d);
 return d;
}
const applyOutfit=window.KitchenGardenWardrobe.applyOutfit;
let category='seeds',selected='',drag=null,storeAction=null,swallow=null;
function act(type,id,label,extra=''){
 return '<button type="button" class="gd-action" data-gd="'+type+'" data-id="'+id+'" '+extra+'>'+label+'</button>';
}
function shelfHead(){return '<div class="gds-categories" aria-label="货架">'+Object.entries({seeds:'种子',wear:'看山配饰',yard:'菜园摆件',pet:'小动物'}).map(([id,text])=>act('shelf',id,text,'aria-pressed="'+(category===id)+'"')).join('')+'</div>';}
const portrait=window.KitchenGardenWardrobe.portrait;
function shelf(st,seedList){
 const d=model(st);
 const sale='<button class="gd-read" type="button" data-gd="tab" data-id="basket">用收成换种子券 →</button>';
 if(category==='seeds')return shelfHead()+sale+seedList;
 return shelfHead()+(category==='wear'?portrait(d)+window.KitchenGardenWardrobe.slotPicker():'')+'<ul class="gd-stock">'+Object.entries(catalog).filter(([,v])=>v.kind===category).map(([id,v])=>{
 const have=d.owned.includes(id);
 return '<li'+window.KitchenGardenWardrobe.rowAttrs(v.slot)+'><span class="gds-icon">'+itemArt(id)+'</span><div><strong>'+v.name+'</strong><small>'+(v.slot?window.KitchenGardenWardrobe.slots[v.slot]+' · ':'')+v.detail+'</small></div>'+(have?(v.kind==='pet'?act('petVisit',id,d.petHome.includes(id)?'来园里':'去看看'):act('tab','decor','去布置')):act('exchange',id,(v.kind==='pet'?'领养 · ':'换 · ')+v.price+' 券',st.tickets<v.price?'disabled title="种子券不足"':''))+'</li>';
 }).join('')+'</ul>'+sale;
}
function storage(st){
 const d=model(st);
 return (d.owned.some(x=>catalog[x]?.kind==='wear')?portrait(d):'')+(d.owned.length?'<ul class="gds-owned">'+d.owned.filter(has).map(id=>{
 const item=catalog[id],on=window.KitchenGardenWardrobe.isWorn(d,id),placed=!!d.placed[id],yard=item.kind==='yard';
 if(item.kind==='pet'){
  const home=d.petHome.includes(id);
  return '<li><span class="gds-icon">'+itemArt(id)+'</span><div><strong>'+item.name+'</strong><small>'+(home?'在窝里':'在园里')+'</small></div>'+act('petHome',id,home?'来园里':'回窝')+'</li>';
 }
 const label=yard?(placed?'移动':'摆放'):on?'取下':'戴上';
 return '<li>'+ (yard?'<button type="button" class="gds-source" data-gd="choose" data-id="'+id+'" aria-pressed="'+(selected===id)+'" aria-label="摆放或拖动'+item.name+'">'+itemArt(id)+'</button>':'<span class="gds-icon">'+itemArt(id)+'</span>')+'<div><strong>'+item.name+'</strong><small>'+(yard?(placed?'已在园中':'收纳中'):(on?'已佩戴':'已拥有'))+'</small></div>'+act(yard?'choose':'wear',id,label)+(yard&&placed?act('putaway',id,'收回'):'')+'</li>';
 }).join('')+'</ul>':'<p class="gd-muted">换到的摆件和配饰会收在这里。</p>')+act('shelf','yard','去小铺换摆件');
}
function stage(st,edit,ground=false){
 const d=model(st);
 return Object.entries(d.placed).filter(([id,p])=>(id==='picnic')===ground&&d.owned.includes(id)&&catalog[id]?.kind==='yard'&&Number.isFinite(p?.x)&&Number.isFinite(p?.y)).map(([id,p])=>{
  const label=(edit&&selected?'移动':'让看山去')+catalog[id].name+(edit?'，拖动可挪位置':'');
  return '<button type="button" class="gds-piece" data-piece="'+id+'" aria-label="'+label+'" title="'+label+'" style="left:'+p.x+'%;top:'+p.y+'%;z-index:'+Math.round(p.y)+'">'+itemArt(id)+(id==='pinwheel'?'<span class="gds-rotor" aria-hidden="true">'+itemArt(id)+'</span>':'')+'</button>';
 }).join('');
}
function message(){return selected&&has(selected)?'点园中任意位置放下'+catalog[selected].name+'，也可以直接拖动。':'把摆件拖进园中，可以随时挪动或收回。'}
function mutate(st,a,id,point){
 const d=model(st),v=has(id)&&catalog[id];
 if(a==='shelf'&&['seeds','wear','yard','pet'].includes(id)){category=id;selected='';return {tab:'shop'};}
 if(!v)return {};
 if(a==='exchange'){
  if(d.owned.includes(id))return {note:'你已经换过'+v.name+'。'};
  if(st.tickets<v.price)return {note:'种子券不足。收获篮里的蔬菜可以换券。'};
  st.tickets-=v.price;d.owned.push(id);selected=v.kind==='yard'?id:'';
  if(v.kind==='pet')return {tab:'shop',reveal:'meadow',note:v.name+'来园里了。'};
  return {tab:'decor',note:'换到了'+v.name+'。'+(v.kind==='wear'?'点「戴上」给看山试试。':'点园中空处或拖动摆件就能摆放。')};
 }
 if(!d.owned.includes(id))return {};
 if(a==='petVisit'&&v.kind==='pet'){
  d.petHome=d.petHome.filter(name=>name!==id);
  return {tab:'shop',reveal:'meadow',note:v.name+'在树荫草坪上。'};
 }
 if(a==='petHome'&&v.kind==='pet'){
  d.petHome=d.petHome.includes(id)?d.petHome.filter(name=>name!==id):[...d.petHome,id];
  return d.petHome.includes(id)?{tab:'decor',note:v.name+'回窝休息了。'}:{tab:'shop',reveal:'meadow',note:v.name+'来园里玩了。'};
 }
 if(a==='wear'&&v.kind==='wear'){const on=window.KitchenGardenWardrobe.toggle(d,id);return {note:on?'看山穿戴了'+v.name+'。':'配饰已收好。'};}
 if(v.kind!=='yard')return {};
 if(a==='choose'){selected=id;return {tab:'decor',note:message()};}
 if(a==='putaway'){delete d.placed[id];selected='';return {note:v.name+'已收回。'};}
 if(a==='place'&&Number.isFinite(point?.x)&&Number.isFinite(point?.y)){
  d.placed[id]={x:Math.round(clamp(point.x,2.5,97.5)*100)/100,y:Math.round(clamp(point.y,7.5,92.5)*100)/100};
  selected='';return {note:v.name+'放好了。'};
 }
 return {};
}
const mapEl=()=>document.querySelector('.gd-map[data-editing="true"]');
function pointIn(x,y,map){
 const r=map.getBoundingClientRect(),visible=map.parentElement.getBoundingClientRect();
 return x>=visible.left&&x<=visible.right&&y>=r.top&&y<=r.bottom?{x:(x-r.left)*100/r.width,y:(y-r.top)*100/r.height}:null;
}
function clearDrag(suppressClick=false){
 if(!drag)return;
 if(suppressClick===true&&drag.ghost)swallow=drag.p;
 cancelAnimationFrame(drag.raf);drag.ghost?.remove();drag.source.classList.remove('gds-moving');drag=null;
}
function follow(){
 const g=drag,map=mapEl();if(!g?.ghost||!map)return;
 const v=g.y<48?-12:g.y>innerHeight-48?12:0;
 const scroller=window.KitchenScrollRoot(),before=scroller.scrollTop,pan=window.KitchenGardenMap?.edgeScroll(map,g.x,g.y);
 if(v)scroller.scrollBy({top:v,behavior:'instant'});
 if(pan||scroller.scrollTop!==before)g.raf=requestAnimationFrame(follow);
}
document.addEventListener('pointerdown',e=>{
 if(e.isPrimary)swallow=null;
 const source=e.target.closest?.('.gds-source,.gds-piece');
 if(!mapEl()||!source||source.disabled||!e.isPrimary||e.button!==0)return;
 clearDrag();drag={source,id:source.dataset.piece||source.dataset.id,p:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};
});
document.addEventListener('pointermove',e=>{
 const g=drag;if(!g||e.pointerId!==g.p)return;
 const map=mapEl();if(!map){clearDrag();return;}
 if(!g.ghost&&Math.hypot(e.clientX-g.startX,e.clientY-g.startY)<6)return;
 if(!g.ghost){
  g.ghost=document.createElement('div');g.ghost.className='gds-ghost';g.ghost.innerHTML=itemArt(g.id);document.body.append(g.ghost);
  g.ghost.style.width=map.clientWidth*.05+'px';g.source.classList.add('gds-moving');
  try{g.source.setPointerCapture(e.pointerId);}catch{}
 }
 e.preventDefault();g.x=e.clientX;g.y=e.clientY;
 g.ghost.style.left=g.x+'px';g.ghost.style.top=g.y+'px';cancelAnimationFrame(g.raf);follow();
},{passive:false});
document.addEventListener('pointerup',e=>{
 const g=drag;if(!g||e.pointerId!==g.p)return;
 if(g.ghost){
  const map=mapEl(),p=map&&pointIn(e.clientX,e.clientY,map);
  if(p)storeAction?.('place',g.id,p);
  swallow=e.pointerId;
 }
 clearDrag();
});
document.addEventListener('click',e=>{
 if(swallow!==null&&e.detail>0&&(e.pointerId===undefined||e.pointerId===swallow)){swallow=null;e.preventDefault();e.stopImmediatePropagation();return;}
 const map=mapEl();if(!map){
  const piece=e.target.closest?.('.gd-map[data-editing=false] .gds-piece');
  if(piece)window.KitchenGardenLife?.visit(piece);
  return;
 }
 if(!map.contains(e.target))return;
 const piece=e.target.closest('[data-piece]');
 if(piece){storeAction?.(selected?'choose':'visit',piece.dataset.piece);return;}
 if(selected){const p=pointIn(e.clientX,e.clientY,map);if(p)storeAction?.('place',selected,p);}
},true);
document.addEventListener('pointercancel',e=>{if(drag?.p===e.pointerId)clearDrag();});
window.addEventListener('hashchange',clearDrag);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearDrag();});
window.addEventListener('blur',clearDrag);
document.addEventListener('keydown',e=>{
 const map=mapEl();if(!map)return;
 if(e.key==='Escape'){clearDrag(true);if(selected)storeAction?.('cancelDecor','');return;}
 const view=map.closest('.gd-map-view');
 if(!view.contains(e.target))return;
 const piece=e.target.closest('[data-piece]');
 if(piece&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
  e.preventDefault();const distance=e.shiftKey?5:1;
  const x=parseFloat(piece.style.left)+({ArrowLeft:-distance,ArrowRight:distance}[e.key]||0);
  const y=parseFloat(piece.style.top)+({ArrowUp:-distance,ArrowDown:distance}[e.key]||0);
  storeAction?.('place',piece.dataset.piece,{x,y});return;
 }
 if(!piece&&selected&&(e.key==='Enter'||e.key===' ')){
  e.preventDefault();storeAction?.('place',selected,{x:(view.scrollLeft+view.clientWidth/2)/map.clientWidth*100,y:50});
 }
});
window.KitchenGardenDecor={shelf,storage,stage,mutate,model,message,applyOutfit,selectNone:()=>{selected='';clearDrag();},dragging:()=>!!drag,connect:fn=>{storeAction=fn;}};
})();
