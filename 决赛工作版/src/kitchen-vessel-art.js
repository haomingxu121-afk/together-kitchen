// 案板、餐桌和海报共同使用成品原画或同一个单器皿合成器。
(() => {
'use strict';
const baseMarkup = window.dishArtMarkup;
const KV = window.KitchenVessel;
let n = 0;

function potMarkup(dish, opts, reg) {
 // Render only the food here. Both the board and the SVG exporter use this compositor.
 const food = baseMarkup({...dish, vessel:'pot'}, {...opts, foodOnly:true, foodVessel:'pot'});
 const key = 'pot' + (++n);
 const stew=dish.technique==='braise'||!!window.KitchenStew?.(dish);
 const red=stew&&(dish.origin?.flavor==='红烧'||['braise','redbraise','soy'].includes(dish.flavor)||/红烧/.test(dish.name||''));
 const broth = red?'#884321':stew?'#ae7946':KV.brothColor(dish);
 const surf = Object.assign({cx: 320, cy: 226, rx: 224, ry: 117}, reg?.surface || {});
 const clip = '<defs><clipPath id="' + key + 'in"><ellipse cx="' + surf.cx + '" cy="' + surf.cy + '" rx="' + (surf.rx + 2) + '" ry="' + (surf.ry + 2) + '"/></clipPath></defs>';
 const glints = [[-.65,-.24,4],[-.51,.27,3],[-.66,.31,2],[.46,-.42,4],[.59,-.1,2],[.6,.29,4],[.35,.57,2],[-.18,.6,3],[.02,-.67,3]]
  .map(([x,y,r]) => '<ellipse cx="'+(surf.cx+x*surf.rx)+'" cy="'+(surf.cy+y*surf.ry)+'" rx="'+r+'" ry="'+r*.55+'" fill="#ffedb2" fill-opacity=".72" stroke="#a97936" stroke-opacity=".35" stroke-width=".8"/>').join('');
 const back = '<image href="' + reg.back + '" width="640" height="440" preserveAspectRatio="none"/>' +
    '<defs><radialGradient id="' + key + 'b" cx="42%" cy="36%" r="72%"><stop stop-color="'+(red?'#bd7642':stew?'#dca46b':'#fff8db')+'"/><stop offset=".24" stop-color="' + broth + '"/><stop offset=".78" stop-color="' + broth + '"/><stop offset="1" stop-color="#ad7340"/></radialGradient></defs>' +
    '<ellipse cx="' + surf.cx + '" cy="' + surf.cy + '" rx="' + surf.rx + '" ry="' + surf.ry + '" fill="url(#' + key + 'b)"/>'+glints;
 const rimFront = '<ellipse cx="' + surf.cx + '" cy="' + surf.cy + '" rx="' + surf.rx + '" ry="' + surf.ry + '" fill="' + broth + '" opacity=".15"/><image href="' + reg.front + '" width="640" height="440" preserveAspectRatio="none"/>' +
    '<g class="art-steam" fill="none" stroke="#fffdf5" stroke-width="7" stroke-linecap="round" opacity=".55"><path d="M250 120c-14-20 14-32 0-54"/><path d="M322 108c-14-22 14-34 0-58"/><path d="M394 120c-14-20 14-32 0-54"/></g>';
 const label = (dish.items || []).map(i => window.KitchenDesign.ingredients[i.id]?.name).filter(Boolean).join('、') + (stew?'炖成的一锅炖菜':'煮成的一锅汤');
 return '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="440" viewBox="0 0 640 440" style="display:block;width:100%;height:auto" class="dish-illustration'+(opts.compact?' is-compact':'')+'" data-vessel-art="pot" role="img" aria-label="'+esc(label)+'"><title>'+esc(label)+'</title>'+
  clip+'<g data-vessel-layer="back">'+back+'</g>'+
  '<g data-vessel-layer="food" clip-path="url(#'+key+'in)"><g transform="translate('+surf.cx+' '+(surf.cy+6)+') scale(.84) translate(-320 -232)">'+food+'</g></g>'+
  '<g data-vessel-layer="front">'+rimFront+'</g></svg>';
}

// A neutral painted glass keeps the same rim, straw and specular highlights for every mixture.
function fruitGlass(dish,state,color,key) {
 const channels=[1,3,5].map(offset=>parseInt(color.slice(offset,offset+2),16)/255);
 const tones=channels.map((v,i)=>'<feFunc'+['R','G','B'][i]+' type="table" tableValues="0 '+[.15,.29,.45,.65,.88,1,1.07].map(k=>Math.min(.99,k*v).toFixed(3)).join(' ')+' 1"/>').join('');
 const silhouette='M159 421C154 304 813 270 827 421Q822 468 813 527L687 1310Q664 1395 505 1385Q326 1382 296 1312L172 514Z';
 const straw='M663 428L797 130L866 173L724 445Z';
 const src='assets/bakery/smoothie.webp';
 const name=state.inCup.map(i=>window.KitchenDesign.ingredients[i.id].name).concat(state.extra.map(id=>KV.addins[id].short)).join('、')+(state.extra.includes('milk')?'奶饮':'冷饮');
 return '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="440" viewBox="0 0 640 440" style="display:block;width:100%;height:auto" class="dish-illustration fruit-glass" role="img" aria-label="'+esc(name)+'"><title>'+esc(name)+'</title>'+
  '<svg x="188" y="8" width="272" height="420" viewBox="0 0 1024 1536"><defs><filter id="'+key+'t" color-interpolation-filters="sRGB"><feComponentTransfer>'+tones+'</feComponentTransfer></filter>'+
  '<mask id="'+key+'i" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1536"><path fill="white" d="'+silhouette+'"/><path fill="black" d="'+straw+'"/></mask></defs>'+
  '<image href="'+src+'" width="1024" height="1536"/><image href="'+src+'" width="1024" height="1536" mask="url(#'+key+'i)" filter="url(#'+key+'t)"/>'+
  '</svg></svg>';
}
function cupMarkup(dish, opts) {
 const key = 'cup' + (++n);
 const s = KV.cupState(dish), color = KV.drinkColor(dish);
 if (typeof opts?.heat === 'boolean') s.hot = opts.heat;
 const empty = !s.inCup.length && !s.extra.length;
 // 加热程序打出来的是热糊、热豆浆，装马克杯配勺子；冷打的果蔬汁才用高杯和吸管。
 if (s.hot && !empty) return mugMarkup(dish, opts, s, color, key);
 if (!empty) return fruitGlass(dish,s,color,key);
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 440" width="640" height="440" class="dish-illustration" role="img" aria-label="一只空杯子"><title>一只空杯子</title>'+
  '<ellipse cx="320" cy="371" rx="121" ry="16" fill="#8b7753" opacity=".12"/><path d="M237 93q82-15 166 0l-20 248q-2 22-63 23t-65-23z" fill="#fcf9ea" fill-opacity=".4" stroke="#a29577" stroke-width="4"/>'+
  '<path d="M241 94q79 17 158-1m-146 28 15 196" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="6"/>'+
  '<text x="320" y="413" text-anchor="middle" font-size="20" fill="#7a6a4e">把能打成饮品的食材放进来</text></svg>';
}

// 热饮马克杯：液面是一个椭圆，登记了马克杯分层图就用图，否则用这里的矢量杯。
function mugMarkup(dish, opts, s, color, key) {
 const reg = window.KitchenAssets?.vessel('mug');
 const surf = Object.assign({cx: 320, cy: 168, rx: 100, ry: 20}, reg?.surface || {});
 const label = s.inCup.map(i => window.KitchenDesign.ingredients[i.id].name).concat(s.extra.map(a => KV.addins[a].short)).join('、') + '打成的热饮';
 const surface = '<defs><radialGradient id="' + key + 'm" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#fffaf0" stop-opacity=".45"/><stop offset=".55" stop-color="' + color + '" stop-opacity="0"/></radialGradient></defs>' +
  '<ellipse cx="' + surf.cx + '" cy="' + surf.cy + '" rx="' + surf.rx + '" ry="' + surf.ry + '" fill="' + color + '"/>' +
  '<ellipse cx="' + surf.cx + '" cy="' + surf.cy + '" rx="' + surf.rx + '" ry="' + surf.ry + '" fill="url(#' + key + 'm)"/>' +
  '<path d="M' + (surf.cx - 46) + ' ' + (surf.cy + 2) + 'q30 -10 60 -2t40 2" fill="none" stroke="#fffaf0" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>';
 const steam = '<g class="art-steam" fill="none" stroke="#fffdf5" stroke-width="6" stroke-linecap="round" opacity=".7"><path d="M288 128c-12-16 12-26 0-44"/><path d="M332 118c-12-18 12-28 0-48"/><path d="M372 128c-12-16 12-26 0-44"/></g>';
 const body = reg
  ? '<image href="' + reg.back + '" width="640" height="440" preserveAspectRatio="none"/>' + surface + '<image href="' + reg.front + '" width="640" height="440" preserveAspectRatio="none"/>'
  : '<ellipse cx="324" cy="380" rx="168" ry="24" fill="#6b4a2e" opacity=".16"/>' +
    '<ellipse cx="320" cy="370" rx="150" ry="26" fill="#f4ead6" stroke="#cdbb95" stroke-width="3"/>' +
    '<path d="M424 210c62-6 70 74 6 86" fill="none" stroke="#e9dcc3" stroke-width="20" stroke-linecap="round"/>' +
    '<path d="M424 210c62-6 70 74 6 86" fill="none" stroke="#b9a37f" stroke-width="3" stroke-linecap="round" opacity=".7"/>' +
    '<path d="M210 168v150q0 48 110 48t110-48v-150z" fill="#f2e7d1" stroke="#9b8a6c" stroke-width="3.5"/>' +
    '<path d="M226 200v108q0 30 40 40" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".55"/>' +
    '<path d="M214 286q106 40 212 0" fill="none" stroke="#7d9b72" stroke-width="6" opacity=".55"/>' +
    '<ellipse cx="320" cy="168" rx="110" ry="25" fill="#fbf5e8" stroke="#9b8a6c" stroke-width="3.5"/>' +
    surface +
    '<path d="M210 168a110 25 0 0 0 220 0" fill="none" stroke="#9b8a6c" stroke-width="3.5"/>' +
    '<path d="M396 136l70 -64" stroke="#c9b48c" stroke-width="10" stroke-linecap="round"/><ellipse cx="380" cy="152" rx="16" ry="9" fill="#d9c7a0" transform="rotate(-42 380 152)"/>';
 return '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="440" viewBox="0 0 640 440" style="display:block;width:100%;height:auto;" class="dish-illustration' + (opts?.compact ? ' is-compact' : '') + '" role="img" aria-label="' + esc(label) + '"><title>' + esc(label) + '</title>' +
  body + steam + '</svg>';
}

// 登记了整道菜的成品画，就直接用画；缩略图和海报也一样。
function paintingMarkup(url, label, opts) {
 const cutout = window.ART_HERO?.find(row => row.image === url)?.cutout;
 return '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="440" viewBox="0 0 640 440" style="display:block;width:100%;height:auto;" class="dish-illustration is-painting' + (opts?.compact ? ' is-compact' : '') + '" role="img" aria-label="' + esc(label) + '"><title>' + esc(label) + '</title><image href="' + (cutout || url) + '" width="640" height="440" preserveAspectRatio="xMidYMid meet"/></svg>';
}
// The same material, colour and measured quantity used at the mixing station
// determine each mark. Dry spices rest on ceramic until a liquid is selected.
function dipBowl(dish) {
 const mix=window.KitchenDesign.cleanBoardMixture(dish.dip,'dip');
 if(!mix)return '';
 const rows=mix.ingredients.map(entry=>({...window.FlavorPanel.seasoning(entry.id),amount:entry.amount}));
 const liquids=rows.filter(r=>r.form==='liquid'),pastes=rows.filter(r=>r.form==='paste');
 const solids=rows.filter(r=>r.id==='shiitakeSauce'||r.form!=='liquid'&&r.form!=='paste');
 const stirred=mix.mixed/100;
 const weights=[...liquids,...pastes.map(r=>({...r,amount:r.amount*stirred*.9}))];
 const total=weights.reduce((sum,r)=>sum+r.amount,0);
 function colour(light) {
  if(!total)return '#f2e5c8';
  const channels=[1,3,5].map(offset=>{
   const mean=weights.reduce((sum,r)=>sum+parseInt(r.color.slice(offset,offset+2),16)*r.amount,0)/total;
   return Math.round(Math.min(255,Math.max(0,mean*(1+light))));
  });
  return 'rgb('+channels.join(',')+')';
 }
 const key='sideDip'+(++sideBowlId);
 let food=total?`<ellipse rx="59" ry="35" fill="url(#${key}-base)"/>`:'';
 for(const [i,row] of pastes.entries()){
  const px=(i-(pastes.length-1)/2)*18,py=i%2?8:-4,rx=Math.min(29,11+Math.log1p(row.amount)*3.4);
  const opacity=total?1-.92*stirred:1;
  food+=`<g transform="translate(${px} ${py}) scale(${rx/20} ${rx/25})" opacity="${opacity}"><path d="M-19 2Q-22-6-9-12Q5-19 16-9Q28 2 13 10Q-2 18-17 10Z" fill="${row.color}"/><path d="M-12-4Q-5-12 8-11" fill="none" stroke="#fff1c9" opacity=".5" stroke-width="2"/></g>`;
 }
 if(liquids.length)food+='<path d="M-48-10Q-37-23-18-24M33 17q10-3 13-9" fill="none" stroke="#fff5cf" stroke-width="1.5" opacity=".55"/>';
 const golden=2.399963;
 solids.forEach((row,index)=>{
  const angle=index*golden+1.25,spread=Math.min(1,.4+.10*Math.log1p(row.amount)+.44*stirred);
  const cx=Math.cos(angle)*30*(1-stirred),cy=Math.sin(angle)*15*(1-stirred);
  const powder=row.form==='powder'||(row.form==='granule'&&row.id!=='sesameSeeds');
  if(powder&&!liquids.length)food+=`<ellipse cx="${cx}" cy="${cy}" rx="${Math.min(25,11+4*Math.log1p(row.amount))}" ry="10" fill="${row.color}" opacity="${.7*(1-stirred)}"/>`;
  const count=Math.min(38,Math.ceil(6*Math.sqrt(row.amount))+(powder?7:0));
  for(let i=0;i<count;i++){
   const radius=Math.sqrt((i+.46)/count)*spread,theta=angle+golden*i;
   const px=(cx+Math.cos(theta)*45*radius).toFixed(1),py=(cy+Math.sin(theta)*26*radius).toFixed(1);
   const w=.78+.35*((i*17%11)/10),rotation=Math.round((i*43+index*19)%175-80);
   let piece;
   if(row.id==='shiitakeSauce')piece=window.KitchenSauce.mushroomPiece(i);
   else if(row.form==='ring')piece=`<ellipse rx="3.3" ry="2.4" stroke="${row.color}" stroke-width="2.4" fill="none"/><path d="M-2-1q1-2 3-1" fill="none" stroke="#f7ec9e" stroke-width=".8"/>`;
   else if(row.form==='herb')piece=`<path d="M-4 2q-3-5 1-5q3-5 5-1q4-1 2 3q-2 3-6 4Z" fill="${row.color}"/>`;
   else if(row.form==='minced')piece=`<path d="M-3 2l-.6-3 2.8-2L3-2l.2 3-2.7 2Z" fill="${row.color}" stroke="#6d4c2c" stroke-width=".5"/><path d="M-2.7-1l2-1.4 2 .3" fill="none" stroke="#ffedb5" stroke-width=".9"/>`;
   else piece=`<ellipse rx="${powder?1.05:2.35}" ry="${powder?.8:1.1}" fill="${row.color}"/>`;
   food+=`<g transform="translate(${px} ${py}) rotate(${rotation}) scale(${w})">${piece}</g>`;
  }
 });
 const title='蘸料碟 · '+mix.ingredients.map(r=>r.name+' '+r.amount+' '+r.unit).join('、');
 return `<g data-side-dip="" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><defs><clipPath id="${key}-clip"><ellipse rx="59" ry="35"/></clipPath><radialGradient id="${key}-base" cx=".38" cy=".32" r=".8"><stop stop-color="${colour(.22)}"/><stop offset=".72" stop-color="${colour(0)}"/><stop offset="1" stop-color="${colour(-.24)}"/></radialGradient></defs><ellipse cy="12" rx="74" ry="44" fill="#62492a" opacity=".24"/><path d="M-75-1Q-75 34-44 49Q-4 67 40 51Q74 40 75-.5Z" fill="#d7c8aa" stroke="#998867" stroke-width="2"/><ellipse rx="75" ry="47" fill="#fff8e8" stroke="#a79570" stroke-width="2"/><ellipse rx="68" ry="41" fill="#f5ebd2" stroke="#7e9680" stroke-width="1.8"/><ellipse rx="61" ry="36.5" fill="#e8dabd" stroke="#c4b597"/><g clip-path="url(#${key}-clip)">${food}</g></g>`;
}
let sideBowlId=0;
function sideDipSVG(dish) {
 const mix=window.KitchenDesign.cleanBoardMixture(dish.dip,'dip');
 if(!mix)return '';
 const preset=mix.mixed===100 && window.FlavorPresets?.find(p=>p.ingredients.length===mix.ingredients.length &&
  p.ingredients.every(e=>mix.ingredients.some(r=>r.id===e.id && r.amount===e.amount)));
 const title=preset?.name || '随菜蘸碟';
 const content=preset ? '<image href="assets/flavor-art/bowls/'+preset.id+'.webp" x="-90" y="-62" width="180" height="130"/>'
  : dipBowl(dish);
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-90 -62 180 130" width="180" height="130" role="img" aria-label="'+esc(title)+'">'+content+'</svg>';
}
function withDip(plate,dish,opts){
 if(opts.separateDip || !dish.dip)return plate;
 const bowl=sideDipSVG(dish);
 if(!bowl)return plate;
 // Each vessel has its own reserved rectangle, including in the PNG export.
 return '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="440" viewBox="0 0 640 440" class="dish-illustration" style="display:block;width:100%;height:auto" role="img" aria-label="成品和随菜蘸碟"><g transform="translate(0 40) scale(.77)">'+plate+'</g><g transform="translate(497 238) scale(.77)">'+bowl+'</g></svg>';
}
window.kitchenSideDipSVG = sideDipSVG;
function potLayers(){
 const reg=window.KitchenAssets?.vessel('pot'), images=window.KitchenPortable?.images;
 if(!reg?.back || !reg.front || images && (!images[reg.back] || !images[reg.front]))return null;
 return reg;
}
// Explicit whole-dish techniques take priority over the storage slot in older recipes.
function servingVessel(dish) {
 const slot = KV.vesselOf(dish);
 if (slot === 'cup') return slot;
 if (['soup','braise'].includes(dish.technique)) return 'pot';
 if (['stirfry','steam','cold'].includes(dish.technique)) return 'plate';
 return slot;
}

function featuredPainting(dish, vessel) {
 const items = dish.items || [];
 const byId = Object.fromEntries(items.map(i => [i.id, i]));
 const egg = byId.egg, pepper = byId.pepper;
 let file;
 if (vessel === 'plate' && items.length === 2 && egg && pepper &&
     egg.cut === 'beaten' && ['pan','stir'].includes(egg.method) &&
     ['strips','pieces'].includes(pepper.cut) && ['stir','sear'].includes(pepper.method)) {
  file = 'pepper-egg';
 }
 const brisket = byId.brisket || (byId.beef?.part === '牛腩' && byId.beef);
 if (vessel === 'pot' && items.length === 2 && brisket && byId.tomato &&
     !window.KitchenStew?.(dish) && ['simmer','poach'].includes(brisket.method)) {
  file = 'tomato-brisket';
 }
 if (vessel === 'pot' && items.length === 1 && byId.tofu &&
     (dish.technique === 'braise' || window.KitchenStew?.(dish)) &&
     (dish.seasonings?.葱 > 0 || /葱烧豆腐/.test(dish.name || ''))) {
  file = 'scallion-tofu';
 }
 const path = file && 'assets/final-dishes/' + file + '.webp';
 if (path && window.KitchenPortable?.images?.[path]) return path;
 // The inspiration card steams the aubergine before finishing it with greens.
 if (vessel === 'plate' && items.length === 2 && byId.eggplant?.cut === 'strips' &&
     ['steam','sear'].includes(byId.eggplant.method) && byId.bokchoy?.cut === 'separate' &&
     byId.bokchoy.method === 'stir') return 'assets/dishes/plate__eggplant-strips-sear_bokchoy-separate-stir.webp';
 return '';
}

function markup(dish = {}, opts = {}) {
 if (opts.foodOnly) return baseMarkup(dish, opts);
 if (window.KitchenSweetStudio?.valid(dish.sweet)) return window.KitchenSweetStudio.art(dish.sweet);
 const sweet = window.KitchenSweet.active(dish);
 if (dish.bake && sweet) return window.KitchenBaking.art(dish);
 const vessel = sweet ? 'dessert' : servingVessel(dish);
 const items = dish.items || [];
 let painted = '';
 if (items.length && !opts.customArt) {
  painted = featuredPainting(dish, vessel) || window.KitchenAssets.dishFor(vessel, items, dish, opts);
 }
 let art;
 if (painted) {
  const names = items.map(i => window.KitchenDesign.ingredients[i.id]?.name).filter(Boolean).join('、');
  art = paintingMarkup(painted, names + '的成品画', opts);
 } else if (sweet) {
  return window.KitchenSweet.art(dish);
 } else if (vessel === 'cup') {
  return cupMarkup(dish, opts);
 } else {
  const pot = vessel === 'pot' && potLayers();
  // The pot owns back, surface clip and front rim. Missing either painted layer selects one plate.
  const serving = {...dish, vessel:pot ? 'pot' : 'plate', style:'anime'};
  const specialPlate = !pot && (items.length === 1 && items[0].id === 'seabass' && items[0].cut === 'whole' ||
   items.some(i=>i.id==='egg' && i.cut==='beaten' && i.method==='steam') &&
   items.every(i=>i.id==='egg'||i.id==='tofu' && i.cut==='cubes' && i.method==='steam'));
  const options = {...opts, drawBite:opts.drawBite || (!specialPlate && window.KitchenPlating.servingBite) || undefined};
  art = pot ? potMarkup(serving, options, pot) : baseMarkup(serving, options);
 }
 if (vessel !== 'plate') return art;
 const sauce = window.KitchenSauce?.cleanSauce(dish.sauce);
 if (sauce && items.length) art = art.replace(/<\/svg>$/, drizzle(sauce.spoons) + '</svg>');
 if (dish.style === 'fun' && items.length) art = art.replace(/<\/svg>$/, tasterOverlay(dish, sauce, opts.compact) + '</svg>');
 return withDip(art, dish, opts);
}
// 看山试吃：看山坐在盘子边上尝一口，表情和一句话都来自这盘真实的咸淡。
function verdict(dish, sc) {
 const S = window.KitchenSauce;
 if (sc) {
  const p = S.perceived(sc.spoons), top = Object.entries(p).filter(([k]) => k !== 'thick').sort((a, b) => b[1] - a[1])[0];
  const l = top ? S.level(top[1]) : 0, bite = S.level(S.bite(sc.spoons));
  if (bite >= 5 || l >= 5) return {mood: l >= 6 || bite >= 6 ? 'cry' : 'sweat', text: top && l >= 5 ? S.word(top[1], top[0]) + '！' : '辣椒圈太辣了！'};
  if (l === 4) return {mood: 'surprised', text: S.dims[top[0]] + '味很冲'};
  return {mood: 'happy', text: '这碗' + (S.archetype(sc.spoons) || '酱') + '刚好'};
 }
 let t;
 try { t = window.KitchenAdvisor.assess(dish, 2, {people: 2, dishes: []}, '').taste; } catch { return {mood: 'happy', text: '香！'}; }
 const pk = t.peak || 0;
 if (pk >= 2.4) return {mood: 'cry', text: t.title};
 if (t.level === 'strong') return {mood: pk >= 1.6 ? 'sweat' : 'surprised', text: t.title};
 if (t.level === 'notice') return {mood: 'surprised', text: t.title};
 return {mood: 'happy', text: t.title || '刚刚好'};
}
function splitLines(words) {
 // 两行尽量一样长，优先在逗号处断开，不留单个字在第二行。
 if (words.length <= 10) return [words];
 const comma = words.search(/[，、]/);
 if (comma > 2 && comma < words.length - 2 && comma <= 11 && words.length - comma - 1 <= 11) return [words.slice(0, comma), words.slice(comma + 1)];
 const half = Math.ceil(words.length / 2), cut = Math.min(11, half);
 const rest = words.slice(cut);
 return [words.slice(0, cut), rest.length > 11 ? rest.slice(0, 10) + '…' : rest];
}
function tasterOverlay(dish, sc, compact) {
 const v = verdict(dish, sc), key = 'tst' + (++n);
 const words = String(v.text).replace(/[。！!]$/g, '').replace(/。/g, '，');
 const lines = splitLines(words + (/[！!]$/.test(v.text) ? '！' : ''));
 const bw = Math.max(...lines.map(l => l.length)) * 23 + 34, bh = lines.length * 28 + 22, bx = 470 - bw, by = 286 - bh / 2;
 const marks = {
  happy: '<path d="M612 300l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#f2c94c"/><path d="M500 262l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="#f2c94c"/>',
  surprised: '<path d="M612 296v18" stroke="#ab452f" stroke-width="5" stroke-linecap="round"/><circle cx="612" cy="324" r="3" fill="#ab452f"/>',
  sweat: '<path d="M610 298q8 11 0 16q-8-5 0-16z" fill="#7fb6e0"/><path d="M500 310q6 8 0 12q-6-4 0-12z" fill="#7fb6e0"/>',
  cry: '<path d="M532 378q-5 13 0 20q5-7 0-20z" fill="#7fb6e0"/><path d="M566 378q-5 13 0 20q5-7 0-20z" fill="#7fb6e0"/><path d="M610 298q8 11 0 16q-8-5 0-16z" fill="#7fb6e0"/>'
 }[v.mood] || '';
 return '<g class="taster mood-' + v.mood + '"><defs><clipPath id="' + key + 'c"><circle cx="549" cy="352" r="50"/></clipPath></defs>' +
  '<circle cx="549" cy="352" r="54" fill="#fffdf5" stroke="#c1cbb2" stroke-width="3"/>' +
  (window.KitchenAssets?.mood(v.mood) ? '<image href="' + window.KitchenAssets.mood(v.mood) + '" x="495" y="298" width="108" height="108" clip-path="url(#' + key + 'c)"/>' : '<image href="assets/chef-face.webp" x="499" y="302" width="100" height="100" clip-path="url(#' + key + 'c)"/>' + marks) +
  (compact ? '' : '<rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh + '" rx="16" fill="' + (v.mood === 'cry' ? '#ab452f' : v.mood === 'sweat' ? '#8a4b2a' : '#244b39') + '"/>' +
  '<path d="M' + (bx + bw - 4) + ' ' + (by + bh - 18) + 'l26 18l-30 -2z" fill="' + (v.mood === 'cry' ? '#ab452f' : v.mood === 'sweat' ? '#8a4b2a' : '#244b39') + '"/>' +
  lines.map((l, i) => '<text x="' + (bx + bw / 2) + '" y="' + (by + 36 + i * 28) + '" text-anchor="middle" font-size="22" font-weight="700" fill="#fffbe9" font-family="STKaiti,KaiTi,Songti SC,serif">' + esc(l) + '</text>').join('')) + '</g>';
}
function esc(v) { return String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
// 调好的酱淋在菜上：颜色按碗里的料混出来，辣椒油和芝麻酱各有自己的样子。
function drizzle(spoons) {
 const J = window.KitchenSauce.jars;
 let r = 0, g = 0, b = 0, w = 0;
 for (const [k, n] of Object.entries(spoons)) { const j = J[k]; if ((j.bits && k!=='shiitakeSauce') || k === 'water') continue; const wt = j.vol * n * (k === 'sesame' ? 2 : 1); const x = parseInt(j.color.slice(1), 16); r += (x >> 16) * wt; g += ((x >> 8) & 255) * wt; b += (x & 255) * wt; w += wt; }
 if (!w) return '';
 const hex = v => Math.round(v / w).toString(16).padStart(2, '0'), color = '#' + hex(r) + hex(g) + hex(b);
 const thick = (spoons.sesame || 0) > 0, amount = Math.min(1, window.KitchenSauce.volume(spoons) / 60);
 const width = (thick ? 9 : 6) + amount * 5;
 let out = '<g class="sauce-drizzle" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="' + (thick ? .9 : .62) + '">' +
  '<path d="M196 196c30-22 58 18 90-4s60 20 92-2 52 16 70 4" stroke="' + color + '" stroke-width="' + width.toFixed(1) + '"/>' +
  '<path d="M214 246c34-18 62 14 96-6s58 18 90 0" stroke="' + color + '" stroke-width="' + (width * .85).toFixed(1) + '"/></g>';
 if (spoons.shiitakeSauce){
  const count=Math.min(23,7+4*spoons.shiitakeSauce);
  out='<g class="sauce-drizzle" data-mushroom-sauce>';
  for(let i=0;i<count;i++){
   const angle=i*2.4,r=Math.sqrt((i+.5)/count);
   const x=(320+99*r*Math.cos(angle)).toFixed(1),y=(218+37*r*Math.sin(angle)).toFixed(1);
   out+='<g transform="translate('+x+' '+y+') rotate('+(i*43%180)+')"><ellipse rx="6" ry="2.8" fill="'+color+'" opacity=".48"/>'+window.KitchenSauce.mushroomPiece(i)+'</g>';
  }
  out+='</g>';
 }
 if (spoons.chilioil) out += [[244, 210], [330, 186], [388, 236], [292, 250], [420, 200]].slice(0, 2 + spoons.chilioil).map(([x, y]) => '<ellipse cx="' + x + '" cy="' + y + '" rx="9" ry="4" fill="#c8361a" opacity=".7"/>').join('');
 if (spoons.peanut) out += Array.from({length: Math.min(14, spoons.peanut * 5)}, (_, i) => '<rect x="' + (230 + (i * 37) % 180) + '" y="' + (190 + (i * 23) % 70) + '" width="7" height="5" rx="1.5" fill="#c8995e" transform="rotate(' + (i * 40) + ' ' + (230 + (i * 37) % 180) + ' ' + (190 + (i * 23) % 70) + ')"/>').join('');
 if (spoons.coriander) out += Array.from({length: Math.min(10, spoons.coriander * 4)}, (_, i) => '<circle cx="' + (240 + (i * 41) % 170) + '" cy="' + (196 + (i * 29) % 60) + '" r="3.5" fill="#4f8a35"/>').join('');
 return out;
}

// Canvas needs an eager, loaded and decoded Image, including for the outer SVG.
async function loadArtImage(url) {
 const image = new Image();
 image.loading = 'eager';
 await new Promise((resolve, reject) => {
  image.onload = resolve;
  image.onerror = () => reject(Error('插画加载失败'));
  image.src = url;
 });
 await image.decode();
 if (!image.naturalWidth || !image.naturalHeight) throw Error('插画没有尺寸');
 return image;
}
const cache = new Map();
async function readAsset(url) {
 if (/^data:image\//i.test(url)) return url;
 const asset = new URL(url, document.baseURI);
 if (asset.origin !== location.origin || !['http:', 'https:'].includes(asset.protocol)) {
  throw Error('缺少离线菜图：' + url);
 }
 const response = await fetch(asset.href);
 if (!response.ok) throw Error('菜图加载失败：' + url);
 const blob = await response.blob();
 return new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
 });
}
function inline(path) {
 const url = window.KitchenPortable?.images?.[path] || path;
 if (!cache.has(url)) {
  // An outer SVG can decode successfully even if its nested image is corrupt.
  const pending = readAsset(url).then(async data => {
   await loadArtImage(data);
   return data;
  }).catch(error => { cache.delete(url); throw error; });
  cache.set(url, pending);
 }
 return cache.get(url);
}
async function svg(dish, opts = {}) {
 const doc = new DOMParser().parseFromString(window.dishArtMarkup(dish, opts), 'image/svg+xml');
 const root = doc.documentElement;
 if (root.localName !== 'svg' || doc.querySelector('parsererror')) throw Error('菜图结构不可用');
 // An SVG loaded as an Image cannot load nested external images, even on the same origin.
 const xlink = 'http://www.w3.org/1999/xlink';
 await Promise.all(Array.from(root.querySelectorAll('image'), async image => {
  const src = image.getAttribute('href') || image.getAttributeNS(xlink, 'href');
  if (!src) throw Error('成品插画缺少图片');
  if (src.startsWith('#')) return;
  image.removeAttribute('loading');
  const data = await inline(src);
  image.setAttribute('href', data);
  if (image.hasAttributeNS(xlink, 'href')) image.setAttributeNS(xlink, 'xlink:href', data);
 }));
 root.style.removeProperty('width');
 root.style.removeProperty('height');
 return new XMLSerializer().serializeToString(root);
}
window.dishArtMarkup = markup;
window.kitchenArtDataURL = inline;
window.kitchenLoadArtImage = loadArtImage;
window.dishArtSVG = svg;
})();
