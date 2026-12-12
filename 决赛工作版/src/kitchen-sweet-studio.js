(() => {
'use strict';
const R=window.KitchenSweetRecipes;
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const baseGroups=[['冷藏定型',['crepe','pudding','basque','yogurt']],['烤箱出炉',['pound','cookie','eggtart','muffin','madeleine','brownie','scone']]];
const flat=new Set(['matcha','cocoa','caramel']);
let uid=0;
function photo(src,x=0,y=0,w=640,h=440,extra='') {return '<image href="'+src+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" preserveAspectRatio="none" '+extra+'/>';}
// The source paintings include their own wide plate. Isolate the food for a
// new serving arrangement; the underlying dessert plate is always drawn whole.
const silhouettes={
  crepe:'M158 213Q209 158 284 101L341 46Q351 37 368 44Q409 48 441 70Q478 92 498 116Q502 127 498 153L497 245Q498 255 487 259Q352 300 189 333Q165 337 159 332Q156 327 158 320Q155 312 159 304Q156 295 159 287Q155 277 158 268Q155 258 159 250Q156 240 160 231Q154 220 158 213Z',
  basque:'M169 239Q204 197 258 149Q301 109 319 78Q324 55 338 44Q350 36 366 41Q381 42 395 59Q401 69 411 64Q429 60 441 78Q459 100 476 132Q485 145 480 185L471 242Q468 254 454 258L190 327Q166 332 166 321Z',
  pudding:'M158 229Q159 208 183 188L209 133Q216 98 259 83Q315 61 371 81Q421 95 431 124L449 187Q471 205 477 231Q481 261 447 286Q400 322 328 325Q247 325 196 292Q155 267 158 229Z',
  pound:'M94 249Q116 202 151 184L198 169Q226 161 243 177L250 190L246 154Q249 141 263 130L334 74Q361 56 396 54Q439 48 462 72Q511 92 533 130L526 155L508 217Q497 230 477 244L395 301Q384 308 371 300L350 287L350 299Q349 312 336 323L218 376Q204 382 192 371L158 335Q150 342 139 331L105 294Q94 281 94 261Z',
  cookie:'M197 143Q202 119 219 104Q245 83 274 85Q309 83 329 102Q348 124 354 151Q357 184 338 209Q311 216 286 230Q271 236 248 231Q210 221 199 194Q190 171 197 143Z',
  poundSlice:'M143 277Q146 250 177 218Q206 191 247 194Q273 184 296 193Q316 196 326 220L348 285Q351 297 343 313Q340 321 328 326L221 374Q201 383 187 367L153 317Q142 293 143 277Z',
  splitCookie:'M272 236Q281 215 314 209Q355 207 384 222Q410 239 420 273Q425 301 406 327Q394 342 381 346L356 326L343 315L319 297L303 286L279 269L270 261Z M188 334Q177 317 190 289Q200 266 228 254Q251 247 273 249L276 268L291 279L294 311Q271 321 243 329L201 344Q192 344 188 334Z'
};
// Coordinates are in the 640 × 440 illustration. Each patch follows one
// visible pastry or cut face so ingredients stay inside the food.
const bakedSurfaces={
  eggtart:[[322,91,79,41,-4],[215,222,77,43,-11],[421,233,77,44,8]],
  muffin:[[202,123,80,48,-9],[396,94,85,45,6],[315,272,82,50,-15]],
  madeleine:[[309,116,74,61,-32],[190,224,72,81,-26],[401,267,68,69,34]],
  brownie:[[307,88,98,40,-10],[197,200,66,40,-12],[398,218,85,46,-5]],
  scone:[[196,118,65,42,-12],[410,85,73,39,-7],[283,272,83,51,-13]],
};
const dessertSurfaces={
  pudding:[[313,120,104,39,0]],basque:[[351,136,79,39,-25]],
  crepe:[[353,131,99,39,-25]],pound:[[383,115,88,44,-14]],cookie:[[274,153,64,43,-10]],
  yogurt:[[320,171,158,39,0]]
};
const paints={
  mango:['#d87e19','#ffbd4a','#ffe18a'],blueberry:['#35305b','#59517e','#9c8ec0'],
  strawberry:['#9d293d','#d84750','#f88777'],nuts:['#88512d','#c78c57','#ecd0a0'],
  cocoa:['#6f4129','#835034','#a87850'],matcha:['#677943','#82964b','#acc471']
};
const spots=[[-.60,-.13],[.29,-.52],[-.10,.36],[.69,.11],[-.35,-.49],[.37,.53],[-.61,.36],[.1,-.06],[.61,-.29],[-.20,.07],[.14,.58],[-.31,.50]];
function decoration(s,k,index,surface){
  const [x,y,rx,ry,angle]=surface, use=R.toppingUse(s,k).stage;
  const project=(u,v)=>'translate('+Math.round(u*rx)+' '+Math.round(v*ry)+')';
  let pieces='';
  if(k==='caramel')pieces='<path d="M'+(-rx*.78)+' '+ry*.1+'q'+rx*.62+' '+(-ry*.7)+' '+rx*.95+' '+(-ry*.15)+'t'+rx*.46+' '+(-ry*.08)+'" stroke="#a85b25" stroke-width="5" fill="none" stroke-linecap="round"/>';
  else if(k==='cream'){
    for(const [a,b] of [[-.34,.14],[.10,-.17],[.50,-.28]])pieces+='<g transform="'+project(a,b)+' scale('+Math.min(1.2,rx/92)+')"><path d="M-11 2q-1-6 4-8-1-4 4-7 0-3 5-7 0 6 5 9 5 2 4 6 9 8-2 11Q-8 9-11 2Z" fill="#fff2d4" stroke="#c19d73" stroke-width="1.3"/><path d="M-7-1q8 4 16-4M-4-8q5 1 8-4" stroke="#ddb98f" fill="none"/></g>';
  }else if(k==='matcha'||k==='cocoa'){
    const [edge,mid,light]=paints[k];
    pieces='<ellipse rx="'+(rx*.89)+'" ry="'+(ry*.78)+'" fill="'+mid+'" opacity=".43"/>';
    for(let j=0;j<35;j++){const a=j*2.39996, d=Math.sqrt((j+.5)/35);pieces+='<circle cx="'+Math.round(Math.cos(a)*d*rx*.89)+'" cy="'+Math.round(Math.sin(a)*d*ry*.8)+'" r="'+(1+j%3*.48)+'" fill="'+(j%3?edge:light)+'" opacity=".63"/>';}
  }else{
    const [edge,fill,light]=paints[k],baked=use==='fold',layer=use==='layer';
    for(let j=0;j<(baked?12:layer?6:5);j++){
      const [a,b]=spots[(j*5+index*3)%spots.length];
      const scale=Math.min(1.25,rx/85)*(baked?.59:1)*(j%3===1?.77:1),trans=project(a,b)+' rotate('+(j*33%64-20)+') scale('+scale+')';
      let mark='';
      if(k==='blueberry'&&!baked)mark='<ellipse rx="8" ry="7" fill="'+fill+'" stroke="'+edge+'"/><path d="m-1-3 2 1 2-1-1 2h-2z" fill="'+edge+'"/><ellipse cx="-3" cy="-3" rx="2" ry="1.2" fill="'+light+'"/>';
      else if(k==='strawberry'&&!baked)mark='<path d="M-9-3Q-6-10 0-7 7-11 10-4 9 2 0 9-6 6-9-3Z" fill="'+fill+'" stroke="'+edge+'"/><path d="m-5-3 1 1m4-2 1 1m3 1 1 1m-6 1 1 1" stroke="#f5dc9b" stroke-width="1.35"/>';
      else mark='<path d="m-8-3 6-4 9 3 1 7-9 4-7-4z" fill="'+fill+'" stroke="'+edge+'" stroke-width="1.1"/><path d="m-7-3 5 3 7-3-7-3z" fill="'+light+'" opacity=".8"/>';
      pieces+='<g transform="'+trans+'">'+mark+'</g>';
    }
  }
  return '<g data-mix="'+k+'" transform="translate('+x+' '+y+') rotate('+angle+')">'+pieces+'</g>';
}
function topLayers(s,surfaces=dessertSurfaces[s.base]||bakedSurfaces[s.base]){
  let result='';
  const sorted=[...s.tops].sort();
  const powders=sorted.filter(k=>k==='cocoa'||k==='matcha');
  const isFruit=k=>['strawberry','blueberry','mango'].includes(k);
  for(const [i,k] of sorted.entries()){
    // Show the filling/fruits inside the exposed layers, below the top garnish.
    if(s.base==='crepe'&&(isFruit(k)||powders.includes(k)||k==='cream')){
      const color=paints[k]?.[1]||'#fff2da',parts=[];
      for(let line=0;line<4;line++){
        const y=239+line*19;
        if(isFruit(k)){
          for(let j=0;j<5;j++){const x=193+j*60+line%2*13+i*9;parts.push('<ellipse cx="'+x+'" cy="'+(y-(x-177)*.26)+'" rx="6" ry="2.6" transform="rotate(-14 '+x+' '+(y-(x-177)*.26)+')" fill="'+color+'"/>');}
        }else parts.push('<path d="M170 '+y+' Q322 '+(y-35)+' 486 '+(y-85)+'" fill="none" stroke="'+color+'" stroke-width="3.5" opacity=".8"/>');
      }
      result+='<g>'+parts.join('')+'</g>';
    }
    if(s.base==='yogurt'&&isFruit(k)){
      result+='<path d="M196 '+(169+i*9)+' Q254 138 329 167 T449 166 Q421 195 350 182 T244 188" fill="none" stroke="'+paints[k][1]+'" opacity=".54" stroke-width="6" stroke-linecap="round"/>';
    }
    if(s.base==='basque'&&k==='strawberry'){
      // One small cluster on the caramelized top, with the coulis following
      // the slanted cut face into a little pool on the saucer.
      result+='<g data-mix="strawberry-jam"><ellipse cx="265" cy="302" rx="25" ry="4.7" fill="#b33743"/><path d="M365 98Q351 90 338 106T316 131Q302 143 299 155T286 183Q279 204 277 233T270 276Q270 291 265 300" fill="none" stroke="#a73242" stroke-width="7" stroke-linecap="round"/><path d="M353 100q-16 1-24 18m-44 78-3 13m-8 52-2 12" stroke="#f79485" stroke-width="2" fill="none" stroke-linecap="round"/></g>';
      result+=decoration(s,k,i,[352,95,40,17,-26]);
      continue;
    }
    for(const patch of surfaces){
      let region=patch;
      if(powders.length===2&&powders.includes(k)){
        const [x,y,rx,ry,rot]=patch,side=k==='cocoa'?-1:1;
        region=[x+rx*.32*side,y-ry*.09*side,rx*.62,ry*.77,rot];
      }
      result+=decoration(s,k,i,region);
    }
  }
  return result;
}
const finished='assets/sweet/finished/';
const special={
 'pudding--mango-strawberry':'pudding-strawberry-mango','cookie--mango':'cookies-mango',
 'basque--strawberry':'basque-strawberry','pound--blueberry-matcha':'cake-blueberry-matcha'
};
const calibratedTone=new Set([...Object.values(special),'eggtart','muffin','madeleine','scone']);
function paintedSource(s){
  const key=s.base+'--'+[...s.tops].sort().join('-');
  const exact=special[key]?finished+special[key]+'.webp':window.KitchenSweetArt?.[key];
  const src=exact||(bakedSurfaces[s.base]?finished+s.base+'.webp':'');
  const slug=src.startsWith(finished)?src.slice(finished.length,-5):'';
  return {src,exact,mask:calibratedTone.has(slug)?'assets/sweet/masks/'+slug+'.webp':''};
}
function toneLayer(src,mask,tone,id){
  if(tone===1||!mask)return '';
  return '<defs><mask id="'+id+'-skin" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="640" height="440">'+photo(mask)+'</mask></defs>'+
    photo(src,0,0,640,440,'mask="url(#'+id+'-skin)" style="filter:brightness('+(tone===0?1.19:.73)+') saturate('+(tone===0?.82:1.12)+')"');
}
function painted(s,id){
  const {src,exact,mask}=paintedSource(s);
  if(!src)return '';
  let body=photo(src)+toneLayer(src,mask,s.tone,id);
  if(!exact)body+=topLayers(s,bakedSurfaces[s.base]);
  return body;
}
// A second composition can put the fruit anywhere. Until its own mask is
// calibrated, show the selected browning on a close-up of the same pastry.
const toneCrops={
  basque:['basque-strawberry',[96,174,49,49]],
  pudding:['pudding-strawberry-mango',[207,169,110,47]],
  pound:['cake-blueberry-matcha',[470,153,63,59]],
  cookie:['cookies-mango',[85,149,95,92]],
  eggtart:['eggtart',[252,45,142,82]],muffin:['muffin',[127,86,131,83]],
  madeleine:['madeleine',[142,200,101,94]],scone:['scone',[335,57,143,59]]
};
function toneStudy(s){
  const b=R.bases[s.base],ref=toneCrops[s.base];
  if(!b.tone||!ref)return '';
  const {exact,mask}=paintedSource(s);if(!exact||mask)return '';
  const [slug,view]=ref,src=finished+slug+'.webp',m='assets/sweet/masks/'+slug+'.webp';
  return '<figure class="ks-cross ks-tone-study"><svg viewBox="'+view.join(' ')+'" aria-hidden="true">'+photo(src)+toneLayer(src,m,s.tone,'ks-tone-study-'+(++uid))+'</svg><figcaption>'+e(b.tone)+'示意<b>'+['偏浅','适中','偏深'][s.tone]+'</b></figcaption></figure>';
}
function pastryPlate(s,id){
  const base=s.base,image=R.bases[base].image;
  const defs=['<clipPath id="'+id+'-food"><path d="'+silhouettes[base]+'"/></clipPath>',
    '<filter id="'+id+'-shadow" x="-18%" y="-40%" width="140%" height="190%"><feGaussianBlur stdDeviation="6"/></filter>'];
  defs.push(photo(image,0,0,640,440,'id="'+id+'-raw"'));
  const raw='<use href="#'+id+'-raw"';
  let surface='';
  const filtered=s.tone===0?'brightness(1.14) saturate(.82)':'brightness(.77) saturate(1.15)';
  if(s.tone!==1){
    if(base==='pudding'||base==='basque'){
      defs.push('<mask id="'+id+'-tone" maskUnits="userSpaceOnUse" x="0" y="0" width="640" height="440" style="mask-type:alpha">'+photo('assets/sweet/masks/'+base+'-tone.webp')+'</mask>');
      surface=raw+' mask="url(#'+id+'-tone)" style="filter:'+filtered+'"/>';
    }else if(base==='pound'){
      defs.push('<clipPath id="'+id+'-tone"><path d="M248 150Q266 125 330 78Q380 41 430 56Q498 83 533 131L511 212 394 298 397 221Q369 160 329 153Z"/></clipPath>');
      surface=raw+' clip-path="url(#'+id+'-tone)" style="filter:'+filtered+'"/>';
    }
  }
  const filter=base==='cookie'&&s.tone!==1?' style="filter:'+filtered+'"':'';
  const contacts={
    crepe:'M153 320Q317 279 487 238L505 254Q408 290 166 341Z',
    basque:'M158 319Q313 279 452 242L472 255Q373 293 166 337Z',
    pound:'M94 273Q266 226 481 211L508 215 397 309 338 328 211 382 153 344Z',
    pudding:'M157 243Q157 325 324 324Q460 321 480 239Q465 332 322 334Q180 331 157 270Z',
    slice:'M151 312L211 365 336 306Q328 332 209 381Z',
    cookie:'M199 181Q207 221 259 230Q324 234 345 190Q339 238 279 240Q220 243 199 204Z'
  };
  const food=(clip,transform,garnish='')=>'<g transform="'+transform+'"><path d="'+(clip==='-broken'?'M188 333L278 300 374 340 411 322 386 350 275 317 197 346Z':clip==='-slice'?contacts.slice:contacts[base])+'" fill="#74523d" opacity=".27" filter="url(#'+id+'-shadow)"/><g clip-path="url(#'+id+clip+')"'+filter+'>'+raw+'/>'+surface+'</g>'+garnish+'</g>';
  let plate, portions='';
  const tops=topLayers(s);
  if(base==='pudding'){
    plate=photo('assets/art-plates/plate.webp',72,144,496,244);
    portions=food('-food','translate(320 190) scale(1.39) translate(-318 -194)',tops);
  }else if(base==='pound'){
    plate=photo('assets/art-plates/plate.webp',42,92,556,316);
    defs.push('<clipPath id="'+id+'-slice"><path d="'+silhouettes.poundSlice+'"/></clipPath>');
    portions=food('-food','translate(320 211) scale(1.13) translate(-316 -210)',tops);
    portions+=food('-slice','translate(414 288) rotate(8) scale(.83) translate(-247 -284)',topLayers(s,[[246,287,67,46,-25]]));
  }else if(base==='cookie'){
    plate=photo('assets/art-plates/plate.webp',47,88,546,302);
    defs.push('<clipPath id="'+id+'-broken"><path d="'+silhouettes.splitCookie+'"/></clipPath>');
    // Fan the fork marks around the plate and leave the broken biscuit in front.
    const whole=[[181,154,1,-29],[307,136,.98,12],[433,145,.98,66],[482,218,.96,42],[152,226,1.08,-60],[309,209,1.1,15]];
    for(const [x,y,k,angle] of whole){
      portions+=food('-food','translate('+x+' '+y+') rotate('+angle+') scale('+k+') translate(-274 -157)',tops);
    }
    portions+=food('-broken','translate(311 295) scale(1.12) translate(-302 -277)',topLayers(s,[[267,288,51,25,-20],[361,279,38,28,-18]]));
  }else{
    plate=photo('assets/art-plates/plate.webp',38,74,564,304);
    // Cut faces run in the same direction; the front portion overlaps the back one.
    portions=food('-food','translate(237 178) rotate(-10) scale(.99) translate(-330 -190)',tops);
    portions+=food('-food','translate(384 212) rotate(4) scale(1.10 1.04) translate(-330 -190)',tops);
  }
  return '<defs>'+defs.join('')+'</defs>'+plate+portions;
}

function yogurtBowl(s,id) {
  const colors=['#faf6e7','#fff7e7','#fff4db'], texture=photo('assets/toppings/yogurt.webp',130,114,379,112);
  const bowlBack=photo('assets/vessels/dessert-back.webp',0,20,640,360);
  const bowlFront=photo('assets/vessels/dessert-front.webp',0,20,640,360);
  const surface='<clipPath id="'+id+'-milk"><ellipse cx="320" cy="177" rx="192" ry="50"/></clipPath>';
  const fill='<ellipse cx="320" cy="177" rx="192" ry="50" fill="'+colors[s.texture]+'"/><g clip-path="url(#'+id+'-milk)" opacity="'+[.45,.72,1][s.texture]+'">'+texture+'</g>';
  const decorations=topLayers(s);
  return '<defs>'+surface+'</defs><g transform="translate(320 218) scale(1.29) translate(-320 -208)">'+bowlBack+fill+decorations+bowlFront+'</g>';
}
function art(raw) {
  const s=R.clean(raw);
  if(!s)return '';
  const id='ks-image-'+(++uid), layers=painted(s,id)||(s.base==='yogurt'?yogurtBowl(s,id):pastryPlate(s,id));
  return '<svg class="ks-art" xmlns="http://www.w3.org/2000/svg" width="640" height="440" viewBox="0 0 640 440" role="img" aria-label="'+e(R.displayName(s))+'">'+layers+'</svg>';
}
let host, timer=0;
const undoStack=[];
async function draw(ctx,spec,x,y,w,h) {
  const svg=await window.dishArtSVG(R.dish(spec,'export'),{compact:true});
  const img=new Image();
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  await img.decode();
  ctx.drawImage(img,x,y,w,h);
}
function initial(raw={},cleanDish=d=>d) {
  const entries=Array.isArray(raw?.tray)?raw.tray:[];
  const unique=new Set(),tray=[];
  for(const row of entries.slice(0,8)){
    if(typeof row?.id!=='string'||unique.has(row.id))continue;
    const dish=cleanDish(row.dish);
    if(!dish.items?.length)continue;
    unique.add(row.id);tray.push({id:row.id.slice(0,100),dish,run:row.run||null,memo:row.memo||null});
  }
  const j=raw?.job;
  const job=j&&typeof j.id==='string'&&R.valid(j.spec)&&Number.isFinite(j.end)?{id:j.id,spec:R.clean(j.spec),end:Math.min(Date.now()+3000,j.end)}:null;
  return {draft:R.clean(raw?.draft)||R.fresh('crepe'),job,tray,edit:typeof raw?.edit==='string'?raw.edit:null};
}
const state=()=>host.get();
const busy=()=>!!state().job;
const makeId=()=>window.KitchenDesign.localId();
const button=(act,label,val='',klass='secondary',attrs='')=>'<button type="button" class="'+klass+'" data-ks="'+act+'" data-value="'+e(val)+'" '+attrs+'>'+label+'</button>';
function remember() {
  undoStack.push(structuredClone(state()));
  if(undoStack.length>24)undoStack.shift();
}
function rewind(){
  if(!undoStack.length)return;
  clearTimeout(timer);host.set(undoStack.pop());save();watch();
}
function save(){host.save();if(host.onPage())host.paint();else host.refreshTray?.();}
function settle() {
  clearTimeout(timer);
  const s=state(), j=s.job;
  if(!j)return;
  if(j.end>Date.now()){watch();return;}
  const exists=s.tray.some(row=>row.id===j.id);
  if(!undoStack.length && !exists)undoStack.push({...structuredClone(s),job:null});
  if(!exists){s.tray.push({id:j.id,dish:R.dish(j.spec,j.id),memo:null,run:null});window.KitchenSweetPlay?.record(j.spec);}
  s.job=null;s.edit=null;
  save();if(host.onPage()){window.KitchenSound?.play(R.bases[j.spec.base].fridge?'serve':'oven-ready');host.notice(exists?'这份甜品已经在备菜台':'做好了，已放进'+(R.bases[j.spec.base].cold?'冷藏格':'常温格'));}
}
function watch(){clearTimeout(timer);if(host&&state().job)timer=setTimeout(settle,Math.max(0,state().job.end-Date.now()));}
function start() {
  const s=state();
  if(s.job)return;
  if(s.edit){
    const key=s.edit, row=s.tray.find(r=>r.id===key);
    if(row){remember();row.dish=R.dish(s.draft,key);s.edit=null;save();host.notice('已更新备餐中的甜品');}
    else {if(host.replaceTable(key,R.dish(s.draft,key)))undoStack.length=0;}
    return;
  }
  if(host.dessertRoom()<=0&&host.available()>0){host.notice('每桌最多三份甜品，取走一份后可以再加。');return;}
  if(host.available()<=0){host.notice('备菜台已放满，先开饭或取走一道。');return;}
  remember();s.job={id:makeId(),spec:R.clean(s.draft),end:Date.now()+3000};
  window.KitchenSound?.play(R.bases[s.draft.base].fridge?'pick':'oven-in');save();watch();
}
function startEdit(dish,id){
  if(busy()){host.notice('等这份完成或先撤销制作。');return false;}
  remember();state().draft=R.clean(dish.sweet);state().edit=id;host.save();host.open();return true;
}
function stage(dish,opts={}){
  const s=state();if(host.available()<=0)return false;
  const id=makeId();s.tray.push({id,dish:structuredClone(dish),run:opts.run||null,memo:opts.memo||null});return true;
}
function plateLabel(d){
  if(R.valid(d.sweet))return R.bases[d.sweet.base].cold?'冷藏':'常温';
  if(d.vessel==='cup')return window.KitchenVessel.cupState(d).hot?'保温':'冷藏';
  if(d.vessel==='dessert')return d.bake?'常温':'冷藏';
  return d.items?.length&&d.items.every(i=>i.method==='cold')?'冷藏':'保温';
}
function display(d){return R.valid(d.sweet)?art(d.sweet):window.dishArtMarkup(d,{compact:true});}
function context(){
  if(!host?.onPage())return null;
  const s=state(), b=R.bases[s.draft.base];
  return {name:R.displayName(s.draft),texture:b.texture[s.draft.texture],temperature:b.fridge?'冷藏定型':b.cold?'先烤后冷藏':'烤箱烘焙',toppings:s.draft.tops.map(t=>R.tops[t].name),sweetness:R.sweetness[s.draft.sweet],waiting:!!s.job};
}
// Small sectional diagrams show the chosen interior while keeping the serving illustration intact.
function sectionView(s) {
  const t=s.texture, b=R.bases[s.base];
  if(bakedSurfaces[s.base])return '<figure class="ks-cross"><img loading="lazy" decoding="async" src="'+finished+s.base+'-texture-'+t+'.webp" alt="'+e(b.texture[t])+'的切面"><figcaption>切面<b>'+e(b.texture[t])+'</b></figcaption></figure>';
  let inner='', caption='切面示意';
  if(s.base==='crepe') {
    const layers=[4,6,8][t], spacing=32/layers;
    inner='<path d="M15 12L79 7l24 6-64 7z" fill="#e8ad54"/>';
    for(let i=0;i<layers;i++){
      const y=13+i*spacing;
      inner+='<path d="M15 '+y+'l64-5 23 6-64 7-23-5z" fill="#f4cc79" stroke="#c28a40" stroke-width="1"/><path d="M15 '+(y+2)+'l23 5 64-7v'+(spacing-2)+'l-64 7-23-5z" fill="#fff1c6"/>';
    }
  } else if(s.base==='pound' || s.base==='cookie' || b.drawn){
    const cake=s.base!=='cookie',height=cake?33:[17,14,11][t],top=43-height,dots=cake?[8,13,21][t]:[12,8,6][t];
    inner='<path d="M13 43v-'+(height-6)+'q9-8 21-7l55-2q12 1 13 10v'+(height-3)+'l-73 4z" fill="#d69848" stroke="#a96b32" stroke-width="1.8"/><path d="M17 40v-'+(height-9)+'q8-7 18-6l52-2q9 1 11 9v'+(height-10)+'l-68 4z" fill="'+['#f7ce8c','#f6d385','#ecd08c'][t]+'"/>';
    for(let i=0;i<dots;i++)inner+='<ellipse cx="'+(24+(i*17)%66)+'" cy="'+(top+6+(i*7)%Math.max(3,height-9))+'" rx="'+[1.6,1.2,.95][t]+'" ry="1" fill="#c18e4d"/>';
  } else if(s.base==='basque'){
    inner='<path d="M14 41l4-23 66-10 17 8-4 22-66 10z" fill="#eab86f" stroke="#b47a41" stroke-width="1.4"/><path d="M19 17l66-11 16 8-68 13z" fill="#9e552d"/><path d="M31 28l66-12-3 21-64 9z" fill="#f8dd98"/>';
    inner+=[
      '<path d="M43 30q11-6 25-6t18-3l-2 9q-2 6-11 7l-9 2q-3 10-9 10-5-1-3-8l-9 1z" fill="#f7c560"/><path d="M50 31l23-4" stroke="#fff0ba" stroke-width="2"/>',
      '<path d="M43 31q16-8 41-9l-2 9-40 8z" fill="#efcc7c"/>',
      '<path d="M43 33l42-9m-36 12l27-5" fill="none" stroke="#e5bd71" stroke-width="1.6" stroke-linecap="round"/>'
    ][t];
  } else if(s.base==='pudding'){
    const left=[16,20,23][t],right=114-left;
    inner='<ellipse cx="57" cy="41" rx="44" ry="5" fill="#d89b4c" opacity=".32"/><path d="M'+left+' 39q5-7 10-23q14-8 54 0l'+(right-80)+' 23q-39 13-'+(right-left)+' 0z" fill="#f8cb74" stroke="#ce9856" stroke-width="1.4"/><ellipse cx="54" cy="16" rx="27" ry="6" fill="#b76935"/><path d="M'+(left+12)+' 31q17 6 37 1" fill="none" stroke="#fff1b1" stroke-width="'+[3,2,1][t]+'" stroke-linecap="round"/>';
  } else {
    caption='勺痕示意';
    inner='<path d="M9 25q48 15 94 0-5 22-47 23Q17 47 9 25Z" fill="#cf997e" stroke="#a67258" stroke-width="1.5"/><ellipse cx="56" cy="24" rx="46" ry="12" fill="#fff3d6" stroke="#c9a68c" stroke-width="2"/>';
    inner+=['<path d="M28 24q24-4 50-1"/>','<path d="M30 26q18-13 35-4 8 4 17 0"/>','<path d="M26 28q16-21 30-14t27 5M38 29q14-9 23-6t15 0"/>'][t].replaceAll('<path ','<path fill="none" stroke="#dec8a1" stroke-width="2.5" stroke-linecap="round" ');
  }
  return '<figure class="ks-cross"><svg aria-hidden="true" viewBox="0 0 114 54">'+inner+'</svg><figcaption>'+caption+'<b>'+e(b.texture[t])+'</b></figcaption></figure>';
}
function choices(s,key,label,choices){
  return '<fieldset class="ks-dial"><legend>'+label+'</legend><div>'+choices.map((c,i)=>button('adjust',e(c),key+':'+i,'ks-option','aria-pressed="'+(s[key]===i)+'"')).join('')+'</div></fieldset>';
}
function communityReferences(source) {
  return (source?.related || []).map(ref => {
    const credit = [ref.author, ref.title].filter(Boolean).join(' · ');
    const votes = Number.isInteger(ref.votes) ? '（核对时 ' + ref.votes + ' 赞同）' : '';
    return '<details class="ks-source-reference"><summary>' + e(ref.label) + '</summary><p>' +
      e(ref.original) + '</p>' + (ref.limit ? '<p>' + e(ref.limit) + '</p>' : '') +
      '<a href="' + e(ref.url) + '" target="_blank" rel="noopener noreferrer">' + e(credit) + ' ↗</a>' + e(votes) + '</details>';
  }).join('');
}
function recipe(d) {
  const p=window.KitchenDesign.makePlan(d,host.people());
  const notes=(p.advice||[]).map(text=>'<p>'+e(text)+'</p>').join('');
  const original=p.source?'<h4>参考原方</h4><p>'+e(p.source.original)+'</p><a href="'+e(p.source.url)+'" target="_blank" rel="noopener noreferrer">'+e(p.source.author)+' · '+e(p.source.title)+' ↗</a>':'';
  return '<div class="ks-recipe"><h3>'+e(p.name)+'</h3><p>'+e(p.flavorName)+' · '+host.people()+' 人这一桌</p><h4>厨房用料</h4>'+notes+'<ul class="ks-amounts">'+p.groceries.map(g=>'<li>'+e(g.name)+' <b>'+e(g.qty)+e(g.unit)+'</b></li>').join('')+'</ul><h4>做法</h4><ol>'+p.steps.map(x=>'<li><strong>'+e(x.title)+'</strong><div>'+e(x.text)+'</div></li>').join('')+'</ol>'+original+communityReferences(p.source)+'</div>';

}
function previewContents(s) {
  const d=s.draft,b=R.bases[d.base],locked=!!s.job;
  const machine=b.fridge?'fridge':'oven';
  const stage=locked?'<img loading="lazy" decoding="async" class="ks-machine" src="assets/sweet/'+machine+'.webp" alt="'+(b.fridge?'冰箱':'烤箱')+'"><i class="ks-glow '+machine+'"></i>':art(d);
  const makeButton=button('make',s.edit?'保存修改':!locked&&!host.dessertRoom()?(host.available()?'三份甜品已备齐':'这桌已满'):b.fridge?'放冰箱':'开烤','','primary',locked||(!s.edit&&host.dessertRoom()<=0)?'disabled':'');
  const disable=locked?'disabled':'';
  return `<div class="ks-stage">${stage}</div>${locked?'':sectionView(d)+toneStudy(d)}
      <p class="ks-mix-uses">${d.tops.map(k=>e(R.toppingUse(d,k).label)+' · '+({dry:'筛进粉料',fold:'拌进组织',layer:'夹在层间',filling:'混入内馅',base:'拌入碗底',finish:d.base==='cookie'&&k==='cocoa'&&d.tops.length===1?'整面薄筛':d.base==='basque'&&k==='strawberry'?'鲜果与果酱沿切面落盘':'放凉后点缀'}[R.toppingUse(d,k).stage])).join('　')}</p><div class="ks-name"><h2>${e(R.displayName(d))}</h2>${button('rename','改名','','text-btn',disable)}</div>
      <p>${e(locked?(b.fridge?'正在冷藏定型…':'正在烘烤…'):R.summary(d))}</p>
      <div class="ks-actions">${makeButton}${button('preview','看配方','','secondary')}
        ${button('undo','撤销上一步','','text-btn',undoStack.length||locked?'':'disabled')}
        ${s.edit?button('cancelEdit','放弃修改','','text-btn'):''}</div>${!locked&&!s.edit&&s.tray.some(row=>row.dish.sweetId)?window.KitchenNext.to('pastry'):''}`;
}
function updateSelection(s) {
  const studio=document.querySelector('.ks-studio');
  if(!studio)return;
  const d=s.draft;
  for(const control of studio.querySelectorAll('[data-ks="adjust"]')){
    const [field,i]=control.dataset.value.split(':');
    const selected=d[field]===Number(i);
    control.setAttribute('aria-pressed',String(selected));
  }
  for(const control of studio.querySelectorAll('[data-ks="top"]')){
    const selected=d.tops.includes(control.dataset.value);
    control.setAttribute('aria-pressed',String(selected));
    control.disabled=!selected&&d.tops.length>=2;
  }
  studio.querySelector('.ks-tops').closest('fieldset').querySelector('legend small').textContent=d.tops.length+' / 2';
  studio.querySelector('.ks-preview').innerHTML=previewContents(s);
}
function page() {
  const s=state(), d=s.draft, b=R.bases[d.base], locked=!!s.job;
  const allRows=host.allRows(),tray=allRows.map(row=>{
    const n=window.KitchenDesign.makePlan(row.dish,host.people()).name;
    return button('detail','<span class="ks-cell-art">'+display(row.dish)+'</span><small>'+(row.served?'已上桌':plateLabel(row.dish))+'</small><b>'+e(n)+'</b>',row.id,'ks-cell');
  }).join('');
  const baseButtons=baseGroups.map(([label,keys])=>'<h3 class="ks-group">'+label+'</h3><div class="ks-bases">'+keys.map(k=>button('base','<span>'+art(R.fresh(k))+'</span><b>'+e(R.bases[k].short)+'</b>',k,'ks-base','aria-pressed="'+(k===d.base)+'"')).join('')+'</div>').join('');
  const pick=todayPick(), pickLine=pick&&pick.base!==d.base?'<p class="ks-pick">'+button('base','<b>看山推荐</b> '+e(pick.why)+'：来份'+e(R.bases[pick.base].short),pick.base,'ks-pick-btn',locked?'disabled':'')+'</p>':'';
  const topButtons=Object.entries(R.tops).map(([k,top])=>{
    const chosen=d.tops.includes(k), disabled=!chosen&&d.tops.length>=2;
    return button('top','<img loading="lazy" decoding="async" src="assets/sweet/tops/'+k+'.webp" alt=""><span>'+e(top.name)+'</span>',k,'ks-top','aria-pressed="'+chosen+'" '+(disabled?'disabled':''));
  }).join('');
  const disable=locked?'disabled':'';
  return `<section class="ks-studio">
    <header class="ks-head"><div><h1 tabindex="-1">甜品台</h1><p>选个底、调口感、加点缀，3 秒出一份饭后甜。</p></div>${host.switcher?.()||''}
      <div class="ks-actions"><button type="button" data-do="focusAsk" class="secondary">问看山</button></div></header>${pickLine}
    <div class="ks-bench"><div class="ks-controls">
      <fieldset ${disable}><legend>基础款</legend>${baseButtons}<p class="ks-mix">想自己拌水果酸奶杯？<button type="button" class="text-btn" data-do="vessel" data-val="mix">去冷拌台自由搭配 →</button></p></fieldset>
      <fieldset class="ks-settings" ${disable}><legend>调口感</legend>
        ${choices(d,'texture','质地',b.texture)}${choices(d,'sweet','甜度',R.sweetness)}
        ${b.tone?choices(d,'tone',b.tone,['浅','适中','深']):''}</fieldset>
      <fieldset ${disable}><legend>点缀 <small>${d.tops.length} / 2</small></legend><div class="ks-tops">${topButtons}</div></fieldset>
    </div><div class="ks-preview" aria-live="polite">
${previewContents(s)}</div></div>
    <section class="ks-prep" id="ks-tray"><header><div><h2>备菜台 <small>${allRows.length} / 8</small></h2><p>选好菜后，可以查看采购清单，安排开饭时间。</p></div>
      ${s.tray.length?host.prepActions():button('meal','去餐桌','','secondary',allRows.length?'':'disabled')}</header>
      ${tray?'<div class="ks-cells">'+tray+'</div>':'<p class="ks-empty">还空着，给今晚的甜品留个位置。</p>'}
    </section><dialog class="ks-detail" id="ks-detail"></dialog></section>`;
}
function todayPick(){
  const dishes=(host?.allRows?.()||[]).map(row=>row.dish).filter(d=>d?.vessel!=='dessert'&&d?.vessel!=='cup'&&d?.items?.length);
  if(dishes.some(d=>d.flavor==='spicy'||/红烧|香辣|麻辣/.test(d.name||'')||d.origin?.flavor==='红烧'||d.seasonings?.小米椒>0))return {base:'yogurt',why:'桌上有浓味菜，配一碗冰凉酸奶'};
  if(dishes.length&&dishes.every(d=>d.flavor==='light'||d.items.every(i=>['steam','simmer','cold'].includes(i.method))))return {base:'brownie',why:'清淡的一桌配一小块浓巧'};
  const T=window.KitchenSeasons?.term?.(),season=T?.season||'';
  const map={winter:['eggtart','天冷了，刚出炉的最暖'],spring:['madeleine','春天的下午茶'],summer:['yogurt','天热，冰一碗正好'],autumn:['pound','秋天烤一条黄油香']};
  const m=map[season]||['pudding','饭后来点嫩滑的'];
  return {base:m[0],why:(T?.name?T.period+'，':'')+m[1]};
}
function showDetail(key) {
  const d=document.getElementById('ks-detail'),s=state(),row=s.tray.find(r=>r.id===key);
  if(!d||(!row&&key!=='preview'))return;
  const dish=row?row.dish:R.dish(s.draft,'preview');
  d.innerHTML='<div class="ks-detail-body"><div class="ks-detail-actions">'+button('close','关闭','','secondary')+'</div><div class="ks-detail-art">'+display(dish)+'</div>'+(R.valid(dish.sweet)?toneStudy(dish.sweet):'')+recipe(dish)+(row?'<div class="ks-actions">'+(R.valid(dish.sweet)?button('edit','调整这道',key,'secondary',s.job?'disabled':''):'')+button('remove','从备菜台取走',key,'text-btn')+'</div>':'')+'</div>';
  if(!d.open)d.showModal();
}
document.addEventListener('click',ev=>{
  const t=ev.target.closest('button[data-ks]');
  if(!t||t.disabled||!host?.onPage())return;
  const s=state(), d=s.draft, action=t.dataset.ks, val=t.dataset.value;
  if(['base','adjust','top'].includes(action)){
    if(busy())return;
    if(action==='base'){if(!Object.hasOwn(R.bases,val)||val===d.base)return;remember();s.draft=R.fresh(val);}
    if(action==='adjust'){const [k,i]=val.split(':');if(!['texture','tone','sweet'].includes(k)||d[k]===+i||![0,1,2].includes(+i))return;remember();d[k]=+i;}
    if(action==='top'){if(!Object.hasOwn(R.tops,val)||(!d.tops.includes(val)&&d.tops.length===2))return;remember();const remove=d.tops.includes(val);d.tops=remove?d.tops.filter(k=>k!==val):[...d.tops,val];if(remove)window.KitchenSound?.play('unpick');else window.KitchenMaterialSounds?.add(val,val==='cream'||val==='caramel'?'paste':flat.has(val)?'powder':'piece');}
    if(action==='base'){
      save();document.querySelector('.ks-base[data-value="'+val+'"]')?.focus({preventScroll:true});
    }else{
      host.save();updateSelection(s);
    }
    if(action!=='adjust')window.KitchenMotion?.sweetChanged();
    return;
  }
  switch(action){
    case 'make':start();break;
    case 'rename':{
      if(s.job)break;
      const dialog=document.getElementById('ks-detail');
      dialog.innerHTML='<form id="ks-rename" class="ks-detail-body"><label>给甜品起名<input name="dishName" maxlength="32" value="'+e(d.name)+'" placeholder="'+e(R.displayName({...d,name:''}))+'"></label><div class="ks-actions">'+button('close','取消','','secondary')+'<button class="primary" type="submit">保存</button></div></form>';
      dialog.showModal();dialog.querySelector('input').focus();break;
    }
    case 'undo':if(!undoStack.length&&s.job){clearTimeout(timer);s.job=null;save();}else rewind();break;
    case 'preview':showDetail('preview');break;
    case 'detail':host.openRow(val);break;
    case 'close':document.getElementById('ks-detail')?.close();break;
    case 'edit':{const row=s.tray.find(r=>r.id===val);if(row)startEdit(row.dish,val);break;}
    case 'cancelEdit':remember();s.edit=null;save();break;
    case 'remove':if(s.tray.some(r=>r.id===val)){remember();s.tray=s.tray.filter(r=>r.id!==val);if(s.edit===val)s.edit=null;save();}break;
    case 'meal':if(host.startMeal())undoStack.length=0;break;
  }
});
document.addEventListener('kitchen-preview-form',ev=>{
  if(ev.target.id!=='ks-rename')return;
  ev.preventDefault();
  if(!host.onPage()||busy())return;
  const name=ev.target.elements.dishName.value.trim().slice(0,32);
  if(name!==state().draft.name){remember();state().draft.name=name;save();}
  else document.getElementById('ks-detail')?.close();
});
function select(base,texture=1){
  if(!host||!Object.hasOwn(R.bases,base)||state().job)return false;
  remember();state().draft=R.clean({...R.fresh(base),texture});state().edit=null;host.save();return true;
}
window.KitchenSweetStudio={communityReferences,art,draw,sectionView,select,valid:R.valid,initial,page,currentDish:()=>host?.onPage()?R.dish(state().draft,'sweet-preview'):null,startEdit,stage,context,bind(h){host=h;watch();},clearHistory(){undoStack.length=0;watch();}};
})();
