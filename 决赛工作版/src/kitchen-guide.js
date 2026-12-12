// v33：厨房手册。三件事放在一个地方——
// 1. 新手引导：第一次进案板、第一次进看山挑战，看山带着把按钮指一遍（随时可跳过，可在首页继续或重看）。
// 2. 功能在哪：按「我想做什么」找入口，点一下就过去。
// 3. 看山的今日心愿：每天三件小事，把案板、甜品台、知乎菜谱、看山挑战串起来；做到一件盖一个章。
// 另外：日记里一天做了几道菜，点配图能看到这一天的全部。
(() => {
'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='together-kitchen.guide.v1';
const demo=new URLSearchParams(location.search).get('demo')==='1';
const read=()=>{if(demo)return {};try{const v=JSON.parse(localStorage.getItem(KEY));return v&&typeof v==='object'?v:{}}catch{return {}}};
const write=()=>{if(demo)return;try{localStorage.setItem(KEY,JSON.stringify(st))}catch{}};
let st=read();st.toured=st.toured||{};st.stamps=st.stamps|0;
const J=()=>window.KitchenJournal,ING=()=>window.KitchenDesign?.ingredients||{};
const dayKey=t=>{const d=new Date(t);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const $=(s,r=document)=>r.querySelector(s);

/* ---------- 去某个地方 ---------- */
function go(view){
 if(view==='chat'){window.KitchenRoom?.navigate('board');window.KitchenPet?.openChat?.();return}
 window.KitchenRoom?.navigate(view);
}

/* ---------- 今日心愿 ---------- */
const TITLES=[[0,'见习帮厨'],[3,'帮厨'],[8,'二厨'],[15,'掌勺'],[30,'看山的饭搭子']];
const titleOf=n=>[...TITLES].reverse().find(([k])=>n>=k);
const nextTitle=n=>TITLES.find(([k])=>k>n);
const COOK=[
 {id:'season',text:c=>'用当季的'+c.seasonName+'做一道菜',go:'board',need:c=>!!c.seasonId,ok:c=>c.rows.some(r=>(r.items||[]).some(i=>i.id===c.seasonId))},
 {id:'soup',text:()=>'煮一锅热乎的汤或炖菜',go:'board',ok:c=>c.rows.some(r=>r.vessel==='pot')},
 {id:'two',text:()=>'凑一桌：今天端上两道菜',go:'board',ok:c=>c.rows.length>=2},
 {id:'new',text:()=>'试一样以前没用过的食材',go:'board',ok:c=>c.rows.some(r=>(r.items||[]).some(i=>!c.before.has(i.id)))},
 {id:'veg',text:()=>'做一道全素的菜',go:'board',ok:c=>c.rows.some(r=>r.items?.length&&(!r.vessel||r.vessel==='plate')&&r.items.every(i=>ING()[i.id]?.category==='vegetable'))}
];
const SIDE=[
 {id:'sweet',text:()=>'饭后来一份甜品',go:'sweet',ok:c=>c.rows.some(r=>r.vessel==='dessert'||r.recipe?.sweet||r.recipe?.bake)},
 {id:'drink',text:()=>'打一杯喝的',go:'board',ok:c=>c.rows.some(r=>r.vessel==='cup')},
 {id:'garden',text:()=>'去菜园浇一次水，或者收一次菜',go:'garden',ok:()=>!!window.KitchenGarden?.actedToday?.()},
 {id:'zhihu',text:()=>'从知乎带一道菜回来做',go:'zhcook',ok:c=>c.rows.some(r=>r.src==='zhihu'||/zhihu\.com/.test(r.url||''))}
];
const STAR={id:'star',text:()=>'在看山挑战里拿一颗新的星',go:'diy',ok:c=>c.stars>c.stars0};
function context(){
 const list=J()?.demo?[]:(J()?.list?.()||[]),k=dayKey(Date.now());
 const rows=list.filter(r=>dayKey(r.t)===k),before=new Set(list.filter(r=>dayKey(r.t)!==k).flatMap(r=>(r.items||[]).map(i=>i.id)));
 const stars=window.KitchenDiy?.stars?.().have|0;
 if(st.wish?.day!==k||!Array.isArray(st.wish.done)){st.wish={day:k,stars0:stars,done:[]};write()}
 let seasonId='';try{const ids=[...(J()?.seasonalCropIDs?.()||[])].filter(id=>typeof id==='string'&&ING()[id]);const n=Math.floor(Date.now()/864e5);seasonId=ids.length?ids[n%ids.length]:''}catch{}
 return {rows,before,stars,stars0:st.wish.stars0,seasonId,seasonName:ING()[seasonId]?.name||''};
}
function wishes(){
 const c=context(),n=Math.floor((Date.now()+8*36e5)/864e5),cook=COOK.filter(w=>!w.need||w.need(c));
 const pick=[cook[n%cook.length],SIDE[n%SIDE.length],STAR];
 let fresh=[];
 const out=pick.map(w=>{const done=st.wish.done.includes(w.id)||!!w.ok(c);if(done&&!st.wish.done.includes(w.id)){st.wish.done.push(w.id);st.stamps++;fresh.push(w)}return {id:w.id,text:w.text(c),go:w.go,done}});
 if(fresh.length){write();announce(fresh.map(w=>w.text(c)))}
 return out;
}
function announce(texts){
 const t=titleOf(st.stamps);
 try{window.KitchenPet?.say?.({key:'wish:'+Date.now(),mood:'happy',pose:'cheer',text:'今日心愿做到了：'+texts.join('、')+'。给你盖个章'+(window.KitchenGarden?'，再送 '+texts.length+' 张种子券':'')+'。现在一共 '+st.stamps+' 个章，你是「'+t[1]+'」。',actions:[]},true)}catch{}
}
const countText=()=>{const w=wishes();return w.filter(x=>x.done).length+'/'+w.length};
function refreshBadges(){const t=countText();document.querySelectorAll('[data-guide-count]').forEach(e=>{e.textContent=t})}

/* ---------- 入口按钮 ---------- */
const ICON='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M10.2 9.2a2 2 0 1 1 2.6 1.9c-.6.3-.8.7-.8 1.4M12 15.4v.1"/></svg>';
const button=()=>'<button type="button" class="side-tab guide-tab" data-guide="open" title="今日心愿和功能索引">'+ICON+'<span>手册</span><i data-guide-count>'+countText()+'</i></button>';
const homeButton=()=>'<button type="button" class="tt-note tt-guide" data-guide="open">'+ICON+'<span>心愿册 <b data-guide-count>'+countText()+'</b></span></button>';
const tourButton=()=>'<button type="button" class="kg-home-tour" data-guide="tours" aria-haspopup="dialog">'+ICON+'<span>新手指引</span></button>';
/* ---------- 手册弹窗 ---------- */
const WHERE=[
 ['用家里现有的食材搭一道菜','去案板，从食材篮点食材','board','去案板'],
 ['煮汤、炖菜，或者打一杯喝的','案板最上面切换「一锅汤 / 一杯饮」','board','去案板'],
 ['做蛋糕、布丁、蛋挞这类甜品','案板最上面点「甜品」，进甜品台','sweet','去甜品台'],
 ['照着一篇知乎菜谱做','食材篮右上角「从知乎找一道」，把链接贴进去','zhcook','去贴链接'],
 ['问问这盘加什么、谁先下锅','点一下看山，就能聊天','chat','问看山'],
 ['真的开火，一步一屏照着做','把菜放进备菜台，点那格蒸笼 →「开始下厨」','board','去备菜台'],
 ['把做好的菜摆上桌，看看山试吃','备菜台右边点「开饭」，或者去餐桌','table','去餐桌'],
 ['玩闯关，做又好吃又离谱的菜','看山挑战：照着点单做，拿星星','diy','去挑战'],
 ['种菜、换种子、看变异作物','菜园：用种子券换种子，种下等它长大','garden','去菜园'],
 ['看做过哪些菜','看山的日记和菜园账本','diary','看日记'],
 ['翻做菜经验和知乎答主怎么说','经验库','knowledge','翻经验库'],
 ['找收藏过的菜、甜品图鉴','收藏册','book','看收藏册'],
 ['点错了想退回去','屏幕下方会出现「撤销」，也可以按 Ctrl+Z','',''],
 ['看山挡住了，或者太吵','按住看山能拖走；打开聊天菜单点「让我安静会儿」','','']
];
let dlg=null;
function wishHTML(){
 const w=wishes(),t=titleOf(st.stamps),nx=nextTitle(st.stamps),pct=nx?Math.round((st.stamps-t[0])/(nx[0]-t[0])*100):100;
 return '<section class="kg-wish"><h3>看山的今日心愿</h3><p class="kg-sub">每天三件小事，做到一件盖一个章。明天会换新的。</p><ul>'+
  w.map(x=>'<li class="'+(x.done?'is-done':'')+'"><i aria-hidden="true">'+(x.done?'✓':'')+'</i><span>'+esc(x.text)+'</span>'+(x.done?'<em>已盖章</em>':'<button type="button" class="secondary" data-guide-go="'+x.go+'">去做</button>')+'</li>').join('')+
  '</ul><div class="kg-rank"><b>'+esc(t[1])+'</b><span class="kg-bar"><i style="width:'+pct+'%"></i></span><small>'+(nx?'已有 '+st.stamps+' 个章，再盖 '+(nx[0]-st.stamps)+' 个升为「'+esc(nx[1])+'」':'已有 '+st.stamps+' 个章')+'</small></div></section>';
}
function open(tours=false){
 close();
 dlg=document.createElement('dialog');dlg.className='kg-dialog';dlg.setAttribute('aria-labelledby','kg-title');
 if(tours)dlg.classList.add('kg-tour-picker');
 dlg.innerHTML=tours?'<header><h2 id="kg-title">新手指引</h2><button type="button" class="round" data-guide="close" aria-label="关闭">×</button></header><div class="kg-routes">'+[['board','做第一道菜','选食材、调味，把菜端上桌。'],['diy','接看山的点单','看懂目标，做好一道挑战菜。']].map(([id,title,desc])=>{
  const saved=st.progress?.[id];
  const action=saved?'继续':st.finished?.[id]?'重看':'开始';
  return '<button type="button" data-guide-tour="'+id+'"><span><b>'+title+'</b><small>'+desc+'</small></span><em>'+action+' ›</em></button>';
 }).join('')+'</div>':'<header><h2 id="kg-title">厨房手册</h2><button type="button" class="round" data-guide="close" aria-label="关闭">×</button></header><div class="kg-body"><div class="kg-left">'+wishHTML()+
  '</div>'+
  '<section class="kg-where"><h3>功能在哪</h3><ul>'+WHERE.map(([want,how,to,label])=>'<li><div><b>我想'+esc(want)+'</b><span>'+esc(how)+'</span></div>'+(to?'<button type="button" class="text-btn" data-guide-go="'+to+'">'+esc(label)+' →</button>':'')+'</li>').join('')+'</ul></section></div>';
 document.body.append(dlg);
 const current=dlg;
 current.addEventListener('close',()=>{current.remove();if(dlg===current)dlg=null;});
 dlg.addEventListener('click',e=>{if(e.target===dlg)close()});
 try{dlg.showModal()}catch{dlg.setAttribute('open','')}
}
function close(){if(dlg){try{dlg.close()}catch{}dlg?.remove();dlg=null}}

/* ---------- 新手引导：一个高亮框 + 一张说明卡 ---------- */
const TOURS={
 board:{view:'board',ready:'.pantry',steps:[
  ['.vessel-switch','先决定做什么','一盘菜、一锅汤、一杯饮，还是甜品。中途可以换，已经选的食材会留着。'],
  ['.pantry','从食材篮挑食材','点一样就放上案板，再点一次拿走。右上角能搜，也能「从知乎找一道」。'],
  ['.empty-board, .bench, .board-shelf','案板：怎么切、怎么做','食材放上来以后，在这里选切法和做法，再到「整道调味」定口味。看山会在旁边给搭配建议。'],
  ['.board-side','右边看成品','成品图、用料和时间跟着你的选择变。做好了，就点这里的「放进备菜台」。'],
  ['.kanshan-pet','有事问看山','点一下看山就能聊：这盘加什么、谁先下锅、知乎怎么说。按住能把它拖走，气泡里可以让它安静会儿。'],
  ['.tray-bar','备菜台：凑一桌再开饭','做好的菜先放进蒸笼。点蒸笼能看做法、开始下厨（一步一屏带计时）。凑齐了点「开饭」，看山会挨盘尝。'],
  ['.mast-side','逛逛厨房','点「看山挑战」接单，点「菜园」去收菜。收藏册和经验库在「菜单」里。']]},
 diy:{view:'diy',ready:'#diy-root',steps:[
  ['#diy-root [data-do="diyLevel"].is-next:not(:disabled), #diy-root [data-do="diyLevel"].diy-continue, #diy-root [data-do="diyLevel"]:not(:disabled), #diy-root .diy-back','挑一张看山的点单','每关一张单子，亮着的是下一关。照着单子做，最多能拿三颗星。'],
  ['#diy-root .diy-order','单子上写着目标','看山想要多好吃、多「雷霆」（离谱）。★ 做进目标区，★★ 在规定步数内做到，★★★ 找到隐藏组合。'],
  ['#diy-root .diy-rack, #diy-root .diy-tray','点食材和调料','每放一样、每换一次做法算一步。'],
  ['#diy-root .diy-map, #diy-root .map','看地图上的小点','小点就是你这盘菜现在的位置，把它做进亮着的目标区。'],
  ['#diy-root [data-do="diyUndo"]','撤销不算步数','放错了点撤销，那一步的步数会一起退回。'],
  ['#diy-root [data-do="diySubmit"]','做好了交给看山','小点进了目标区，就可以交单拿星。']]}
};
let tour=null;
function startTour(name){
 const T=TOURS[name];if(!T)return;close();
 if(!$(T.ready)?.getClientRects().length)go(T.view);
 if($(T.ready))runTour(name);
}
function visibleAnchor(sel){return [...document.querySelectorAll(sel)].find(el=>el.getClientRects().length);}
function runTour(name){
 endTour();
 const T=TOURS[name],steps=T.steps.map(([sel,t,d])=>({sel,el:visibleAnchor(sel),t,d})).filter(s=>name==='diy'||s.el);
 st.toured[name]=1;write();document.querySelector('.kg-invite')?.remove();
 if(!steps.length)return;
 const root=document.createElement('div');root.className='kg-tourlayer';root.innerHTML='<div class="kg-hole"></div><div class="kg-card" role="dialog" aria-live="polite"><p class="kg-step"></p><h3></h3><p class="kg-text"></p><div class="kg-btns"><button type="button" class="text-btn" data-t="skip">跳过</button><span></span><button type="button" class="secondary" data-t="prev">上一步</button><button type="button" class="primary" data-t="next">下一步</button></div></div>';
 document.body.append(root);
 tour={root,steps,i:0,name,opener:document.activeElement};
 if(document.getElementById('studio'))document.getElementById('studio').inert=true;
 root.querySelector('.kg-card').setAttribute('aria-label','看山的新手引导');
 root.addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;if(b.dataset.t==='skip')endTour();else if(b.dataset.t==='prev')show(tour.i-1);else if(tour.i>=tour.steps.length-1){(st.finished||={})[name]=true;delete st.progress[name];write();endTour()}else show(tour.i+1)});
 show(Math.max(0,steps.findIndex(s=>s.sel===st.progress?.[name])));
}
function show(i){
 if(!tour)return;tour.i=Math.max(0,Math.min(tour.steps.length-1,i));
 const s=tour.steps[tour.i],card=$('.kg-card',tour.root);
 if(tour.name==='diy'&&tour.i>0&&!visibleAnchor('#diy-root .diy-order')){
  const order=visibleAnchor('#diy-root .diy-continue[data-do="diyLevel"], #diy-root .is-next[data-do="diyLevel"]')||visibleAnchor('#diy-root [data-do="diyLevel"]:not(:disabled)');
  if(order)window.KitchenDiy?.start(order.dataset.val);
 }
 s.el=visibleAnchor(s.sel);
 if(!s.el){endTour();return}
 (st.progress||={})[tour.name]=s.sel;write();
 clearInterval(track);track=s.el.matches('.kanshan-pet')?setInterval(place,150):0;
 const fixed=!!s.el.closest('.tray-bar, .kanshan-pet, .site-mast');
 if(!fixed)s.el.scrollIntoView({block:'center',behavior:'auto'});
 $('.kg-step',card).textContent=(tour.i+1)+' / '+tour.steps.length;$('h3',card).textContent=s.t;$('.kg-text',card).textContent=s.el.matches('.diy-back')?'你正在做这张单子。「全部单子」可以回到点单册挑下一关。':s.d;
 $('[data-t="prev"]',card).hidden=tour.i===0;$('[data-t="next"]',card).textContent=tour.i===tour.steps.length-1?'知道了':'下一步';
 place();$('[data-t="next"]',card).focus({preventScroll:true});
}
function place(){
 if(!tour)return;const s=tour.steps[tour.i];if(!s.el?.isConnected)return;const hole=$('.kg-hole',tour.root),card=$('.kg-card',tour.root);
 const r=s.el.getBoundingClientRect(),pad=8,W=innerWidth,H=innerHeight;
 const x=Math.max(4,r.left-pad),y=Math.max(4,r.top-pad),w=Math.min(W-8-x,r.width+pad*2),h=Math.min(H-8-y,r.height+pad*2);
 Object.assign(hole.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
 const cw=Math.min(360,W-24),ch=card.offsetHeight||190;card.style.width=cw+'px';
 let cy=y+h+12;if(cy+ch>H-8)cy=y-ch-12;if(cy<8)cy=Math.max(8,Math.min(H-ch-8,y+h-ch-16));
 let cx=Math.max(12,Math.min(W-cw-12,x+w/2-cw/2));
 if(cy>y-ch&&cy<y+h&&w<W*.6)cx=x+w+12+cw<W?x+w+12:Math.max(12,x-cw-12);
 card.style.left=cx+'px';card.style.top=cy+'px';
}
let track=0;
function endTour(){
 if(!tour)return;
 const {opener,root}=tour;
 clearInterval(track);track=0;
 root.remove();tour=null;
 const studio=document.getElementById('studio');if(studio)studio.inert=false;
 if(opener?.isConnected)opener.focus({preventScroll:true});
}
addEventListener('resize',place);addEventListener('scroll',place,true);
addEventListener('keydown',e=>{if(tour&&e.key==='Escape'){e.stopPropagation();endTour()}},true);

// 第一次进案板 / 看山挑战时自动带一遍；已经做过菜的老用户不打扰
function firstVisit(view){
 if(!['board','diy'].includes(view)||st.toured[view]||demo||J()?.list?.().length)return;
 const head=document.querySelector('#main-content h1')?.parentElement;
 if(!head||head.querySelector('.kg-invite'))return;
 const invite=document.createElement('button');
 invite.type='button';invite.className='text-btn kg-invite';invite.dataset.guideTour=view;
 invite.textContent=view==='board'?'初次下厨？让看山带路':'第一次接单？看看怎么玩';
 head.append(invite);
}

/* ---------- 日记：这一天做的全部菜 ---------- */
function dayDialog(key){
 const d=J()?.day?.(key);if(!d)return;
 const KD=window.KitchenDesign,names=ING();
 const art=r=>{try{const x=r.recipe||{...KD.createDish(),items:r.items,vessel:r.vessel,addins:r.addins||[],flavor:r.flavor||''};return window.dishArtMarkup?.(x,{compact:true})||''}catch{return ''}};
 const dt=new Date(d.t),box=document.createElement('dialog');box.className='kg-dialog kg-day';
 box.innerHTML='<header><h2>'+(dt.getMonth()+1)+' 月 '+dt.getDate()+' 日 · 一共 '+d.rows.length+' 道</h2><button type="button" class="round" data-guide="close-day" aria-label="关闭">×</button></header><ul class="kg-dishes">'+
  d.rows.map(r=>{const t=new Date(r.t),zh=/^https:\/\/(?:[a-z0-9-]+\.)*zhihu\.com\//i.test(r.url||'');
   return '<li><div class="kg-dish-art">'+art(r)+'</div><div><b>'+esc(r.name)+'</b><span>'+String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0')+' · '+esc((r.items||[]).map(i=>names[i.id]?.name).filter(Boolean).join('、'))+(r.forWhom?.length?' · 给'+esc(r.forWhom.join('、'))+'做的':'')+'</span>'+(zh?'<a href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">知乎原文 ↗</a>':'')+'</div></li>'}).join('')+'</ul>';
 document.body.append(box);
 box.addEventListener('close',()=>box.remove());
 box.addEventListener('click',e=>{if(e.target===box||e.target.closest('[data-guide="close-day"]'))box.close()});
 try{box.showModal()}catch{box.setAttribute('open','')}
}

document.addEventListener('click',e=>{
 const t=e.target;
 const day=t.closest?.('[data-jr-day]');if(day){dayDialog(day.dataset.jrDay);return}
 const g=t.closest?.('[data-guide]');if(g){if(g.dataset.guide==='tours')open(true);else if(g.dataset.guide==='open')open();else if(g.dataset.guide==='close')close();return}
 const to=t.closest?.('[data-guide-go]');if(to){const v=to.dataset.guideGo;close();go(v);return}
 const tr=t.closest?.('[data-guide-tour]');if(tr){startTour(tr.dataset.guideTour);return}

});
window.KitchenGuide={wishHTML,button,homeButton,tourButton,open,close,startTour,endTour,firstVisit,wishes,skipTours:()=>{st.toured={auto:1,board:1,diy:1};write();endTour()}};
})();
