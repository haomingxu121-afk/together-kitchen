// 看山挑战（DIY），v23：出餐夹关卡页、点单小票、实时目标、撤销、手机底部读数、发给朋友。
// v22：看山点单。
// 主玩法是关卡：每关一张单子、6 样食材、几罐调料，目标是“好吃 × 雷霆”地图上的一块区域，小点随你每一步实时移动。
// 第一章全部拿到至少一颗星，解锁“自由乱炖”（原来的随便放、随便煮）。
// 舞台用案板那套成品图合成器画出真实的菜，再叠一层效果：酱越多颜色越深、汤汁漫出来，小米椒多了冒红烟，炖 3 小时发灰，油炸冒油泡，打成泥糊成一片。
// 单独一个页面（#diy），不动原来的案板。DIY 的菜不进采购清单、不上餐桌；想真做时点“让看山救一救”，带回案板。
(() => {
'use strict';
const R=window.KitchenDiyRules,S=window.KitchenDiyScore,L=window.KitchenDiyLevels,KD=window.KitchenDesign,KV=window.KitchenVessel,KP=window.KitchenPairing,P=window.KitchenPantry;
const ing=KD.ingredients,jarsInfo=R.jars;
const freeKey='together-kitchen.diy.v1',progKey='together-kitchen.diy-levels.v1',dexKey='together-kitchen.dex.v1';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nm=id=>ing[id]?.name||KV.addins[id]?.name||id;
const btn=(action,label,val='',cls='',attrs='')=>`<button type="button" class="${cls}" data-do="${action}" data-val="${esc(val)}" ${attrs}>${label}</button>`;
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};

// ---------- 状态 ----------
let prog=read(progKey,{});prog.stars=prog.stars||{};prog.hints=prog.hints||{};
let mode=prog.run?.id&&L.get(prog.run.id)?'level':prog.mode==='free'&&L.chapterDone(prog.stars,1)?'free':'map';
let lv=mode==='level'?L.get(prog.run.id):null;
let d=mode==='level'?S.clean(prog.run.d):S.clean(read(freeKey,{}));
let steps=mode==='level'?(prog.run.steps|0):0;
let trail=[],group='all',openId='',result=null,judged=null,dlg=null,lastTier=0,lastQuad='';
// hist：撤销用的快照；shared：朋友分享来的那盘；rival：朋友在这关的成绩；restartArm：“重来”要点两次
let hist=[],shared=null,rival=null,restartArm=0;
const Friend=window.KitchenFriendOrder,friendKey='together-kitchen.friend-order.v1',draftKey='together-kitchen.friend-draft.v1';
const Rules=window.KitchenFriendRules;
const oldDraft=read(draftKey,null);
let friend=null,testingOwn=false,previewOwn=false,friendBest={},referenceConfig=null,lastMatch=null;
const authorDishKey='together-kitchen.friend-author-dish.v1';
const isReference=()=>mode==='friend'&&friend?.version===4;
function draftJars(draft){
 if(Array.isArray(draft.jars))return [...new Set(draft.jars.filter(id=>Object.hasOwn(R.jars,id)))].slice(0,8);
 try{return Rules.referenceConfig(draft).jars}catch{return []}
}
let friendDraft=oldDraft&&typeof oldDraft.title==='string'&&Array.isArray(oldDraft.foods)?
 {title:oldDraft.title,description:typeof oldDraft.description==='string'?oldDraft.description:'',foods:oldDraft.foods.filter(id=>Rules.foodIds().includes(id)),jars:draftJars(oldDraft)}:Friend.initial;
const friendError=(order,own)=>order?.version===4?Rules.referenceError(order,own):order?.version===3?Rules.validate(order):Friend.validate(order);
const hasTicket=()=>mode==='level'||mode==='friend'&&friend?.version===3;
const friendHistoryKey='together-kitchen.friend-stars.v1';
function bestFor(order){return read(friendHistoryKey,{})[window.KitchenDiyShare.encodeOrder(order)]||{}}
const savedFriend=read(friendKey,null);
if(savedFriend&&!friendError(savedFriend.order,savedFriend.testingOwn===true)){
 friend=savedFriend.order;mode='friend';lv=friend.version===3?Rules.level(friend):null;d=S.clean(savedFriend.d);steps=Number(savedFriend.steps)||0;
 testingOwn=!!savedFriend.testingOwn;previewOwn=!!savedFriend.previewOwn;lastMatch=savedFriend.lastMatch??null;if(isReference())referenceConfig=Rules.referenceConfig(friend);friendBest=(testingOwn||previewOwn)?{}:bestFor(friend);
}
const Daily=window.KitchenDiyDaily,dayInChina=Daily.dayAt,dailyLevel=Daily.level;
const dailyRecordKey=(day,version)=>version===1?day:day+'@'+version;
let dailyVersion=prog.run?.dailyVersion||1;
const savedDaily=mode==='level'&&prog.run.day&&dailyLevel(prog.run.day,dailyVersion);
let dailyDay=savedDaily&&savedDaily.id===lv.id?prog.run.day:'';
if(dailyDay)lv=savedDaily;
const saveProg=()=>write(progKey,prog);
function save(){
 if(mode==='friend'){
  const run={order:friend,d,steps,testingOwn,previewOwn,lastMatch};write(friendKey,run);
  if(isReference()&&testingOwn)write(authorDishKey,run);
  return;
 }
 if(mode==='level'){prog.run={id:lv.id,d,steps,day:dailyDay,...(dailyDay?{dailyVersion}:{})};saveProg()}
 else if(mode==='free')write(freeKey,d);
}
const dex=()=>read(dexKey,{});
const dexRules=()=>[...R.thunder,...R.tasty.filter(t=>t.pts>0)];
const totalStars=()=>Object.values(prog.stars).reduce((n,s)=>n+(s.one?1:0)+(s.two?1:0)+(s.three?1:0),0);
const starStr=s=>['one','two','three'].map(k=>s?.[k]?'★':'☆').join('');
// 这一关（或自由乱炖）能用的东西
function cfg(){
 if(isReference())return referenceConfig;
 if(hasTicket())return {foods:lv.foods,jars:lv.jars,sweets:lv.sweets,vessels:lv.vessels,wild:lv.wild,cap:lv.limits?.jarCap||5,maxItems:lv.limits?.maxItems||8};
 if(mode==='friend')return {foods:friend.foods,jars:[],sweets:[],vessels:[friend.vessel],wild:false,cap:1,maxItems:friend.foods.length};
 return {foods:KP.covered(),jars:Object.keys(window.KitchenSauce.jars),sweets:R.sweets,vessels:Object.keys(R.vessels),wild:true,cap:5,maxItems:12};
}
function safeScore(x){try{return S.score(x)}catch{return null}}

// ---------- 舞台：真实的成品图 + 效果层 ----------
// DIY 专属做法在成品图里借一个最像的正常做法来画，效果层再把“离谱”画出来。
const drawAs={stew3h:['simmer','stew','steam'],fry:['sear','stir','pan','roast'],raw:['cold','blanch','stir'],mash:['steam','simmer']};
function statePainting(i){
 const key=i.id+'-'+i.method;
 return Object.hasOwn(statePortions,key)?'assets/challenge/ingredients/'+key+'.webp':'';
}
function recipeKey(dish){
 const foods=dish.items.map(i=>i.id+'-'+i.method).sort();
 const jars=Object.entries(dish.jars).filter(([,n])=>n>0).sort(([a],[b])=>a.localeCompare(b));
 return JSON.stringify([dish.vessel,foods,jars,[...dish.sweets].sort(),dish.vessel==='cup'&&dish.heat]);
}
const paintings=new Map(L.levels.map(l=>[recipeKey(L.solution(l,'solve3')),l]));
const paintingUrl=level=>'assets/challenge/dishes/'+level.id+'.webp';
const paintingTitle=level=>({'1-3':'炸黄瓜与久炖三文鱼','1-4':'五味杂陈黄瓜','1-5':'三雷齐发碗','2-5':'满满一锅'}[level.id]||level.secret.name);
function renderDish(x){
 const items=x.items.filter(i=>x.vessel==='plate'||(!statePainting(i)&&!['raw','mash'].includes(i.method))).map(i=>{
  const g=ing[i.id],ms=g.methods.map(m=>m.id);
  const m=ms.includes(i.method)?i.method:(drawAs[i.method]||[]).find(k=>ms.includes(k))||ms[0];
  const special=x.vessel==='plate'&&(statePainting(i)||['raw','mash'].includes(i.method));
  const picturedCut=statePortions[i.id+'-'+i.method]?.cut;
  const cut=picturedCut||(special?(g.cuts.find(c=>c.id!=='whole')||g.cuts[0]).id:g.cuts[0].id);
  return {id:i.id,cut,method:m,prep:'none',challengeMethod:special?i.method:''};
 });
 const v=x.vessel==='bowl'?'plate':x.vessel;
 const dish={items};if(v!=='plate')dish.vessel=v;
 if(v==='cup'){dish.items=x.items.filter(i=>!statePainting(i)).map(i=>({id:i.id,cut:ing[i.id].cuts[0].id,method:ing[i.id].methods[0].id,prep:'none'}));dish.addins=x.sweets.filter(s=>KV.addins[s]).slice(0,3)}
 return dish;
}
// Each state illustration contributes one portion: isolate a single fried round,
// raw chunk, flake or spoonful before scattering it through the other food.
const statePortions={
 'potato-raw':{cut:'cubes',crop:'16 47 45 37',path:'M16.5 70Q17 65 27 58L41 49Q45 47 49 49Q53 53 57 64Q61 74 60 79Q58 83 48 83Q35 83 26 80Q20 78 16.5 71Z',alternate:['54 42 39 37','M54 54Q54 49 60 43Q63 42 70 45L87 50Q94 52 92 58L90 65 77 73 66 78 61 76 58 66Z']},
 'cucumber-fry':{cut:'slices',crop:'26 20 47 36',path:'M28 40Q28 33 33 28Q34 23 42 23Q51 21 57 20Q63 20 66 26Q72 29 71 35Q74 41 70 45Q68 50 60 53Q54 56 46 55Q39 56 35 51Q28 50 28 45Q25 42 28 40Z',alternate:['52 47 41 32','M53 58Q56 54 63 51Q69 47 74 48Q81 46 84 51Q89 53 90 57Q95 62 90 66Q89 73 81 75Q75 79 67 77Q60 78 56 73Q50 71 52 65Z']},
 'salmon-stew3h':{cut:'slabs',crop:'30 27 34 30',path:'M30 49Q34 43 40 39Q51 32 59 28L63 28Q64 36 61 43Q56 50 50 53Q43 56 36 55Z'},
 'eggplant-mash':{cut:'dice',crop:'12 45 56 31',path:'M13 61Q22 55 31 49Q40 44 52 45L65 46Q69 50 61 56L40 67Q29 70 20 75Q10 76 13 61Z'}
};
const mashColor=id=>({tomato:'#d8553f',pumpkin:'#e9a23b',carrot:'#e58a3a',spinach:'#5f8f3e',broccoli:'#6f9a48',potato:'#e9d49a',eggplant:'#8a5a86',beef:'#7a4a32',pork:'#b88a70',salmon:'#f0a07a',egg:'#f2d45c',tofu:'#f3ecd8'})[id]||'#b9a27a';
function challengeBite(slot,key){
 const {item,w,h,variant}=slot,method=item.challengeMethod;
 if(!method)return '';
 const state=item.id+'-'+method,portion=statePortions[state];
 const frame='<svg x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" preserveAspectRatio="none"';
 if(portion){
  const src=statePainting({id:item.id,method});
  const [crop,outline]=variant%2&&portion.alternate?portion.alternate:[portion.crop,portion.path];
  return frame+' viewBox="'+crop+'" data-challenge-bite="'+state+'"><defs><clipPath id="'+key+'"><path d="'+outline+'"/></clipPath></defs><image href="'+src+'" width="100" height="100" clip-path="url(#'+key+')" /></svg>';
 }
 if(method==='mash'){
  const color=mashColor(item.id),offset=variant%3;
  const field=key+'puree';
  const surface='<defs><radialGradient id="'+field+'" cx=".35" cy=".22" r=".88"><stop stop-color="#fff0c4" stop-opacity=".62"/><stop offset=".43" stop-color="'+color+'" stop-opacity=".1"/><stop offset=".82" stop-color="#775438" stop-opacity=".26"/><stop offset="1" stop-color="#755841" stop-opacity=".53"/></radialGradient></defs>';
  const edge='M3 58Q2 40 20 32Q35 15 59 20Q77 14 92 34Q106 52 92 68Q82 81 62 84Q39 93 17 79Q3 76 3 58Z';
  return frame+' viewBox="0 0 100 100" data-challenge-bite="mash">'+surface+'<path d="'+edge+'" fill="'+color+'"/><path d="'+edge+'" fill="url(#'+field+')"/><path d="M12 59q17-22 41-21t29-5M20 73q18-10 31-11" transform="translate('+offset+' '+(3-offset)+')" fill="none" stroke="#f4e4c8" opacity=".45" stroke-width="3.5" stroke-linecap="round"/><path d="M34 79q26-16 44-14" fill="none" stroke="#805944" stroke-opacity=".26" stroke-width="3"/></svg>';
 }
 const blade=({strips:'M1 62Q7 53 31 43L83 17Q97 12 100 25Q96 35 78 45L19 78Q1 87 1 62Z',
   slices:'M4 54Q8 28 37 17Q63 5 84 24Q104 41 95 63Q84 82 57 88Q31 94 9 74Z',
   whole:'M6 55Q4 33 25 19Q49 5 80 19Q99 34 94 61Q85 84 53 90Q20 91 6 71Z'})[item.cut]||
   'M5 39 25 20 66 12 94 31 98 62 71 83 36 89 7 72Z';
 return frame+' viewBox="0 0 100 100" data-challenge-bite="raw"><defs><clipPath id="'+key+'"><path d="'+blade+'"/></clipPath></defs><g clip-path="url(#'+key+')"><path d="'+blade+'" fill="'+mashColor(item.id)+'"/><svg width="100" height="100" viewBox="'+(33+variant%4*2)+' '+(37+variant%3*3)+' 30 25" preserveAspectRatio="none"><image href="'+esc(P.image(item.id))+'" width="100" height="100" preserveAspectRatio="none"/></svg></g><path d="'+blade+'" fill="none" stroke="#6a6748" stroke-opacity=".37" stroke-width="1.8"/></svg>';
}
// 每种器皿里“菜”所在的那块椭圆（640×440 坐标）
const bed={plate:[320,221,160,90],pot:[320,232,170,82],cup:[320,262,62,84],bowl:[320,214,178,70]};
// 挑战碗直接使用前后两层器皿，任意做法都能保留正确的遮挡关系。
function bowlArt(dish){
 const vessel=window.KitchenAssets.vessel('dessert');
 const layer=src=>`<image href="${esc(src)}" x="-60" y="45" width="760" height="380"/>`;
 const bites=window.dishArtMarkup(dish,{foodOnly:true});
 return '<svg viewBox="0 0 640 440" role="img" aria-label="甜品碗"><title>甜品碗</title>'+layer(vessel.back)+
  '<g transform="translate(58 74) scale(.82 .60)">'+bites+'</g>'+layer(vessel.front)+'</svg>';

}
let fxSeq=0;
function hex(c){const n=parseInt(c.replace('#',''),16);return [n>>16,(n>>8)&255,n&255]}
function sauceColor(x){
 const used=Object.entries(x.jars).filter(([k,v])=>v>0&&k!=='water');if(!used.length)return '';
 let r=0,g=0,b=0,w=0;for(const [k,v] of used){const [a,bb,c]=hex(jarsInfo[k].color),wt=v*(k==='sugar'?.4:1);r+=a*wt;g+=bb*wt;b+=c*wt;w+=wt}
 return 'rgb('+Math.round(r/w)+','+Math.round(g/w)+','+Math.round(b/w)+')';
}
// 效果层：只画“离谱”的部分，正常的菜就是正常的成品图
function effects(x){
 const v=x.vessel,[cx,cy,rx,ry]=bed[v],over=S.overTotal(x),spoons=Object.entries(x.jars).filter(([k])=>k!=='water').reduce((s,[,n])=>s+n,0);
 const col=sauceColor(x),ov=k=>Math.max(0,(x.jars[k]||0)-(R.usual[k]||0));
 let back='',front='',cls=[];
 const pt=(i,n,f=.62)=>{const a=i*2.3999+.4,dd=Math.sqrt((i+.5)/Math.max(n,1))*f;return [cx+Math.cos(a)*rx*dd,cy+Math.sin(a)*ry*dd]};
 // 生吃：不画熟的，直接摆生的
 const layered=v==='plate'?[]:x.items;
 const illustrated=layered.filter(statePainting);
 illustrated.forEach((item,k)=>{
  const [px,py]=illustrated.length===1?[cx,cy]:pt(k,illustrated.length,.72);
  const size=v==='cup'?96:illustrated.length===1?193:145;
  front+=`<image href="${statePainting(item)}" x="${px-size/2}" y="${py-size/2}" width="${size}" height="${size}"/>`;
 });
 const raw=layered.filter(i=>i.method==='raw'&&!statePainting(i));
 raw.forEach((i,k)=>{const [px,py]=pt(k+1,raw.length+1,.55),s=v==='cup'?70:112;front+='<image href="'+esc(P.image(i.id))+'" x="'+(px-s/2)+'" y="'+(py-s/2)+'" width="'+s+'" height="'+s+'" transform="rotate('+((k*37)%40-20)+' '+px+' '+py+')"/>'});
 // 打成泥：一摊一摊糊在一起
 const mash=layered.filter(i=>i.method==='mash'&&!statePainting(i));
 mash.forEach((i,k)=>{const [px,py]=pt(k,mash.length,.4);front+='<path class="fx-mash" d="M'+(px-70)+' '+py+'q10-34 52-30t60-6q36 14 22 38t-62 22-72-24z" fill="'+mashColor(i.id)+'" opacity=".9"/><path d="M'+(px-36)+' '+(py-14)+'q20-8 40-2" stroke="#fff" stroke-opacity=".35" stroke-width="5" fill="none" stroke-linecap="round"/>'});
 // 杯子里放了打不了的东西：从杯口支出来
 if(v==='cup'){
  const odd=x.items.filter(i=>!KV.cupFoods[i.id]&&!statePainting(i)&&!['raw','mash'].includes(i.method));
  odd.slice(0,3).forEach((i,k)=>{const px=[292,352,322][k],rot=[-24,20,-4][k];front+='<image class="fx-poke" href="'+esc(P.image(i.id))+'" x="'+(px-46)+'" y="28" width="92" height="92" transform="rotate('+rot+' '+px+' 96)"/>'});
  if(odd.some(i=>R.sea.includes(i.id)))back+='<path d="M250 150h140l-10 200H262z" fill="#b7b9a4" opacity=".35"/>';
 }
 // 调料：颜色按罐子混；多放的勺数越多越深，超过 4 勺就漫出来
 if(col){
  const a=Math.min(.62,.12+spoons*.035+over*.03);
  // 酱色是一层边缘渐隐的薄釉，不是一块实心的椭圆
  const gid='fxg'+(++fxSeq);back+='<defs><radialGradient id="'+gid+'"><stop offset="0" stop-color="'+col+'" stop-opacity="'+a.toFixed(2)+'"/><stop offset=".7" stop-color="'+col+'" stop-opacity="'+(a*.75).toFixed(2)+'"/><stop offset="1" stop-color="'+col+'" stop-opacity="0"/></radialGradient></defs>';
  front+='<ellipse class="fx-glaze" cx="'+cx+'" cy="'+(cy+4)+'" rx="'+rx*.95+'" ry="'+ry*.88+'" fill="url(#'+gid+')"/>';
  if(x.jars.shiitakeSauce){
   const count=Math.min(24,7+x.jars.shiitakeSauce*3);
   for(let i=0;i<count;i++){
    const [px,py]=pt(i,count,.64);
    front+='<g transform="translate('+px+' '+py+') rotate('+(i*47%180)+')">'+window.KitchenSauce.mushroomPiece(i)+'</g>';
   }
  }
  if(over>=4&&v!=='cup'){
   // 漫出来：汤汁越过器皿边沿往下淌，在桌上积成一摊
   // 盘子扁，酱从盘沿直接淌下；锅和碗高，从口沿顺着外壁往下流
   const s=Math.min(1,(over-3)/8),pool={plate:420,pot:368,bowl:404}[v],top={plate:398,pot:300,bowl:262}[v],w={plate:150,pot:150,bowl:130}[v]*(0.7+s*.6);
   back+='<ellipse class="fx-pool" cx="'+cx+'" cy="'+pool+'" rx="'+w+'" ry="'+(9+s*7)+'" fill="'+col+'" opacity="'+(.5+s*.3).toFixed(2)+'"/>';
   for(let i=0;i<Math.min(5,over-2);i++){const dx=cx-w*.55+i*w*.28,len=(pool-top)*(.45+((i*7)%3)*.15+s*.2);front+='<path class="fx-drip" style="--i:'+i+'" d="M'+(dx-7)+' '+top+'c0 '+(len*.6)+' 4 '+len+' 7 '+len+'s7 -'+(len*.4)+' 7 -'+len+'z" fill="'+col+'" opacity=".8"/>'}
  }
 }
 // 辣：小米椒、辣椒油多了冒红烟
 const hot=ov('chili')+ov('chilioil');
 if(hot>=2){cls.push('is-hot');for(let i=0;i<Math.min(6,1+Math.floor(hot/1.5));i++){const px=cx-rx*.55+i*rx*.24;front+='<circle class="fx-smoke" style="--i:'+i+'" cx="'+px+'" cy="'+(cy-ry*.5)+'" r="'+(20+i%3*7)+'" fill="url(#fxsmoke)"/>'}}
 // 咸：撒出一层盐粒一样的白点
 const salty=ov('soy')+ov('oyster');
 if(salty>=3)for(let i=0;i<Math.min(16,salty*3);i++){const [px,py]=pt(i,16,.9);front+='<rect x="'+px+'" y="'+py+'" width="5" height="5" fill="#fffdf2" opacity=".85" transform="rotate(45 '+px+' '+py+')"/>'}
 // 甜：亮晶晶的糖浆
 if(ov('sugar')>=2||x.sweets.includes('honey')&&x.sweets.includes('rocksugar'))for(let i=0;i<6;i++){const [px,py]=pt(i*2+1,12,.8);front+='<path class="fx-spark" style="--i:'+i+'" d="M'+px+' '+(py-9)+'l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="#fff6c4"/>'}
 // 油炸：冒油泡、金边
 if(x.items.some(i=>i.method==='fry')){cls.push('is-fried');front+='<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+rx*.9+'" ry="'+ry*.8+'" fill="none" stroke="#e3a12c" stroke-width="10" opacity=".45"/>';for(let i=0;i<7;i++){const [px,py]=pt(i*3,21,.85);front+='<circle class="fx-oil" style="--i:'+i+'" cx="'+px+'" cy="'+py+'" r="'+(4+i%3*2)+'" fill="#fff3c2" stroke="#d99a2b" stroke-width="1.5"/>'}}
 // 炖 3 小时：整盘发灰、塌下去
 if(x.items.some(i=>i.method==='stew3h'))cls.push('is-stewed');
 return {back,front,cls};
}
function art(x){
 const level=paintings.get(recipeKey(x));
 if(level)return `<div class="diy-art"><img class="diy-finished" src="${paintingUrl(level)}" alt="${esc(paintingTitle(level))}"></div>`;
 const v=x.vessel,dish=renderDish(x),fx=effects(x);
 let svg;
 try{svg=v==='bowl'?bowlArt(dish):window.dishArtMarkup(dish,{compact:true,interactive:true,drawBite:v==='plate'&&dish.items.some(i=>i.challengeMethod)?challengeBite:undefined,customArt:x.items.some(i=>R.extraMethods[i.method]) || Object.values(x.jars).some(n=>n>0) || x.sweets.length>0,heat:x.heat})}catch{svg='<svg viewBox="0 0 640 440"></svg>'}
 const label=x.items.map(i=>nm(i.id)+(R.extraMethods[i.method]?'（'+R.extraMethods[i.method]+'）':'')).concat(x.sweets.map(s=>KV.addins[s]?.short||s)).join('、')||('空的'+R.vessels[v].replace('一',''));
 svg=svg.replace(/aria-label="[^"]*"/,'aria-label="'+esc(label)+'"').replace(/<title>[^<]*<\/title>/,'<title>'+esc(label)+'</title>');
 // 甜口的东西：在菜上挤一团（奶、蜂蜜是一道淋上去的线）
 const sweetsDots=v==='cup'?'':x.sweets.slice(0,4).map((s,i)=>{const c=KV.addins[s]?.color||'#f6efe0',[bx,by,brx,bry]=bed[v],px=bx-brx*.45+i*brx*.3,py=by-bry*.35+(i%2)*bry*.5;
  return ['milk','honey'].includes(s)?'<path d="M'+(px-50)+' '+py+'c20-18 40 14 60-4s30 12 46 0" fill="none" stroke="'+c+'" stroke-width="9" stroke-linecap="round" opacity=".9"/>':
   '<path d="M'+px+' '+(py-14)+'c10 8 14 14 10 20s-16 6-20 0 0-12 10-20z" fill="'+c+'" stroke="#8a6a46" stroke-opacity=".5" stroke-width="1.5"/>'}).join('');
 return '<div class="diy-art '+fx.cls.join(' ')+'">'+svg+'<svg class="diy-fx" viewBox="0 0 640 440" aria-hidden="true"><defs><radialGradient id="fxsmoke"><stop offset="0" stop-color="#e2492f" stop-opacity=".55"/><stop offset=".6" stop-color="#e8613f" stop-opacity=".25"/><stop offset="1" stop-color="#f08a5d" stop-opacity="0"/></radialGradient></defs><g class="fx-back">'+fx.back+'</g>'+sweetsDots+'<g class="fx-front">'+fx.front+'</g></svg></div>';
}

// ---------- 页面：关卡地图（出餐夹：每关一张单子挂在夹子上） ----------
const starsOf=s=>(s?.one?1:0)+(s?.two?1:0)+(s?.three?1:0);
const chapterStars=ch=>L.levels.filter(l=>l.ch===ch).reduce((n,l)=>n+starsOf(prog.stars[l.id]),0);
// 下一张该做的单子：先找还没拿到第一颗星的，再找还缺星的
function nextLevel(){
 const open=L.levels.filter(l=>L.unlocked(prog.stars,l.id));
 return open.find(l=>!prog.stars[l.id]?.one)||open.find(l=>starsOf(prog.stars[l.id])<3)||null;
}
function ticket(l,next){
 const open=L.unlocked(prog.stars,l.id),s=prog.stars[l.id],n=starsOf(s),prev=L.levels[L.levels.findIndex(x=>x.id===l.id)-1];
 const cls='diy-ticket'+(open?'':' is-locked')+(s?.one?' is-done':'')+(n===3?' is-full':'')+(next?.id===l.id?' is-next':'');
 const label=`${l.id} ${l.title}，${open?(n?n+' 颗星':'还没有星')+(s?.best!=null?'，最佳 '+s.best+' 步':''):'未解锁，先拿下 '+(prev?.id||'')+' 的第一颗星'}`;
 const body=`<span class="tk-paper"><span class="tk-top"><span class="tk-no">${l.id}</span>${s?.one?'<span class="tk-stamp" aria-hidden="true">已出餐</span>':''}</span>
  ${s?.three?`<img class="tk-painting" src="${paintingUrl(l)}" alt="${esc(paintingTitle(l))}" loading="lazy">`:''}
  <b class="tk-title">${esc(l.title)}</b>
   <small class="tk-goal">${open?esc(l.goal)+(l.id==='1-1'?'<br>雷霆就是这盘菜有多离谱，越高看山越受不了':''):prev&&L.unlocked(prog.stars,prev.id)?'先拿下 '+esc(prev.id)+' 的第一颗星':''}</small>
  <span class="tk-foot"><span class="tk-stars" aria-hidden="true">${open?['one','two','three'].map(k=>`<i class="${s?.[k]?'on':''}">★</i>`).join(''):'<svg class="tk-lock" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'}</span>${open&&s?.best!=null?`<small class="tk-best">最佳 ${s.best} 步</small>`:''}</span></span>`;
 return `<li>${btn('diyLevel',body,l.id,cls,`aria-label="${esc(label)}"${open?'':' disabled'}`)}</li>`;
}
function dailyLabel(day,level){
 const n=starsOf(prog.daily?.[dailyRecordKey(day,Daily.VERSION)]);
 return day+' · '+level.title+(n?' · 今日最佳 '+n+' 星':'');
}
function homeDailyLabel(){
 if(isReference()&&testingOwn)return '继续定答案 · '+friend.title;
 if(mode==='friend')return '续做好友单 · '+friend.title;
 if(mode==='level')return '接着做 · '+lv.title;
 if(mode==='author')return '继续设计好友单';
 const day=dayInChina(),ticket=dailyLevel(day),done=prog.daily?.[dailyRecordKey(day,Daily.VERSION)]?.one;
 return (done?'今日已完成 · ':'今日点单 · ')+ticket.title;
}
function openHomeDaily(){
 if(mode==='level'||mode==='friend'||mode==='author')return;
 const day=dayInChina();
 startLevel(dailyLevel(day).id,day);
}
function dailyCard(){
 const day=dayInChina(),level=dailyLevel(day);
 return '<section class="diy-daily" data-daily-card><h2>每日一单</h2><p data-daily-label>'+esc(dailyLabel(day,level))+'</p><p data-daily-order>'+esc(level.order)+'</p>'+btn('diyDaily','接今天这张单',day,'secondary','data-edition="'+Daily.VERSION+'"')+'</section>';
}
function refreshDaily(){
 const card=document.querySelector('#diy-root [data-daily-card]'),button=card?.querySelector('button'),day=dayInChina();
 if(!button||button.dataset.val===day)return;
 const level=dailyLevel(day);
 card.querySelector('[data-daily-label]').textContent=dailyLabel(day,level);
 card.querySelector('[data-daily-order]').textContent=level.order;
 button.dataset.val=day;
}
let dailyTimer;
function syncDaily(){
 clearTimeout(dailyTimer);
 if(document.hidden)return;
 refreshDaily();
 window.KitchenTitle?.refreshDaily?.();
 dailyTimer=setTimeout(syncDaily,Daily.untilNext()+25);
}
document.addEventListener('visibilitychange',syncDaily);
window.addEventListener('pageshow',syncDaily);
window.addEventListener('focus',syncDaily);
syncDaily();
function tutorial(){
 if(dailyDay||lv?.id!=='1-1'||prog.stars['1-1']?.one)return '';
 const has=d.items.length,jar=Object.values(d.jars).some(x=>x>0),idx=has?(jar||!lv.jars.length?2:1):0;
 const labels=['在食材篮选一样，放进器皿。','在调料架加一勺，再看看雷霆怎样变化。','看地图上的小点，进了目标区就交给看山。'];
 return '<aside class="diy-guide"><b>看山带你做 · '+(idx+1)+' / 3</b><p>'+labels[idx]+'</p>'+btn('diyGuide','带我去',['.diy-tray','.diy-rack','.diy-map'][idx],'text-btn')+'</aside>';
}
let challengeTab='order';
function mapPage(){
 const free=L.chapterDone(prog.stars,1),total=totalStars(),max=L.levels.length*3,nx=nextLevel();
 const lead=nx?btn('diyLevel',`${prog.stars[nx.id]?.one?'回去补星':'接着做'} <b>${nx.id} ${esc(nx.title)}</b>`,nx.id,'primary diy-continue'):free?btn('diyFree','去自由乱炖','','primary diy-continue'):'';
 return `<header class="diy-hero"><div class="diy-hero-text"><h1 tabindex="-1">看山挑战</h1><p>看山点单，你来做。每张单子都写着它想被怎么“雷”，做到了拿星星。</p>${lead}</div>
 <div class="diy-hero-score" role="img" aria-label="一共拿到 ${total} 颗星，满分 ${max} 颗"><b>${total}</b><span>／ ${max} 颗星</span><i style="--p:${(total/max*100).toFixed(1)}%"></i></div></header>
 <div class="seg-tabs" role="tablist" aria-label="挑战类型">${[['order','看山点单'],['friend','好友盲猜'],['wish','看山心愿']].map(([key,label])=>btn('diyTab',label,key,'','role="tab" aria-selected="'+(key===challengeTab)+'"')).join('')}</div>
 <section role="tabpanel" ${challengeTab==='friend'?'':'hidden'}>${sharedCard()}
 ${btn('friendEdit','为朋友设计关卡<small>挑几样食材，写一张单子发给朋友</small>','','secondary friend-entry')}
 <details class="diy-import"><summary>打开朋友的挑战码<small>粘贴朋友发来的码，直接开做</small></summary><form><label for="diy-share-input">粘贴挑战码或分享链接</label><div><input id="diy-share-input" autocapitalize="off" autocomplete="off" spellcheck="false" required placeholder="#diy=…"><button class="secondary" type="submit">打开</button></div><p role="status" aria-live="polite"></p></form></details>
 <span class="src-tag" data-src="example">示例</span>${btn('diyBlindExample','预置盲猜 · 蒜香烧豆角','','secondary')}</section><section role="tabpanel" ${challengeTab==='wish'?'':'hidden'}>${window.KitchenGuide.wishHTML()}</section><section role="tabpanel" ${challengeTab==='order'?'':'hidden'}>${dailyCard()}
 <div class="diy-chapters">${L.chapters.map(ch=>{const got=chapterStars(ch.id),all=L.levels.filter(l=>l.ch===ch.id).length*3;
  return `<section class="diy-rail diy-chapter" aria-labelledby="ch-${ch.id}"><header class="rail-head"><div><h2 id="ch-${ch.id}">${esc(ch.name)}</h2><p>${esc(ch.intro)}</p></div><span class="rail-count" aria-label="本章 ${got} 颗星，共 ${all} 颗">★ ${got} ／ ${all}</span></header>
  <ol class="diy-tickets">${L.levels.filter(l=>l.ch===ch.id).map(l=>ticket(l,nx)).join('')}</ol></section>`}).join('')}
 <section class="diy-free-card${free?'':' is-locked'}"><div><h2>自由乱炖</h2><p>${free?'所有食材、调料、器皿和做法随便用，看山照样打分。':'第一章 5 关都拿到第一颗星后打开。现在 '+L.levels.filter(l=>l.ch===1&&prog.stars[l.id]?.one).length+' ／ 5。'}</p></div>${btn('diyFree',free?'进去乱炖':'还没解锁','',free?'primary':'secondary',free?'':'disabled')}</section></div>
 ${dexPanel()}</section>`;
}
function dexPanel(){
 const got=dex(),all=dexRules(),n=all.filter(r=>got[r.id]).length;
 return `<details class="diy-dex"><summary><span>看山的菜品图鉴</span><span class="dex-progress" aria-hidden="true"><i style="--p:${(n/all.length*100).toFixed(1)}%"></i></span><small>已发现 ${n} ／ ${all.length}</small></summary><div class="diy-dex-grid">${all.map(r=>{const g=got[r.id],thunder=R.thunder.includes(r);
  return g?`<article class="dex-card ${thunder?'is-thunder':'is-tasty'}"><b><span aria-hidden="true">${thunder?'⚡':'♥'}</span> ${esc(r.name)}</b><p>${esc(r.line)}</p><small>第一次：${esc(g.dish)}</small></article>`:
  `<article class="dex-card is-locked"><b>还没发现</b><p>${esc(r.hint||'好吃的秘诀之一')}</p></article>`}).join('')}</div></details>`;
}

// ---------- 页面：一关 ----------
function ticketProgress(){return (mode==='friend'?friendBest:dailyDay?prog.daily?.[dailyRecordKey(dailyDay,dailyVersion)]:prog.stars[lv.id])||{}}
function orderCard(){
 const s=ticketProgress(),hint=s.one||mode==='level'&&!dailyDay&&prog.hints[lv.id];
 const r=(d.items.length||d.sweets.length)?safeScore(d):null,j=r?L.judge(lv,d,steps):null;
 let live='还没放东西',liveCls='';
 if(r?.quadrant==='red'){live='红牌，先拿走危险的那样';liveCls=' is-bad'}
 else if(j?.ok){live=mode==='friend'?'已达到点单要求':'现在就在目标区';liveCls=' is-ok'}
 else if(j){live=j.miss&&j.miss!=='还是空的'?j.miss:gapText(lv,r).replace(/。.*$/,'');liveCls=' is-gap'}
 const over=steps>lv.par,pct=Math.min(100,steps/lv.par*100);
 const rv=rival&&rival.level===lv.id&&rival.day===dailyDay&&(!dailyDay||rival.edition===dailyVersion)?`<p class="order-rival">朋友这关：好吃 ${rival.tasty}，雷霆 ${rival.thunder}${rival.steps?'，用了 '+rival.steps+' 步':''}</p>`:'';
 const owner=mode==='friend'?'朋友的单子':'看山的单子';
 return `<section class="diy-order" aria-label="${owner}"><div class="tk-paper">
 <div class="order-head"><img src="assets/chef-face.webp" alt="" width="40" height="40"><div><b>${owner}</b><small>${esc(mode==='friend'?friend.title:dailyDay?'每日一单 · '+dailyDay:L.chapters.find(c=>c.id===lv.ch)?.name||'')}</small></div></div>
 <p class="order-say">“${esc(lv.order)}”</p>
 <ul class="order-stars">
  <li class="${s.one?'is-got':''}"><i aria-hidden="true">★</i><span>${esc(lv.goal)}<em class="order-live${liveCls}" aria-live="polite">${esc(live)}</em></span></li>
  <li class="${s.two?'is-got':''}${over?' is-over':''}"><i aria-hidden="true">★★</i><span>${lv.par} 步内做到<span class="order-steps" role="img" aria-label="已用 ${steps} 步，上限 ${lv.par} 步"><b style="width:${pct.toFixed(0)}%"></b></span><em class="order-live${over?' is-bad':''}">已用 ${steps} 步${over?'，超了':''}</em></span></li>
  <li class="${s.three?'is-got':''}"><i aria-hidden="true">★★★</i><span>${hint?'藏着的组合：'+esc(lv.secret.hint):'藏着一个组合，拿到第一颗星后看山告诉你'}</span></li>
 </ul>${s.best!=null?`<p class="order-best">最好成绩：${s.best} 步 <span aria-label="${starsOf(s)} 颗星">${starStr(s)}</span></p>`:''}${rv}</div></section>`;
}
function levelPage(){
 const armed=restartArm>Date.now();
 return `<header class="diy-level-head">${btn('diyBack','<span aria-hidden="true">‹</span> 全部单子','','text-btn diy-back')}<h1 tabindex="-1"><span class="lv-no">${dailyDay?'每日':lv.id}</span>${esc(lv.title)}</h1>${btn('diyRestart',armed?'再点一次清空重来':'重来','',armed?'text-btn is-armed':'text-btn')}</header>
 ${dailyDay?'<p class="diy-daily">每日一单 · '+esc(dailyDay)+'</p>':''}${tutorial()}<div class="diy-board is-level">${orderCard()}${stage()}${tray()}<div class="diy-side">${miniMap()}${rack()}</div></div>${hud()}`;
}
function freePage(){
 return `<header class="diy-level-head">${btn('diyBack','<span aria-hidden="true">‹</span> 全部单子','','text-btn diy-back')}<h1 tabindex="-1">自由乱炖</h1>${d.items.length||d.sweets.length?btn('diyReset','清空舞台','','text-btn'):''}</header>
 <div class="diy-board is-free"><section class="diy-order is-free"><div class="tk-paper"><div class="order-head"><img src="assets/chef-face.webp" alt="" width="40" height="40"><div><b>自由乱炖</b><small>没有单子</small></div></div><p class="order-say">“没有单子，随便放、随便煮。”</p><p class="order-note">地图上的小点会告诉你这盘现在在哪儿。想把看山劈晕，就把小点往左上角赶。</p></div></section>${stage()}${tray()}<div class="diy-side">${miniMap()}${rack()}</div></div>${hud()}${dexPanel()}`;
}
const vesselIcon={plate:'<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="14" rx="10" ry="4.5"/><ellipse cx="12" cy="13" rx="6" ry="2.4"/></svg>',
 pot:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10h16v5a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6z"/><path d="M2 10h20M9 7h6"/></svg>',
 cup:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10l-1.5 16h-7z"/><path d="M13 4l2-2.5"/></svg>',
 bowl:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11h18a9 7 0 0 1-18 0z"/><path d="M9 21h6"/></svg>'};
function ingredientIcon(id,jar=false){
 const src=jar?R.jarImage(id):window.KitchenAssets.addin(id);
 const color=jar?jarsInfo[id].color:KV.addins[id].color;
 return src?`<img class="${jar?'diy-jar-art':'diy-sweet-art'}" src="${esc(src)}" alt="">`:
  `<i class="${jar?'jar-swatch':'diy-sweet-dot'}" style="background:${color}"></i>`;
}
function stage(){
 const c=cfg(),v=d.vessel,n=d.items.length+d.sweets.length;
 const ready=hasTicket()&&n&&L.judge(lv,d,steps).ok;
 const chips=[...d.items.map(i=>({id:i.id,img:statePainting(i)||P.image(i.id),label:nm(i.id),m:R.extraMethods[i.method]||ing[i.id].methods.find(x=>x.id===i.method)?.name||'',wild:!!R.extraMethods[i.method],sweet:false})),
  ...d.sweets.map(s=>({id:s,label:KV.addins[s].short,color:KV.addins[s].color,sweet:true}))];
 return `<section class="diy-stage" aria-label="舞台">
 <div class="diy-stage-top">${c.vessels.length>1?`<div class="diy-vessels" role="group" aria-label="用什么装">${c.vessels.map(k=>btn('diyVessel',vesselIcon[k]+'<span>'+R.vessels[k].replace('一','')+'</span>',k,'diy-vessel-btn',`aria-pressed="${v===k}" aria-label="${R.vessels[k]}"`)).join('')}</div>`:`<span class="diy-vessel-one">${vesselIcon[v]}${R.vessels[v]}</span>`}
 <span class="diy-stage-tools">${btn('diyUndo','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7 4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 0 12h-2"/></svg><span>撤销</span>','','diy-undo',hist.length?`aria-label="撤销上一步（步数一起退回）" title="撤销上一步（Ctrl+Z），那一步的步数也退回"`:'disabled aria-label="撤销上一步"')}
 ${btn('diySubmit',ready?'交给看山 <span aria-hidden="true">✓</span>':answerSubmitLabel(),'', 'primary diy-submit'+(ready?' is-ready':''),n?'':'disabled')}</span></div>
 ${v==='cup'?`<div class="diy-heat" role="group" aria-label="破壁机程序">${btn('diyHeat','加热程序','1','pill',`aria-pressed="${d.heat}"`)}${btn('diyHeat','冷打','0','pill',`aria-pressed="${!d.heat}"`)}</div>`:''}
 <div class="diy-vessel is-${v}">${art(d)}${n?'':'<p class="diy-empty">从'+(mode==='level'?'看山给的食材':'下面的托盘')+'里挑一样，放进'+R.vessels[v].replace('一','')+'里</p>'}</div>
 ${chips.length?`<ul class="diy-items" aria-label="舞台上的东西，点一下改做法或拿走">${chips.map(f=>`<li class="diy-tile${openId===f.id?' is-open':''}" data-id="${esc(f.id)}">${btn(f.sweet?'diySweetOut':'diyPick',(f.sweet?ingredientIcon(f.id):`<img src="${esc(f.img)}" alt="">`)+`<span>${esc(f.label)}${f.m?`<em class="${f.wild?'is-wild':''}">${esc(f.m)}</em>`:''}</span>`+(f.sweet?'<i class="diy-x" aria-hidden="true">×</i>':'<i class="diy-caret" aria-hidden="true"></i>'),f.id,'diy-food',`aria-label="${esc(f.label)}${f.m?'，'+esc(f.m):''}${f.sweet?'，点一下拿走':'，点一下改做法'}"${f.sweet?'':` aria-expanded="${openId===f.id}"`}`)}${openId===f.id?pop(f.id):''}</li>`).join('')}</ul>`:''}
 </section>`;
}
function pop(id){
 const i=d.items.find(x=>x.id===id);if(!i)return '';
 const own=ing[id].methods.map(m=>[m.id,m.name]),extra=cfg().wild?Object.entries(R.extraMethods):[];
 return `<span class="diy-pop" role="group" aria-label="${esc(nm(id))}怎么做"><b>${esc(nm(id))}怎么做</b><span>${own.map(([m,n])=>btn('diyMethod',esc(n),id+':'+m,'pill',`aria-pressed="${i.method===m}"`)).join('')}</span>
 ${extra.length?`<small>看山挑战专属的离谱做法</small><span>${extra.map(([m,n])=>btn('diyMethod',esc(n),id+':'+m,'pill is-wild',`aria-pressed="${i.method===m}"`)).join('')}</span>`:''}${btn('diyRemove','从舞台拿走',id,'text-btn')}</span>`;
}
function rack(){
 const c=cfg();
 const heading=isReference()&&testingOwn
  ? '<div class="friend-rack-heading"><h2>调料架</h2>'+btn('friendEditRack','换调料','','text-btn')+'</div>'
  : '<h2>调料架</h2>';
 if(!c.jars.length)return `<section class="diy-rack is-empty" aria-label="调料架">${heading}<p>${isReference()?'这张单子选了原味，调料架留空。':'这一关不许用调料，靠'+(lv?.vessels.length===1&&lv.vessels[0]==='cup'?'放进杯子里的东西':'做法和器皿')+'。'}</p></section>`;
 if(isReference()){
  const options=c.jars.map(id=>{
   const selected=d.jars[id]>0;
   return btn('friendToggleJar',ingredientIcon(id,true)+'<span>'+esc(jarsInfo[id].name)+'</span><b aria-hidden="true">'+(selected?'✓':'＋')+'</b>',id,'friend-jar-choice',`aria-pressed="${selected}" aria-label="${esc(jarsInfo[id].name)}"`);
  }).join('');
  return `<section class="diy-rack" aria-label="调料架">${heading}<p>点一下选用，再点取消。调料只比种类。</p><div class="diy-jars">${options}</div></section>`;
 }
 return `<section class="diy-rack" aria-label="调料架">${heading}<p>点一下加一勺。格子过了竖线就是超出常用量${c.cap<5?'，这关每罐最多 '+c.cap+' 倍':''}。</p><div class="diy-jars">${c.jars.map(k=>{
  const n=d.jars[k]||0,u=R.usual[k],over=n>u,max=u*c.cap;
  const pips=Array.from({length:max},(_,i)=>`<i class="${i<n?'on':''}${i>=u?' ov':''}${i===u?' mark':''}"></i>`).join('');
  return `<div class="diy-jar${over?' is-over':''}${n>=max?' is-max':''}">${btn('diyJar',`${ingredientIcon(k,true)}<span class="jar-name">${esc(jarsInfo[k].name)}</span><b class="jar-count">${n?n+' 勺'+(over?'<em>多 '+(n-u)+'</em>':''):'<small>常用 '+u+'</small>'}</b><span class="jar-pips" aria-hidden="true">${pips}</span>`,k,'diy-jar-add',`aria-label="${esc(jarsInfo[k].name)}加一勺，现在 ${n} 勺，常用 ${u} 勺${n>=max?'，已经到顶':''}"${n>=max?' disabled':''}`)}${btn('diyJarLess','−',k,'diy-jar-less',`aria-label="${esc(jarsInfo[k].name)}减一勺"${n?'':' disabled'}`)}</div>`;
 }).join('')}</div></section>`;
}
function tray(){
 const c=cfg();
 if(mode==='level'||mode==='friend'){
  const full=d.items.length>=c.maxItems,lim=lv?.limits?.maxItems;
  return `<section class="diy-tray${full?' is-full':''}" aria-label="这一关的食材"><div class="diy-tray-head"><h2 class="diy-tray-title">${mode==='friend'?'朋友给的食材':'看山给的食材'}</h2><small>${lim?'已放 '+d.items.length+' ／ 最多 '+lim+' 样':'已放 '+(d.items.length+d.sweets.length)+' 样'}${full&&lim?'，满了，先拿走一样':''}</small></div><div class="diy-tray-row is-wrap">${c.foods.map(id=>{const on=d.items.some(i=>i.id===id);return btn('diyAdd',`<img src="${esc(P.image(id))}" alt=""><b>${esc(nm(id))}</b>`,id,'diy-pick'+(on?' is-on':''),`aria-pressed="${on}"`)}).join('')}${c.sweets.map(id=>{const on=d.sweets.includes(id);return btn('diySweet',`${ingredientIcon(id)}<b>${esc(KV.addins[id].short)}</b>`,id,'diy-pick is-sweet'+(on?' is-on':''),`aria-pressed="${on}"`)}).join('')}</div></section>`;
 }
 const savory=Object.fromEntries(Object.entries(P.groups).filter(([k])=>k==='all'||KP.covered().some(id=>P.aisle(id)===k)));
 const groups={...savory,sweet:'甜口'},ids=group==='sweet'?R.sweets:KP.covered().filter(id=>group==='all'||P.aisle(id)===group);
 return `<section class="diy-tray" aria-label="食材托盘"><div class="diy-tray-tabs" role="group" aria-label="食材分类">${Object.entries(groups).map(([k,n])=>btn('diyGroup',esc(n),k,'filter-chip',`aria-pressed="${group===k}"`)).join('')}</div>
 <div class="diy-tray-row">${ids.map(id=>{const sweet=group==='sweet',on=sweet?d.sweets.includes(id):d.items.some(i=>i.id===id);
  return btn(sweet?'diySweet':'diyAdd',sweet?`${ingredientIcon(id)}<b>${esc(KV.addins[id].short)}</b>`:`<img src="${esc(P.image(id))}" alt=""><b>${esc(nm(id))}</b>`,id,'diy-pick'+(on?' is-on':''),`aria-pressed="${on}"`)}).join('')}</div></section>`;
}
// 好吃 × 雷霆 地图：横轴好吃，竖轴雷霆。目标区用金色虚线圈出来，小点每一步都会动，身后留下淡淡的脚印。
function mapSvg(r,z,pts,{small=false}={}){
 const X=t=>12+t*.96,Y=t=>108-t*.96,B=R.bounds,red=r?.quadrant==='red';
 const zone=z?`<rect class="map-zone" x="${X(z.tasty[0])}" y="${Y(z.thunder[1])}" width="${X(z.tasty[1])-X(z.tasty[0])}" height="${Y(z.thunder[0])-Y(z.thunder[1])}" rx="3"/>`+(small?'':`<text class="map-zone-label" x="${X(z.tasty[0])+3}" y="${Y(z.thunder[0])-3}">目标区</text>`):'';
 const path=pts.filter(Boolean).map(([t,h])=>[X(t),Y(h)]);
 const steps=path.slice(0,-1).map(([x,y],i)=>`<circle class="map-step" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.8" style="opacity:${(.25+.6*(i+1)/path.length).toFixed(2)}"/>`).join('');
 const dot=!r?'':red?`<g class="map-red"><circle cx="60" cy="60" r="11"/><path d="M55 55l10 10M65 55l-10 10"/></g>`:`<circle class="map-dot" cx="${X(r.tasty)}" cy="${Y(r.thunder)}" r="${small?5:5.5}"/>`;
 return `<svg viewBox="0 0 120 120" role="img" aria-label="${r&&!red?'好吃 '+r.tasty+'，雷霆 '+r.thunder:red?'红牌，不打分':'还没有分数'}${z?'；目标区：雷霆 '+z.thunder[0]+' 到 '+z.thunder[1]+'，好吃 '+z.tasty[0]+' 到 '+z.tasty[1]:''}">
  <rect x="12" y="12" width="96" height="96" rx="6" class="map-bg"/>
  <rect x="${X(B.tasty)}" y="12" width="${108-X(B.tasty)}" height="${Y(B.thunder)-12}" class="map-q is-weird"/><rect x="12" y="12" width="${X(B.tasty)-12}" height="${Y(B.thunder)-12}" class="map-q is-thunder"/>
  <rect x="${X(B.tasty)}" y="${Y(B.thunder)}" width="${108-X(B.tasty)}" height="${108-Y(B.thunder)}" class="map-q is-good"/>
  <path d="M${X(B.tasty)} 12V108M12 ${Y(B.thunder)}H108" class="map-axis"/>${zone}
  ${small?'':`<text class="map-q-label" x="15" y="20">雷到看山</text><text class="map-q-label" x="105" y="20" text-anchor="end">离谱但香</text><text class="map-q-label" x="15" y="104">平平无奇</text><text class="map-q-label" x="105" y="104" text-anchor="end">正经好菜</text>`}
  ${path.length>1?`<polyline class="map-trail" points="${path.map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join(' ')}"/>`:''}${steps}${dot}
  ${small?'':'<text x="108" y="118" text-anchor="end" class="map-label">好吃 →</text><text x="12" y="8" class="map-label">↑ 雷霆</text>'}
 </svg>`;
}
function status(){
 const r=(d.items.length||d.sweets.length)?safeScore(d):null,red=r?.quadrant==='red';
 let text='放点东西进来，小点就会出现。',cls='';
 if(red){text='红牌：'+r.red[0].why;cls=' is-red'}
 else if(r&&hasTicket()){const j=L.judge(lv,d,steps);if(j.ok){text=mode==='friend'?'已达到点单要求。':'在目标区里了，交给看山！';cls=' is-ok'}else text=j.miss&&j.miss!=='还是空的'?j.miss:gapText(lv,r)}
 else if(r)text=R.quadrants[r.quadrant]+'：'+r.tastyLevel+' · '+r.thunderLevel[1];
 return {r,red,text,cls};
}
function miniMap(){
 const {r,red,text,cls}=status();
 return `<section class="diy-map" aria-label="好吃和雷霆地图"><h2>好吃 × 雷霆</h2>
 ${mapSvg(r,mode==='level'?lv.zone:null,trail)}
 <p class="map-read">${r&&!red?`<span class="is-tasty">好吃 <b>${r.tasty}</b></span><span class="is-thunder">雷霆 <b>${r.thunder}</b></span>`:''}</p><p class="map-status${cls}" aria-live="polite">${esc(text)}</p></section>`;
}
// 手机上：调料架在下面，加勺子时看不到地图，所以底部常驻一条读数
function hud(){
 const {r,red,text,cls}=status(),n=d.items.length+d.sweets.length,ready=hasTicket()&&n&&L.judge(lv,d,steps).ok;
 return `<div class="diy-hud${cls}" role="group" aria-label="实时得分与交单"><span class="hud-nums">${r&&!red?`<span class="is-tasty">好吃 <b>${r.tasty}</b></span><span class="is-thunder">雷霆 <b>${r.thunder}</b></span>`:red?'<span class="is-red">红牌</span>':'<span>还空着</span>'}</span><span class="hud-text">${esc(text)}</span><button type="button" class="primary diy-submit${ready?' is-ready':''}" data-do="diySubmit" data-val=""${n?'':' disabled'}>${answerSubmitLabel()}</button></div>`;
}
function gapText(l,r){
 const z=l.zone;
 if(r.thunder<z.thunder[0])return '雷霆还差 '+(z.thunder[0]-r.thunder)+'。';
 if(r.thunder>z.thunder[1])return '雷过头了，雷霆要在 '+z.thunder[1]+' 以下。';
 if(r.tasty<z.tasty[0])return '好吃还差 '+(z.tasty[0]-r.tasty)+'。找两样合得来的，或者少放点。';
 if(r.tasty>z.tasty[1])return '太好吃了，这单要的不是这个。';
 return '';
}
// 朋友分享过来的一盘：在这边重新打分
function sharedCard(){
 if(!shared)return '';
 if(shared.loading)return `<section class="diy-shared is-loading" aria-live="polite"><p>正在打开朋友发来的那盘……</p></section>`;
 if(shared.bad)return `<section class="diy-shared is-bad" aria-live="polite"><p>这条分享链接没有读完整，可能被截断了。可以让朋友再发一次。</p>${btn('diyShareClose','知道了','','text-btn')}</section>`;
 if(shared.order)return '<section class="diy-daily"><h2 id="shared-title" tabindex="-1">'+esc(shared.order.title)+'</h2><p>'+esc(shared.order.version>=3?shared.order.description:Friend.rules(shared.order))+'</p>'+btn('friendAccept','接受好友挑战','','primary')+'</section>';
 const edition=shared.dailyVersion||1,dated=shared.day&&dailyLevel(shared.day,edition);
 const daily=!!dated&&dated.id===shared.level;
 const x=S.clean(shared.dish),r=safeScore(x),l=daily?dated:L.get(shared.level),j=l&&r?L.judge(l,x,shared.steps||0):null;
 const who=esc(shared.from||'朋友'),open=l?(daily||L.unlocked(prog.stars,l.id)):L.chapterDone(prog.stars,1);
 const where=l?`在 ${daily?esc(shared.day)+' 的每日一单':l.id}「${esc(l.title)}」`:'在自由乱炖里';
 const nums=r&&r.quadrant!=='red'?`<p class="shared-nums"><span class="is-tasty">好吃 <b>${r.tasty}</b></span><span class="is-thunder">雷霆 <b>${r.thunder}</b></span>${j?`<span class="shared-verdict${j.ok?' is-ok':''}">${j.ok?'完成了单子':'没完成单子'}</span>`:''}</p>`:'<p class="shared-nums"><span class="is-red">红牌：这盘不打分</span></p>';
 const go=l?(open?btn(daily?'diyDaily':'diyShareTry','我也来做这关',daily?shared.day:l.id,'primary',daily?'data-edition="'+edition+'"':''):btn('diyLevel','这关还没解锁，先从 '+(nextLevel()?.id||'1-1')+' 开始',nextLevel()?.id||'1-1','primary')):(open?btn('diyFree','我也去乱炖','','primary'):btn('diyLevel','先从 1-1 开始','1-1','primary'));
 return `<section class="diy-shared" aria-labelledby="shared-title"><div class="shared-art diy-vessel is-${x.vessel}">${art(x)}</div><div class="shared-body"><p class="shared-from">${who}${where}做了这一盘，分数是你这边刚算的：</p><h2 id="shared-title" tabindex="-1">${esc(r?.name||'一盘菜')}</h2>${nums}<div class="diy-actions">${btn('diyShareClose','收起','','text-btn')}${go}</div></div></section>`;
}
function answerBoard(){
 const own=testingOwn;
 const note=own?'从篮里选食材、改做法、加调料。满意后，把这份成品定为答案。':'照着朋友的描述动手。每次交单都会告诉你和原作有多接近。';
 const title=own?'我的答案':'朋友的单子';
 const code=own&&friend.answer?'#diy='+Sh().encodeOrder(friend):'';
 const output=code?`<section class="friend-output friend-answer-code" aria-label="已定下答案"><label>好友挑战码<textarea readonly rows="2" aria-label="好友挑战码">${esc(code)}</textarea></label><small>朋友在「看山挑战 → 打开朋友的挑战码」中粘贴即可。</small>${btn('friendCopy','复制挑战码','','primary')}${btn('friendTry','以朋友身份试玩','','secondary')}<p role="status"></p></section>`:'';
 const best=!own&&friendBest.percent!=null?'<p class="order-best">最接近的一次 · '+friendBest.percent+'%</p>':'';
 const slip=`<section class="diy-order"><div class="tk-paper"><div class="order-head"><img src="assets/chef-face.webp" alt="" width="40" height="40"><div><b>${title}</b><small>${esc(friend.title)}</small></div></div><p class="order-say">“${esc(friend.description)}”</p><p class="order-note">${note}</p>${best}${output}</div></section>`;
 return '<header class="diy-level-head">'+btn('friendExit',own?'‹ 回去改题':previewOwn?'‹ 返回我的答案':'‹ 看山挑战','','text-btn diy-back')+'<h1 tabindex="-1">'+esc(friend.title)+'</h1></header><div class="diy-board is-level">'+slip+stage()+tray()+'<div class="diy-side">'+miniMap()+rack()+'</div></div>'+hud();
}
function answerSubmitLabel(){
 if(!isReference())return '交给看山';
 return testingOwn?'定为答案并生成挑战码':'交给看山比一比';
}
function publishAnswer(){
 const order={...friend,answer:structuredClone(d)};
 const error=Rules.referenceError(order);
 if(error){
  const box=ensureDialog();box.className='is-miss';
  box.innerHTML='<div class="diy-card"><h2 id="diy-score-title">这份答案还要调整</h2><p>'+esc(error)+'</p><button type="button" class="primary" data-diy="again">回到案板</button></div>';
  box.showModal();return;
 }
 friend=order;save();paint('.friend-answer-code textarea');
 document.querySelector('.friend-answer-code')?.scrollIntoView({block:'nearest'});
}
function showComparison(r){
 const match=Rules.compareAnswer(friend.answer,d,friend.scope);
 const change=lastMatch==null?null:match.percent-lastMatch;
 const trend=change==null?'':change===0?'和上次一样':change>0?'比上次近了 '+change+' 个百分点':'比上次低了 '+Math.abs(change)+' 个百分点';
 lastMatch=match.percent;friendBest.percent=Math.max(friendBest.percent||0,match.percent);
 if(!previewOwn)storeFriendBest();
 save();
 const box=ensureDialog();box.className=match.stars?'is-pass':'is-miss';
 box.innerHTML=`<div class="diy-card"><header class="diy-card-head has-portrait">${reactionPortrait(r)}<p class="diy-q">朋友点单 · ${esc(friend.title)}</p><h2 id="diy-score-title">和朋友的答案有 ${match.percent}% 相似</h2><p class="diy-line">${esc(match.hint)}</p></header><ol class="diy-stars" aria-label="本次 ${match.stars} 颗星">${['接近 · 65%','很像 · 85%','完全一致'].map((t,i)=>'<li class="'+(i<match.stars?'is-run':'')+'"><b aria-hidden="true">★</b><span>'+t+'</span></li>').join('')}</ol><p>${trend?esc(trend)+' · ':''}最好成绩 ${friendBest.percent}%</p>${!previewOwn&&match.stars?window.KitchenNext.to('challenge'):''}<div class="diy-actions"><button type="button" class="secondary" data-diy="friend-leave">${previewOwn?'返回我的答案':'返回挑战'}</button><button type="button" class="primary" data-diy="again">回案板再试</button></div></div>`;
 box.showModal();window.KitchenSound?.play('challenge-result');
}

function friendBoard(){
 if(isReference())return answerBoard();
 if(lv)return '<header class="diy-level-head">'+btn('friendExit',testingOwn?'‹ 回去改题':'‹ 看山挑战','','text-btn diy-back')+'<h1 tabindex="-1">'+esc(friend.title)+'</h1>'+btn('friendRestart','重新挑战','','text-btn')+'</header><div class="diy-board is-level">'+orderCard()+stage()+tray()+'<div class="diy-side">'+miniMap()+rack()+'</div></div>'+hud();
 const checks=Friend.checks(friend,d,steps);
 return '<header class="diy-level-head">'+btn('friendExit','‹ 看山挑战','','text-btn')+'<h1 tabindex="-1">'+esc(friend.title)+'</h1>'+btn('friendRestart','从头再做','','secondary')+'</header><section class="diy-daily"><h2>朋友的点单</h2><p>'+esc(Friend.rules(friend))+'</p><p aria-live="polite">'+checks.map(([ok,t])=>(ok?'✓ ':'○ ')+esc(t)).join('　')+'</p></section>'+stage()+tray();
}
function exitFriend(){
 if(isReference()&&previewOwn){
  const author=read(authorDishKey,null);
  if(author&&!friendError(author.order,true)){beginFriend(author.order,true,author);return}
 }
 const edit=mode==='friend'&&testingOwn;
 if(edit&&isReference()){
  friendDraft={title:friend.title,description:friend.description,foods:[...friend.foods],jars:draftJars(friend)};
  write(draftKey,friendDraft);
 }
 write(friendKey,null);mode=edit?'author':'map';lv=null;friend=null;testingOwn=false;previewOwn=false;referenceConfig=null;clearShareHash();shared=null;hist=[];openId='';feel(null);paint('h1');
}
function beginFriend(order,own=false,previous=null,preview=false){
 friend=order;clearShareHash();shared=null;rival=null;mode='friend';lv=order.version===3?Rules.level(order):null;dailyDay='';testingOwn=own;previewOwn=preview;lastMatch=null;referenceConfig=isReference()?Rules.referenceConfig(order):null;friendBest=(own||preview)&&isReference()?{}:bestFor(order);
 d=S.clean(previous?.d||{vessel:referenceConfig?.vessels[0]||lv?.vessels[0]||friend.vessel});steps=previous?.steps||0;hist=[];trail=[];openId='';result=null;judged=null;lastTier=0;lastQuad='';save();paint('h1');feel(null);
 if(lv)pet()?.say({key:'friend-order:'+Date.now(),mood:'happy',pose:'release',target:['sel:#studio .diy-order'],title:'朋友点单',text:friend.description,actions:[]},true);
}
function inner(){return mode==='author'?Friend.editor(friendDraft):mode==='friend'?friendBoard():mode==='level'?levelPage():mode==='free'?freePage():mapPage()}
function page(){return `<div id="diy-root" data-mode="${mode}" data-ticket="${hasTicket()||isReference()}">${inner()}</div>`}
function paint(focusSel){
 const root=document.querySelector('#diy-root');if(!root)return;
 const ae=document.activeElement,k=ae?.dataset?.do,v=ae?.dataset?.val,open=root.querySelector('.diy-dex')?.open,sx=root.querySelector('.diy-tray-row')?.scrollLeft;
 root.dataset.mode=mode;root.dataset.ticket=String(hasTicket()||isReference());root.innerHTML=inner();
 document.body.classList.toggle('diy-has-hud',hasTicket()||isReference()||mode==='free');
 if(open)root.querySelector('.diy-dex')&&(root.querySelector('.diy-dex').open=true);
 const row=root.querySelector('.diy-tray-row');if(row&&sx)row.scrollLeft=sx;
 const target=focusSel?root.querySelector(focusSel):k?root.querySelector(`.diy-board [data-do="${CSS.escape(k)}"][data-val="${CSS.escape(v||'')}"],[data-do="${CSS.escape(k)}"][data-val="${CSS.escape(v||'')}"]`):null;
 target?.focus({preventScroll:true});
}

// ---------- 看山在旁边看着：雷霆分档变表情，跨一档说一句 ----------
const pet=()=>window.KitchenPet;
const tierLines={
 up:['','嗯？味道开始不对了。','看山开始冒汗了……','眼泪下来了！','头顶开始打雷了。','（看山晕倒了）'],
 down:['缓过来了，这口能吃。','好一点了，只是有点皱眉。','汗还在流，但没那么慌了。','眼泪止住了一点。','雷声小了。','']
};
const reactions={taste:'认真品味',frown:'皱眉',sweat:'冒汗',tears:'流泪',storm:'头顶打雷',faint:'晕倒',drool:'闻香流口水',stop:'暂停试吃'};
function reaction(r){
 if(r.quadrant==='red')return 'stop';
 if(r.tasty>=75&&r.tier<=2)return 'drool';
 return ['taste','frown','sweat','tears','storm','faint'][r.tier]||'taste';
}
function reactionPortrait(r){
 const key=reaction(r);
 return window.KitchenCostumeFrame.frame(key,"diy-result-pet",{reaction:true,label:"看山"+reactions[key]});
}
function feel(r){
 if(!r||!d.items.length&&!d.sweets.length){pet()?.feel?.({});return}
 const paint=reaction(r);
 pet()?.feel?.({tier:r.tier||0,drool:paint==='drool',red:paint==='stop',paint});
}
function hitsOf(x){const r=safeScore(x);if(!r)return {red:[],ids:new Set()};return r.quadrant==='red'?{red:r.red,ids:new Set(),r}:{red:[],ids:new Set(r.hits.filter(h=>h.kind==='thunder').map(h=>h.id)),r}}
function react(before,what,id){
 const a=hitsOf(before),b=hitsOf(d),r=b.r;
 if(r?.thunder>=60&&!(a.r?.thunder>=60))pet()?.say?.({key:'challenge_thunder',text:window.KitchenLocalEngine.memory('challenge_thunder'),target:'self',actions:[]},true);
 if(what==='add'||what==='sweet')window.KitchenMaterialSounds?.add(id);
 if(what==='jar') {
  if((d.jars[id]||0)>(before.jars[id]||0))window.KitchenMaterialSounds?.add(id,jarsInfo[id].form||window.KitchenMaterialSounds.spiceForm(id));
  else window.KitchenSound?.play('unpick');
 }
 if(what==='remove')window.KitchenSound?.play('unpick');
 if(r?.thunder>(a.r?.thunder||0))window.KitchenSound?.play('thunder',{level:r.thunder/100});
 if(r&&(d.items.length||d.sweets.length)){trail.push(r.quadrant==='red'?null:[r.tasty,r.thunder]);trail=trail.slice(-8)}else trail=[];
 feel(r);
 const target=id?['sel:#studio .diy-tile[data-id="'+id+'"]','sel:#studio .diy-vessel']:['sel:#studio .diy-vessel'];
 const mood=m=>({cry:'worry',shock:'alert',sweat:'worry',happy:'happy'})[m]||'think';
 const t=r&&r.quadrant!=='red'?r.tier:0,was=lastTier;lastTier=t;
 if(b.red.length&&!a.red.length){pet()?.say({key:'diy-red:'+b.red[0].id,mood:'alert',pose:'lift',target,title:'等等！',text:b.red[0].why,actions:[]},true);return}
 const fresh=[...b.ids].filter(x=>!a.ids.has(x)).map(x=>R.thunder.find(q=>q.id===x)).filter(Boolean);
 if(t!==was){
  const up=t>was,line=up?tierLines.up[t]:tierLines.down[t];
  const why=up&&fresh[0]?fresh[0].line:'';
  if(line)pet()?.say({key:'diy-tier:'+t+':'+Date.now(),mood:'',pose:'front',target,title:up?R.tiers.find(x=>x[1]===t)[2]+(t>=1?' · 雷霆 '+r.thunder:''):'',text:why?why+' '+line:line,actions:[]},true);
  return;
 }
 if(fresh.length){const q=fresh[0];pet()?.say({key:'diy-rule:'+q.id,mood:t?'':mood(q.mood),pose:t?'front':q.mood==='shock'?'lift':'lower',target,text:q.line,actions:[]},true);return}
 if(r&&r.tasty>=75&&r.tier<=2&&lastQuad!=='drool'){lastQuad='drool';pet()?.say({key:'diy-drool:'+Date.now(),mood:'',pose:'front',target,text:'（看山在流口水）这盘闻着就香。',actions:[]},true);return}
 if(r&&r.tasty<75)lastQuad='';
 if(what==='add'&&id){
  const pair=d.items.filter(i=>i.id!==id).map(i=>KP.pairOf(i.id,id)).find(Boolean);
  const k=KP.attr(id).kind,pool=d.items.length>=6?R.addLines.many:R.addLines[['meat','poultry'].includes(k)?'meat':k==='sea'?'sea':'veg'];
  const line=pair?pair[2]+'，这组是老朋友了。':pool[Math.floor(Math.random()*pool.length)];
  pet()?.say({key:'diy-add:'+id,mood:t?'':'happy',pose:t?'front':'release',target,text:line,actions:[]},true);
 }
 if(what==='sweet'&&id)pet()?.say({key:'diy-sweet:'+id,mood:'happy',pose:'release',target,text:R.addLines.sweet[Math.floor(Math.random()*R.addLines.sweet.length)],actions:[]},true);
}

// ---------- 打分 ----------
async function submit(){
 const root=document.getElementById('diy-root');
 if(!root||root.inert||!d.items.length&&!d.sweets.length)return;
 if(isReference()&&testingOwn){publishAnswer();return}
 if(mode==='friend'&&!isReference()&&!lv){
  const r=S.score(d),missing=Friend.checks(friend,d,steps).filter(([ok])=>!ok).map(([,t])=>t);
  if(r.quadrant==='red')missing.push(...r.red.map(x=>x.why));
  const box=ensureDialog();box.className=missing.length?'is-miss':'is-pass';
  box.innerHTML='<div class="diy-card"><h2 id="diy-score-title">'+(missing.length?'这张单子还差一点':'好友挑战完成')+'</h2><p>'+esc(friend.title)+'</p><p>'+esc(missing.join(' · ')||('用 '+steps+' 步完成了朋友的点单。'))+'</p><button class="primary" data-diy="again">'+(missing.length?'回去调整':'查看我的成品')+'</button></div>';box.showModal();window.KitchenSound?.play('challenge-result');return;
 }
 root.inert=true;
 result=S.score(d);judged=hasTicket()?L.judge(lv,d,steps):null;openId='';paint();
 document.body.classList.add('diy-judging');
 try{await pet()?.perform?.({target:'sel:#studio .diy-vessel',result,line:judged?L.line(lv,judged):''})}catch{}
 root.inert=false;
 document.body.classList.remove('diy-judging');
 if(!root.isConnected||!(window.previewRoute?.()??location.hash).startsWith('#diy')){pet()?.recover?.();return}
 if(result.quadrant!=='red'&&result.thunder>=90&&!reduced.matches){
  const f=document.createElement('div');f.className='diy-flash';f.innerHTML='<svg viewBox="0 0 60 120"><path d="M34 0 6 66h20l-8 54 36-74H34z" fill="#ffe36b" stroke="#fff6c8" stroke-width="3"/></svg>';
  document.body.append(f);document.querySelector('#studio')?.classList.add('diy-shake');
  setTimeout(()=>{f.remove();document.querySelector('#studio')?.classList.remove('diy-shake')},520);
 }
 if(isReference()&&result.quadrant!=='red'){showComparison(result);return}
 const fresh=mode==='friend'?[]:unlock(result);
 const earned=judged?record(judged):null;
 showResult(result,fresh,earned);
 window.KitchenSound?.play('challenge-result');
 aiComment(result,judged);
}
function storeFriendBest(){
  const id=Sh().encodeOrder(friend),all=read(friendHistoryKey,{});delete all[id];all[id]=friendBest;
  write(friendHistoryKey,Object.fromEntries(Object.entries(all).slice(-60)));
}
function record(j){
 if(mode==='friend'){
  const fresh=Object.keys(j.stars).filter(k=>j.stars[k]&&!friendBest[k]);
  for(const k of fresh)friendBest[k]=true;
  if(j.ok&&(friendBest.best==null||steps<friendBest.best))friendBest.best=steps;
  storeFriendBest();
  return {fresh,run:j.stars,freeUnlocked:false};
 }
 if(dailyDay){
  const all=prog.daily||{},key=dailyRecordKey(dailyDay,dailyVersion),before=all[key]||{},now={...before};for(const k of ['one','two','three'])if(j.stars[k])now[k]=true;
  if(j.ok&&(now.best==null||steps<now.best))now.best=steps;
  all[key]=now;prog.daily=Object.fromEntries(Object.entries(all).sort(([a],[b])=>b.localeCompare(a)).slice(0,90));saveProg();
  return {fresh:['one','two','three'].filter(k=>now[k]&&!before[k]),run:j.stars,freeUnlocked:false};
 }
 const before=structuredClone(prog.stars[lv.id]||{}),now={...before};
 for(const k of ['one','two','three'])if(j.stars[k])now[k]=true;
 if(j.ok&&(now.best==null||steps<now.best))now.best=steps;
 const was1=L.chapterDone(prog.stars,1);
 prog.stars[lv.id]=now;if(now.one)prog.hints[lv.id]=true;saveProg();
 return {fresh:['one','two','three'].filter(k=>now[k]&&!before[k]),run:j.stars,freeUnlocked:!was1&&L.chapterDone(prog.stars,1)};
}
function unlock(r){
 if(r.quadrant==='red')return [];
 const got=dex(),fresh=[];
 for(const h of r.hits)if(h.pts>0&&!got[h.id]&&dexRules().some(x=>x.id===h.id)){got[h.id]={at:Date.now(),dish:r.name};fresh.push(h.name)}
 write(dexKey,got);
 return fresh;
}
function ensureDialog(){
 if(dlg)return dlg;
 dlg=document.createElement('dialog');dlg.id='diy-score';dlg.setAttribute('aria-labelledby','diy-score-title');document.body.append(dlg);
 dlg.addEventListener('click',e=>{if(e.target.closest('.next-stop button')){dlg.close();return}const b=e.target.closest('[data-diy]');if(e.target===dlg){dlg.close();return}if(!b)return;
  const k=b.dataset.diy;
  if(k==='again'||k==='close')dlg.close();
  if(k==='set-answer'&&mode==='friend'&&testingOwn&&friend.version===3){
   const order={version:4,title:friend.title,description:friend.description,foods:friend.foods,jars:[...friend.jars]};
   const previous={d:structuredClone(d),steps};if(previous.d.vessel!=='cup')previous.d.heat=false;
   dlg.close();friendDraft={title:order.title,description:order.description,foods:[...order.foods],jars:[...order.jars]};write(draftKey,friendDraft);
   beginFriend(order,true,previous);publishAnswer();return;
  }
  if(k==='friend-leave'){dlg.close();exitFriend()}
  if(k==='rescue')showRescue();
  if(k==='cook-real'){
   const rs=S.rescue(d);if(!rs.ok)return;const hasChanges=rs.changes.some(c=>!c.includes('本来就能做'));
   if(hasChanges){showRescue();return;}
   dlg.close();window.KitchenRoom.adoptDish({...realDish(rs.dish),challenge:true},'挑战里的搭配放上案板了，开火前看一眼做法。');
  }
  if(k==='back')showResult(result,[],null);
  if(k==='share')shareDish(b);
  if(k==='next'){dlg.close();const i=L.levels.findIndex(x=>x.id===lv.id),nx=L.levels[i+1];if(nx&&L.unlocked(prog.stars,nx.id))startLevel(nx.id);else goMap()}
  if(k==='map'){dlg.close();goMap()}
  if(k==='free'){dlg.close();startFree()}
  if(k==='adopt'){const rs=S.rescue(d);if(!rs.ok)return;dlg.close();window.KitchenRoom?.adoptDish({...realDish(rs.dish),challenge:true},'看山救回来了，接着在案板上做');}
 });
 dlg.addEventListener('close',()=>{
  aiTicket++;pet()?.recover?.();
  if((window.previewRoute?.()??location.hash).startsWith('#diy')&&document.querySelector('#diy-root')){
   if(mode==='author')return;
   feel(mode==='map'?null:safeScore(d));
   const useHud=document.querySelector('.diy-hud')?.getClientRects().length;
   paint(mode==='map'?'.diy-ticket:not(:disabled)':useHud?'.diy-hud .diy-submit':'.diy-stage .diy-submit');
  }
 });
 window.addEventListener('hashchange',()=>{if(dlg.open)dlg.close()});
 return dlg;
}
function meter(kind,val,label,extra){
 return `<div class="diy-meter is-${kind}"><span>${kind==='tasty'?'好吃':'雷霆'}</span><b data-roll="${val}">${reduced.matches?val:0}</b><i style="--v:${reduced.matches?val:0}" data-bar="${val}"></i><small>${esc(label)}${extra||''}</small></div>`;
}
function starsRow(e){
 if(!e)return '';
 const labels={one:mode==='friend'?'达到点单要求':'进目标区',two:lv.par+' 步内',three:'藏着的组合'};
 return `<ol class="diy-stars" aria-label="这一关的星星">${['one','two','three'].map((k,i)=>`<li class="${e.run[k]?'is-run':''}${e.fresh.includes(k)?' is-new':''}${ticketProgress()[k]?' is-have':''}" style="--i:${i}"><b aria-hidden="true">★</b><span>${labels[k]}${e.fresh.includes(k)?'<em>新</em>':''}</span></li>`).join('')}</ol>`;
}
const shareBtn='<button type="button" class="text-btn diy-share" data-diy="share"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6h14v-6"/></svg>发给朋友</button>';
function showResult(r,fresh,earned){
 const box=ensureDialog();
 if(r.quadrant==='red'){
  box.className='is-red';
  box.innerHTML=`<div class="diy-card"><header class="diy-card-head has-portrait">${reactionPortrait(r)}<p class="diy-q">安全红牌</p><h2 id="diy-score-title">${esc(r.name)}</h2></header><p class="diy-line">${esc(r.line)}</p><ul class="diy-red">${r.red.map(x=>`<li>${esc(x.why)}</li>`).join('')}</ul><p class="diy-note">看山挑战可以雷，但不能真会出事。这道不打分。</p>
  <div class="diy-actions"><button type="button" class="secondary" data-diy="rescue">让看山救一救</button><button type="button" class="primary" data-diy="again">再改改</button></div></div>`;
 }else{
  const [,tl,bolts]=r.thunderLevel,top=r.hits.slice(0,3),more=r.hits.length-3,j=judged;
  const line=j?L.line(lv,j):r.line;
  const hintNew=j&&earned?.fresh.includes('one')&&!earned.run.three;
  box.className='is-'+r.quadrant+(j?(j.ok?' is-pass':' is-miss'):'');
  const nx=j&&!dailyDay&&L.levels[L.levels.findIndex(x=>x.id===lv.id)+1];
  const actions=mode==='friend'?'<button type="button" class="secondary" data-diy="friend-leave">'+(testingOwn?'回去改题':'返回挑战')+'</button><button type="button" class="primary" data-diy="again">'+(j.ok?'回到案板':'继续调整')+'</button>':j?(j.ok?`${shareBtn}<button type="button" class="secondary" data-diy="cook-real">这盘拿去真做</button><button type="button" class="secondary" data-diy="again">再挑战</button>${earned?.freeUnlocked?'<button type="button" class="secondary" data-diy="free">去自由乱炖</button>':''}<button type="button" class="primary" data-diy="${nx?'next':'map'}">${nx?'下一张单子':'回到全部单子'}</button>`:
   `<button type="button" class="text-btn" data-diy="rescue">让看山救一救</button><button type="button" class="primary" data-diy="again">再改改</button>`):
   `${shareBtn}<button type="button" class="secondary" data-diy="again">再改改</button><button type="button" class="primary" data-diy="rescue">${r.quadrant==='good'?'带去案板真做':'让看山救一救'}</button>`;
  box.innerHTML=`<div class="diy-card"><header class="diy-card-head has-portrait">${reactionPortrait(r)}<p class="diy-q">${j?(j.ok?'单子完成':'还差一点'):esc(r.title)}<span>${esc(R.quadrants[r.quadrant])}</span></p><h2 id="diy-score-title">${esc(r.name)}</h2><p class="diy-line"><span class="diy-line-text">“${esc(line)}”</span></p></header>
  ${starsRow(earned)}
  ${mode==='level'&&!dailyDay&&j?.stars.three?`<figure class="diy-reward"><img src="${paintingUrl(lv)}" alt="${esc(paintingTitle(lv))}"><figcaption><small>本关收藏原画</small><b>${esc(paintingTitle(lv))}</b></figcaption></figure>`:''}
  <div class="diy-score-row"><div class="diy-meters">${meter('tasty',r.tasty,r.tastyLevel)}${meter('thunder',r.thunder,tl,' '+'⚡'.repeat(bolts))}</div><figure class="diy-landing">${mapSvg(r,j&&mode==='level'?lv.zone:null,[],{small:true})}<figcaption>${j&&mode==='level'?'金框是目标区':'落在'+esc(R.quadrants[r.quadrant])}</figcaption></figure></div>
  ${top.length?`<ul class="diy-reasons">${top.map(h=>`<li class="${h.kind}"><span>${esc(h.label)}</span><b>${h.kind==='thunder'?'⚡+'+h.pts:(h.pts>0?'好吃 +':'好吃 ')+h.pts}</b><small>${esc(h.line)}</small></li>`).join('')}${more>0?`<li class="more"><details><summary>还有 ${more} 条</summary>${r.hits.slice(3).map(h=>`<p>${esc(h.label)}，${h.kind==='thunder'?'⚡+'+h.pts:'好吃 '+(h.pts>0?'+':'')+h.pts}</p>`).join('')}</details></li>`:''}</ul>`:'<p class="diy-note">没有踩中任何规则，看山也说不出什么。</p>'}
  ${hintNew?`<p class="diy-tag is-hint">★★★ 的提示：${esc(lv.secret.hint)}</p>`:''}
  ${earned?.fresh.includes('three')?`<p class="diy-unlock">找到了藏着的组合：${esc(lv.secret.name)}</p>`:''}
  ${earned?.freeUnlocked?'<p class="diy-unlock">第一章通关！“自由乱炖”解锁了。</p>':''}
  ${r.controversy?`<p class="diy-tag">争议菜：${esc(r.controversy)}</p>`:''}${r.yellow.map(y=>`<p class="diy-tag is-yellow">黄牌：${esc(y.why)}</p>`).join('')}
  ${fresh.length?`<p class="diy-unlock">图鉴 +${fresh.length}：${esc(fresh.join('、'))}</p>`:''}
  ${(!j||j.ok)&&!(mode==='friend'&&(testingOwn||previewOwn))?window.KitchenNext.to('challenge'):''}
  <p class="diy-share-status" role="status" aria-live="polite"></p>
  <div class="diy-actions">${mode==='friend'&&testingOwn&&friend.version===3?'<button type="button" class="primary" data-diy="set-answer">用这份成品出题</button>':''}${actions}</div></div>`;
 }
 if(!box.open)box.showModal();
 roll(box);
}
function roll(box){
 if(reduced.matches)return;
 const t0=performance.now();
 const step=t=>{const k=Math.min(1,(t-t0)/700),e=1-Math.pow(1-k,3);
  box.querySelectorAll('[data-roll]').forEach(b=>b.textContent=Math.round(b.dataset.roll*e));
  box.querySelectorAll('[data-bar]').forEach(b=>b.style.setProperty('--v',b.dataset.bar*e));
  if(k<1)requestAnimationFrame(step)};
 requestAnimationFrame(step);
}
function realDish(dish){
 const spoons=Object.fromEntries(Object.entries(d.jars).filter(([k,n])=>jarsInfo[k]&&n>0).map(([k,n])=>[k,Math.min(n,R.usual[k]||n)]));
 if(Object.keys(spoons).length&&(dish.vessel||'plate')==='plate'){
  const sauce=window.KitchenSauce.cleanSauce({spoons,type:'拌汁'});if(sauce)dish.sauce=sauce;
 }else if(dish.vessel==='pot'&&spoons.shiitakeSauce){
  dish.seasonings={...dish.seasonings,香菇酱:spoons.shiitakeSauce*window.KitchenSauce.jars.shiitakeSauce.per};
 }
 return dish;
}
function showRescue(){
 const rs=S.rescue(d),box=ensureDialog();box.className='is-rescue';
 box.innerHTML=`<div class="diy-card"><header class="diy-card-head"><p class="diy-q">让看山救一救</p><h2 id="diy-score-title">看山改成了一版能真做的</h2></header>
 <ol class="diy-changes">${rs.changes.map(c=>`<li>${esc(c)}</li>`).join('')}</ol>
 <p class="diy-note">${rs.ok?'改好后是：'+esc(rs.dish.items.map(i=>nm(i.id)+'·'+(ing[i.id].methods.find(m=>m.id===i.method)?.name||'')).join(' ／ '))+'。点“就这么做”带回案板，可以接着改。':'这盘里没有能带回案板的食材。'}</p>
 <div class="diy-actions"><button type="button" class="secondary" data-diy="back">再想想</button>${rs.ok?'<button type="button" class="primary" data-diy="adopt">就这么做</button>':''}</div></div>`;
}

// ---------- 发给朋友 ----------
const Sh=()=>window.KitchenDiyShare;
async function shareDish(b){
 const box=ensureDialog(),st=box.querySelector('.diy-share-status');if(!Sh())return;
 const say=t=>{if(st)st.textContent=t};
 b.disabled=true;say('正在准备分享……');
 let code=Sh().encode({level:mode==='level'?lv.id:null,dish:d,steps:mode==='level'?steps:0,day:dailyDay,dailyVersion});
 const s=await Sh().shorten(code);if(s)code=s;
 const url=Sh().link(code),title='看山挑战',text=mode==='level'?`我在「${lv.title}」做了一盘“${result?.name||''}”，你能做得更离谱吗？`:`我给看山做了一盘“${result?.name||''}”，你也来试试？`;
 const isCode=url.startsWith('#diy='),kind=isCode?'挑战码':'分享链接';
 try{
  if(isCode){await navigator.clipboard.writeText(url);say('挑战码已复制。朋友可在看山挑战里点“打开朋友的挑战码”粘贴。')}
  else if(navigator.share&&matchMedia('(pointer: coarse)').matches){await navigator.share({title,text,url});say('发出去了。')}
  else{await navigator.clipboard.writeText(text+' '+url);say('链接已经复制，粘贴给朋友就行。朋友打开后会在自己那边重新打分。')}
 }catch(e){
  if(e?.name==='AbortError')say('');
  else if(st){st.innerHTML='请长按或选中下方'+kind+'复制。'+(isCode?'朋友可在看山挑战里打开。':'')+'<input class="diy-share-url" readonly value="'+esc(url)+'" aria-label="'+kind+'">';st.querySelector('input')?.select()}
 }
 b.disabled=false;
}
async function openShare(code,decoded){challengeTab='friend';
 if(!Sh())return;
 mode='map';lv=null;openId='';
 rival=null;
 let x;
 if(Sh().isShort(code)){
  const waiting={loading:true};shared=waiting;
  const full=await Sh().expand(code);
  if(shared!==waiting||mode!=='map')return;
  x=full&&Sh().decode(full);
 }else x=decoded||Sh().decode(code);
 shared=x||{bad:true};
 if(x?.dish){const r=safeScore(S.clean(x.dish));if(r&&r.quadrant!=='red'&&x.level)rival={level:x.level,day:x.day||'',edition:x.dailyVersion||1,tasty:r.tasty,thunder:r.thunder,steps:x.steps}}
 if(Sh().isShort(code)&&document.querySelector('#diy-root'))paint();
}
function clearShareHash(){if((window.previewRoute?.()??location.hash).startsWith('#diy='))(window.previewHistory||history).replaceState(null,'',location.pathname+location.search+'#diy')}

// ---------- 看山现想一句评语（可选：部署了 Worker 才有，没有就用本地评语） ----------
let aiTicket=0;
async function aiComment(r,j){
 const cfgAI=window.KITCHEN_AI||{},base=Sh()?.apiBase?.();
 if(cfgAI.disabled||cfgAI.diyComment===false||base==null||r.quadrant==='red'||!window.KitchenAI?.enabled?.())return;
 const ticketNo=++aiTicket,box=ensureDialog();
 const body={level:j?{id:lv.id,title:lv.title,order:lv.order,ok:j.ok}:null,vessel:R.vessels[d.vessel],
  items:d.items.map(i=>nm(i.id)+'（'+(R.extraMethods[i.method]||ing[i.id].methods.find(m=>m.id===i.method)?.name||'')+'）'),
  jars:Object.entries(d.jars).filter(([,n])=>n>0).map(([k,n])=>jarsInfo[k].name+' '+n+' 勺（常用 '+R.usual[k]+'）'),
  sweets:d.sweets.map(s=>KV.addins[s]?.short||s),tasty:r.tasty,thunder:r.thunder,quadrant:R.quadrants[r.quadrant],
  reasons:r.hits.slice(0,4).map(h=>h.label),fallback:j?L.line(lv,j):r.line};
 const line=await Sh().comment(body);
 if(!line||ticketNo!==aiTicket||!box.open)return;
 const el=box.querySelector('.diy-line');if(!el)return;
 el.innerHTML=`<span class="diy-line-text">“${esc(line)}”</span><small class="diy-ai">看山现想的</small>`;
 el.classList.add('is-ai');
}

// ---------- 切换关卡 ----------
function startLevel(id,day='',edition=Daily.VERSION){
 const l=day?dailyLevel(day,edition):L.get(id);
 if(!l||l.id!==id||(!day&&!L.unlocked(prog.stars,id)))return;
 dailyDay=day;dailyVersion=edition;
 clearShareHash();shared=null;
 write(friendKey,null);mode='level';lv=l;d=S.clean({vessel:l.vessels[0]});steps=0;trail=[];hist=[];openId='';lastTier=0;lastQuad='';restartArm=0;prog.mode='level';save();
 paint('h1');feel(null);
 const s=day?prog.daily?.[dailyRecordKey(day,edition)]:prog.stars[id];
 pet()?.say({key:'order:'+id+':'+Date.now(),mood:'happy',pose:'release',target:['sel:#studio .diy-order'],title:day?'每日一单 · '+day:'看山点单 · '+l.id,
  text:l.order+(s?.one&&!s.three?' 上次还差藏着的那个组合。':''),actions:[]},true);
}
function goMap(){dailyDay='';clearShareHash();mode='map';lv=null;prog.run=null;prog.mode='map';saveProg();d=S.clean({});openId='';trail=[];hist=[];feel(null);paint('h1')}
function startFree(){
 if(!L.chapterDone(prog.stars,1))return;
 clearShareHash();shared=null;
 write(friendKey,null);mode='free';lv=null;prog.run=null;prog.mode='free';saveProg();d=S.clean(read(freeKey,{}));steps=0;trail=[];hist=[];openId='';lastTier=0;paint('h1');feel(safeScore(d));
 pet()?.say({key:'free:'+Date.now(),mood:'happy',pose:'release',target:['sel:#studio .diy-vessel'],text:'没有单子了，随便来。地图上的小点会替我说话。',actions:[]},true);
}
// 撤销：菜退回上一步，那一步的步数也一起退回（v33：撤销不算额外一步，也不留下被撤掉的那一步）
function undo(){
 const h=hist.pop();if(!h)return;
 d=h.d;if(isReference()&&testingOwn)delete friend.answer;if(mode==='level'||mode==='friend')steps=Number.isFinite(h.steps)?h.steps:Math.max(0,steps-1);openId='';trail.pop();save();paint('.diy-stage [data-do="diyUndo"]:not(:disabled)');
 if(!hist.length)document.querySelector('#diy-root .diy-stage [data-do="diySubmit"]')?.focus({preventScroll:true});
 const r=safeScore(d);feel(r);lastTier=r&&r.quadrant!=='red'?r.tier:0;
}

// ---------- 操作 ----------
document.addEventListener('input',e=>{
 const f=e.target.closest('.friend-editor');if(!f||!e.target.name)return;
 friendDraft=Friend.read(f);write(draftKey,friendDraft);Friend.updateEditor(f);
 f.querySelector('[role=status]').textContent='';
});
document.addEventListener('kitchen-preview-form',e=>{
 const author=e.target.closest('.friend-editor');
 if(author){
  e.preventDefault();const draft=Friend.read(author),status=author.querySelector('[role=status]');
  try{Rules.referenceConfig(draft)}catch(error){status.textContent=error.message;return}
  friendDraft=draft;write(draftKey,draft);
  const previous=read(authorDishKey,null),order={version:4,...draft};
  const sameBasket=previous&&JSON.stringify(order.foods)===JSON.stringify(previous.order.foods);
  const previousRack=sameBasket?draftJars(previous.order):[];
  const sameRack=previousRack.length===order.jars.length&&previousRack.every(id=>order.jars.includes(id));
  const sameDraft=sameBasket&&sameRack&&order.title===previous.order.title&&order.description===previous.order.description;
  if(sameDraft){beginFriend(previous.order,true,previous);return}
  if(sameBasket&&previous.d){
   const kept={...previous.d,jars:Object.fromEntries(Object.entries(previous.d.jars||{}).filter(([id])=>order.jars.includes(id)))};
   if(!Rules.referenceError({...order,answer:kept})){beginFriend(order,true,{...previous,d:kept});return}
  }
  beginFriend(order,true);return;
 }
 const form=e.target.closest('#diy-root .diy-import form');if(!form)return;
 e.preventDefault();
 const input=form.querySelector('input'),status=form.querySelector('[role="status"]');
 const code=input.value.match(/#diy=([A-Za-z0-9_.-]+)/)?.[1];
 const decoded=code&&!Sh().isShort(code)?Sh().decode(code):null;
 if(!code||!Sh().isShort(code)&&!decoded){
  status.textContent='这段内容没有完整的挑战码，请复制从 #diy= 开始的整段。';input.focus();return;
 }
 const hash='#diy='+code;
 (window.previewHistory||history).pushState(null,'',hash);
 openShare(code,decoded);paint('#shared-title');
});
document.addEventListener('click',e=>{
 const b=e.target.closest('#diy-root button[data-do]');if(!b||b.disabled||b.closest('[inert]'))return;
 const a=b.dataset.do,v=b.dataset.val,before=structuredClone(d),c=cfg();
 const changed=(what,id)=>{if(isReference()&&testingOwn)delete friend.answer;hist.push({d:before,steps});if(hist.length>40)hist.shift();if(mode==='level'||mode==='friend')steps++;restartArm=0;save();paint();react(before,what,id)};
 switch(a){
  case 'friendEdit':mode='author';paint('h1');return;
  case 'friendAccept':if(shared?.order)beginFriend(shared.order);return;

  case 'friendTry':if(isReference()&&testingOwn&&friend.answer)beginFriend(friend,false,null,true);return;
  case 'friendRestart':beginFriend(friend,testingOwn);return;
  case 'friendEditRack':{
   if(!isReference()||!testingOwn)return;
   exitFriend();const grid=document.querySelector('.friend-jars');grid?.focus({preventScroll:true});
   grid?.closest('section').scrollIntoView({block:'center'});return;
  }
  case 'friendExit':exitFriend();return;
  case 'friendCopy':{
   const form=b.closest('.friend-output'),field=form.querySelector('textarea');field.focus();field.select();
   Promise.resolve().then(()=>navigator.clipboard.writeText(field.value)).then(()=>form.querySelector('[role=status]').textContent='好友挑战码已复制。',()=>form.querySelector('[role=status]').textContent='已选中挑战码，请复制后发给朋友。');return;
  }
  case 'diyLevel':startLevel(v);return;
  case 'diyDaily':{
   const edition=Number(b.dataset.edition),l=dailyLevel(v,edition);
   if(l&&(b.closest('[data-daily-card]')?v===dayInChina():shared?.day===v))startLevel(l.id,v,edition);
   else refreshDaily();
   return;
  }
  case 'diyGuide':{
   if(!['.diy-tray','.diy-rack','.diy-map'].includes(v))return;const el=document.querySelector('#diy-root '+v);if(!el)return;
   el.tabIndex=-1;el.focus({preventScroll:true});el.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});break;
  }
  case 'diyFree':startFree();return;
  case 'diyTab':challengeTab=b.dataset.val;paint('.seg-tabs [aria-selected=true]');return;
  case 'diyBlindExample':startBlindExample();return;
  case 'diyBack':goMap();return;
  case 'diyRestart':
   if(steps>0&&restartArm<Date.now()){restartArm=Date.now()+3000;paint('[data-do="diyRestart"]');setTimeout(()=>{if(restartArm&&restartArm<=Date.now()&&mode==='level'){restartArm=0;paint()}},3100);return}
   startLevel(lv.id,dailyDay,dailyVersion);return;
  case 'diyUndo':undo();return;
  case 'diyShareClose':shared=null;clearShareHash();paint('h1');return;
  case 'diyShareTry':startLevel(v);return;
  case 'diyGroup':group=v;paint();return;
  case 'diyVessel':if(d.vessel===v||!c.vessels.includes(v))return;d.vessel=v;if(isReference()&&v!=='cup')d.heat=false;openId='';changed('vessel');return;
  case 'diyHeat':if(d.heat===(v==='1'))return;d.heat=v==='1';changed('heat');return;
  case 'diyAdd':{
   const has=d.items.some(i=>i.id===v);
   if(has){d.items=d.items.filter(i=>i.id!==v);if(openId===v)openId='';changed('remove',v);return}
   if(d.items.length>=c.maxItems){
    document.querySelector('#diy-root .diy-tray')?.classList.remove('is-nudge');void document.querySelector('#diy-root .diy-tray')?.offsetWidth;document.querySelector('#diy-root .diy-tray')?.classList.add('is-nudge');
    pet()?.say({key:'diy-full:'+Date.now(),mood:'alert',pose:'lift',target:['sel:#studio .diy-vessel'],text:mode==='level'?'这张单子最多 '+c.maxItems+' 样，先拿走一样。':'舞台放不下了，先拿走几样。',actions:[]},true);return}
   d.items.push({id:v,method:ing[v].methods[0].id});changed('add',v);return;
  }
  case 'diySweet':case 'diySweetOut':{const has=d.sweets.includes(v);if(!has&&d.sweets.length>=4)return;d.sweets=has?d.sweets.filter(s=>s!==v):[...d.sweets,v];changed(has?'remove':'sweet',v);return}
  case 'diyPick':openId=openId===v?'':v;paint(openId?'.diy-pop button[aria-pressed="true"]':`.diy-tile[data-id="${CSS.escape(v)}"] .diy-food`);return;
  case 'diyMethod':{const [id,m]=v.split(':'),it=d.items.find(i=>i.id===id);if(!it||it.method===m)return;it.method=m;openId='';changed('method',id);return}
  case 'diyRemove':d.items=d.items.filter(i=>i.id!==v);openId='';changed('remove',v);return;
  case 'friendToggleJar':{
   if(!isReference()||!c.jars.includes(v))return;
   if(d.jars[v]>0)delete d.jars[v];else d.jars[v]=1;
   changed('jar',v);return;
  }
  case 'diyJar':{if(isReference()||!c.jars.includes(v))return;const u=R.usual[v];if((d.jars[v]||0)>=u*c.cap)return;d.jars[v]=(d.jars[v]||0)+1;changed('jar',v);return}
  case 'diyJarLess':if(isReference()||!d.jars[v])return;d.jars[v]=Math.max(0,(d.jars[v]||0)-1);if(!d.jars[v])delete d.jars[v];changed('jar',v);return;
  case 'diyReset':d=S.clean({vessel:d.vessel});openId='';trail=[];changed('reset');return;
  case 'diySubmit':submit();return;
 }
});
// 点弹出框外面就收起
// 只摘掉弹出框，不整页重画：重画会把正在按下的按钮换掉，点击就丢了
document.addEventListener('pointerdown',e=>{if(!openId||!document.querySelector('#diy-root'))return;if(e.target.closest('.diy-tile.is-open'))return;
 const t=document.querySelector('#diy-root .diy-tile.is-open');openId='';if(!t)return;t.classList.remove('is-open');t.querySelector('.diy-pop')?.remove();t.querySelector('.diy-food')?.setAttribute('aria-expanded','false')},true);
document.addEventListener('keydown',e=>{
 if(!document.querySelector('#diy-root')||document.querySelector('#diy-root').inert)return;
 if(e.key==='Escape'&&openId){const id=openId;openId='';paint(`.diy-tile[data-id="${CSS.escape(id)}"] .diy-food`);return}
 const typing=e.target.closest?.('input,textarea,[contenteditable="true"]');
 if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'&&!typing&&mode!=='map'&&!document.querySelector('dialog[open]')){e.preventDefault();undo()}
});
// 进页面时，让看山的表情对上舞台上这盘
function entered(){feel(mode==='map'?null:safeScore(d))}
function startBlindExample(){
 const order={version:4,scope:'seasonings',title:window.KanshanCopyPack.uiCopy.demo.blindGuessTitle,description:window.KanshanCopyPack.uiCopy.demo.blindGuessDesc,foods:['beans','bokchoy'],jars:['garlic','soy','vinegar'],answer:{vessel:'plate',heat:false,items:[{id:'beans',method:'simmer'}],sweets:[],jars:{garlic:1,soy:1}}};
 const problem=Rules.referenceError(order);if(problem){throw Error(problem);}
 const code=Sh().encodeOrder(order);openShare(code).then(()=>paint());}
window.KitchenDiy={startBlindExample,friendLabel:()=>mode==='friend'&&/[\p{L}\p{N}]/u.test(friend?.title||'')?'续做好友单 · '+friend.title:'',homeDailyLabel,openHomeDaily,stars:()=>({have:totalStars(),max:L.levels.length*3}),page,paint,entered,openShare,state:()=>structuredClone(d),_debug:()=>({mode,level:lv?.id,steps,stars:prog.stars,hist:hist.length,shared}),start:startLevel,map:goMap,undo};
})();
