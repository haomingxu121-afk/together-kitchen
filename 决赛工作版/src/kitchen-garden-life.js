// A small cast on the garden painting. All coordinates refer to the actors' feet.
(() => {
'use strict';
const drawings = {
  cat: `
    <path class="gl-tail" d="M39 68C21 75 8 66 13 49c2-8 9-8 10-3 1 6-6 14 6 14" fill="#d99150"/>
    <path d="M28 67c-4-13 5-26 17-28 13-1 22 5 23 19l5 12-4 6-9-2c-8 4-16 2-21 0l-9 2q-8-1-3-7z" fill="#efd8b9"/>
    <path d="M34 45q8-6 18-3-2 11-16 15l-8 3q0-8 6-15" fill="#bc7547" stroke="none"/>
    <path d="M37 49q8-5 8-8m-1 12q9-5 10-9" fill="none" stroke="#946447" stroke-width="3"/>
    <path d="M52 39l1-17 11 8q6-2 11-1l12-8 1 16q8 10 1 19-3 6-15 9-13 1-22-7-7-7 0-19z" fill="#f4debd"/>
    <path d="M54 36l1-11 7 6m17 1 7-8-1 12" fill="#cb9d94" stroke="none"/>
    <path d="M65 31q7-2 13 0l-4 13-5 3z" fill="#ca8a52" stroke="none"/>
    <path d="M51 49q5-6 13-4l3 7-12 6z" fill="#6c6d57" stroke="none"/>
    <path d="M56 48q2-2 4 0m19-2q3-1 4 1" stroke-width="2.6" fill="none"/>
    <path d="m66 52 6-.4-2.2 3z" fill="#b46d67"/><path d="M69 55q-2 4-5 2m5-2q2 3 5 1M49 53l-7-1m8 4-6 2m43-6 6-2m-6 5 6 1M39 70l-1 4m21-8 1 7" fill="none" stroke-width="1.3"/>`,
  dog: `
    <path class="gl-tail" d="M32 58c-11 2-21-11-16-21 5-10 17-11 22-3 5 9-2 17-8 13 6-2 5-10-1-10-8-1-6 11 5 14" fill="#bc8056"/>
    <path d="M25 62q-1-20 15-23 12-4 28 7 7 4 9 14l2 10q1 5-8 5l-7-10q-10 5-21 3l-5 8-10-1 2-10z" fill="#dba36a"/>
    <path d="M42 60q13 6 23-1l5-9 4 8-6 6q-7 8-26 4z" fill="#f2dcba" stroke="none"/>
    <path d="M52 36l3-17q2-3 5 0l8 10q6-2 10 0l9-11q3-3 4 1l1 19q4 9-1 16-5 10-20 10-11-1-18-10-6-8-1-18z" fill="#d69c69"/>
    <path d="m55 33 2-11 7 9m17 0 7-9v11" fill="#bc8072" stroke="none"/>
    <path d="M53 46q9 3 14-1 2-3 5-3 4 0 7 4 5 2 13-2-1 13-11 17-13 5-23-5z" fill="#fff0cd" stroke="none"/>
    <path d="M59 39q3-3 6-1m14 0q3-2 6 0" fill="none" stroke="#f9e4bd" stroke-width="3"/>
    <path d="M60 43q2-3 4-.5m15-.5q2-2.5 4 0" fill="none" stroke-width="2.6"/>
    <path d="M68 48q4-3 9 0l-4 5z" fill="#4b4038"/><path d="M72 53q1 4 6 2m-6-2q-1 4-5 3M31 70l-1 5m41-5 1 4" fill="none" stroke-width="1.6"/>
    <path d="M54 57q15 11 30 2l-4 6-14 4z" fill="#588a82"/><circle cx="72" cy="66" r="2.8" fill="#eac776"/>`,
  chick: `
    <g fill="none" stroke="#a97039" stroke-width="2.8"><path d="M42 64v10l-7 2m7-2 5 2M59 61v11l-5 2m5-2 5 2"/></g>
    <path d="M26 52 13 42q-3-4 3-4l11 3-6-11q-1-3 3-3l15 11q8-5 12-13 7-15 21-11 11 3 12 14 1 7-5 13-3 19-17 24-13 7-27-1-7-4-9-12z" fill="#e2aa57"/>
    <path d="M52 32c0-12 12-20 22-15q11 6 7 15l-6 10q-10 2-15-1z" fill="#f5cf79" stroke="none"/>
    <path d="M51 53q7 6 16 3-9 12-23 9-9-2-13-9z" fill="#f0c574" stroke="none"/>
    <path class="gl-wing" d="M32 47q9-10 26-2 3 7-15 13-4-1-4-5l-6 1q-2-3 0-5z" fill="#ce954f"/>
    <path d="M37 49q7-4 13-3m-9 7 9-4" fill="none" stroke="#eac283" stroke-width="1.6"/>
    <path d="M82 28l10 4-10 4z" fill="#cb823f"/><circle cx="74" cy="28" r="2.4" fill="#463c32"/><circle cx="74.5" cy="27.5" r=".6" fill="#fff5d6" stroke="none"/>
    <path d="M62 18q-6-7-1-9 3-1 6 4 3-8 6-5 3 3-1 9" fill="#ba6955"/>`,
  butterfly: `
    <g class="gl-wings"><path d="M48 49C34 15 13 11 12 26c-2 12 11 22 25 25-17-3-23 6-18 14 7 11 23 0 29-12" fill="#e3aa66"/>
    <path d="M49 48c9-29 31-45 37-31 7 15-10 30-25 34 13-2 18 5 15 11-7 14-22 2-26-8" fill="#f0bc72"/>
    <path d="M15 24q12-6 25 16-18-15-24-11m67-10q-11-1-25 23 15-17 25-18" fill="#735d4b" stroke="none"/>
    <path d="M22 59q9-3 16-6m28 7-11-6M25 31l18 15m20-5 13-14" fill="none" stroke="#98744d" stroke-width="1.4"/>
    <g fill="#fff0ba" stroke="none"><circle cx="23" cy="23" r="2"/><circle cx="31" cy="28" r="1.5"/><circle cx="80" cy="20" r="2.2"/><circle cx="72" cy="26" r="1.7"/></g></g>
    <path d="M47 42q2-5 4 0l1 15-3 7-2-8z" fill="#6b5242"/><path d="M49 43q-3-10-7-10m8 9q3-12 7-12" stroke-width="1.45" fill="none"/>`
};
function bird(finch) {
  const back=finch?'#758f93':'#9a8466', belly=finch?'#e2a578':'#e4c99d', cap=finch?'#728d99':'#977455';
  return `<g class="gl-bird-legs" fill="none" stroke="#815d48" stroke-width="2"><path d="M45 62l-2 9-7 2m6-2 5 1m12-9-1 7-5 2m5-2 5 1"/></g>
  <path d="m34 54-25-8 4 8 20 7-10 1 1 3 23-4z" fill="${back}"/>
  <path d="M29 52c1-10 13-15 22-20 4-11 10-16 20-15 13 0 17 9 15 18-1 6-7 9-10 16-9 20-37 22-47 1z" fill="${belly}"/>
  <path d="M50 34q3-17 18-17 12 0 16 11-6 6-18 3-5 5-12 8z" fill="${cap}" stroke="none"/>
  <path d="M61 33q7-9 21-6l1 6-9 2-3 4z" fill="#f4e5c3" stroke="none"/>
  <path d="M66 33q8-5 15-3" fill="none" stroke="#554b41" stroke-width="3"/>
  <circle cx="76" cy="30" r="2.6" fill="#332f29"/><circle cx="76.7" cy="29.5" r=".7" fill="#fffbdf" stroke="none"/>
  <path d="m85 29 10 3-10 3z" fill="#b9874c"/><path d="M76 39q-1 6-6 9-5-4-6-7z" fill="${finch?'#c87753':'#645549'}" stroke="none"/>
  <path class="gl-wing" d="M30 51q9-16 33-11 4 14-18 19l-16 1 8-6z" fill="${back}"/>
  <path d="M38 50q10-8 19-8m-15 12 13-7m-6-4 8 1" fill="none" stroke="#edd7ac" stroke-width="2"/>
  <g class="gl-flight-wing" display="none"><path d="M59 43Q45 41 27 22L17 6q1-3 6 1l13 12-8-14q1-3 5 0l12 13-5-13q1-3 5 2 13 12 19 28z" fill="${back}"/>
  <path d="M28 16l20 18m-10-17 14 15m-3-13 8 11" fill="none" stroke="#e9dab9" stroke-width="1.7"/></g>`;
}
drawings.sparrow=bird(false);drawings.finch=bird(true);
function icon(id) {
  return Object.hasOwn(drawings,id)
    ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 82" aria-hidden="true" fill="none" stroke="#66513e" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+drawings[id]+'</svg>' : '';
}
const book='<svg class="gl-book" viewBox="0 0 64 38" aria-hidden="true"><path d="M3 4q17-2 29 6Q48 2 61 5l-2 25q-11 0-26 6Q15 29 4 30z" fill="#446b62" stroke="#483e30" stroke-width="1.7"/><path d="M6 4q16-1 26 6 11-6 26-6l-2 22q-13 1-24 7-12-6-24-7z" fill="#f9edcb" stroke="#887956"/><path d="M32 11v21M11 11l15 4m-14 1 14 4m12-5 13-4m-13 8 13-4" stroke="#a69a74" fill="none"/><path d="m45 6 5-1-1 10-2-2-2 3z" fill="#b96b51"/></svg>';
const defaults={entry:{x:15,y:42},eaves:{x:8,y:23},tree:{x:76,y:27},fence:{x:45,y:46},
  shade:{x:73,y:62},seat:{x:84,y:62},meadow:{x:72,y:81}};
const titles={kanshan:'看山',sparrow:'屋檐上的麻雀',finch:'小雀',cat:'花猫',dog:'小柴犬',chick:'小鸡',butterfly:'花蝴蝶'};
const frames=['front','side','step','pass','lower','bend','cheer','lift'];
const birdIDs=new Set(['sparrow','finch']);
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const jitter=(base,x,y)=>({x:clamp(base.x+(Math.random()-.5)*x,3,97),y:clamp(base.y+(Math.random()-.5)*y,14,95)});
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let scene=null, lastDrop=null;
function anchor(key){const p=scene.model.anchors?.[key];return point(p)?p:defaults[key]}
function plants(){return (scene.model.plots||[]).filter(p=>point(p)&&p.name&&p.stage!==-1&&p.name!=='空地')}
function plotFoot(p){return point(p.path)?p.path:{x:clamp(p.x+4.1,3,97),y:clamp(p.y+7,16,94)}}
function cropLine(p){
  const stage=typeof p.stage==='number'?p.stage:['刚播种','已发芽','长叶中','可采收'].indexOf(p.stage);
  return p.name+(['的种子在土里啦。','冒新芽了，别碰嫩叶哦。','又长出一片新叶子。','成熟啦，今天可以收了。'][stage]||'在这畦慢慢长。');
}
function time(){return scene.elapsed+(scene.paused?0:performance.now()-scene.began)}
function labels(actor,text){
  if(!actor.bubble)return;
  actor.bubble.hidden=!text;actor.bubble.textContent=text||'';
  actor.speechEnd=text?time()+3400:Infinity;
  if(text)positionSpeech(actor);
}
function positionSpeech(actor){
  if(!actor?.bubble||actor.bubble.hidden)return;
  const view=scene.map.closest('.gd-map-view');
  const start=view?.scrollLeft||0, end=start+(view?.clientWidth||scene.size.width);
  const x=actor.x*scene.size.width/100,half=actor.bubble.offsetWidth/2;
  const shift=x>=start&&x<=end?clamp(x,start+half+6,end-half-6)-x:0;
  actor.bubble.style.left=actor.x+'%';actor.bubble.style.top=(actor.y*scene.size.height/100-actor.node.offsetHeight-3)+'px';
  actor.bubble.style.setProperty('--gdl-speech-shift',shift+'px');
  actor.bubble.classList.toggle('gl-below',actor.y*scene.size.height/100 < actor.node.offsetHeight+actor.bubble.offsetHeight+4);
}
function report(actor,text,user=false){
  labels(actor,text);
  if(user){const live=scene.host.querySelector('.gl-live');if(live)live.textContent=text}
}
function draw(a){
  const {width,height}=scene.size;
  const elevation=a.arc||0;
  a.node.style.transform='translate3d('+(a.x*width/100).toFixed(2)+'px,'+(a.y*height/100-elevation).toFixed(2)+'px,0) translate(-50%,-100%)';
  if(a.bubble&&!a.bubble.hidden)positionSpeech(a);
  const depth=Math.round(a.y);
  if(a.depth!==depth){a.depth=depth;a.node.style.zIndex=depth}
}
function pose(a,name){
  if(a.pose===name)return;
  a.pose=name;a.node.dataset.pose=name;
  if(a.id==='kanshan')for(const f of a.images)f.hidden=f.dataset.pose!==name;
}
function stance(a,name){
  if(a.id==='kanshan'&&a.prop){scene.map.removeAttribute('data-visiting');a.prop=null}
  a.action=name;a.node.dataset.action=name;
  if(a.id==='kanshan')pose(a,({read:'bend',inspect:'lower',chase:'cheer',shade:'front',sit:'lower',swing:'lower',blow:'side',sniff:'bend',peek:'lower',light:'lift',sip:'lift',passArch:'step'})[name]||'front');
}
function stop(a){
  a.motion=null;a.arc=0;a.node.classList.remove('gl-moving','gl-flying');
  a.node.style.removeProperty('--gl-slope');draw(a);
}
// Standing just beside a label keeps both the marker and the centre of the bed reachable.
// Only choose a new resting spot when the original footprints would actually overlap.
function besideMarkers(actor,dest){
  if(dest.x>53)return dest;
  const map=scene.map.getBoundingClientRect(),w=actor.node.offsetWidth,h=actor.node.offsetHeight;
  if(!map.width||!h)return dest;
  const labels=[...scene.map.querySelectorAll('.gd-bed')].map(b=>{
    const bed=b.getBoundingClientRect(),m=b.querySelector('.gd-marker').getBoundingClientRect();
    return {left:m.left-2,right:m.right+2,top:Math.min(m.top,bed.top+bed.height/2)-2,bottom:m.bottom+2};
  });
  const x=map.left+dest.x*map.width/100,y=map.top+dest.y*map.height/100;
  const hit=labels.find(m=>x+w/2>m.left&&x-w/2<m.right&&y>m.top&&y-h<m.bottom);
  if(!hit)return dest;
  const options=[hit.left-w/2-2,hit.right+w/2+2].sort((a,b)=>Math.abs(a-x)-Math.abs(b-x));
  const stand=options.find(cx=>cx-w/2>=map.left&&cx+w/2<=map.right&&
    !labels.some(m=>cx+w/2>m.left&&cx-w/2<m.right&&y>m.top&&y-h<m.bottom));
  return stand===undefined?dest:{x:(stand-map.left)*100/map.width,y:dest.y};
}
function go(a,dest,action,{fly=false,line='',plot=null,duration=0,user=false,prop=null,face=1}={}){
  stop(a);
  labels(a,'');
  if(a.id==='kanshan'&&!prop)dest=besideMarkers(a,dest);
  const dx=dest.x-a.x,dy=dest.y-a.y;
  const dist=Math.hypot(dx*scene.size.width/100,dy*scene.size.height/100);
  a.face=dx>=0?1:-1; a.node.style.setProperty('--gl-face',a.face);
  const now=time(), fast=reduced.matches||dist<2;
  a.motion={from:{x:a.x,y:a.y},to:dest,start:now,
    duration:fast?0:duration||clamp(dist/(fly?240:110)*1000,fly?540:550,fly?2350:4900),
    action,fly,line,plot,user,prop,face,arch:fly?clamp(dist*.14,10,scene.size.height*.13):0};
  a.due=Infinity;
  stance(a,fly?'fly':'walk');
  a.node.classList.add('gl-moving');a.node.classList.toggle('gl-flying',fly);
  if(fast)advance(a,now);
}
function advance(a,t){
  const m=a.motion;
  const n=m.duration?clamp((t-m.start)/m.duration,0,1):1;
  // Ease off the perch and onto the next; walking holds a steadier pace.
  const u=m.fly?n*n*(3-2*n):n;
  a.x=m.from.x+(m.to.x-m.from.x)*u;a.y=m.from.y+(m.to.y-m.from.y)*u;
  a.arc=Math.sin(n*Math.PI)*m.arch;
  if(a.id==='kanshan'&&n<1)pose(a,['side','step','pass','step'][Math.floor((t-m.start)/160)%4]);
  draw(a);
  if(n<1)return;
  stop(a);stance(a,m.action);
  if(m.prop){
    a.prop=m.prop;scene.map.dataset.visiting=m.prop;
    a.face=m.face;a.node.style.setProperty('--gl-face',m.face);
  }
  if(m.action==='away')a.node.hidden=true;
  if(m.plot){
    const current=plants().find(p=>p.x===m.plot.x&&p.y===m.plot.y);
    report(a,current?cropLine(current):'这畦已经空出来了，下一包种子可以种在这里。',m.user);
  }else if(m.line)report(a,m.line,m.user);
  const dwell=m.action==='away'?9500:a.id==='kanshan'?8800:11000;
  a.due=t+dwell+Math.random()*5000;
}
// Offsets are measured from the centre of the painted prop, in its own displayed size.
const visits={
 pinwheel:['blow',-.61,.47,'呼——这次能转几圈？'],bench:['sit',0,.21,'给你留了半边，一起坐。'],
 swing:['swing',0,.23,'脚尖轻轻一蹬。'],bookcart:['read',-.38,.42,'找到上次折角的那一页了。'],
 shadeUmbrella:['shade',.13,.34,'伞底下刚好有一块阴凉。'],picnic:['sip',-.06,.14,'茶还温着呢。'],
 lamp:['light',-.43,.45,'灯芯亮了。'],planter:['sniff',-.41,.43,'雏菊有一点青草香。'],
 sunflower:['sniff',-.44,.44,'你也在找太阳呀。'],birdbath:['peek',-.4,.46,'水里还有我的倒影。'],
 birdhouse:['peek',-.44,.45,'小雀在家吗？'],arch:['passArch',0,.38,'花门下面有一阵香风。']
};
function visit(piece){
  if(!scene||scene.editing||!scene.map.contains(piece)||scene.drag)return;
  const id=piece.dataset.piece,entry=visits[id],a=scene.actors.get('kanshan');
  if(!entry||!a)return;
  const [action,dx,dy,line]=entry;
  const w=piece.offsetWidth*100/scene.size.width,h=piece.offsetHeight*100/scene.size.height;
  const x=parseFloat(piece.style.left),y=parseFloat(piece.style.top);
  const side=x<5&&dx<0?-1:1;
  go(a,{x:clamp(x+dx*w*side,2,98),y:clamp(y+dy*h,8,98)},action,{prop:id,face:side,line,user:true});schedule();
}
function wanderKanshan(a,user=false){
  const actions=['inspect','shade','read','chase','stroll'];
  let action=actions[a.turn++%actions.length],dest,line,plot;
  const known=plants();
  if(action==='inspect'&&!known.length)action='stroll';
  switch(action){
    case 'inspect':{
      plot=known[a.crop++%known.length];dest=plotFoot(plot);break;
    }
    case 'shade':dest=anchor('shade');line='树影挪过来了，这儿凉快。';break;
    case 'read':dest=anchor('seat');line='翻一页，再去看菜。';break;
    case 'chase':{
      const b=scene.actors.get('butterfly')||scene.actors.get('visitor');
      dest=jitter(anchor('meadow'),7,4);
      if(b){b.node.hidden=false;go(b,{x:clamp(dest.x+2,4,96),y:dest.y-9},'flutter',{fly:true,duration:1250})}
      line='咦，刚才那朵花飞起来啦。';break;
    }
    default:dest=jitter(anchor('meadow'),17,9);line='慢慢走，听得见草叶沙沙响。';
  }
  go(a,dest,action,{line,plot,user});
}
function wanderBird(a,user){
  const perches=['eaves','tree','fence'];
  const away=!user&&a.turn%5===4;
  if(away){
    a.turn++;go(a,{x:a.x>50?105:-5,y:8},'away',{fly:true});return;
  }
  const next=perches[a.turn++%perches.length],p=anchor(next);
  a.node.hidden=false;
  go(a,{x:clamp(p.x+(a.id==='finch'?2:0),2,98),y:p.y},'perch',{fly:true});
}
function wanderPet(a,user=false){
  if(a.id==='kanshan'){wanderKanshan(a,user);return}
  if(birdIDs.has(a.id)){wanderBird(a,user);return}
  if(a.id==='visitor'||a.id==='butterfly'){
    // The free visitor appears for a brief pass, then leaves the garden in peace.
    if(a.id==='visitor'&&!user&&!a.node.hidden&&a.turn%2===1){
      a.turn++;go(a,{x:101,y:35},'away',{fly:true});return;
    }
    a.node.hidden=false;a.turn++;
    const p=jitter(anchor('meadow'),17,12);
    go(a,{x:p.x,y:p.y-9},'flutter',{fly:true});return;
  }
  const sequence={cat:['sun','prowl','rest'],dog:['scout','rest','sun'],chick:['peck','stroll','rest']}[a.id];
  const action=sequence[a.turn++%sequence.length];
  let p=anchor(action==='rest'?'shade':'meadow');
  if(action==='scout')p=anchor('seat');
  // Give each species its own patch of sunny grass.
  const offsets={cat:[-9,-1],dog:[-1,6],chick:[8,0]};
  const [x,y]=offsets[a.id];
  go(a,jitter({x:p.x+x,y:p.y+y},9,5),action);
}
function schedule(){
  if(!scene||scene.paused)return;
  cancelAnimationFrame(scene.frame);clearTimeout(scene.timer);
  scene.frame=0;scene.timer=0;
  if(!scene.map.isConnected){unmount();return}
  if(scene.drag?.pan||[...scene.actors.values()].some(a=>a.motion)){scene.frame=requestAnimationFrame(tick);return}
  const due=Math.min(...[...scene.actors.values()].map(a=>reduced.matches?a.speechEnd:Math.min(a.due,a.speechEnd)));
  if(Number.isFinite(due))scene.timer=setTimeout(tick,Math.max(40,due-time()));
}
function tick(){
  if(!scene||scene.paused)return;
  if(!scene.map.isConnected){unmount();return}
  const t=time();
  if(scene.drag?.moved)edgePan(scene.drag);
  for(const a of scene.actors.values()){
    if(a===scene.drag?.actor)continue;
    if(a.motion)advance(a,t);
    if(a.speechEnd<=t)labels(a,'');
    if(!reduced.matches&&a.due<=t)wanderPet(a);
  }
  schedule();
}
function addActor(id,start,delay){
  const node=document.createElement('button');
  node.type='button';node.className='gl-actor gl-'+id;node.dataset.gardenActor=id;
  const name=titles[id]||'园里的粉蝶';
  node.title=id==='kanshan'?'看山 · 拖动换地方，点一下陪它逛逛':name+' · 点一下与它互动';
  node.setAttribute('aria-label',node.title+(id==='kanshan'?'，方向键也可移动':''));if(id==='kanshan')node.removeAttribute('title');
  if(id==='kanshan'){
    node.innerHTML='<span class="gl-shadow"></span><span class="gl-figure"><span class="gd-life-kanshan-body gds-gardener-body">'+
      frames.map(f=>window.KitchenCostumeFrame.frame(f,'',{garden:true,hidden:f!=='front'})).join('')+book+
      '</span></span><span class="gl-speech" hidden></span>';
  }else node.innerHTML='<span class="gl-shadow"></span><span class="gl-figure">'+icon(id==='visitor'?'butterfly':id)+'</span>';
  if(id==='visitor'){node.tabIndex=-1;node.setAttribute('aria-hidden','true')}
  scene.host.append(node);
  const actor={id,node,x:start.x,y:start.y,pose:null,action:'',arc:0,turn:0,crop:0,
    due:time()+delay,speechEnd:Infinity,bubble:node.querySelector('.gl-speech'),images:[...node.querySelectorAll('.gd-life-kanshan-body > [data-pose]')]};
  if(actor.bubble)scene.map.querySelector('#gd-speech').append(actor.bubble);
  if(id==='kanshan'&&!lastDrop)Object.assign(actor,besideMarkers(actor,start));
  if(id==='kanshan')stance(actor,'idle');
  else stance(actor,birdIDs.has(id)?'perch':id==='cat'?'sun':'rest');
  node.hidden=id==='visitor';draw(actor);scene.actors.set(id,actor);
  return actor;
}
function grab(event){
  const actor=scene.actors.get(event.target.closest('.gl-actor')?.dataset.gardenActor);
  if(!actor||scene.editing||scene.drag||!event.isPrimary||event.button!==0)return;
  // Birds react on release; pointer capture belongs to the gardener for drag-to-move.
  event.stopPropagation();
  scene.swallow=null;
  if(actor.id!=='kanshan')return;
  if(actor.motion){advance(actor,time());stop(actor);stance(actor,'idle');actor.due=time()+8000;}
  scene.drag={actor,id:event.pointerId,origin:{x:actor.x,y:actor.y},sx:event.clientX,sy:event.clientY,
    clientX:event.clientX,clientY:event.clientY,scroll:scene.map.closest('.gd-map-view')?.scrollLeft||0};
  actor.node.setPointerCapture(event.pointerId);
}
function dragTo(d){
  const r=scene.map.getBoundingClientRect();
  const scroll=scene.map.closest('.gd-map-view')?.scrollLeft||0;
  placeFeet(d.actor,d.origin.x+(d.clientX-d.sx+scroll-d.scroll)*100/r.width,
    d.origin.y+(d.clientY-d.sy)*100/r.height);
  draw(d.actor);
}
function placeFeet(a,x,y){
  const margin=a.node.offsetWidth*50/scene.size.width;
  a.x=clamp(x,margin,100-margin);
  a.y=clamp(y,a.node.offsetHeight*100/scene.size.height,98);
}
function edgePan(d){
  d.pan=!!window.KitchenGardenMap?.edgeScroll?.(scene.map,d.clientX,d.clientY);
  if(d.pan)dragTo(d);
}
function move(event){
  const d=scene.drag;if(!d||event.pointerId!==d.id)return;
  d.clientX=event.clientX;d.clientY=event.clientY;
  if(!d.moved){
    if(Math.hypot(d.clientX-d.sx,d.clientY-d.sy)<6)return;
    d.moved=true;
    stop(d.actor);labels(d.actor,'');stance(d.actor,'held');pose(d.actor,'lift');
    d.actor.due=Infinity;
  }
  dragTo(d);edgePan(d);schedule();
}
function manualPlace(a){
  lastDrop={x:a.x,y:a.y};
  a.due=time()+26000;
  const p=plants().find(p=>Math.hypot((a.x-p.x)*scene.size.width/scene.size.height,a.y-p.y)<12);
  if(p){stance(a,'inspect');report(a,cropLine(p),true);return}
  for(const [key,act,line] of [['seat','read','我坐这儿，看两页书。'],['shade','shade','树荫底下真凉快。']]){
    const pt=anchor(key);
    if(Math.hypot((a.x-pt.x)*scene.size.width/scene.size.height,a.y-pt.y)<11){
      stance(a,act);report(a,line,true);return;
    }
  }
  stance(a,'idle');report(a,'好，我在这里。',true);
}
function release(cancel=false){
  const d=scene?.drag;if(!d)return;
  scene.drag=null;
  if(d.actor.node.hasPointerCapture(d.id))d.actor.node.releasePointerCapture(d.id);
  if(!d.moved)return;
  scene.swallow=d.actor.node;
  if(cancel){Object.assign(d.actor,d.origin);stance(d.actor,'idle');d.actor.due=time()+8000}
  else manualPlace(d.actor);
  draw(d.actor);schedule();
}
function tap(event){
  const node=event.target.closest('.gl-actor'),a=scene.actors.get(node?.dataset.gardenActor);
  if(!a||scene.editing)return;
  event.stopPropagation();
  if(node===scene.swallow&&event.detail){scene.swallow=null;return}
  // A player may deliberately set the gardener over a sign. A short tap on the sign
  // still selects the bed; pressing and moving at that same point still carries him.
  if(event.detail&&a.id==='kanshan'){
    const marker=document.elementsFromPoint(event.clientX,event.clientY).find(el=>el.matches('.gd-marker'));
    if(marker&&scene.map.contains(marker)){marker.closest('.gd-bed').click();return}
  }
  if(a.id==='kanshan')window.KitchenSound?.voice?.('normal');
  if(a.id==='cat'||a.id==='dog')window.KitchenSound?.play('pet-'+a.id);
  wanderPet(a,true);schedule();
}
function keydown(event){
  if(!scene||scene.editing)return;
  if(event.key==='Escape'&&scene.drag){release(true);return}
  const vector={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
  if(!vector||event.target.dataset.gardenActor!=='kanshan')return;
  event.preventDefault();event.stopPropagation();
  const a=scene.actors.get('kanshan');stop(a);
  placeFeet(a,a.x+vector[0]*1.7,a.y+vector[1]*2.3);
  draw(a);manualPlace(a);schedule();
}
function setPause(){
  if(!scene)return;
  const paused=document.hidden||!scene.inView||scene.editing;
  if(scene.paused===paused)return;
  if(paused){
    if(scene.drag)release(true);
    scene.elapsed=time();scene.paused=true;
    cancelAnimationFrame(scene.frame);clearTimeout(scene.timer);
  }else{scene.began=performance.now();scene.paused=false;schedule()}
  scene.host.classList.toggle('gl-paused',paused);
}
function motionPreference(){
  if(!scene)return;
  for(const a of scene.actors.values()){
    if(a.motion&&reduced.matches)advance(a,Infinity);
    a.due=time()+8000+Math.random()*5000;
  }
  schedule();
}
function unmount(){
  if(!scene)return;
  if(scene.drag)release(true);
  cancelAnimationFrame(scene.frame);clearTimeout(scene.timer);
  scene.resize?.disconnect();scene.visible?.disconnect();scene.events.abort();
  scene.map.querySelectorAll('.gl-actor,.gl-live,#gd-speech .gl-speech').forEach(el=>el.remove());
  scene=null;
}
function mount(map,model={}){
  if(!map)return;
  let host=map.querySelector('#gd-life');
  if(!host){host=document.createElement('div');host.id='gd-life';map.append(host)}
  if(scene?.host===host){sync(map,model);return}
  unmount();
  const r=map.getBoundingClientRect();
  scene={map,host,model,actors:new Map(),elapsed:0,began:performance.now(),paused:false,inView:true,
    size:{width:r.width,height:r.height},events:new AbortController(),frame:0,timer:0};
  const live=document.createElement('span');live.className='gl-live';live.setAttribute('role','status');host.append(live);
  const first=plants()[0];
  const entry=lastDrop||model.anchors?.entry||(first?plotFoot(first):anchor('entry'));
  addActor('kanshan',entry,3400);
  const b=addActor('sparrow',anchor('eaves'),5600); b.turn=1;
  addActor('visitor',anchor('meadow'),20000);
  const signal=scene.events.signal;
  map.closest('.gd-map-view')?.addEventListener('scroll',()=>positionSpeech(scene.actors.get('kanshan')),{signal,passive:true});
  for(const [event,fn] of [['pointerdown',grab],['pointermove',move],['click',tap],['keydown',keydown],
    ['pointerup',e=>{if(scene.drag?.id===e.pointerId)release()}],
    ['pointercancel',e=>{if(scene.drag?.id===e.pointerId)release(true)}],
    ['lostpointercapture',e=>{if(scene.drag?.id===e.pointerId)release(true)}]])host.addEventListener(event,fn,{signal});
  window.addEventListener('blur',()=>release(true),{signal});
  document.addEventListener('visibilitychange',setPause,{signal});
  reduced.addEventListener('change',motionPreference,{signal});
  if(window.ResizeObserver){
    scene.resize=new ResizeObserver(()=>{
      if(scene?.map!==map)return;
      const r=map.getBoundingClientRect();scene.size={width:r.width,height:r.height};
      for(const a of scene.actors.values())draw(a);
    });
    scene.resize.observe(map);
  }
  if(window.IntersectionObserver){
    scene.visible=new IntersectionObserver(entries=>{
      if(scene?.map!==map)return;
      if(!map.isConnected){unmount();return}
      scene.inView=entries[entries.length-1].isIntersecting;setPause();
    });
    scene.visible.observe(map);
  }
  sync(map,model);
}
function sync(map,model={}){
  if(!scene||scene.map!==map||scene.host!==map?.querySelector('#gd-life')){mount(map,model);return}
  scene.model=model;
  const owned=new Set(Array.isArray(model.pets)?model.pets:[]);
  const base=anchor('meadow');
  for(const [i,id] of ['cat','dog','chick','finch','butterfly'].entries()){
    const existing=scene.actors.get(id);
    if(owned.has(id)&&!existing){
      let start=id==='finch'?anchor('tree'):{x:base.x+[-8,0,7,0,3][i],y:base.y+[0,5,-3,0,-13][i]};
      start={x:clamp(start.x,3,97),y:clamp(start.y,13,95)};
      const a=addActor(id,start,4000+i*1900);
      if(id==='finch')a.turn=2;
    }else if(existing&&!owned.has(id)){existing.node.remove();scene.actors.delete(id)}
  }
  scene.editing=Boolean(model.editing||map.dataset.editing==='true');
  const gardener=scene.actors.get('kanshan');
  if(scene.editing&&(gardener.prop||gardener.motion?.prop)){stop(gardener);stance(gardener,'idle');labels(gardener,'');gardener.due=time()+4000}
  for(const a of scene.actors.values())a.node.inert=scene.editing;
  setPause();schedule();
}
window.KitchenGardenLife={mount,sync,unmount,icon,visit};
})();
