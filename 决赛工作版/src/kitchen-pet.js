// 看山桌宠（v20）。
// 用开场动画里现成的 11 张帧：side/step/pass 走路，front 站着，release 摊手说话，lower 蹲下尝，bend 凑近看，lift 举手提醒，cheer 比耶。
// 规矩：你在拖滑块、打字时不说话；同一件事三分钟内不重复；有“安静一会儿”；系统减少动画时不走动；手机上待在底部。
// v26：气泡和聊天窗还能拉大拉小（右下角），进页面时从最近的屏幕边走到要站的地方。
// v25：看山的气泡和聊天窗都能拖开；在案板上看山手里拎着一个小篮子，你点哪样食材，食材就从那一格飞进它的篮子里，拿掉时再从篮子里飞回那一格。
(() => {
'use strict';
const KC = window.KitchenCoach;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width:760px), (orientation:landscape) and (max-height:500px) and (max-width:1000px)');
const prefKey = 'together-kitchen.pet.v1';
const FRAMES = ['front','side','step','pass','turn','release','lower','bend','lift','cheer'];
const WALK = ['side','step','pass','step'];
const targets = {
 pantry:'.pantry', prep:'.prep-card .card-top', cut:'.prep-card [data-pet="cut"]', method:'.prep-card [data-pet="method"]',
 flavor:'.prep-card .flavor-line', forwhom:'.for-whom', art:'.preview-card .art-window', vessel:'.vessel-switch', sauce:'.preview-sauce-slot'
};
const esc = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let cfg = {apply(){},askForm:()=>'',askResponse:()=>'',status:()=>'',ctx:()=>({profile:{needs:[],chips:[]}}),dish:()=>({items:[]})};
let pref = (()=>{try{return JSON.parse(localStorage.getItem(prefKey))||{}}catch{return {}}})();
delete pref.home;let tempHome=null;
const savePref = () => {try{localStorage.setItem(prefKey,JSON.stringify(pref))}catch{}};

for(const key of ['csize','cdock','cmode'])delete pref[key];
savePref();

// ---------- DOM ----------
const wrap = document.createElement('div');
wrap.className = 'kanshan-pet'; wrap.hidden = true;
wrap.innerHTML = '<button type="button" class="pet-body" aria-label="打开看山便签" aria-expanded="false" aria-controls="pet-chat">'+
 FRAMES.map(f=>window.KitchenCostumeFrame.frame(f,'pet-frame f-'+f)).join('')+
 '<span class="pet-shadow" aria-hidden="true"></span><span class="pet-glyph" aria-hidden="true"></span><span class="pet-badge" hidden></span></button>';
const body = wrap.querySelector('.pet-body'), glyph = wrap.querySelector('.pet-glyph'), badge = wrap.querySelector('.pet-badge');
// v22：看山挑战里的表情层。坐标按“站着”那一帧（444×444）画：眼睛在 (172,112) 和 (276,112)，嘴在 (222,172)。
// 皱眉、冒汗、流泪、头顶乌云打雷、晕倒（蚊香眼 + 转圈的星星）、流口水，由 wrap 上的 data-tier / data-drool 控制显示。
const faceEl=document.createElement('span');faceEl.className='pet-face';faceEl.setAttribute('aria-hidden','true');
faceEl.innerHTML='<svg viewBox="0 0 444 444" overflow="visible">'+
 '<g class="fx-brow"><path d="M150 88l40 12M294 88l-40 12" stroke="#3a2a22" stroke-width="8" stroke-linecap="round"/></g>'+
 '<g class="fx-sweat"><path d="M318 70q16 22 0 34q-16-12 0-34z" fill="#8cc4e6" stroke="#5a9cc4" stroke-width="3"/><path d="M342 112q11 15 0 23q-11-8 0-23z" fill="#8cc4e6" stroke="#5a9cc4" stroke-width="3"/></g>'+
 '<g class="fx-tear"><path class="t1" d="M164 122q-8 40-2 92" stroke="#7cc0ea" stroke-width="11" fill="none" stroke-linecap="round"/><path class="t2" d="M284 122q8 40 2 92" stroke="#7cc0ea" stroke-width="11" fill="none" stroke-linecap="round"/></g>'+
 '<g class="fx-cloud"><path d="M128 -20q-34 0-34-30t34-30q8-34 48-34 30 0 44 22 12-10 30-10 34 0 40 34 30 4 30 30t-34 30z" fill="#4a4a5e"/><path class="bolt" d="M230 -18l-30 52h24l-18 46 46-62h-24l18-36z" fill="#ffe36b" stroke="#fff6c8" stroke-width="3"/><g class="rain" stroke="#9fb2d6" stroke-width="5" stroke-linecap="round"><path d="M140 -8l-6 16"/><path d="M178 0l-6 16"/><path d="M282 -6l-6 16"/></g></g>'+
 '<g class="fx-dizzy"><circle cx="172" cy="112" r="20" fill="#fbe3cf"/><circle cx="276" cy="112" r="20" fill="#fbe3cf"/><path d="M172 112m-4 0a4 4 0 1 1 8 0a8 8 0 1 1-16 0a12 12 0 1 1 24 0a16 16 0 1 1-32 0" stroke="#3a2a22" stroke-width="4" fill="none"/><path d="M276 112m-4 0a4 4 0 1 1 8 0a8 8 0 1 1-16 0a12 12 0 1 1 24 0a16 16 0 1 1-32 0" stroke="#3a2a22" stroke-width="4" fill="none"/>'+
  '<g class="stars" fill="#f2c14e"><path d="M222 -6l6 12 13 2-10 9 3 13-12-7-12 7 3-13-10-9 13-2z"/><path d="M150 4l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z"/><path d="M296 4l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z"/></g></g>'+
 '<g class="fx-drool"><path d="M246 176q10 26 2 50q-10 8-14-2q-2-20 12-48z" fill="#bfe4f4" stroke="#7cb8d8" stroke-width="3"/><path d="M118 70l6 12 13 2-10 9 3 13-12-7-12 7 3-13-10-9 13-2z" fill="#f2c14e"/></g>'+
 '<g class="fx-yawn"><ellipse cx="222" cy="176" rx="20" ry="26" fill="#6b2f2f"/><ellipse cx="222" cy="186" rx="11" ry="9" fill="#d8706a"/></g>'+
 '</svg>';
body.append(faceEl);
const tastingArt=document.createElement('span');
tastingArt.className='pet-tasting-paint gdw-frame';tastingArt.setAttribute('aria-hidden','true');
body.append(tastingArt);
const bubble = document.createElement('div');
bubble.className = 'pet-bubble'; bubble.hidden = true; bubble.setAttribute('role','status');
const chat = document.createElement('aside');
chat.id = 'pet-chat'; chat.className = 'pet-panel'; chat.hidden = true;
chat.setAttribute('role','dialog'); chat.setAttribute('aria-modal','false'); chat.setAttribute('aria-labelledby','pet-chat-title');
chat.innerHTML = `<div class="pet-dialog">
 <header class="pet-head" tabindex="0" title="拖动顶栏移动，双击归位" aria-label="移动看山便签。用方向键移动，按 Home 归位。"><img class="pet-avatar" src="assets/chef-face.webp" alt="" draggable="false"><h2 class="pet-title" id="pet-chat-title">看山</h2><small class="pet-status"></small>
 <button type="button" class="pet-bell" data-pet-ui="quiet" aria-label="免打扰" aria-pressed="false"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 17c2-2 2-4 2-7a6 6 0 0 1 12 0c0 3 0 5 2 7H4ZM10 20q2 2 4 0"/><path class="bell-slash" d="m3 3 18 18"/></svg></button>
 <button type="button" class="pet-close" data-pet-ui="close" aria-label="关闭看山便签">×</button></header>
 <div class="pet-body"><article class="pet-card" aria-live="polite"></article></div>
 <footer class="pet-foot"><div class="pet-quick" role="group" aria-label="看山的建议"><button type="button" data-slip="partners">+ 添个搭档</button><button type="button" data-slip="taste">调这盘口味</button><button type="button" data-slip="source">知乎怎么说</button></div>
 <div class="pet-compose"><input type="text" id="ask-query" maxlength="180" placeholder="问问谁先下锅…" aria-label="问看山"><button type="button" class="pet-send">发送</button></div></footer></div>`;
document.body.append(wrap, bubble, chat);

// ---------- 状态 ----------
let entering=false, visible=false, pos={x:0,y:0}, face=1, pose='front', walking=false, walkTimer=0, frameTimer=0;
let anchor=null, current=null, hideTimer=0, queue=[], log=[], seq=0, unread=0, chatOpen=false;
let catching=false, bubblePin=null, bdrag=null, bsz=null;
let prevSnap=null, lastWarn=[], lastTaste='', busyUntil=0, idleTimer=0, homeTimer=0, pairOffset=0, dragging=null, suppressClick=false;
const spoken=new Map(), shownTips=new Set();
let size={w:96,h:96};

function setPose(p){
 pose=p;wrap.dataset.pose=p;
 for(const img of body.querySelectorAll('.pet-frame'))img.classList.toggle('on',img.classList.contains('f-'+p));
}
function setMood(m){wrap.dataset.mood=m||''}
function place(x,y){pos={x,y};wrap.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)';wrap.style.setProperty('--face',face)}
function measure(){size={w:body.offsetWidth||96,h:body.offsetHeight||96}}
function vw(){return document.documentElement.clientWidth}
function vh(){return window.innerHeight}
function dock(){
 measure();
 if(chatOpen){const r=chat.getBoundingClientRect();if(narrow.matches)return {x:14,y:r.top-size.h+12,face:1};const y=Math.max(70,Math.min(r.top+18,vh()-size.h-8));return r.left-size.w*.78>6&&r.left>=vw()-r.right-40?{x:r.left-size.w*.78,y,face:1}:{x:Math.min(r.right-size.w*.22,vw()-size.w-6),y,face:-1}}
 const x=vw()-size.w-24,bar=document.querySelector('#studio:not([hidden]) .tray-bar');
 const ceiling=Math.max(8,(bar?Math.min(bar.getBoundingClientRect().top,bar.querySelector('.tray-toggle').getBoundingClientRect().top)-16:vh()-24)-size.h);
 const areas=protectedRects();
 if(tempHome&&!overlaps(tempHome.x,tempHome.y,areas)&&tempHome.y<=ceiling)return tempHome;
 for(const left of [x,8])for(let y=ceiling;y>=8;y-=8){if(!overlaps(left,y,areas))return {x:left,y,face:left===x?-1:1};}
 return {x,y:ceiling,face:-1};
}
function protectedRects(){return [...document.querySelectorAll('#studio .primary:not(:disabled),#studio :is(input:not([type=hidden]),textarea),.diy-hud,#studio-notice.visible')].map(n=>n.getBoundingClientRect()).filter(r=>r.width&&r.height&&r.top<vh()&&r.bottom>0);}
function overlaps(x,y,rects){return rects.some(r=>x<r.right+16&&x+size.w>r.left-16&&y<r.bottom+16&&y+size.h>r.top-16);}
function resetDock(){if(!visible||chatOpen)return;freezeWalk();tempHome=null;anchor=null;stick=null;const p=dock();place(p.x,p.y);placeBubble();}
let lastTouch=null;
document.addEventListener('click',e=>{const b=e.target.closest('#studio button[data-do]');if(b)lastTouch={do:b.dataset.do,val:b.dataset.val||''}},true);
function targetEl(t){
 if(t==='touch'){if(!lastTouch)return null;return document.querySelector('#studio [data-do="'+CSS.escape(lastTouch.do)+'"][data-val="'+CSS.escape(lastTouch.val)+'"]')}
 if(t.startsWith('tile:'))return document.querySelector('#studio .pantry [data-do="ingredient"][data-val="'+CSS.escape(t.slice(5))+'"]');
 if(t.startsWith('sel:'))return document.querySelector(t.slice(4));
 const sel=targets[t];return sel?document.querySelector('#studio '+sel):null;
}
const targetList=t=>[...new Set([...(Array.isArray(t)?t:[t]),'touch'])].filter(Boolean);
// 站在控件旁边。左栏的东西：页边够宽就站左边空白处，不够就站在两栏之间的过道上；右栏同理。
// 目标给的是一串候选，挑第一个在屏幕里的；全都不在屏幕里，才回角落，并在气泡里给“带我去”。
function visibleRect(el){const r=el.getBoundingClientRect();return r.bottom<70||r.top>vh()-50||r.width===0?null:r}
function onScreen(){return pos.x>-size.w*.3&&pos.x<vw()-size.w*.7&&pos.y>40&&pos.y<vh()-size.h*.5}
function spotFor(t){
 measure();
 if(chatOpen)return {...dock()};
 // v26：“就在这儿说”的话（比如进甜品页的招呼）不再先跑回角落
 if(t==='self'||(Array.isArray(t)&&t[0]==='self')){if(visible&&!entering&&onScreen())return {x:pos.x,y:pos.y,face};return homeSpot()}
 const list=targetList(t);let el=null,r=null,first=null;
 for(const k of list){const e=targetEl(k);if(!e)continue;first=first||{e,k};const rr=visibleRect(e);if(rr){el=e;r=rr;break}}
 if(!el){if(!first)return {...dock()};const fr=first.e.getBoundingClientRect();return {...dock(),off:true,above:fr.bottom<70,offTarget:first.k}}
 const W=size.w,H=size.h,w=vw(),h=vh();
 // v24：案板和餐桌上，找一块不挡按钮的空地
 if(!narrow.matches&&!el.closest('#diy-root'))return freeSpot(el);
 if(narrow.matches){const d=dock();return {x:Math.min(Math.max(8,r.left+r.width/2-W/2),w-W-8),y:d.y,face:r.left+r.width/2<w/2?-1:1}}
 if(el.matches('#studio .diy-vessel')){
  // 站在画出来的器皿左边，挨着它（杯子窄，盘子宽）
  const frac=el.classList.contains('is-cup')?.3:el.classList.contains('is-pot')?.05:.04;
  return {x:Math.max(8,r.left+r.width*frac-W*.78),y:Math.min(Math.max(64,r.bottom-H-4),h-H-8),face:1,el};
 }
 // 食材格：走到这一格的右下角，面朝它；最右一列就站在旁边的过道上
 if(el.matches('#studio .pantry [data-do="ingredient"], #studio .diy-tile, #studio .diy-food')){
  const box=el.closest('.pantry,.diy-tray,.diy-stage')?.getBoundingClientRect()||r;
  const lastCol=r.right+r.width*.6>box.right;
  return {x:lastCol?r.right-W*.15:r.right-W*.42,y:Math.min(Math.max(64,r.bottom-H+8),h-H-8),face:-1,el};
 }
 const card=el.closest('.pantry,.prep-card,.preview-card,.for-whom,.diy-stage,.diy-tray,.diy-rack')||el,cr=card.getBoundingClientRect();
 const inLeft=!!el.closest('.bench-left,.diy-tray-side');
 const feet=r.top+Math.min(r.height,110),y=Math.min(Math.max(64,feet-H),h-H-8);
 if(inLeft){
  if(cr.left>=W*.78)return {x:cr.left-W*.82,y,face:1,el};
  return {x:cr.right-W*.2,y,face:-1,el};
 }
 if(w-cr.right>=W*.78)return {x:cr.right-W*.18,y,face:-1,el};
 return {x:cr.left-W*.8,y,face:1,el};
}
// 平常慢慢走；路远或者主要是上下挪时，换成一蹦一跳的小跑。起步和停下都放缓，不会“嗖”一下过去。
function walkTo(spot,done,fast){
 if(!chatOpen&&!dragging&&!spot.explicit&&!rest){spot=dock();anchor=null;stick=null;}
 const dx=spot.x-pos.x,dy=spot.y-pos.y,dist=Math.hypot(dx,dy);
 clearTimeout(walkTimer);clearInterval(frameTimer);wrap.classList.remove('is-hopping');
 if(reduced.matches||dist<6||!visible){
  wrap.style.transition=reduced.matches&&visible&&dist>=6?'opacity .25s':'none';
  face=spot.face??face;place(spot.x,spot.y);walking=false;wrap.classList.remove('is-walking');done?.();return;
 }
 const hop=dist>340||(Math.abs(dy)>Math.abs(dx)*1.3&&dist>110);
 const ms=fast?Math.round(Math.max(300,Math.min(1100,dist/520*1000))):Math.round(Math.max(420,Math.min(hop?2800:3600,dist/(hop?290:165)*1000)));
 face=Math.abs(dx)<8?(spot.face??face):(dx<0?-1:1);
 walking=true;wrap.classList.add('is-walking');if(hop)wrap.classList.add('is-hopping');bubble.hidden=true;
 const seq=hop?['pass','step']:WALK;let k=0;setPose(seq[0]);
 frameTimer=setInterval(()=>{k=(k+1)%seq.length;setPose(seq[k])},hop?200:175);
 wrap.style.transition='transform '+ms+'ms cubic-bezier(.42,0,.32,1)';
 place(spot.x,spot.y);
 walkTimer=setTimeout(()=>{clearInterval(frameTimer);walking=false;wrap.classList.remove('is-walking','is-hopping');face=spot.face??face;wrap.style.setProperty('--face',face);setPose('turn');walkTimer=setTimeout(()=>{done?.()},160)},ms);
}
// 案板上选食材时，看山的“家”在食材篮旁边；别的页面或篮子滚出屏幕时才回角落。
function pantryTiles(){return [...document.querySelectorAll('#studio .pantry [data-do="ingredient"]')].filter(e=>visibleRect(e))}
function homeSpot(){return dock();}
function goHome(){anchor=null;walkTo(homeSpot(),()=>{setPose(chatOpen?'release':'front');if(!current)setMood(pref.quiet?'quiet':'')})}

// ---------- 说话 ----------
function busy(){return !!bsz||catching||Date.now()<busyUntil||!!document.querySelector('dialog[open]')||!!dragging||!!bdrag?.moved}
function enqueue(msgs,preempt){
 const now=Date.now();
 const fresh=msgs.filter(m=>m&&m.text&&!(spoken.get(m.key)&&now-spoken.get(m.key)<180000));
 if(preempt&&fresh.length&&!chatOpen&&!pref.quiet){queue=[];if(current){clearTimeout(hideTimer);bubble.hidden=true;current=null}}
 for(const m of msgs){
  if(!m||!m.text)continue;
  const last=spoken.get(m.key);if(last&&now-last<180000)continue;
  spoken.set(m.key,now);if(m.tipId)shownTips.add(m.tipId);
  const entry=addLog({...m,who:'kanshan'});
  if(chatOpen){react(entry);continue}
  if(narrow.matches){unread++;showBadge();continue}
  if(pref.quiet){if(!String(m.key).startsWith('hello')){unread++;showBadge();nudge()}continue}
  queue.push(entry);
 }
 queue=queue.slice(-3);pump();
}
function react(entry){setMood(entry.mood);setPose(entry.pose||'release');clearTimeout(hideTimer);hideTimer=setTimeout(()=>{if(chatOpen){setPose('release');setMood('')}},2600)}
function pump(){
 if(current||!queue.length||!visible||entering)return;
 if(busy()){clearTimeout(pump.t);pump.t=setTimeout(pump,700);return}
 if(play)stopPlay();if(rest&&!pref.quiet){autoRest=false;pack()}
 const entry=queue.shift();current=entry;clearTimeout(homeTimer);
 const spot=spotFor(entry.target);
 anchor=spot.off?null:targetList(entry.target);
 const stay=spot.off&&onScreen()&&!narrow.matches;
 walkTo(stay?{x:pos.x,y:pos.y,face}:spot,()=>{if(current!==entry)return;setPose(entry.pose||'release');setMood(entry.mood);showBubble(entry,spot);pointAt(spot.el);if(spot.el)stickTo(spot.el);hideMurmur();
  if(pendingWork){const w=pendingWork;pendingWork=null;playWork(w.kind,w.data,()=>{if(current===entry)setPose(entry.pose||'release')})}});
}
function actionButtons(entry,dish,limit=3){
 return (entry.actions||[]).slice(0,limit).map((a,i)=>{
  if(a.href)return '<a class="pet-act is-link" href="'+esc(a.href)+'" target="_blank" rel="noopener noreferrer">'+esc(a.label)+' ↗</a>';
  const st=KC.actionState(a.patch,dish,cfg.ctx());
  return '<button type="button" class="pet-act'+(i===0?' is-main':'')+'" data-pet-act="'+entry.id+':'+i+'"'+(st?' disabled title="'+esc(st)+'"':'')+'>'+esc(st||a.label)+'</button>';
 }).join('');
}
function msgBody(entry,dish,inLog){
 const head=entry.from==='rule'?'<small class="pet-src">看山搭配规则</small>':entry.from==='zhihu'?'<small class="pet-src">知乎经验'+(entry.author?' · '+esc(entry.author):'')+'</small>':'';
 const title=entry.title?'<b class="pet-title">'+esc(entry.title)+'</b>':'';
 const chips=(entry.chips||[]).length?'<span class="pet-chips">'+entry.chips.map(c=>'<i>'+esc(c)+'</i>').join('')+'</span>':'';
 let list='';
 if(entry.list?.length){
  list='<ol class="pet-list">'+entry.list.map((s,i)=>{const st=KC.actionState(entry.actions[i]?.patch,dish,cfg.ctx());return '<li><div>'+(s.tag?'<em class="pet-kind is-'+esc(s.tagKind||'in')+'">'+esc(s.tag)+'</em>':'')+'<b>'+esc(s.label)+'</b>'+(s.note?'<small>（'+esc(s.note)+'）</small>':'')+'<span class="pet-chips">'+s.chips.map(c=>'<i>'+esc(c)+'</i>').join('')+'</span><p>'+esc(s.why)+'</p></div><button type="button" class="pet-act" data-pet-act="'+entry.id+':'+i+'"'+(st?' disabled':'')+'>'+(st?esc(st):({swap:'换上',split:'重组',keep:'用这版',meal:'放到备菜台'})[s.mode]||'加上')+'</button></li>'}).join('')+'</ol>'+
   (entry.more?'<button type="button" class="pet-act is-link" data-pet-ui="pairsMore">换一组 ↻</button>':'');
 }
 // v24：举一反三——这盘为什么成立，同一个道理还能配谁
 const lesson=entry.lesson?'<p class="pet-lesson"><b>这盘的道理：'+esc(entry.lesson.name)+'</b>'+esc(entry.lesson.text)+'</p>':'';
 const agent = entry.agent;
 const actions = (agent?.traces || []).map(t=>({
   '读案板':'看了你选的食材','读甜品台':'看了甜品台配方','实时搜索知乎':'搜了知乎回答','知乎直答':'询问知乎直答',
   '核对可用做法':'核对厨房做法','查本地知乎摘记':'翻了本机摘记','确认偏好':'确认你的口味'
 })[t]).filter(Boolean);
 const tag = {local:agent?.traces?.includes('读甜品台')?'甜品台配方':'本机经验',model:'看山回答',zhihu:'知乎资料'};
 const agentInfo = agent && tag[agent.route] ? '<small class="pet-src">'+tag[agent.route]+'</small>' : '';
 const record = actions.length ? '<details class="pet-refs" data-pet-detail="trace"><summary>看山是怎么找的</summary><ol>'+actions.map(t=>'<li>'+t+'</li>').join('')+'</ol></details>' : '';
 const cite=(c,label)=>'<a class="pet-cite" href="'+esc(c.source.url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' · '+esc((c.source.author?c.source.author+' · ':'')+c.source.title)+' ↗</a>'+(label==='知乎来源'&&typeof c.quote==='string'&&c.quote.trim()?'<details class="pet-proof"><summary>查看依据原句</summary><blockquote>'+esc(c.quote)+'</blockquote></details>':'');
 const sourceGroup=(items,label,key)=>{
  const links=(items||[]).map(c=>cite(c,label)).join('');
  return items?.length>1?'<details class="pet-refs" data-pet-detail="'+key+'"><summary>'+items.length+' 条'+label+'</summary>'+links+'</details>':links;
 };
 const refs=agent ? sourceGroup(agent.refs,'知乎来源','sources')+sourceGroup(agent.related,'相关阅读','related')+
  (entry.agent.prompts||[]).map(q=>'<button type="button" class="pet-act" data-do="askPreset" data-val="'+esc(q)+'">'+esc(q)+'</button>').join('') : '';
 return head+agentInfo+title+'<p>'+esc(entry.text)+'</p>'+refs+record+chips+lesson+list+(entry.moreCheck?'<button type="button" class="pet-act is-link" data-pet-ui="checkMore">换一个角度</button>':'')+(entry.list?.length?'':'<div class="pet-acts">'+actionButtons(entry,dish,inLog?3:2)+'</div>');
}
let bubbleEntry=null;
function besideSpot(el){
 measure();const r=el.getBoundingClientRect(),W=size.w,H=size.h;
 const y=Math.min(Math.max(64,r.top+r.height/2-H*.62),vh()-H-8);
 if(r.left-W*.8>=6)return {x:r.left-W*.8,y,face:1,el};
 if(vw()-r.right>=W*.75)return {x:r.right-W*.15,y,face:-1,el};
 return {x:Math.min(Math.max(6,r.left+r.width/2-W/2),vw()-W-6),y:Math.min(r.bottom-H*.3,vh()-H-8),face:-1,el};
}
function showBubble(entry,spot){
  if(narrow.matches)return;
  if(!pref.quiet&&entry.id!==-1){
   const mood=['happy','cheer'].includes(entry.mood)?'happy':['worry','alert'].includes(entry.mood)?'sad':'normal';
   window.KitchenSound?.voice?.(mood);
  }
 const dish=cfg.dish();
 bubble.innerHTML='<button type="button" class="pet-bubble-body" data-pet-ui="open" aria-label="打开看山聊天"><span class="pet-bubble-copy">'+esc(entry.text)+'</span></button>';
 bubble.dataset.mood=entry.mood||'';bubble.dataset.from=entry.from||'';bubbleEntry=entry;
 bubble.hidden=false;bubble.classList.remove('is-in');void bubble.offsetWidth;bubble.classList.add('is-in');
 placeBubble();setTimeout(realign,160);
 clearTimeout(hideTimer);hideTimer=setTimeout(()=>hideBubble(),4000);
}
// v26：气泡可以拉大拉小（右下角），大小记住，下次的气泡也用这个大小
const BMIN={w:220,h:118};
function bubbleSize(){const z=pref.bsize;if(!z)return null;return {w:Math.round(Math.max(BMIN.w,Math.min(z.w,vw()-24,640))),h:Math.round(Math.max(BMIN.h,Math.min(z.h,vh()-24)))}}
function placeBubble(){
 if(bubble.hidden||bdrag?.moved||bsz)return;measure();
 const width=Math.min(260,vw()-24);bubble.style.width=width+'px';bubble.style.height='auto';
 const x=Math.max(8,Math.min(pos.x+size.w-width,vw()-width-8)),y=Math.max(8,pos.y-bubble.offsetHeight-4);
 bubble.style.transform='translate3d('+x+'px,'+y+'px,0)';bubble.dataset.side='above';bubble.style.setProperty('--tail',Math.min(width-14,Math.max(14,pos.x+size.w/2-x))+'px');
}
function realign(){
 if(walking||dragging||chatOpen)return;const t=current?.target||anchor;if(!t)return;
 const s=dock();if(Math.abs(s.x-pos.x)+Math.abs(s.y-pos.y)<3){placeBubble();return}
 wrap.style.transition=reduced.matches?'none':'transform .25s ease-out';face=s.face;place(s.x,s.y);placeBubble();
}
let pointed=null;
function pointAt(el){pointed?.classList.remove('pet-pointing');pointed=el&&el.matches('#studio .pantry [data-do="ingredient"], #studio .diy-tile')?el:null;pointed?.classList.add('pet-pointing')}
function hideBubble(keepQueue){
 pointAt(null);
 clearTimeout(hideTimer);if(bubble.hidden&&!current)return;
 bubble.hidden=true;const was=current;current=null;
 if(!keepQueue){
  setMood(pref.quiet?'quiet':'');if(!walking)setPose('front');clearTimeout(pump.t);pump.t=setTimeout(()=>{if(queue.length)pump()},700);
  // v22：说完就待在原地，不再走回角落
 }
}
function showBadge(){badge.hidden=!unread;badge.textContent=unread>9?'9+':String(unread)}

// 便签保留同一个节点。重绘案板不会抢走输入框焦点。
let slipMode='board', slipKey='', answerText='', answerRefs=[], appliedHint='', lastCard='';
const card=chat.querySelector('.pet-card'), question=chat.querySelector('#ask-query');
function addLog(m){const e={...m,id:++seq,time:Date.now()};log.push(e);if(log.length>40)log.shift();return e}
function refresh(){
 if(!chatOpen)return;
 const d=cfg.dish(),ctx=cfg.ctx(),key=JSON.stringify([ctx.room,d,ctx.people]);
 if(key!==slipKey){slipMode='board';slipKey=key;answerText='';answerRefs=[]}
 chat.querySelector('.pet-quick').hidden=!ctx.onBoard;
 const names=(d.items||[]).map(i=>window.KitchenDesign.ingredients[i.id]?.name||i.id);
 chat.querySelector('.pet-status').textContent=names.length?'正在看：'+names.join('、'):'等你在案板挑食材';
 const bell=chat.querySelector('.pet-bell');bell.setAttribute('aria-pressed',String(!!pref.quiet));bell.title=pref.quiet?'唤醒看山':'开启免打扰';
 let model;
 if(slipMode==='answer'){
  const response=cfg.askResponse();
  model={tag:'看山回信',text:answerText||'我来看看这道菜。',extra:(answerText?'<details><summary>读完整回答</summary><p>'+esc(answerText)+'</p>'+answerRefs.filter(r=>/^https?:/.test(r.url||'')).map(r=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(r.url)+'">'+esc(r.title||r.url)+'</a>').join('')+'</details>':'')+(response?'<div id="ask-response">'+response+'</div>':'')};
 }else if(slipMode==='applied')model={tag:'已用到案板',text:answerText,extra:appliedHint?'<small>'+esc(appliedHint)+'</small>':''};
 else model=cfg.slipModel(slipMode);
 const html='<span class="pet-tag">'+esc(model.tag)+'</span><p class="pet-card-text">'+esc(model.text)+'</p>'+(model.extra||'')+(model.actions?.length?'<div class="slip-choices">'+model.actions.map(a=>'<button type="button" class="'+(a.primary?'pet-apply':'slip-chip')+'" data-slip-action="'+esc(a.id)+'">'+esc(a.label)+'</button>').join('')+'</div>':'');
 if(html!==lastCard){card.innerHTML=html;lastCard=html;card.parentElement.scrollTop=0}
 for(const b of chat.querySelectorAll('[data-slip]'))b.setAttribute('aria-pressed',String(b.dataset.slip===slipMode));
}
function sendQuestion(){
 const text=question.value.trim();if(!text)return;
 cfg.ask(text);
}
chat.addEventListener('click',e=>{
 const mode=e.target.closest('[data-slip]'),action=e.target.closest('[data-slip-action]');
 if(mode){slipMode=mode.dataset.slip;refresh()}
 if(action){
  const result=cfg.slipAction(action.dataset.slipAction);
  if(result){slipMode='applied';answerText=result.message;answerRefs=[];appliedHint=result.hint}
  refresh();
 }
 if(e.target.closest('.pet-send'))sendQuestion();
});
question.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();sendQuestion()}});
let chatOpener=null;
function openChat(focusAsk,opener){
 if(!visible&&!opener)return;
 if(opener&&!pref.quiet)window.KitchenSound?.voice?.('normal');
 if(!chatOpen){
  chatOpener=opener||body;
  if(visible)pack();
  chatOpen=true;chat.hidden=false;visibleChatViewport();body.setAttribute('aria-expanded','true');
  document.querySelector('.mast-chat')?.setAttribute('aria-expanded','true');
  hideBubble(true);queue=[];unread=0;showBadge();refresh();
  if(visible)requestAnimationFrame(()=>{if(visible&&chatOpen)walkTo(dock(),()=>setPose('release'))});
 }
 (focusAsk?question:chat.querySelector('.pet-close')).focus({preventScroll:true});
}
function closeChat(restoreFocus=true){
 if(!chatOpen)return;
 chatOpen=false;chat.hidden=true;body.setAttribute('aria-expanded','false');
 const headerButton=document.querySelector('.mast-chat');
 headerButton?.setAttribute('aria-expanded','false');
 window.KitchenSound?.thinking?.(false,'pet-ask');
 if(visible){if(pref.quiet)startRest(lastRest||undefined);else{resetDock();setPose('front')}}
 if(restoreFocus)(narrow.matches||chatOpener!==body?headerButton:body)?.focus({preventScroll:true});
 chatOpener=null;
}
window.addEventListener('hashchange',()=>closeChat(false));

