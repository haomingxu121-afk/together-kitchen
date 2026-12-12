// A shared 640 × 440 serving surface. Each portion is a single cooked bite.
(() => {
 'use strict';
 const cuts={chicken:['cubes'],beans:['segments','snapped'],beef:['slices'],shrimp:['whole'],tofu:['cubes'],tomato:['wedges'],egg:['beaten'],eggplant:['strips'],broccoli:['florets'],carrot:['slices'],shiitake:['slices'],cabbage:['torn'],pepper:['strips'],onion:['strips'],lotus:['slices'],potato:['cubes']};
 const pale=new Set(['tofu','egg','shrimp','chicken','seabass','lotus','potato','cabbage','napa','enoki','onion']);
 function morsel(item) {
  if (!cuts[item.id]?.includes(item.cut)) return '';
  if (item.id==='egg' && item.method!=='pan') return '';
  if (['chicken','tofu','beef','potato'].includes(item.id) && ['steam','poach','simmer','whitecut','blanch'].includes(item.method)) return '';
  return 'assets/morsels/'+item.id+'.webp';
 }
 function platter(items,flavor) {
  const dark=['soy','spicy'].includes(flavor)||items.some(i=>['beef','pork','beans','eggplant','spinach','bokchoy'].includes(i.id));
  return !dark && items.length && items.every(i=>pale.has(i.id))?'assets/art-plates/teal.webp':'assets/art-plates/plate.webp';
 }
 const hues={
  beef:'#985837',pork:'#c68762',lamb:'#996343',lambribs:'#96613c',belly:'#ba7146',ribs:'#a06949',brisket:'#a96a3f',wings:'#b9773e',chicken:'#d7aa79',duck:'#ad774a',
  prawn:'#de8048',shrimp:'#e9a375',salmon:'#ec9168',seabass:'#c4ba9b',tofu:'#efd597',egg:'#f8c954',eggplant:'#987298',potato:'#e8bf69',
  beans:'#719641',spinach:'#66843d',bokchoy:'#91ae58',napa:'#c2c477',cabbage:'#9dbd69',lettuce:'#9bb952',carrot:'#ed913d',lotus:'#d9b987',
  tomato:'#d85a40',cucumber:'#8ca451',pepper:'#659447',pumpkin:'#eda03a',broccoli:'#5a8739',onion:'#cca77d',shiitake:'#987149',oyster:'#ceae7e',enoki:'#ead7a4',zucchini:'#99ad62'
 };
 const leafIds=new Set(['bokchoy','napa','spinach','lettuce','cabbage']);
 const paths={
  cube:'M-21-8 -5-20 18-16 26-8 23 11 9 21 -14 17 -23 8Z',
  slab:'M-29-3 -16-17 14-16 29-6 24 9 11 16 -17 14 -30 5Z',
  strip:'M-34 1Q-20-10-6-7T17-12Q29-15 35-9L34-3Q15 3 3 6T-30 10Q-36 8-34 1Z',
  slice:'M-24-10Q-2-23 17-12Q35-2 25 8Q16 19-7 18Q-33 14-29 2Z',
  leaf:'M-29 14Q-30 7-26 4Q-35-5-20-12Q-20-22-7-18Q-2-26 7-19Q17-24 19-14Q32-16 27-5Q35 1 24 6Q18 16 6 14L-21 18Z',
  wedge:'M-29 7Q-24-17-3-20L26-12Q35-5 22 7Q-4 22-26 15Z',
  clump:'M-27 1Q-32-10-17-14Q-13-25 0-17Q12-23 18-13Q33-12 25 1Q34 12 17 14Q5 24-5 16Q-19 19-20 12Q-32 13-27 1Z',
  bone:'M-34 5Q-39-1-34-5Q-31-10-25-5L-12-9Q-4-20 13-18Q28-21 28-6Q37 2 28 11Q17 21 0 16Q-11 17-15 6L-27 8Q-32 13-34 5Z',
  shrimp:'M18-17Q-3-26-22-12Q-38 2-19 16Q-3 28 17 11L23 15 31 7 24 4 28-2 16-1Q1 15-10 5Q-17-5-1-8Q10-11 17-6L25-11Z',
  fish:'M-44-8 -31-1Q-12-22 22-14Q37-10 42-2Q38 9 19 14Q-8 22-30 6L-43 15 -40 2Z',
  egg:'M-29-1Q-34-11-22-15Q-18-22-6-19Q10-25 21-15Q35-13 28-2Q35 7 22 14Q9 22-4 17Q-21 22-29 12Q-36 8-29-1Z'
 };
 const ink='stroke="#62452f" stroke-opacity=".57" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"';
 function profile(i) {
  if (i.cut==='whole' && i.id==='seabass') return 'fish';
  if (i.id==='egg' && i.cut==='whole') return 'egg';
  if (i.id==='prawn' || (i.id==='shrimp' && i.cut==='whole')) return 'shrimp';
  if (['ribs','lambribs','wings','duck'].includes(i.id)) return 'bone';
  if (leafIds.has(i.id) && i.cut!=='strips') return 'leaf';
  if (i.cut==='strips'||i.id==='enoki'||i.id==='beans') return 'strip';
  if (i.cut==='wedges') return 'wedge';
  if (i.cut==='slices'||i.cut==='slabs') return i.id==='tofu'?'slab':'slice';
  if (['cubes','dice','pieces','segments','snapped','crushed'].includes(i.cut)) return 'cube';
  if (i.cut==='whole' && i.id==='eggplant') return 'wedge';
  return 'clump';
 }
 function details(i,shape) {
  const line=(d,color,sw=1.3)=>'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+sw+'" stroke-linecap="round"/>';
  if (shape==='fish') return line('M22-12Q15 0 21 11M-17-8l4 15M-6-11l5 18M6-12l5 17','#93846a',1.8)+'<circle cx="31" cy="-3" r="2.1" fill="#523f32"/>';
  if (shape==='egg') return '<ellipse cx="3" cy="-2" rx="13" ry="10" fill="#edab41" stroke="#ba8147" stroke-width="1.2"/><ellipse cx="7" cy="-5" rx="4" ry="2" fill="#ffdf8e"/>';
  if (shape==='shrimp') return line('M-13-15q7 2 8 8m-17-1q8-1 10 5m-13 7q7-4 13-2m-3 11q3-6 8-7','#fbe0ab',2.3);
  if (shape==='bone') return '<path d="M-33-4q-6 0-2 8l5 1 4-4 12-1-1-6-13 3z" fill="#eacdad"/>'+line('M-5-10q11-5 22-3','#f7d6a2',2);
  if (shape==='leaf') return line('M-26 14Q-6 7 19-11M-10 8l-3-13M-1 4l13 2M8-3l-3-8','#d3d99a',2);
  if (i.id==='salmon') return line('M-18-11q10 12 1 22M-6-14q13 17 2 28M8-13q12 11 5 23','#ffeacb',2.6);
  if (i.id==='belly') return line('M-21 3q19 10 42-1M-17 10q16 7 34 1','#f1d2a1',3);
  if (i.id==='lotus' && i.cut==='slices')return '<g fill="#896d4b">'+[[-12,-5],[0,-9],[12,-4],[9,6],[-2,9],[-13,6]].map(([x,y])=>'<ellipse cx="'+x+'" cy="'+y+'" rx="3.5" ry="2.7"/>').join('')+'</g>';
  if (shape==='cube'||shape==='slab') return '<path d="M-21-6 2 2 21-7 19 9 7 16-15 12Z" fill="#96623b" opacity=".23"/>'+line('M-17-8 -4-14 11-13','#fff0c6',2);
  if (shape==='strip') return line('M-24 5Q-10-2 1-1t20-6','#ffe3aa',1.6);
  return line('M-19 0q3-8 14-10M4-10l6 1','#fff1c9',2);
 }
 // Isolate one front piece of an existing painted ingredient. Coordinates are
 // in the original tile's 100 × 100 space, and trace its actual visible edge.
 const fragments={
  zucchini:['slices','8 46 62 48','M8 72Q9 58 27 51Q44 42 55 52Q72 57 68 78L63 93Q55 91 43 84Q24 77 8 72Z'],
  cucumber:['slices','35 33 57 54','M38 47Q41 37 54 34Q73 33 83 48Q95 64 88 75Q80 89 59 85Q40 82 37 69Q33 59 38 47Z'],
  salmon:['slabs','19 36 74 52','M20 63Q40 48 71 38L86 37Q94 50 91 61L73 83Q48 91 22 82Q18 75 20 63Z'],
  belly:['cubes','42 37 51 50','M42 57Q58 45 88 38L91 50 89 55 94 63 90 76 59 86 42 77Z'],
  oyster:['slices','32 27 61 58','M35 49Q39 36 51 30Q69 22 82 40Q96 56 89 69Q82 87 61 83Q40 82 35 68Q30 60 35 49Z'],
  wings:['whole','14 37 80 54','M15 75Q19 55 45 45Q61 38 72 39Q86 38 93 53Q88 63 79 67Q71 80 48 85L26 89Q16 91 15 75Z'],
  ribs:['segments','7 49 60 36','M8 64Q10 56 24 55L43 51Q54 49 62 58Q70 70 64 77L40 83Q16 90 9 77Z'],
  pumpkin:['cubes','45 41 50 45','M46 55Q60 44 87 42L94 66 84 80 70 85 48 78Z'],
  brisket:['cubes','50 46 41 37','M50 65Q56 55 73 48L88 49 91 66 83 79 63 84 50 77Z'],
  prawn:['whole','6 36 70 56','M7 45Q20 38 35 39Q49 41 61 54Q77 70 71 79Q66 93 45 90Q31 88 26 79Q22 73 25 63L20 55 8 50Z'],
  pepper:['pieces','48 37 42 44','M50 48L67 41 78 38Q88 50 89 63L77 72 59 78 47 62Z']
 };
 // Less exposed cuts sink into the centre of the pile, complete front cuts
 // are reserved for its rim. A pork strip is selected from one atlas cell.
 const extraFaces={
  zucchini:[
   ['slices','25 26 66 58','M26 44Q32 31 48 28Q64 24 79 40Q94 56 84 78L76 82 67 76Q66 55 54 47Q43 40 26 46Z'],
   ['slices','10 8 67 47','M13 54Q7 33 22 19Q39 3 62 12Q73 17 74 23Q54 20 42 30Q30 40 29 45L13 54Z']
  ],
  shiitake:[
   ['slices','8 46 67 45','M9 74Q11 59 25 54Q42 45 59 48Q72 50 73 65Q72 72 57 72L60 83 46 89Q39 86 35 79Q27 77 18 83Q9 84 9 74Z'],
   ['slices','9 10 63 50','M9 50Q7 34 23 21Q42 6 58 13Q68 14 70 22Q69 27 60 29Q39 28 31 48L18 54Q12 60 9 50Z']
  ],
  pork:[
   ['strips','9 12 68 61','M10 62Q12 53 30 38L49 23Q64 12 73 15Q80 18 73 32Q73 37 63 42L43 52Q35 60 31 66Q21 76 12 69Z'],
   ['strips','23 37 71 50','M23 79Q29 66 48 54Q60 46 76 40Q89 35 91 42L92 55Q86 61 72 62L52 71 38 81Q30 89 23 83Z']
  ]
 };
 function fragment(slot,key) {
  const {item,x,y,w,h,angle}=slot;
  const variant=slot.variant||0;
  const alt=extraFaces[item.id];
  const f=alt?.length && (!fragments[item.id] || variant%3!==0)?alt[variant%alt.length]:fragments[item.id];
  if(item.id==='wings'&&item.cut==='whole'&&['whitecut','poach','steam'].includes(item.method)){
   const clip=key+'wing';
   return '<g transform="translate('+x+' '+y+') rotate('+angle+')"><svg x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" viewBox="31 39 54 37"><defs><clipPath id="'+clip+'"><path d="M33 63Q38 53 52 45Q62 38 69 40Q78 43 82 52Q85 60 76 64L62 67Q52 77 43 75Q32 74 33 63Z"/></clipPath></defs><image href="assets/soup/wings.webp" width="100" height="100" preserveAspectRatio="none" clip-path="url(#'+clip+')"/></svg></g>';
  }
  if(!f || f[0]!==item.cut || item.id==='belly' && ['whitecut','poach','steam'].includes(item.method))return '';
  const id=key+'slice-'+item.id;
  const source=item.id==='pork'?'<image href="assets/diy-cooked-extra.webp" x="0" y="-100" width="500" height="600"/>':
   '<image href="assets/cooked/'+item.id+'.webp" width="100" height="100" preserveAspectRatio="none"/>';
  return '<g transform="translate('+x+' '+y+') rotate('+angle+')"><svg x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" viewBox="'+f[1]+'"><defs><clipPath id="'+id+'"><path d="'+f[2]+'"/></clipPath></defs><g clip-path="url(#'+id+')">'+source+'</g></svg></g>';
 }
 function bite(slot,key,paletteKey) {
  const {item:i,x,y,w,h,angle}=slot, shape=profile(i);
  const color=shape==='egg'?'#fbf0ce':hues[i.id]||'#ca9861';
  const path=paths[shape], clip=key+'bite';
  const grain=window.KitchenAssets.cooked[i.id]?'<defs><clipPath id="'+clip+'"><path d="'+path+'"/></clipPath></defs><g clip-path="url(#'+clip+')"><svg x="-43" y="-23" width="86" height="47" viewBox="39 43 20 18" preserveAspectRatio="none"><image href="assets/cooked/'+i.id+'.webp" width="100" height="100" preserveAspectRatio="none" opacity=".52"/></svg><path d="'+path+'" fill="url(#'+paletteKey+'relief)"/></g>':'';
  return '<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+(w/(shape==='fish'?91:74)).toFixed(3)+' '+(h/54).toFixed(3)+')"><path d="'+path+'" fill="'+color+'" '+ink+'/>'+grain+details(i,shape)+'</g>';
 }
 // The painted rim and its projected food surface share the same frame. The
 // long fish platter is shallower in perspective than a bowl or an egg saucer.
 function surface(items,flavor){
  const leaf=items.length===1&&items[0].cut==='whole';
  const one=leaf?items[0]:null;
  const fish=items.some(i=>i.id==='seabass'&&i.cut==='whole');
  const fishPlate=fish&&items.length===1;
  const narrow=fishPlate||one?.id==='eggplant';
  const singleEgg=one?.id==='egg'&&one.amount===1;
  const w=singleEgg?429:narrow?604:610,h=narrow?(fish?216:252):singleEgg?303:366;
  const x=(640-w)/2,y=(440-h)/2+3;
  const path=platter(items,flavor);
  return {x,y,w,h,cx:320,cy:y+h*.5,rx:w*.453,ry:h*.432,path,fish:fishPlate,singleEgg};
 }
 // Use one cooked bite, with its own cut face and contact tone. Atlas pictures of
 // whole piles are never repeated across the serving. Grain is clipped inside the cut.
 function servingBite(slot,key) {
  const {item,w,h,variant=0}=slot;
  const piece = fragment(slot,key);
  if (piece) return piece;
  const src = morsel(item);
  if (src) {
   const x = -w/2, y = -h/2;
   return '<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="0 0 100 100" overflow="visible">'+
    '<defs><filter id="'+key+'contact" x="-10%" y="-10%" width="125%" height="130%"><feDropShadow dx="0.8" dy="1.8" stdDeviation="1.1" flood-color="#67432c" flood-opacity=".3"/></filter></defs>'+
    '<image href="'+src+'" width="100" height="100" filter="url(#'+key+'contact)"/></svg>';
  }
  const relief='<defs><linearGradient id="'+key+'relief" x1=".18" y1=".12" x2=".74" y2="1"><stop stop-color="#fff2c8" stop-opacity=".42"/><stop offset=".46" stop-color="#dfb87b" stop-opacity=".06"/><stop offset="1" stop-color="#76482a" stop-opacity=".46"/></linearGradient></defs>';
  return relief + bite(slot,key,key);
 }

 // A low, irregular mound occupies the central well. Back cuts overlap first,
 // front cuts stay legible, and a soup shows more broth around fewer pieces.
 function layout(items,vessel='plate',flavor) {
  if (!items.length) return [];
  const pot=vessel==='pot',well=surface(items,flavor);
  const main=items.filter(i=>i.cut==='whole' && ['seabass','duck','eggplant','egg'].includes(i.id));
  const cut=items.filter(i=>!main.includes(i)).sort((a,b)=>a.id.localeCompare(b.id));
  const seed=items.map(i=>i.id+i.cut+i.method).sort().join('').split('').reduce((n,c)=>n+c.charCodeAt(0),0)*.053;
  // Relative quantities determine how many pieces of each ingredient appear.
  const weights=cut.map(i=>Math.min(7,Math.max(.15,(i.amount||window.KitchenDesign.ingredients[i.id].base)/window.KitchenDesign.ingredients[i.id].base)));
  const counts=cut.map(()=>1);
  const target=pot?13:cut.some(i=>i.cut==='strips')?28:22;
  for(let j=cut.length;cut.length && j<target;j++){
   let best=0;
   for(let k=1;k<cut.length;k++) if(weights[k]/counts[k]>weights[best]/counts[best]) best=k;
   counts[best]++;
  }
  const portions=cut.flatMap((item,k)=>Array.from({length:counts[k]},(_,v)=>({item,variant:v,phase:(v+(k+.5)/cut.length)/counts[k]})));
  portions.sort((a,b)=>a.phase-b.phase);
  const slots=portions.map(({item,variant},j)=>{
   const radius=Math.sqrt((j+.35)/portions.length), theta=seed+j*2.39996;
   const u=radius*Math.cos(theta),v=radius*Math.sin(theta);
   const ripple=1+.08*Math.sin(3*theta+seed)+.05*Math.cos(5*theta);
   const x=320+u*(pot?155:well.rx*.61)*ripple;
   const y=222+v*(pot?67:well.ry*.54)*ripple-(1-radius)*(pot?9:20);
   const thin=item.cut==='strips'||item.id==='enoki',leaf=leafIds.has(item.id);
   const ragged=.86+.28*(.5+.5*Math.sin(j*4.1+seed));
   const size=(pot?104:thin?139:leaf?118:110)*ragged*(1+.09*v);
   const height=size*(thin?.56:leaf?.81:item.cut==='slices'?.73:.87);
   return {item,variant,x,y,w:size,h:height,angle:Math.sin(seed+variant*2.41+j*.3)*(thin?33:21)};
  });
  main.forEach((item,k)=>{
   const eggs=item.id==='egg'?Math.max(1,Math.min(6,Math.round(item.amount||2))):1;
   for(let e=0;e<eggs;e++){
    const count=main.length+eggs-1;
    const width=(item.id==='seabass'?414:242)/Math.sqrt(count);
    const x=320+(k+e-(count-1)/2)*Math.min(125,238/count);
    slots.push({item,variant:e,x,y:226+e%2*6,w:width,h:width*(item.id==='seabass'?.54:.76),angle:-9+(k+e)*7});
   }
  });
  return slots.sort((a,b)=>a.y-b.y);
 }
 window.KitchenPlating={morsel,platter,layout,bite,fragment,surface,servingBite};
})();