// ---------- 动作 ----------
function act(id,idx){
 const e=log.find(x=>x.id===Number(id))||(current?.id===Number(id)?current:null);
 const a=e?.actions?.[Number(idx)];if(!a)return;
 if(a.patch?.op==='chat'){openChat(true);return}
 if(a.patch?.op==='ok'){hideBubble();return}
 if(a.patch?.op==='nav'){hideBubble();location.hash='#'+a.patch.val;return}
 if(a.patch?.op==='click'){hideBubble();document.querySelector(a.patch.sel)?.click();return}
 if(KC.actionState(a.patch,cfg.dish(),cfg.ctx()))return;
 hideBubble(true);current=null;
 setPose('cheer');setMood('cheer');
 if(a.patch?.tip)shownTips.add(a.patch.tip);
 cfg.apply(a.patch);
}
let checkTurn=0;
function command(kind){
 const dish=cfg.dish(),ctx={...cfg.ctx(),shownTips};
 if(kind==='mealPair'&&window.KitchenMealPair){const m=window.KitchenMealPair.suggest(dish,ctx);m.key+=':'+Date.now();enqueue([m]);return}
 if(kind==='pairs'||kind==='pairsMore'){if(kind==='pairsMore')pairOffset++;else pairOffset=0;const m=KC.pairs(dish,ctx,pairOffset);m.key+=':'+Date.now();enqueue([m]);return}
 if(kind==='check'||kind==='checkMore'){
  const choices=KC.check(dish,ctx);if(!choices.length)return;
  if(dish?.items?.length){const plan=window.KitchenDesign.makePlan(dish,ctx.people||2),first=plan.steps?.find(s=>!s.gap&&s.text);
   if(first)choices.push({key:'check-first-step',mood:'calm',pose:'release',title:'从第一步看这道菜',text:first.text,actions:[]});}
  checkTurn=kind==='check'?0:(checkTurn+1)%choices.length;
  enqueue([{...choices[checkTurn],moreCheck:choices.length>1,key:choices[checkTurn].key+':'+Date.now()}]);return;
 }
 if(kind==='zhihu'){enqueue(KC.zhihu(dish,ctx).map(m=>({...m,key:m.key+':'+Date.now()})));return}
}
document.addEventListener('click',e=>{
 const actBtn=e.target.closest('[data-pet-act]');
 if(actBtn&&(bubble.contains(actBtn)||chat.contains(actBtn))){const [id,i]=actBtn.dataset.petAct.split(':');act(id,i);return}
 const ui=e.target.closest('[data-pet-ui]');
 if(ui&&(bubble.contains(ui)||chat.contains(ui))){
  const k=ui.dataset.petUi;
   if(k==='close')closeChat();
  else if(k==='open'){hideBubble(true);current=null;openChat(false)}
  else if(k==='dismiss')hideBubble();
  else if(k==='unpin'){bubblePin=null;placeBubble();body.focus({preventScroll:true})}
  else if(k==='quiet'){setQuiet(!pref.quiet,true)}
  else if(k==='laterAdd'){const x=window.KitchenLater.list().find(i=>i.id===ui.dataset.id);if(x)cfg.apply({op:'add',id:x.id,cut:x.cut,method:x.method})}
  else if(k==='laterDrop'){window.KitchenLater.take(ui.dataset.id);refresh()}
  else if(k==='dropNeed'){window.KitchenNeeds.drop(ui.dataset.need);cfg.needsChanged?.();refresh()}
  else if(k==='look'){const entry=bubbleEntry||current||log.at(-1),t=entry?.target,tl=targetList(t).filter(x=>x!=='touch');hideBubble(true);const el=tl.map(targetEl).find(Boolean);if(el){el.scrollIntoView({block:'center',behavior:reduced.matches?'auto':'smooth'});setTimeout(()=>{const s=besideSpot(el);anchor=null;tempHome={x:s.x,y:s.y,face:s.face};walkTo({...s,explicit:true},()=>{setPose(entry?.pose||'release');stickTo(el);if(entry){current=entry;showBubble(entry,{...s,off:false})}})},reduced.matches?30:520)}}
  else command(k);
 }
});
body.addEventListener('click',e=>{if(suppressClick){suppressClick=false;e.preventDefault();return}if(!pref.quiet)window.KitchenSound?.voice?.('normal');chatOpen?closeChat():openChat(false)});
chat.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();closeChat()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!bubble.hidden&&!chatOpen)hideBubble()});

// v25：气泡可以拖开。按住气泡（案板页上按住顶上那道小横条）拖到哪，就放在哪；之后的气泡也出现在那儿。
function clampBubble(x,y,bw,bh){return {x:Math.round(Math.max(6,Math.min(x,vw()-bw-6))),y:Math.round(Math.max(6,Math.min(y,vh()-bh-6)))}}

const chatHead=chat.querySelector('.pet-head');
let chatPosition=null, chatDrag=null;
function positionChat(){
 if(!chatPosition||chat.hidden)return;
 chat.classList.add('is-floating');
 const viewport=window.visualViewport;
 const left=viewport?.offsetLeft||0, top=viewport?.offsetTop||0;
 const right=left+(viewport?.width||vw()), bottom=top+(viewport?.height||vh());
 const tray=document.querySelector('#studio:not([hidden]) .tray-bar:not(.is-folded)');
 const trayTop=tray?.getBoundingClientRect().top;
 const floor=trayTop>top&&trayTop<bottom?trayTop-(vw()>760?16:6):bottom-8;
 const x=Math.max(left+8,Math.min(chatPosition.x,right-chat.offsetWidth-8));
 const y=Math.max(top+8,Math.min(chatPosition.y,floor-chat.offsetHeight));
 chat.style.setProperty('--pet-chat-x',x+'px');
 chat.style.setProperty('--pet-chat-y',y+'px');
}
function resetChatPosition(){
 chatPosition=null;
 chat.classList.remove('is-floating');
 chat.style.removeProperty('--pet-chat-x');
 chat.style.removeProperty('--pet-chat-y');
 if(visible&&chatOpen)walkTo(dock());
}
function visibleChatViewport(){
 const v=window.visualViewport;
 chat.style.setProperty('--pet-key-height',(v?.height||window.innerHeight)+'px');
 chat.style.setProperty('--pet-key-inset',Math.max(0,window.innerHeight-(v?.height||window.innerHeight)-(v?.offsetTop||0))+'px');
 positionChat();
}
window.visualViewport?.addEventListener('resize',visibleChatViewport);
window.visualViewport?.addEventListener('scroll',visibleChatViewport);
new ResizeObserver(positionChat).observe(chat);
chatHead.addEventListener('pointerdown',event=>{
 if(event.button!==0||!event.isPrimary||event.target.closest('button'))return;
 const rect=chat.getBoundingClientRect();
 chatDrag={id:event.pointerId,x:event.clientX,y:event.clientY,left:rect.left,top:rect.top};
 chatHead.setPointerCapture(event.pointerId);
});
chatHead.addEventListener('pointermove',event=>{
 if(chatDrag?.id!==event.pointerId||chat.hidden)return;
 const dx=event.clientX-chatDrag.x,dy=event.clientY-chatDrag.y;
 if(!chatDrag.moved&&Math.hypot(dx,dy)<5)return;
 chatDrag.moved=true;
 chat.classList.add('is-chat-dragging');
 chatPosition={x:chatDrag.left+dx,y:chatDrag.top+dy};
 positionChat();
});
chatHead.addEventListener('lostpointercapture',()=>{
 const moved=chatDrag?.moved;
 chatDrag=null;
 chat.classList.remove('is-chat-dragging');
 if(moved&&visible&&chatOpen)walkTo(dock());
});
chatHead.addEventListener('dblclick',event=>{if(!event.target.closest('button'))resetChatPosition()});
chatHead.addEventListener('keydown',event=>{
 if(event.target!==chatHead)return;
 if(event.key==='Home'){event.preventDefault();resetChatPosition();return;}
 const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
 if(!direction)return;
 event.preventDefault();
 const rect=chat.getBoundingClientRect();
 chatPosition={x:rect.left+direction[0]*24,y:rect.top+direction[1]*24};
 positionChat();
 if(visible&&chatOpen)walkTo(dock());
});
// 拖着走：拖到哪就在哪安家（只在电脑上）
body.addEventListener('pointerdown',e=>{if(e.button!==0||!e.isPrimary)return;freezeWalk();dragging={id:e.pointerId,sx:e.clientX,sy:e.clientY,ox:pos.x,oy:pos.y,moved:false};body.setPointerCapture(e.pointerId)});
body.addEventListener('pointermove',e=>{
 if(!dragging||e.pointerId!==dragging.id)return;const dx=e.clientX-dragging.sx,dy=e.clientY-dragging.sy;
 if(!dragging.moved&&Math.hypot(dx,dy)<6)return;
 if(!dragging.moved){dragging.moved=true;dragging.rest=rest;if(rest){clearTimeout(restTimer);rest=null;delete wrap.dataset.rest;restEl.classList.remove('is-in');restEl.innerHTML=''}hideBubble(true);wrap.style.transition='none';setPose('lift');wrap.classList.add('is-held')}
 place(Math.max(0,Math.min(vw()-size.w,dragging.ox+dx)),Math.max(0,Math.min(vh()-size.h,dragging.oy+dy)));
});
function releasePet(e){
 if(!dragging||e.pointerId!==dragging.id)return;const d=dragging;dragging=null;wrap.classList.remove('is-held');
 if(d.moved){suppressClick=e.type==='pointerup';anchor=null;tempHome={x:pos.x,y:pos.y,face};
  const bar=document.querySelector('#studio:not([hidden]) .tray-bar');
  if(overlaps(pos.x,pos.y,protectedRects())||(bar&&pos.y+size.h>Math.min(bar.getBoundingClientRect().top,bar.querySelector('.tray-toggle').getBoundingClientRect().top)-16)){resetDock();return;}
  if(pref.quiet){const k=d.rest||pickRest();setTimeout(()=>{const sp=restSpot(k);walkTo(sp,()=>{if(pref.quiet&&!chatOpen)unpack(k)})},250);return}
  setPose('cheer');setTimeout(()=>{if(!walking&&!current)setPose('front')},700);pump()}
}
body.addEventListener('pointerup',releasePet);body.addEventListener('pointercancel',releasePet);

// 你在动手时，看山先别说话
document.addEventListener('pointerdown',e=>{if(e.target.matches?.('input[type=range]'))busyUntil=Date.now()+60000});
document.addEventListener('pointerup',()=>{if(busyUntil-Date.now()>2000)busyUntil=Date.now()+1200});
document.addEventListener('input',e=>{if(e.target.matches?.('textarea,input[type=text],input[type=search],input[type=number]')&&!chat.contains(e.target))busyUntil=Date.now()+1500});

// 跟着页面滚动：控件还在屏幕里就贴着它，滚出去了就走回角落
let raf=0;
let homeAfterScroll=0;
function follow(){
 raf=0;if(!visible||walking||dragging)return;
 if(!chatOpen){const p=dock();place(p.x,p.y);placeBubble();return;}
 // v24：贴着刚才那个控件一起滚；它滚出屏幕了，停手后再找附近的空地
 if(stick&&!chatOpen&&!rest&&!narrow.matches){
  const r=stick.el.isConnected?visibleRect(stick.el):null;
  if(r){wrap.style.transition='none';place(Math.max(6,Math.min(r.left+stick.dx,vw()-size.w-6)),Math.max(68,Math.min(r.top+stick.dy,vh()-size.h-6)));placeBubble();return}
  stick=null;clearTimeout(homeAfterScroll);homeAfterScroll=setTimeout(()=>{if(!walking&&!dragging&&!chatOpen&&!rest){if(current){const s=spotFor(current.target);walkTo(s,()=>{stickTo(s.el);placeBubble()},true)}else goHome()}},280);return;
 }
 if(anchor){const s=spotFor(anchor);if(s.off){anchor=null;if(!current)goHome();else walkTo(dock(),()=>{placeBubble()});return}wrap.style.transition='none';face=s.face;place(s.x,s.y)}
 else if(!current&&!chatOpen&&!rest){const x=Math.max(8,Math.min(pos.x,vw()-size.w-8)),y=Math.max(64,Math.min(pos.y,vh()-size.h-8));if(x!==pos.x||y!==pos.y){wrap.style.transition='none';place(x,y)}}
 placeBubble();
}
addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(follow)},{passive:true});
addEventListener('resize',()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(chatOpen){visibleChatViewport();walkTo(dock())}else follow()})});

// 闲着的时候偶尔走到自己喜欢的那样食材旁边推荐一句（至少隔 90 秒，安静模式下不聊）。
let lastChat=0;
const nm=id=>window.KitchenDesign.ingredients[id]?.name||id;
function dayLine(){const h=new Date().getHours();return h<10?'早饭吃了吗？':h>=11&&h<13?'午饭时间到。':h>=17&&h<20?'晚饭想好了吗？':h>=22||h<5?'这么晚还在想吃的。':''}
function pantryIdea(dish,tiles){
 const items=dish.items||[],ctx=cfg.ctx();
 if(items.length&&!window.KitchenSweet?.active(dish)){
  const route=window.KitchenPairing.pairingRoute(dish,ctx.profile);
  return {key:'idle-current:'+items.map(i=>i.id).join(),mood:route.blocked?'alert':'happy',pose:'release',from:'rule',target:'art',
   title:route.label,text:route.why,actions:route.blocked?[]:[{label:'用这版做法',patch:route.patch}]};
 }
 if(!items.length&&!window.KitchenSweet?.active(dish)){
  const eligible=tiles.filter(t=>window.KitchenPairing.allowed(t.dataset.val,dish,ctx.profile));if(!eligible.length)return null;
  const pick=eligible[Math.floor(Math.random()*eligible.length)].dataset.val;
  return {key:'idle-pick:'+pick,mood:'happy',pose:'lower',target:['tile:'+pick],
   text:dayLine()+window.KitchenPairing.traitFor?.(((cfg.dish()||{}).items||[]).find(i=>i.id===pick)||{id:pick},window.KitchenVessel.vesselOf(cfg.dish()||{}))+'。从它开始？',actions:[{label:'从'+nm(pick)+'开始',patch:{op:'add',id:pick}}]};
 }
 return null;
}

// ---------- v22：不乱跑；闲着自己找乐子 ----------
// 你在操作时，看山原地不动，只在要说话时走过去，说完就待在原地，不再四处巡逻。
// 超过 5 秒没点桌面：原地玩小把戏，七种轮着来、不连着重复；玩了一分钟左右自己安静下来，接着看书、写作业或睡觉。
// 你一点桌面，它马上停下手里的事，转过来看你。
let lastInput=Date.now(),play=null,playTimers=[],playFrom=0,nextPlayAt=0,lastPlay='',autoRest=false,playFace=1;
const note=(x,y,d)=>'<i class="play-note" style="left:'+x+'%;top:'+y+'%;--d:'+d+'s">♪</i>';
const PLAY={
 juggle:{label:'抛小番茄',ms:6200,frames:[['lift',560],['cheer',560]],
  props:'<svg class="prop play-ball b1" viewBox="0 0 30 30"><circle cx="15" cy="17" r="11" fill="#e0483a"/><path d="M10 7q5 4 10 0M15 6v5" stroke="#3f7a3a" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="11" cy="14" rx="3" ry="2" fill="#fff" opacity=".5"/></svg><svg class="prop play-ball b2" viewBox="0 0 30 30"><circle cx="15" cy="17" r="11" fill="#e0483a"/><path d="M10 7q5 4 10 0M15 6v5" stroke="#3f7a3a" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="11" cy="14" rx="3" ry="2" fill="#fff" opacity=".5"/></svg>'},
 drum:{label:'敲碗打拍子',ms:6000,frames:[['lower',280],['bend',280]],
  props:'<svg class="prop play-bowl" viewBox="0 0 60 30"><path d="M3 6h54q-4 22-27 22T3 6z" fill="#f4ead6" stroke="#8a6a48" stroke-width="2"/><path d="M8 12q22 8 44 0" stroke="#7d9b72" stroke-width="3" fill="none"/></svg><svg class="prop play-spoon" viewBox="0 0 40 40"><path d="M6 34 28 12" stroke="#b08a5a" stroke-width="4" stroke-linecap="round"/><ellipse cx="31" cy="9" rx="6" ry="8" fill="#c9a26e" transform="rotate(45 31 9)"/></svg>'+note(10,6,0)+note(70,0,.7)+note(40,-8,1.4)},
 butterfly:{label:'追蝴蝶',ms:6400,frames:[['lift',800,-1],['turn',800,-1],['lift',800,1],['turn',800,1]],hop:true,
  props:'<svg class="prop play-fly" viewBox="0 0 30 24"><g class="wing"><path d="M15 12Q4 -2 2 8q0 8 13 4z" fill="#f0a33c"/><path d="M15 12Q26 -2 28 8q0 8-13 4z" fill="#e88a2c"/><path d="M15 13Q6 22 9 23q4 1 6-10z" fill="#f2c14e"/><path d="M15 13Q24 22 21 23q-4 1-6-10z" fill="#f2c14e"/></g><path d="M15 6v13" stroke="#3a2a22" stroke-width="2" stroke-linecap="round"/></svg>'},
 stretch:{label:'伸懒腰、打哈欠',ms:5200,frames:[['lift',1700],['front',2400,0,'is-yawning'],['front',1100]],once:true,
  props:'<span class="play-yawn">哈～</span>'},
 bubbles:{label:'吹泡泡',ms:6200,frames:[['release',1400],['front',1400]],
  props:'<svg class="prop play-wand" viewBox="0 0 40 40"><path d="M6 36 24 16" stroke="#7a9a63" stroke-width="3" stroke-linecap="round"/><circle cx="28" cy="11" r="7" fill="none" stroke="#7a9a63" stroke-width="3"/></svg>'+[0,1,2,3,4].map(i=>'<i class="play-bubble" style="--d:'+(i*.9)+'s;--x:'+(i%2?18:-8)+'px"></i>').join('')},
 flip:{label:'颠锅',ms:6000,frames:[['lower',700],['lift',500]],
  props:'<svg class="prop play-pan" viewBox="0 0 80 30"><ellipse cx="30" cy="12" rx="26" ry="8" fill="#3d3d44"/><ellipse cx="30" cy="10" rx="22" ry="5.5" fill="#5a5a64"/><path d="M54 12h24" stroke="#8a6440" stroke-width="6" stroke-linecap="round"/></svg><svg class="prop play-cake" viewBox="0 0 40 20"><ellipse cx="20" cy="10" rx="16" ry="6" fill="#f2c45a" stroke="#c98b2a" stroke-width="2"/><ellipse cx="16" cy="8" rx="5" ry="2" fill="#fff4c4"/></svg>'},
 dance:{label:'跳个小舞',ms:5600,frames:[['cheer',420,1],['lift',420,-1],['turn',420,1],['cheer',420,-1],['release',420,1]],hop:true,
  props:note(4,10,0)+note(78,4,.5)+note(42,-6,1)+note(20,-10,1.5)}
};
const playEl=document.createElement('span');playEl.className='pet-play';playEl.setAttribute('aria-hidden','true');
body.append(playEl);
function pickPlay(){const ks=Object.keys(PLAY).filter(k=>k!==lastPlay);return ks[Math.floor(Math.random()*ks.length)]}
function startPlay(kind){
 const P=PLAY[kind];if(!P)return;
 play=kind;lastPlay=kind;playFace=face;wrap.dataset.play=kind;playEl.innerHTML=P.props;
 playEl.classList.remove('is-in');void playEl.offsetWidth;playEl.classList.add('is-in');
 if(P.hop)wrap.classList.add('is-bouncing');
 const t0=Date.now();let k=0;
 const step=()=>{
  if(play!==kind)return;
  if(Date.now()-t0>=P.ms||(P.once&&k>=P.frames.length)){stopPlay();return}
  const [ps,ms,f,cls]=P.frames[k%P.frames.length];k++;
  setPose(ps);if(f){face=f;wrap.style.setProperty('--face',face)}
  wrap.classList.toggle('is-yawning',cls==='is-yawning');
  playTimers.push(setTimeout(step,ms));
 };
 step();
}
function stopPlay(){
 if(!play)return;
 playTimers.forEach(clearTimeout);playTimers=[];play=null;delete wrap.dataset.play;playEl.innerHTML='';
 wrap.classList.remove('is-bouncing','is-yawning');face=playFace;wrap.style.setProperty('--face',face);
 if(!walking&&!current)setPose('front');
 nextPlayAt=Date.now()+2500+Math.random()*3500;
}
// 玩够了：原地摆出道具，看书 / 写作业 / 睡觉。和“安静一会儿”不同，这时提醒照样会冒气泡，一有动静就收起来。
function goAutoRest(){
 if(rest)return;autoRest=true;stopPlay();
 const kind=pickRest(),k=size.w/96,[l,r]=REST[kind].pad.map(x=>x*k);
 const x=Math.max(8+l,Math.min(pos.x,vw()-size.w-8-r));
 const spot={x,y:pos.y,face:kind==='sleep'?1:face};
 walkTo(spot,()=>{if(autoRest&&!chatOpen&&!dragging&&!current)unpack(kind)});
}
function wake(e){
 const was=!!play||(autoRest&&!!rest);
 stopPlay();
 if(autoRest){autoRest=false;if(rest&&!pref.quiet)pack()}
 playFrom=0;
 if(!was||walking||current||chatOpen||dragging||pref.quiet)return;
 // 转过来看你
 if(e&&Number.isFinite(e.clientX)){face=e.clientX<pos.x+size.w/2?-1:1;wrap.style.setProperty('--face',face)}
 setPose('turn');wrap.classList.remove('is-looking');void wrap.offsetWidth;wrap.classList.add('is-looking');
 setTimeout(()=>{if(!walking&&!current&&!play&&!rest)setPose('front');wrap.classList.remove('is-looking')},900);
}
function onInput(e){
 if(wrap.contains(e.target)||bubble.contains(e.target)||chat.contains(e.target))return;
 lastInput=Date.now();wake(e);
}
document.addEventListener('pointerdown',onInput,true);
document.addEventListener('keydown',onInput,true);
const performing=()=>wrap.classList.contains('is-performing');
function tick(){
 if(narrow.matches||!visible||walking||current||dragging||chatOpen||entering||document.hidden||performing()||work)return;
 if(pref.quiet){if(!rest&&!walking)startRest();return}
 if(busy()||autoRest||play||Date.now()-lastInput<5000)return;
 if(wrap.dataset.tier)return; // 被雷到的时候不玩，专心难受
 const tiles=pantryTiles();
 if(tiles.length&&(cfg.dish().items||[]).length&&Date.now()-lastChat>90000&&Math.random()<.5){const m=pantryIdea(cfg.dish(),tiles);if(m){lastChat=Date.now();enqueue([m]);return}}
 if(!playFrom)playFrom=Date.now();
 if(Date.now()-playFrom>55000+Math.random()*20000){goAutoRest();return}
 if(reduced.matches)return;
 if(Date.now()>=nextPlayAt)startPlay(pickPlay());
}
setInterval(tick,1000);
// 看山挑战：雷霆分档的表情（0 正常、1 皱眉、2 冒汗、3 流泪、4 头顶打雷、5 晕倒），好吃分高时流口水
function feel(o){
 o=o||{};const t=Math.max(0,Math.min(5,o.tier|0));
 if(t)wrap.dataset.tier=String(t);else delete wrap.dataset.tier;
 if(o.drool)wrap.dataset.drool='1';else delete wrap.dataset.drool;
 if(o.paint&&['taste','frown','sweat','tears','storm','faint','drool','stop'].includes(o.paint)){
  if(tastingArt.dataset.wardrobePose!==o.paint){
   tastingArt.dataset.wardrobePose=o.paint;
   tastingArt.innerHTML=window.KitchenCostumeFrame.layers(o.paint,true);
  }
  wrap.dataset.tasting=o.paint;
 }else delete wrap.dataset.tasting;
 if(t||o.drool){stopPlay();if(rest&&!pref.quiet){autoRest=false;pack()}if(!walking&&!current&&!performing())setPose('front');if(t||o.drool)setMood('')}
}
// 鼠标在看山身上停一会儿：被摸头，冒个心
let petTimer=0;
body.addEventListener('mouseenter',()=>{clearTimeout(petTimer);petTimer=setTimeout(()=>{if(walking||current||rest||dragging)return;setMood('love');setPose('cheer')},1100)});
body.addEventListener('mouseleave',()=>{clearTimeout(petTimer);if(wrap.dataset.mood==='love'){setMood('');if(!walking&&!current&&!rest)setPose('front')}});

// ---------- 安静一会儿：看山自己找个地方歇着 ----------
// 三件事轮着做：坐在垫子上看书、在小书桌写作业、盖着毯子在躺椅上睡觉。道具都是现画的 SVG，看山本人还是开场动画那几帧。
// 有新提醒时它会抬头看一眼（睡着时动一动耳朵），提醒都记在聊天记录里，头上显示未读数。点它就醒。
const REST={
 read:{pose:'bend',label:'看书',status:'看山在旁边看书，有提醒会记在这里',pad:[6,24],
  back:'<svg class="prop prop-cushion" viewBox="0 0 120 30"><ellipse cx="60" cy="18" rx="56" ry="11" fill="#6b2f50"/><ellipse cx="60" cy="13" rx="52" ry="9" fill="#8a4468"/><path d="M14 13q46 8 92 0" stroke="#b07592" stroke-width="1.5" fill="none" stroke-dasharray="3 3"/></svg>',
  front:'<svg class="prop prop-book" viewBox="0 0 100 56"><path d="M50 10 6 4v40l44 8 44-8V4z" fill="#244b39"/><path d="M50 12 10 7v34l40 7z" fill="#fffdf3"/><path d="M50 12l40-5v34l-40 7z" fill="#f6f0dc"/><path d="M16 15l28 4M16 21l28 4M16 27l28 4M16 33l20 3M56 19l28-4M56 25l28-4M56 31l28-4" stroke="#b9b29a" stroke-width="1.6" stroke-linecap="round"/><path class="book-leaf" d="M50 12l40-5v34l-40 7z" fill="#fffdf3" stroke="#e2dbc3" stroke-width=".8"/><path d="M50 12v36" stroke="#1b3a2c" stroke-width="1.6"/><path d="M74 4v14l3-3 3 3V4" fill="#ab452f"/></svg>'+
   '<svg class="prop prop-mug" viewBox="0 0 34 40"><path class="steam s1" d="M12 12q-4-5 0-9" stroke="#c8c2ad" stroke-width="1.6" fill="none" stroke-linecap="round"/><path class="steam s2" d="M19 12q-4-5 0-9" stroke="#c8c2ad" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M5 15h22v15a6 6 0 0 1-6 6H11a6 6 0 0 1-6-6z" fill="#f4ede0" stroke="#8a6a48" stroke-width="1.4"/><path d="M27 19a5 5 0 0 1 0 10" stroke="#8a6a48" stroke-width="2" fill="none"/><path d="M8 18h16" stroke="#7a9a63" stroke-width="2.4"/></svg>'},
 study:{pose:'lower',label:'写作业',status:'看山在写作业，有提醒会记在这里',pad:[36,30],
  back:'<svg class="prop prop-lamp" viewBox="0 0 40 70"><circle class="lamp-glow" cx="26" cy="30" r="20" fill="#ffd98a" opacity=".35"/><path d="M8 66h16M16 66 10 38l16-14" stroke="#4a3a2a" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M18 18l16-6 4 12-14 4z" fill="#244b39"/><circle cx="28" cy="27" r="2.5" fill="#ffe7a8"/></svg>',
  front:'<svg class="prop prop-desk" viewBox="0 0 150 46"><rect x="2" y="2" width="146" height="9" rx="3" fill="#c79a66"/><rect x="2" y="9" width="146" height="5" fill="#a9794a"/><rect x="12" y="13" width="7" height="33" fill="#9a6c40"/><rect x="131" y="13" width="7" height="33" fill="#9a6c40"/><rect x="30" y="14" width="90" height="15" rx="2" fill="#b98a58"/><circle cx="75" cy="22" r="2" fill="#7a5532"/></svg>'+
   '<svg class="prop prop-paper" viewBox="0 0 60 22"><path d="M8 2h46l-6 18H2z" fill="#fffdf5" stroke="#d9d2bb" stroke-width=".8"/><path class="writing" d="M10 7q3-2 6 0t6 0 6 0 6 0 6 0M8 12q3-2 6 0t6 0 6 0 6 0M6 17q3-2 6 0t6 0 6 0" stroke="#45634b" stroke-width="1.2" fill="none" stroke-linecap="round"/></svg>'+
   '<svg class="prop prop-pencil" viewBox="0 0 30 30"><path d="M4 26 22 8l4 4L8 30z" fill="#e8b84a" transform="translate(0 -4)"/><path d="M4 22l-2 6 6-2z" fill="#3a3024"/><path d="M22 4l4 4" stroke="#d98080" stroke-width="4" stroke-linecap="round"/></svg>'},
 sleep:{pose:'sleep',label:'睡觉',status:'看山在打盹，有提醒会记在这里',pad:[50,20],
  back:'<svg class="prop prop-chair" viewBox="0 0 180 90"><path d="M22 84 44 46M58 54 46 84M150 54l8 30M126 54l-6 30" stroke="#8a6440" stroke-width="5" stroke-linecap="round"/><path d="M14 10 46 54h118" stroke="#a87a4e" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 8l30 40h112v8H44L10 12z" fill="#e9e2cc"/><path d="M24 15l6 8M33 27l6 8M58 48v8M78 48v8M98 48v8M118 48v8M138 48v8" stroke="#45634b" stroke-width="5"/><ellipse cx="34" cy="26" rx="16" ry="9" fill="#fffdf5" stroke="#d9d2bb" transform="rotate(52 34 26)"/></svg>',
  front:'<svg class="prop prop-blanket" viewBox="0 0 150 60"><defs><pattern id="pet-plaid" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#8a4468"/><path d="M0 4h14M0 10h14" stroke="#f3e6ec" stroke-width="1.4" opacity=".55"/><path d="M4 0v14M10 0v14" stroke="#5e2945" stroke-width="2" opacity=".6"/></pattern></defs><path class="blanket-body" d="M6 18q20-14 46-12 40 2 92 6l2 26q-8 14-20 18l-114-4q-10-10-6-34z" fill="url(#pet-plaid)"/><path d="M6 18q20-14 46-12 40 2 92 6" stroke="#fffdf5" stroke-width="3" fill="none" opacity=".7"/></svg>'+
   '<span class="zzz" aria-hidden="true"><i>z</i><i>z</i><i>Z</i></span>'}
};
const restEl=document.createElement('span');restEl.className='pet-props';restEl.setAttribute('aria-hidden','true');
const sleeper=document.createElement('span');sleeper.className='pet-frame f-sleep gdw-frame';
sleeper.innerHTML=window.KitchenCostumeFrame.layers('front')+'<svg viewBox="0 0 444 444" class="sleep-eyes"><path d="M158 112q14 12 28 0M262 112q14 12 28 0" stroke="#3a2a22" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="172" cy="108" rx="13" ry="14" fill="#fbe3cf"/><ellipse cx="276" cy="108" rx="13" ry="14" fill="#fbe3cf"/><path d="M158 112q14 12 28 0M262 112q14 12 28 0" stroke="#3a2a22" stroke-width="6" fill="none" stroke-linecap="round"/></svg>';
body.append(restEl,sleeper);
let rest=null,restTimer=0,lastRest='';
function restSpot(kind){
 const d=dock(),k=size.w/96,[l,r]=REST[kind].pad.map(x=>x*k),w=vw();
 return {...d,x:Math.max(8+l,Math.min(d.x,w-size.w-8-r)),face:kind==='sleep'?1:d.face};
}
function pickRest(){
 const h=new Date().getHours(),pool=['read','study','sleep'].filter(k=>k!==lastRest);
 if((h>=22||h<6)&&lastRest!=='sleep'&&Math.random()<.6)return 'sleep';
 return pool[Math.floor(Math.random()*pool.length)];
}
function setStatus(){if(chatOpen)refresh();wrap.title=rest?'看山在'+REST[rest].label+'，点我叫醒它':''}
function unpack(kind){
 const R=REST[kind];rest=kind;lastRest=kind;
 restEl.innerHTML='<span class="props-back">'+R.back+'</span><span class="props-front">'+R.front+'</span>';
 wrap.dataset.rest=kind;setMood('');setPose(R.pose);
 restEl.classList.remove('is-in');void restEl.offsetWidth;restEl.classList.add('is-in');
 setStatus();
 clearTimeout(restTimer);restTimer=setTimeout(nextRest,(55+Math.random()*35)*1000);
}
function pack(then){
 clearTimeout(restTimer);if(!rest){then?.();return}
 rest=null;delete wrap.dataset.rest;restEl.classList.remove('is-in');setPose('front');setStatus();
 setTimeout(()=>{if(!rest)restEl.innerHTML='';then?.()},reduced.matches?0:260);
}
function startRest(kind){
 if(!visible||chatOpen||dragging)return;
 kind=kind||pickRest();hideBubble(true);current=null;queue=[];anchor=null;
 pack(()=>walkTo(restSpot(kind),()=>{if(pref.quiet&&!chatOpen&&!dragging)unpack(kind)}));
}
function nextRest(){
 if((!pref.quiet&&!autoRest)||!rest||chatOpen||dragging)return;
 if(document.hidden){restTimer=setTimeout(nextRest,20000);return}
 if(!pref.quiet){const k=pickRest();pack(()=>{if(autoRest)unpack(k)});return}
 startRest(pickRest());
}
// 有新提醒：抬头看一眼
function nudge(){
 if(!rest)return;
 wrap.classList.remove('is-nudged');void wrap.offsetWidth;wrap.classList.add('is-nudged');
 if(rest==='sleep')return;
 const k=rest;setPose('front');setTimeout(()=>{if(rest===k)setPose(REST[k].pose)},1300);
}
function setQuiet(on,fromChat){
 pref.quiet=on;savePref();
 if(on){
  addLog({key:'rest:'+Date.now(),who:'kanshan',mood:'happy',text:'好，我去旁边歇会儿。新的提醒都记在这里，点我就回来。'});
  if(!chatOpen)startRest();
 }else{pack();unread=0;showBadge();setMood('');setPose('front');}
 refresh();
}


// ---------- 看山挑战：打分表演 ----------
// 走到器皿边 → 弯腰闻（冒问号）→ 蹲下尝一口 → 气泡里只有“……” → 按结果爆发。点任意处可以跳过；减少动态效果时直接给结果。
function perform(opt){return new Promise(res=>{
 if(!visible){res();return}
 const r=opt.result;stopPlay();autoRest=false;if(rest)pack();const keep={tier:wrap.dataset.tier,drool:wrap.dataset.drool};delete wrap.dataset.tier;delete wrap.dataset.drool;
 hideBubble(true);current=null;queue=[];anchor=null;
 let done=false;const timers=[];
 const clear=()=>{done=true;timers.forEach(clearTimeout);document.removeEventListener('pointerdown',final,true);window.removeEventListener('hashchange',cancel);bubble.hidden=true};
 const cancel=()=>{if(done)return;clear();recover();res()};
 const final=()=>{
  if(done)return;clear();
  const q=r.quadrant;wrap.classList.remove('is-zapped');
  if(q==='red'){setPose('bend');setMood('alert')}
  else if(q==='good'){setPose('cheer');setMood('cheer')}
  else if(q==='weird'){setMood('cheer');let n=0;const f=()=>{if(!wrap.classList.contains('is-performing'))return;setPose(n%2?'lift':'cheer');if(++n<6)setTimeout(f,280)};f()}
  else if(q==='meh'){setPose('turn');setMood('')}
  else{setPose('lift');setMood('alert');wrap.classList.add('is-zapped')}
  addLog({key:'diy-score:'+Date.now(),who:'kanshan',mood:q==='good'||q==='weird'?'happy':'alert',
   text:q==='red'?'这道我拦下了：'+r.red.map(x=>x.why).join(' '):'打分：'+r.name+'，好吃 '+r.tasty+'，雷霆 '+r.thunder+'。'+(opt.line||r.line)});
  if(keep.tier&&q!=='red')wrap.dataset.tier=keep.tier;
  res();
 };
 wrap.classList.add('is-performing');
 if(reduced.matches){final();return}
 window.addEventListener('hashchange',cancel);
 document.addEventListener('pointerdown',final,true);
 walkTo(spotFor([opt.target]),()=>{
  if(done)return;setPose('bend');setMood('think');
  timers.push(setTimeout(()=>{setPose('lower');setMood('')},650));
  timers.push(setTimeout(()=>{if(done)return;const e={id:-1,text:'……',actions:[]};current=e;showBubble(e);current=null},1250));
  timers.push(setTimeout(final,2050));
 },true);
})}
function recover(){
 wrap.classList.remove('is-zapped','is-performing');setMood('');setPose('front');lastInput=Date.now();playFrom=0;
 setTimeout(()=>{if(pref.quiet)startRest()},700);
}
// v24：餐桌上看山也在。刚端上来时比个耶，说说这桌还缺什么。
function tableHello(){
 const ctx=cfg.ctx(),t=ctx.table||{dishes:[]},n=t.dishes.length,KD=window.KitchenDesign;
 const names=t.dishes.map(d=>{try{return KD.makePlan(d,t.people||2).name}catch{return ''}}).filter(Boolean);
 const target=['sel:#studio .round-table','sel:#studio .table-mast'];
 if(!n)return {key:'table-empty',mood:'happy',pose:'release',target:['sel:#studio .empty-table'],text:'桌上还空着。去案板做第一道，我在这儿等着端。',actions:[{label:'去案板',patch:{op:'nav',val:'board'}}]};
 const gap=window.KitchenPairing.tableGap?.(t),list=names.slice(0,3).join('、')+(names.length>3?'等 '+n+' 道':'');
 const fresh=Date.now()-servedAt<8000;
 let text=(fresh?'上桌啦！':'')+(n===1?'「'+names[0]+'」一道菜有点孤单，再配一道？':'这桌有 '+list+'。');
 if(n>1)text+=gap?gap.gap+'，要不要再添一道？':'荤素都有，可以开饭了！';
 return {key:'table:'+n+':'+names.join(),mood:fresh?'cheer':'happy',pose:fresh?'cheer':'release',target,text,
  actions:n<8?[{label:n===1||gap?'再做一道':'再加一道',patch:{op:'click',sel:'#studio [data-do="addAnother"]'}}]:[]};
}
let servedAt=0;
document.addEventListener('click',e=>{if(e.target.closest('#studio button[data-do="plate"]'))servedAt=Date.now()},true);
function enterPage(kind){
 bubblePin=null;feel({});updateBasket({items:[]});
 if(kind==='table'){enqueue([tableHello()]);if(Date.now()-servedAt<8000)setTimeout(()=>playWork('serve',{}),400);return}
 if(kind==='diy'){
  window.KitchenDiy?.entered?.();
  enqueue([{key:'hello-diy',mood:'happy',pose:'release',target:['sel:#studio .diy-ticket.is-next','sel:#studio .diy-continue','sel:#studio .diy-order','sel:#studio .diy-vessel'],
   text:'今天看山点单。挑一关，照着单子做，地图上的小点会告诉你离目标还有多远。',actions:[]}]);
 }
}
// ---------- v24：站位不挡手、跟着你一起干活 ----------
// 站位：在你刚点的那个控件附近，找一块不压住按钮、图片、标题的空地站着（按钮最不能挡，文字其次）。
// 已经站在附近的空地上，就不再挪；你连着点同一片区域，它不会跟着来回跑。
const isBoard=()=>!!document.querySelector('#studio .compact-board, #studio .table-paper');
const OBST=[
 ['button,a[href],input,select,textarea,summary,[role="slider"],[tabindex="0"]',7],
 ['img,svg,canvas,.art-window,.dish-art',3],
 ['h1,h2,h3,.page-heading',3],
 ['p,li,label,small,b,dt,dd,.pill,.chip',1.4]
];
function obstacles(win,anchorEl){
 const out=[];
 const add=(r,w)=>{if(r.width>2&&r.height>2&&r.right>win.left&&r.left<win.right&&r.bottom>win.top&&r.top<win.bottom)out.push({r,w})};
 const root=document.querySelector('#studio');if(!root)return out;
 for(const [sel,w] of OBST)for(const el of root.querySelectorAll(sel)){
  if(el.closest('.kanshan-pet,.pet-bubble,.pet-panel,.mast'))continue;
  // 一个控件里套着的小字不重复计
  if(w<7&&el.closest('button,a[href],summary'))continue;
  add(el.getBoundingClientRect(),w);
 }
 const toast=document.querySelector('#studio-notice.visible');if(toast)add(toast.getBoundingClientRect(),6);
 if(anchorEl)add(anchorEl.getBoundingClientRect(),40);
 return out;
}
const inter=(a,b)=>{const w=Math.min(a.right,b.right)-Math.max(a.left,b.left),h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);return w>0&&h>0?w*h:0};
function bodyBox(x,y){const W=size.w,H=size.h;return {left:x+W*.2,right:x+W*.8,top:y+H*.08,bottom:y+H*.98}}
function spotCost(x,y,obs,cx,cy){
 let c=0;const b=bodyBox(x,y);for(const o of obs){const a=inter(b,o.r);if(a)c+=a*o.w}
 const d=Math.hypot(x+size.w/2-cx,y+size.h/2-cy);return c+d*1.4+d*d*.004;
}
function freeSpot(el){
 measure();const W=size.w,H=size.h,w=vw(),h=vh(),r=el.getBoundingClientRect();
 const cx=r.left+r.width/2,cy=r.top+r.height/2,R=380;
 const obs=obstacles({left:cx-R-W,right:cx+R+W,top:cy-R,bottom:cy+R},el);
 let best=null;
 for(let dx=-R;dx<=R;dx+=18)for(let dy=-300;dy<=300;dy+=18){
  const x=cx+dx-W/2,y=cy+dy-H/2;if(x<6||x>w-W-6||y<68||y>h-H-6)continue;
  const c=spotCost(x,y,obs,cx,cy);if(!best||c<best.c)best={x,y,c};
 }
 if(!best)return {...dock(),off:true};
 const face=best.x+W/2<cx?1:-1;
 return {x:best.x,y:best.y,face,el,cost:best.c,obs,cx,cy};
}
// 留在原地是不是也行：原地没压住东西、离控件也不远，就别挪
function goodEnoughHere(s){
 if(!s?.obs)return false;
 const here=spotCost(pos.x,pos.y,s.obs,s.cx,s.cy),d=Math.hypot(pos.x+size.w/2-s.cx,pos.y+size.h/2-s.cy);
 return d<340&&here<=s.cost+900;
}
// 页面滚动时，贴着控件一起走（记住和控件的相对位置），不用每一帧重新找地方
let stick=null;
function stickTo(el){if(!el){stick=null;return}const r=el.getBoundingClientRect();stick={el,dx:pos.x-r.left,dy:pos.y-r.top}}
// 当前在干活的那一块：最近一次点的控件；它不在屏幕里，就找屏幕中间最近的一张卡片
const SECTIONS='#studio .pantry, #studio .prep-card, #studio .preview-card, #studio .for-whom, #studio .board-tools, #studio .table-paper, #studio .round-table, #studio .table-grid';
function workEl(){
 const t=targetEl('touch');if(t&&visibleRect(t))return t;
 const mid=vh()/2;let best=null,bd=1e9;
 for(const el of document.querySelectorAll(SECTIONS)){const r=visibleRect(el);if(!r)continue;const d=Math.abs((Math.max(r.top,70)+Math.min(r.bottom,vh()))/2-mid);if(d<bd){bd=d;best=el}}
 return best;
}

// 气泡：在看山上下左右四个位置里挑一个，尽量不压住按钮和你正在用的那个控件
function bubbleSpot(bw,bh){
 const w=vw(),h=vh(),pad=10,W=size.w,H=size.h;
 const anchorEl=current?targetList(current.target).map(targetEl).find(x=>x&&visibleRect(x)):null;
 const win={left:pos.x-bw-40,right:pos.x+W+bw+40,top:pos.y-bh-40,bottom:pos.y+H+bh+40};
 const obs=obstacles(win,anchorEl);obs.push({r:{left:pos.x+W*.15,right:pos.x+W*.85,top:pos.y,bottom:pos.y+H},w:30});
 const cands=[
  {side:'above',x:pos.x+W/2-bw/2,y:pos.y-bh-4},{side:'below',x:pos.x+W/2-bw/2,y:pos.y+H+4},
  {side:'right',x:pos.x+W+6,y:pos.y+H*.15},{side:'left',x:pos.x-bw-6,y:pos.y+H*.15},
  {side:'above',x:pos.x+W*.7-bw,y:pos.y-bh-4},{side:'above',x:pos.x+W*.3,y:pos.y-bh-4}
 ];
 let best=null;
 for(const c of cands){
  const x=Math.max(pad,Math.min(c.x,w-bw-pad)),y=Math.max(68,Math.min(c.y,h-bh-pad));
  const box={left:x,right:x+bw,top:y,bottom:y+bh};let cost=0;for(const o of obs)cost+=inter(box,o.r)*o.w;
  cost+=(Math.abs(x-c.x)+Math.abs(y-c.y))*60; // 被屏幕边挤歪了，尾巴就对不上看山
  if(!best||cost<best.cost)best={...c,x,y,cost};
 }
 return best;
}

// ---------- 干活：你做什么，看山就跟着做什么 ----------
const dd=()=>window.KitchenDesign.ingredients;
const ingImg=id=>window.KitchenPantry?.image?.(id)||'';
const workLayer=document.createElement('span');workLayer.className='pet-work';workLayer.setAttribute('aria-hidden','true');
const basketEl=document.createElement('span');basketEl.className='pet-basket';basketEl.setAttribute('aria-hidden','true');basketEl.hidden=true;
const murmurEl=document.createElement('span');murmurEl.className='pet-murmur';murmurEl.setAttribute('aria-hidden','true');murmurEl.hidden=true;
const tagEl=document.createElement('span');tagEl.className='pet-tag';tagEl.setAttribute('aria-hidden','true');tagEl.hidden=true;
// v25：篮子拎在看山手里（跟着身子一起转向），换姿势时篮子跟着手走：站着抱在胸前，走路时提在前面，蹲下时放到地上，举手、比耶、干别的活时先搁在脚边
const carryEl=document.createElement('span');carryEl.className='pet-carry';carryEl.setAttribute('aria-hidden','true');
const heldEl=document.createElement('img');heldEl.className='pet-held';heldEl.alt='';heldEl.hidden=true;heldEl.draggable=false;
carryEl.append(basketEl,heldEl);
body.append(workLayer,carryEl);wrap.append(murmurEl,tagEl);
const BASKET='<svg class="basket-back" viewBox="0 0 60 40"><path d="M8 15q22-24 44 0" fill="none" stroke="#7c5226" stroke-width="4.4" stroke-linecap="round"/><path d="M10 14q20-20 40 0" fill="none" stroke="#d7a467" stroke-width="1.4" stroke-linecap="round"/><ellipse cx="30" cy="15" rx="25" ry="4.5" fill="#5c3a1a"/></svg><span class="basket-items"></span><svg class="basket-front" viewBox="0 0 60 40"><path d="M4 15h52l-6 23H10z" fill="#d9a865" stroke="#8a5a2e" stroke-width="2.5" stroke-linejoin="round"/><path d="M8 22h44M10 29h40M12 35h36" stroke="#b07a40" stroke-width="2"/><path d="M18 15l-3 23M30 15v23M42 15l3 23" stroke="#b07a40" stroke-width="1.6"/><path d="M5 15h50" stroke="#f3d29c" stroke-width="1.6" stroke-linecap="round" opacity=".85"/></svg>';
basketEl.innerHTML=BASKET;
const PROPS={
 board:'<svg class="prop w-board" viewBox="0 0 70 24"><rect x="2" y="6" width="66" height="14" rx="5" fill="#e2b77c" stroke="#9a6a3c" stroke-width="2"/><circle cx="60" cy="13" r="2.5" fill="#9a6a3c"/></svg>',
 knife:'<svg class="prop w-knife" viewBox="0 0 40 40"><path d="M6 30 30 6l4 4L12 34z" fill="#dfe5ea" stroke="#7d8790" stroke-width="2" stroke-linejoin="round"/><path d="M30 6l6-6 4 4-6 6" fill="#6b4a2e"/></svg>',
 bits:'<i class="w-bit b1"></i><i class="w-bit b2"></i><i class="w-bit b3"></i>',
 wok:'<svg class="prop w-wok" viewBox="0 0 80 34"><path d="M4 10h52q-2 20-26 20T4 10z" fill="#3d3d44"/><ellipse cx="30" cy="10" rx="26" ry="5" fill="#5a5a64"/><path d="M56 11h22" stroke="#8a6440" stroke-width="5" stroke-linecap="round"/></svg>',
 flame:'<svg class="prop w-flame" viewBox="0 0 60 24"><path class="f1" d="M10 24q-6-10 2-18 0 8 6 10 0-8 6-14 2 12 2 22z" fill="#f0a23a"/><path class="f2" d="M30 24q-6-12 2-20 1 8 6 10 1-7 5-12 3 12 1 22z" fill="#f26b3a"/><path class="f3" d="M44 24q-3-8 3-14 1 6 4 8 2-5 4-8 2 9 0 14z" fill="#f0a23a"/></svg>',
 toss:'<i class="w-toss t1"></i><i class="w-toss t2"></i>',
 shaker:'<svg class="prop w-shaker" viewBox="0 0 30 44"><rect x="5" y="12" width="20" height="30" rx="6" fill="#f5efe1" stroke="#8a7a5c" stroke-width="2"/><path d="M5 14q10-14 20 0" fill="#c9b48d" stroke="#8a7a5c" stroke-width="2"/><circle cx="12" cy="8" r="1.4" fill="#8a7a5c"/><circle cx="18" cy="8" r="1.4" fill="#8a7a5c"/><rect x="9" y="22" width="12" height="10" rx="2" fill="#e9dcc0"/></svg>',
 grains:'<i class="w-grain g1"></i><i class="w-grain g2"></i><i class="w-grain g3"></i><i class="w-grain g4"></i>',
 bowl:'<svg class="prop w-bowl" viewBox="0 0 60 30"><path d="M3 6h54q-4 22-27 22T3 6z" fill="#f4ead6" stroke="#8a6a48" stroke-width="2"/><ellipse cx="30" cy="7" rx="25" ry="4" fill="#b8643a"/></svg>',
 spoon:'<svg class="prop w-spoon" viewBox="0 0 40 40"><path d="M6 34 28 12" stroke="#b08a5a" stroke-width="4" stroke-linecap="round"/><ellipse cx="31" cy="9" rx="6" ry="8" fill="#c9a26e" transform="rotate(45 31 9)"/></svg>',
 heart:'<svg class="prop w-heart" viewBox="0 0 24 22"><path d="M12 21C4 14 1 10 1 6a5.5 5.5 0 0 1 11-1 5.5 5.5 0 0 1 11 1c0 4-3 8-11 15z" fill="#e0607a"/></svg>',
 pad:'<svg class="prop w-pad" viewBox="0 0 34 40"><rect x="3" y="4" width="28" height="34" rx="3" fill="#fffdf5" stroke="#8a7a5c" stroke-width="2"/><path d="M8 14h18M8 21h18M8 28h12" stroke="#b7c4a6" stroke-width="2.4" stroke-linecap="round"/><rect x="11" y="1" width="12" height="6" rx="2" fill="#753759"/></svg>',
 pencil:'<svg class="prop w-pencil" viewBox="0 0 40 40"><path d="M8 32 30 10l4 4-22 22-6 2z" fill="#f2c14e" stroke="#8a6a2e" stroke-width="2" stroke-linejoin="round"/></svg>',
 lens:'<svg class="prop w-lens" viewBox="0 0 40 40"><circle cx="16" cy="16" r="10" fill="#dff0f6aa" stroke="#6b4a2e" stroke-width="3.5"/><path d="M24 24l12 12" stroke="#6b4a2e" stroke-width="5" stroke-linecap="round"/></svg>',
 book:'<svg class="prop w-book" viewBox="0 0 50 30"><path d="M25 6Q14 0 3 4v22q11-4 22 2 11-6 22-2V4Q36 0 25 6z" fill="#fffdf5" stroke="#244b39" stroke-width="2"/><path d="M25 6v22" stroke="#244b39" stroke-width="2"/></svg>',
 plate:'<img class="prop w-plate" src="assets/serving-dish.webp" alt="">',
 spark:'<svg class="prop w-spark" viewBox="0 0 30 30"><path d="M15 1l3 10 10 4-10 3-3 11-3-11-10-3 10-4z" fill="#f2c14e"/></svg>'
};
const VESSEL_PROP={
 plate:'<svg class="prop w-vessel" viewBox="0 0 60 24"><ellipse cx="30" cy="12" rx="28" ry="9" fill="#fbf6ea" stroke="#9fb08f" stroke-width="2.5"/><ellipse cx="30" cy="11" rx="17" ry="5" fill="none" stroke="#c9d3bb" stroke-width="2"/></svg>',
 pot:'<svg class="prop w-vessel" viewBox="0 0 60 40"><path d="M8 12h44v14a12 12 0 0 1-12 12H20A12 12 0 0 1 8 26z" fill="#c9553a" stroke="#7a2e1e" stroke-width="2.5"/><path d="M3 12h54" stroke="#7a2e1e" stroke-width="4" stroke-linecap="round"/><path d="M22 6h16" stroke="#7a2e1e" stroke-width="4" stroke-linecap="round"/></svg>',
 cup:'<svg class="prop w-vessel" viewBox="0 0 40 50"><path d="M7 6h26l-4 40H11z" fill="#e8f1f4" stroke="#6b8a96" stroke-width="2.5"/><path d="M9 20h22l-2 24H12z" fill="#f2a65a"/><path d="M24 6l6-6" stroke="#d24f6a" stroke-width="3" stroke-linecap="round"/></svg>',
 dessert:'<svg class="prop w-vessel" viewBox="0 0 60 34"><path d="M4 12h52q-4 20-26 20T4 12z" fill="#f3c7d3" stroke="#b86b84" stroke-width="2.5"/><circle cx="22" cy="9" r="6" fill="#fff6f8"/><circle cx="34" cy="8" r="6" fill="#f6d9a8"/><circle cx="29" cy="3" r="3" fill="#e0483a"/></svg>'
};
// 每种活：几帧姿势（帧名，毫秒），道具，一共多久
const WORK={
 pick:{frames:[['lift',620],['lower',560],['front',200]],props:i=>'<img class="prop w-item w-pick" src="'+esc(ingImg(i.id))+'" alt="">'},
 drop:{frames:[['lower',420],['lift',520],['front',200]],props:i=>'<img class="prop w-item w-drop" src="'+esc(ingImg(i.id))+'" alt="">'},
 chop:{frames:[['lower',210],['bend',210],['lower',210],['bend',210],['lower',210],['bend',210],['front',200]],props:()=>PROPS.board+PROPS.knife+PROPS.bits},
 fire:{frames:[['lower',300],['lift',300],['lower',300],['lift',300],['front',200]],props:()=>PROPS.wok+PROPS.flame+PROPS.toss},
 season:{frames:[['lift',340],['release',340],['lift',340],['release',340],['front',160]],props:()=>PROPS.shaker+PROPS.grains},
 stir:{frames:[['lower',380],['bend',380],['lower',380],['front',200]],props:()=>PROPS.bowl+PROPS.spoon},
 taste:{frames:[['bend',520],['lower',420],['cheer',640],['front',160]],props:()=>PROPS.spoon+PROPS.heart},
 vessel:{frames:[['lift',560],['release',520],['front',160]],props:i=>VESSEL_PROP[i.vessel]||VESSEL_PROP.plate},
 count:{frames:[['lift',520],['cheer',520],['front',160]],props:()=>''},
 note:{frames:[['lower',420],['bend',420],['lower',420],['front',160]],props:()=>PROPS.pad+PROPS.pencil},
 look:{frames:[['bend',700],['front',200]],props:()=>PROPS.lens},
 browse:{frames:[['bend',620],['turn',260],['front',160]],props:()=>PROPS.lens},
 read:{frames:[['bend',900],['front',160]],props:()=>PROPS.book},
 serve:{frames:[['release',500],['cheer',600],['front',160]],props:()=>PROPS.plate+PROPS.spark},
 cheer:{frames:[['cheer',700],['front',160]],props:()=>PROPS.spark}
};
let work=null,workTimers=[];
function stopWork(){if(!work)return;workTimers.forEach(clearTimeout);workTimers=[];work=null;delete wrap.dataset.work;workLayer.innerHTML='';tagEl.hidden=true}
function playWork(kind,info={},after){
 const Wk=WORK[kind];if(!Wk||!visible){after?.();return}
 stopWork();if(play)stopPlay();if(rest&&!pref.quiet){autoRest=false;pack()}
 work=kind;wrap.dataset.work=kind;workLayer.innerHTML=Wk.props(info);
 workLayer.classList.remove('is-in');void workLayer.offsetWidth;workLayer.classList.add('is-in');
 if(kind==='count'&&info.people){tagEl.textContent='×'+info.people;tagEl.hidden=false}
 if(reduced.matches){setPose(Wk.frames[0][0]);workTimers.push(setTimeout(()=>{const k=work;stopWork();if(k===kind)after?after():setPose('front')},900));return}
 let t=0;for(const [p,ms] of Wk.frames){workTimers.push(setTimeout(()=>{if(work===kind)setPose(p)},t));t+=ms}
 workTimers.push(setTimeout(()=>{if(work!==kind)return;stopWork();if(after)after();else if(!walking&&!current)setPose('front')},t));
}
// 脚边的篮子：你选了哪几样，篮子里就露出哪几样
function updateBasket(dish,inAir){
 const on=visible&&isBoard()&&!document.querySelector('#diy-root')&&!window.KitchenSweet?.active(dish);
 basketEl.hidden=!on;if(!on)return;
 const ids=(dish?.items||[]).map(i=>i.id).filter(id=>id!==inAir).slice(-3);
 const key=ids.join();if(basketEl.dataset.ids===key)return;basketEl.dataset.ids=key;
 basketEl.querySelector('.basket-items').innerHTML=ids.map((id,k)=>'<img src="'+esc(ingImg(id))+'" alt="" style="--k:'+k+'">').join('');
 basketEl.classList.remove('is-bump');void basketEl.offsetWidth;basketEl.classList.add('is-bump');
}
// 碎碎念：一行小字，两秒多就散，不带按钮、不记进聊天记录；有正经建议要说时让路
let lastMurmur=0,murmurTimer=0;
function murmur(text){
 if(!text||pref.quiet||chatOpen||current||Date.now()-lastMurmur<5500||busy())return;
  lastMurmur=Date.now();murmurEl.textContent=text;murmurEl.hidden=false;
 murmurEl.classList.remove('is-in');void murmurEl.offsetWidth;murmurEl.classList.add('is-in');
 clearTimeout(murmurTimer);murmurTimer=setTimeout(()=>{murmurEl.hidden=true},2400+text.length*60);
}
function hideMurmur(){clearTimeout(murmurTimer);murmurEl.hidden=true}
// 把一次点击翻译成“看山该干什么活、说什么”
const GROUP_NAME=()=>window.KitchenPantry?.groups||{};
function workOf(ev,diff,dish,ctx){
 if(!ev)return null;
 const ing=dd(),L=window.KitchenPetLines,items=dish.items||[],nm2=id=>ing[id]?.name||'';
 const base={count:items.length,names:items.map(i=>nm2(i.id)).join('、')};
 const info=id=>({id,n:nm2(id),kind:window.KitchenPairing.attr(id).kind,trait:window.KitchenPairing.traitFor?.(((cfg.dish()||{}).items||[]).find(i=>i.id===id)||{id:id},window.KitchenVessel.vesselOf(cfg.dish()||{})),...base});
 let kind=null,data={};
 if(diff?.added?.length){kind='pick';data=info(diff.added.at(-1))}
 else if(diff?.removed?.length){kind='drop';data=info(diff.removed.at(-1))}
 else if(diff?.changed?.length){
  const c=diff.changed.at(-1),g=ing[c.id];
  if(c.field==='cut'){kind='chop';data={...info(c.id),cut:g?.cuts.find(x=>x.id===c.to)?.name||''}}
  else if(c.field==='method'){kind='fire';data={...info(c.id),method:g?.methods.find(x=>x.id===c.to)?.name||'',methodId:c.to}}
  else if(c.field==='prep'&&c.to!=='none'){kind='chop';data={...info(c.id),cut:'备好',prep:g?.preps?.find(x=>x.id===c.to)?.name||''};if(data.prep)return {kind,data,line:L.line('prep',data)}}
 }
 else if(diff?.vessel){kind='vessel';data={vessel:window.KitchenVessel.vesselOf(dish)==='plate'&&window.KitchenSweet?.active(dish)?'dessert':window.KitchenVessel.vesselOf(dish)}}
 else if(diff?.flavor){kind='season';data={flavor:dish.flavor||'auto'};return {kind,data,line:L.line('flavor',data)}}
 else if(diff?.seasonings||ev.a==='dose'){kind='season';data={spice:ev.a==='dose'?ev.v:'',up:undefined}}
 else if(diff?.forWhom){kind='note';const p=(dish.forWhom||[]).at(-1);data={who:p?.name||''}}
 else if(diff?.sauce){kind='stir'}
 if(!kind){
  const a=ev.a;
  if(a==='people'){kind='count';data={people:ctx?.people||1,up:ev.v==='1'?true:ev.v==='-1'?false:undefined}}
  else if(a==='pantryGroup'||a==='pantryPage'){kind='browse';data={group:a==='pantryGroup'&&ev.v!=='all'?GROUP_NAME()[ev.v]:''}}
  else if(a==='boardPanel')kind=ev.v==='preview'?'taste':'look';
  else if(a==='editIngredient'){kind='look';data=info(ev.v)}
  else if(a==='dip'||a==='openMix')kind='stir';
  else if(a==='recipe'||a==='noteToggle')kind='read';
  else if(a==='dinerAdd'||a==='renameDish')kind='note';
  else if(a==='pin')kind='cheer';
 }
 if(!kind)return null;
 const lineKind=kind==='cheer'?null:kind;
 return {kind,data,line:lineKind?L.line(lineKind,data):''};
}
// ---------- v25：接菜和放回 ----------
// 你点了哪样，那样就从你点的那一格划一道弧飞过来，落进看山手里的篮子；看山先转身伸篮子等着，接住时身子一沉、篮子一颠。
// 拿掉时看山低头在篮子里找一下，再把它抛回原来那一格，那一格轻轻弹一下。飞的过程每一帧都重新找篮子的位置，看山在动也接得住。
const flyLayer=document.createElement('div');flyLayer.className='pet-flyers';flyLayer.setAttribute('aria-hidden','true');document.body.append(flyLayer);
let lastCatch={id:'',t:0},catchToken=0;
const easeIO=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const tileOf=id=>document.querySelector('#studio .pantry [data-do="ingredient"][data-val="'+CSS.escape(id)+'"]');
function rectOf(el){if(!el?.isConnected)return null;const img=el.querySelector('img'),r=visibleRect(img||el);return r&&r.width?r:null}
function mouth(){const r=basketEl.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height*.36,s:r.width*.46}}
function hands(){return {x:pos.x+size.w*.5,y:pos.y+size.h*.42,s:size.w*.34}}
// src、to：屏幕上的中心点和边长；to 可以是函数，每一帧重新取
function fly(src,img,to,o={}){
 const el=document.createElement('img');el.src=img;el.alt='';el.className='pet-flyer';el.draggable=false;flyLayer.append(el);
 const dur=o.ms||600,t0=performance.now(),spin=o.spin??((Math.random()<.5?-1:1)*(120+Math.random()*140)),get=typeof to==='function'?to:()=>to;
 const draw=k=>{
  const e=easeIO(k),t=get(),dist=Math.hypot(t.x-src.x,t.y-src.y),arc=(o.arc??1)*Math.min(180,36+dist*.34);
  const x=src.x+(t.x-src.x)*e,y=src.y+(t.y-src.y)*e-arc*4*e*(1-e),sz=src.s+(t.s-src.s)*e;
  el.style.width=el.style.height=Math.round(sz)+'px';el.style.transform='translate3d('+Math.round(x-sz/2)+'px,'+Math.round(y-sz/2)+'px,0) rotate('+Math.round(spin*e)+'deg)';
  if(o.fade)el.style.opacity=String(k<.6?1:1-(k-.6)/.4);
 };
 draw(0);
 return new Promise(res=>{const step=now=>{const k=Math.min(1,(now-t0)/dur);draw(k);if(k<1&&el.isConnected)requestAnimationFrame(step);else{el.remove();res()}};requestAnimationFrame(step)});
}
// 正在走路就原地站住，免得篮子边走边接
function freezeWalk(){
 if(!walking)return;clearTimeout(walkTimer);clearInterval(frameTimer);
 const m=new DOMMatrix(getComputedStyle(wrap).transform);wrap.style.transition='none';place(m.m41,m.m42);
 walking=false;wrap.classList.remove('is-walking','is-hopping');
}
function readyToToss(){if(play)stopPlay();stopWork();if(rest){autoRest=false;pack()}freezeWalk();hideMurmur()}
function faceTo(x){face=x<pos.x+size.w/2?-1:1;wrap.style.setProperty('--face',face)}
function bump(el){el.classList.remove('is-bump');void el.offsetWidth;el.classList.add('is-bump')}
// 篮子接菜（案板）；into:'vessel' 时接在手上，再抛进看山挑战的锅碗里
function catchFood(id,o={}){
 const img=ingImg(id);if(!img)return false;
 readyToToss();const token=++catchToken;catching=true;lastCatch={id,t:Date.now()};
 const from=o.from||rectOf(tileOf(id));
 const src=from?{x:from.left+from.width/2,y:from.top+from.height/2,s:Math.min(from.width,from.height,60)*.9}:null;
 if(src)faceTo(src.x);
 setPose(src?'turn':'front');
 const target=o.into==='vessel'?hands:mouth,start=src||(()=>{const m=target();return {x:m.x+face*8,y:m.y-size.h*.9,s:m.s*.9}})();
 const t=target(),ms=Math.round(Math.max(480,Math.min(840,Math.hypot(t.x-start.x,t.y-start.y)*.85)));
 // 起手先“伸篮子”等一下，再飞
 setTimeout(()=>{if(token!==catchToken)return;
  fly(start,img,target,{ms,arc:src?1:.2}).then(()=>{
   if(token!==catchToken)return;
   wrap.classList.remove('is-catch');void wrap.offsetWidth;wrap.classList.add('is-catch');setPose('front');
   if(o.into==='vessel'){
    heldEl.src=img;heldEl.hidden=false;
    setTimeout(()=>{if(token!==catchToken)return;heldEl.hidden=true;const v=document.querySelector('#studio .diy-vessel'),vr=v&&visibleRect(v);setPose('release');
     const h=hands(),to=vr?{x:vr.left+vr.width/2,y:vr.top+vr.height*.45,s:h.s*.7}:{x:h.x+face*70,y:h.y-90,s:h.s*.5};
     fly(h,img,to,{ms:520,fade:!vr,arc:.8}).then(()=>{if(token!==catchToken)return;if(v)bump(v);finishToss(o.after)})},420);
    return;
   }
   updateBasket(cfg.dish());bump(basketEl);
   setTimeout(()=>{if(token===catchToken)finishToss(o.after)},360);
  });
 },src?140:0);
 return true;
}
function returnFood(id,o={}){
 const img=ingImg(id);if(!img)return false;
 readyToToss();const token=++catchToken;catching=true;
 const tile=rectOf(tileOf(id));if(tile)faceTo(tile.left+tile.width/2);
 // 先低头在篮子里翻一下
 setPose('bend');bump(basketEl);
 setTimeout(()=>{if(token!==catchToken)return;setPose('turn');
  setTimeout(()=>{if(token!==catchToken)return;
   const m=mouth(),t=rectOf(tileOf(id));
   const to=t?{x:t.left+t.width/2,y:t.top+t.height/2,s:Math.min(t.width,t.height,60)*.85}:{x:m.x+face*90,y:m.y-110,s:m.s*.6};
   fly({...m,y:m.y-4},img,t?()=>{const r=rectOf(tileOf(id))||t;return {x:r.left+r.width/2,y:r.top+r.height/2,s:to.s}}:to,{ms:t?560:520,fade:!t}).then(()=>{
    if(token!==catchToken)return;const el=tileOf(id);if(el&&t){el.classList.remove('pet-landed');void el.offsetWidth;el.classList.add('pet-landed');setTimeout(()=>el.classList.remove('pet-landed'),520)}
    finishToss(o.after);
   });
  },200);
 },300);
 return true;
}
function finishToss(after){catching=false;wrap.classList.remove('is-catch');if(!walking&&!current)setPose('front');after?.()}
// 这次改动要不要飞一趟（在说话之前判断，免得气泡先把看山叫走）
function willToss(ev,diff){
 return !narrow.matches&&!!ev&&visible&&!chatOpen&&!dragging&&!entering&&!pref.quiet&&!reduced.matches&&!document.querySelector('#diy-root')&&!!(diff?.added?.length||diff?.removed?.length);
}
let pendingWork=null;
function cowork(ev,diff,dish,hasMsg){
 if(narrow.matches)return;
 const toss=willToss(ev,diff)&&!window.KitchenSweet?.active(dish);
 const w=visible&&!chatOpen&&!dragging&&!entering&&!document.querySelector('#diy-root')?workOf(ev,diff,dish,cfg.ctx()):null;
 // 正在飞过来的那一样先不放进篮子，落进去那一刻才出现
 updateBasket(dish,toss&&w?.kind==='pick'?w.data.id:null);
 if(!w){catching=false;return}
 if(pref.quiet)return; // 歇着的时候不跟着干活，提醒照样记着
 if(toss&&(w.kind==='pick'||w.kind==='drop')){
  if(current)hideBubble(true);
  const after=()=>{murmur(w.line);
   // 接完再看要不要挪到正在弄的那块旁边
   if(!narrow.matches){const el=workEl();if(el){const s=freeSpot(el);if(!s.off&&!goodEnoughHere(s)){walkTo(s,()=>{stickTo(el);if(!current)setPose('front');pump()},true);return}stickTo(el)}}
   pump();
  };
  const ok=w.kind==='pick'?catchFood(w.data.id,{after}):returnFood(w.data.id,{after});
  if(!ok){catching=false;updateBasket(dish);pump()}
  return;
 }
 catching=false;
 if(hasMsg){pendingWork=w;return}
 // 气泡里还挂着上一件事：你已经去做下一件了，就先收起来（话都留在聊天记录里），干完活再接着说排队的话
 if(current)hideBubble(true);
 const go=()=>{playWork(w.kind,w.data,()=>{if(!walking&&!current)setPose('front');pump()});murmur(w.line)};
 if(narrow.matches){go();return}
 const el=workEl();if(!el){go();return}
 const s=freeSpot(el);
 if(s.off||goodEnoughHere(s)){stickTo(el);go();return}
 walkTo(s,()=>{stickTo(el);go()},true);
}
// 看山挑战页：动作对上道具（那一页本来就会说话，这里不再碎碎念）
document.addEventListener('click',e=>{
 const b=e.target.closest('#diy-root button[data-do]');if(!b||!visible||chatOpen||pref.quiet)return;
 const map={diyAdd:'pick',diyJar:'season',diyJarLess:'season',diyMethod:'fire',diyVessel:'vessel',diySweet:'stir'};
 const kind=map[b.dataset.do];if(!kind)return;
 const from=kind==='pick'?b.querySelector('img')?.getBoundingClientRect()||b.getBoundingClientRect():null;
 setTimeout(()=>{if(current||walking||wrap.classList.contains('is-performing'))return;const v=b.dataset.val||'';
  if(kind==='pick'&&!reduced.matches&&from?.width&&catchFood(v,{from,into:'vessel'}))return;
  playWork(kind,kind==='pick'?{id:v}:kind==='vessel'?{vessel:v==='bowl'?'dessert':v}:{})},60);
},true);

// ---------- 对外 ----------
function show(on){
 if(on===visible)return;visible=on;wrap.hidden=!on;
 if(!on){chat.hidden=true;entering=false;bubblePin=null;catching=false;stopPlay();stopWork();hideMurmur();basketEl.hidden=true;stick=null;autoRest=false;pack();feel({});hideBubble(true);current=null;queue=[];if(chatOpen){chatOpen=false;chat.hidden=true;document.body.classList.remove('chat-side');body.setAttribute('aria-expanded','false')}return}
 measure();setPose('front');setMood(pref.quiet?'quiet':'');
 if(narrow.matches){entering=false;return}
 entering=true;wrap.style.visibility='hidden';
 // v26：先想好要站哪儿（第一句招呼要指的地方，没有就是“家”），再从离那儿最近的屏幕边走进来，
 // 不再从右下角斜穿半个屏幕走到中间、再走回角落。
 requestAnimationFrame(()=>{
  if(!visible)return;measure();
  let dest=pref.quiet?dock():homeSpot();
  const first=!pref.quiet&&queue[0];
  if(first&&first.target!=='self'){const sp=spotFor(first.target);if(!sp.off)dest=sp}
  const W=size.w,edges=[[-W-4,dest.y,dest.x+W],[vw()+4,dest.y,vw()-dest.x],[dest.x,vh()+4,vh()-dest.y]].sort((a,b)=>a[2]-b[2]);
  wrap.style.transition='none';face=edges[0][0]<dest.x-2?1:edges[0][0]>dest.x+2?-1:(dest.face||1);place(edges[0][0],edges[0][1]);
  wrap.style.visibility='';void wrap.offsetWidth;
  walkTo(dest,()=>{entering=false;if(dest.el)stickTo(dest.el);setPose('front');if(pref.quiet)startRest();else pump()});
 });
 lastInput=Date.now();playFrom=0;lastChat=Date.now();
}
function ctxFull(){return {...cfg.ctx(),shownTips,lastWarn,lastTaste}}
function remember(dish,ctx){
 prevSnap=KC.snapshot(dish);prevSnap.table=ctx.table?.dishes?.length||0;
 lastWarn=window.KitchenPairing.audit(dish,{...ctx.profile}).filter(x=>x.level==='warn').map(x=>x.key);
 lastTaste=ctx.taste?.()?.level||'';
}
function enter(dish){
 bubblePin=null;feel({});updateBasket(dish);
 const ctx=ctxFull();remember(dish,ctx);
 const hello=KC.hello(dish,ctx),advice=window.KitchenLocalEngine?.suggest(dish);
 enqueue([advice&&advice.bubbleText!=='案板上的食材，还可以这样做。'?{...hello,text:advice.bubbleText}:hello]);
}
function observe(dish,event){
 const ctx=ctxFull();
 const msgs=prevSnap?KC.react({prev:prevSnap,dish,event,ctx}):[];
 let diffD=null;try{if(prevSnap){const now=KC.snapshot(dish);now.table=ctx.table?.dishes?.length||0;diffD=KC.diff(prevSnap,now)}}catch{}
 pendingWork=null;
 if(willToss(event,diffD))catching=true;
 const before=JSON.stringify(prevSnap);
 remember(dish,ctx);
 // 案板变了，还没说出口的旧话就作废（它们仍留在聊天记录里）
 if(before!==JSON.stringify(prevSnap))queue=[];
 if(msgs.length)enqueue(msgs.slice(0,2),true);
 cowork(event,diffD,dish,!!(current||queue.length)&&msgs.length>0);
 if(chatOpen)refresh();
 // 案板重画后控件会挪位置，等布局稳定再贴过去
 setTimeout(realign,160);
}
function agentReply(result){
 
 slipMode='answer';answerText=result.reply||'';answerRefs=result.refs||[];addLog({ask:true,text:answerText});refresh();
}
function logAsk(text){addLog({who:'me',text});slipMode='answer';answerText='';answerRefs=[];refresh()}
function reply(result){if(!result)return;if(!chatOpen)openChat(false);agentReply(result)}
window.KitchenPet={resetDock,caught:id=>lastCatch.id===id&&Date.now()-lastCatch.t<800,rest:k=>{if(pref.quiet&&REST[k])startRest(k)},configure:c=>{cfg={...cfg,...c}},show,enter,observe,openChat,closeChat,refresh,logAsk,agentReply,reply,say:(m,now)=>enqueue([m],now),perform,recover,enterPage,feel,
 isOpen:()=>chatOpen,_play:k=>{if(PLAY[k])startPlay(k)},_debug:()=>({play,autoRest,tier:wrap.dataset.tier||0,pose,rest,quiet:!!pref.quiet,unread,current:current&&current.key,walking,entering,queue:queue.map(q=>q.key),anchor,busy:busy(),visible}),renderAsk:refresh};
setPose('front');
})();
