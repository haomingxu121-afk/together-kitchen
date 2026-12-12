// 下厨模式：一步一屏，大字，带计时器。手上沾着油也能点“下一步”。
(() => {
'use strict';
let host, plan, title, index = 0, timers = new Map(), wake = null, lastFocus = null, tick = 0;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function minutesOf(step) {
 if (Number.isFinite(step.minutes) && step.minutes > 0) return step.minutes;
 const m = String(step.text).match(/(\d+)\s*(?:到|至|-|～|~)?\s*(\d+)?\s*分钟/);
 return m ? Number(m[2] || m[1]) : 0;
}
function fmt(sec) { const s = Math.max(0, Math.round(sec)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

let mealPages=null;
function pages() {
 if(mealPages)return mealPages;
 return [{intro: true}, ...plan.steps, {done: true}];
}
function timerFor(i) { return timers.get(i); }
function remaining(t) { return t.paused ? t.left : (t.end - Date.now()) / 1000; }

function dessertSource(p){
 if(!p.measureNote||!p.source)return '';
 let url;
 try{url=new URL(p.source.url);}catch{return '';}
 if(url.protocol!=='https:')return '';
 return '<aside class="cook-note"><p>'+esc(p.measureNote)+'</p><details><summary>查看配方依据</summary><p>'+esc(p.source.original||'')+'</p><a href="'+esc(url.href)+'" target="_blank" rel="noopener noreferrer">'+esc([p.source.author,p.source.title].filter(Boolean).join(' · '))+' ↗</a></details>'+(window.KitchenSweetStudio?.communityReferences(p.source)||'')+'</aside>';
}
function render() {
 const all = pages(), page = all[index], total = page.recipe?.steps.length ?? all.length - 2;
 if(page.recipe){plan=page.recipe;title=plan.name;}
 const stepNo = page.stepNo ?? index;
 let body = '';
 if (page.intro) {
  body = '<p class="cook-kicker">先备齐这些</p><h2 class="cook-title" tabindex="-1">' + esc(title) + '</h2>' +
   '<ul class="cook-list">' + (plan.groceries || []).map(g => '<li><span>' + esc(g.name) + '</span><b>' + g.qty + ' ' + esc(g.unit) + '</b></li>').join('') + '</ul>' +
   (plan.sourceMeasured?'<p class="cook-note" data-src="verified">'+esc(plan.measureNote)+'</p>':plan.origin?'<p class="cook-note">'+(plan.origin.path==='pasted'?'步骤取自粘贴片段。':'步骤来自知乎回答。')+'材料表按人数估算。'+(plan.origin.partial?'部分步骤未读全，做之前请核对原文。':'')+(plan.origin.stale?'当前食材或做法已经调整。':'')+' '+window.KitchenSourceUI.sourceLink(plan.origin,'查看原文')+'</p>':plan.sourceFallback?'<p class="cook-note">目前只识别到菜名或食材，以下是厨房模板做法。材料表按人数估算。</p>':plan.estimated?'<p class="cook-note">厨房模板估量。配料克数和炖煮时间可按锅具、肉块大小和实际熟度调整。</p>':'')+
   dessertSource(plan)+(!plan.origin?window.KitchenSourceUI?.templateReferences(plan)||'':'')+(plan.origin?.partial ? '<p class="cook-meta">已收录 '+plan.origin.count+' 步，另有步骤待核对。</p>' : plan.minutes ? '<p class="cook-meta">一共 ' + total + ' 步，大约 ' + plan.minutes + ' 分钟</p>' : '<p class="cook-meta">一共 ' + total + ' 步</p>');
 } else if (page.done) {
  body = '<p class="cook-kicker">做完啦</p><h2 class="cook-title" tabindex="-1">' + (mealPages?'整桌菜':esc(title)) + ' 可以上桌了</h2><p class="cook-text">趁热吃。吃完回到餐桌点「饭后记一口」，下次看山会记得这次的咸淡。</p>';
 } else {
  const min = minutesOf(page), t = timerFor(index);
  body = '<p class="cook-kicker">' +(plan.origin ? esc(window.KitchenSourceUI.stepNote(page)) : '第 '+stepNo+' 步，共 '+total+' 步')+'</p><h2 class="cook-title" tabindex="-1">' + esc(page.title) + '</h2><p class="cook-text">' + esc(page.text) + (page.gap&&plan.origin?' '+window.KitchenSourceUI.sourceLink(plan.origin,'打开原文'):'') + '</p>' +
   (window.KitchenSourceUI?.stepSources(page)||'')+
   (page.quote?'<details class="cook-why"><summary>对应原句</summary><p>'+esc(page.quote)+'</p></details>':'')+
   (page.why ? '<details class="cook-why"' + (index === 1 ? ' open' : '') + '><summary>为什么这样做</summary><p>' + esc(page.why) + '</p></details>' : '') +
   (min ? timerMarkup(index, min, t) : '');
 }
 const running = [...timers.entries()].filter(([i, t]) => i !== index && !t.finished);
 host.innerHTML =
  '<div class="cook-top"><div class="cook-progress" aria-hidden="true">' + all.slice(1, -1).map((_, i) => '<i class="' + (i + 1 < index ? 'is-done' : i + 1 === index ? 'is-now' : '') + '"></i>').join('') + '</div>' +
  '<button type="button" class="cook-close" data-cook="close" aria-label="退出下厨模式">退出</button></div>' +
  (running.length ? '<div class="cook-running">' + running.map(([i, t]) => '<button type="button" data-cook="goto" data-i="' + i + '"><b data-left="' + i + '">' + fmt(remaining(t)) + '</b> ' + esc(all[i].title) + '</button>').join('') + '</div>' : '') +
  '<div class="cook-page">' + (page.course?'<p class="meal-course">'+esc(page.course)+'</p>':'') + body + '</div>' +
  '<div class="cook-nav"><button type="button" class="cook-prev" data-cook="prev"' + (index === 0 ? ' disabled' : '') + '>上一步</button>' +
  (page.done ? '<button type="button" class="cook-next" data-cook="close">回到厨房</button>' : '<button type="button" class="cook-next" data-cook="next">' + (page.intro ? '开始做' : mealPages && all[index+1]?.intro ? '下一道菜' : index === all.length - 2 ? '做好了' : '下一步') + '</button>') + '</div>';
 host.querySelector('.cook-title')?.focus({preventScroll: true});
}
function timerMarkup(i, min, t) {
 const total = min * 60, left = t ? remaining(t) : total, pct = Math.max(0, Math.min(1, left / total));
 const r = 54, c = 2 * Math.PI * r;
 return '<div class="cook-timer' + (t?.finished ? ' is-finished' : '') + '"><svg viewBox="0 0 128 128" aria-hidden="true"><circle cx="64" cy="64" r="' + r + '" class="ring-bg"/><circle cx="64" cy="64" r="' + r + '" class="ring" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - pct)).toFixed(1) + '" data-ring="' + i + '" data-c="' + c + '" data-total="' + total + '"/></svg>' +
  '<div class="cook-clock"><b data-left="' + i + '" role="timer">' + (t?.finished ? '到时间了' : fmt(left)) + '</b>' +
  (t?.finished ? '<button type="button" data-cook="reset" data-i="' + i + '">再计一次</button>' : t && !t.paused ? '<button type="button" data-cook="pause" data-i="' + i + '">暂停</button>' : '<button type="button" data-cook="start" data-i="' + i + '" data-min="' + min + '">' + (t ? '继续' : '计时 ' + min + ' 分钟') + '</button>') + '</div></div>';
}
function startTicker() {
 if (tick) return;
 tick = setInterval(() => {
  if (!host?.isConnected || document.hidden) return;
  for (const [i, t] of timers) {
   if (t.paused || t.finished) continue;
   const left = remaining(t);
   if (left <= 0) { t.finished = true; ring(pages()[i]?.title); render(); continue; }
   host.querySelectorAll('[data-left="' + i + '"]').forEach(el => el.textContent = fmt(left));
   const ringEl = host.querySelector('[data-ring="' + i + '"]');
   if (ringEl) ringEl.setAttribute('stroke-dashoffset', (ringEl.dataset.c * (1 - left / ringEl.dataset.total)).toFixed(1));
  }
  if (![...timers.values()].some(t => !t.paused && !t.finished)) { clearInterval(tick); tick = 0; }
 }, 500);
}
function ring(label) {
 window.KitchenSound?.play('alarm');
 const n = document.querySelector('#studio-notice');
 if (n) { n.hidden = false; n.innerHTML = '<div class="notice-pop">「' + esc(label || '这一步') + '」到时间了</div>'; }
}
async function keepAwake() { try { wake = await navigator.wakeLock?.request('screen'); } catch {} }

function act(e) {
 const b = e.target.closest('[data-cook]'); if (!b) return;
 const a = b.dataset.cook, i = Number(b.dataset.i), last = pages().length - 1;
 if (a === 'close') return close();
 if (a === 'next') index = Math.min(last, index + 1);
 if (a === 'prev') index = Math.max(0, index - 1);
 if (a === 'goto') index = i;
 if (a === 'start') { const t = timers.get(i); if (t?.paused) { t.end = Date.now() + t.left * 1000; t.paused = false; } else timers.set(i, {end: Date.now() + Number(b.dataset.min) * 60000}); startTicker(); }
 if (a === 'pause') { const t = timers.get(i); if (t) { t.left = remaining(t); t.paused = true; } }
 if (a === 'reset') timers.delete(i);
 render();
}
function key(e) {
 if (!host?.isConnected) return;
 if (e.key === 'Escape') { e.preventDefault(); close(); }
 else if (e.key === 'ArrowRight' && !e.target.closest('input,textarea')) { index = Math.min(pages().length - 1, index + 1); render(); }
 else if (e.key === 'ArrowLeft' && !e.target.closest('input,textarea')) { index = Math.max(0, index - 1); render(); }
}
function openMeal(dishes,key,serveAt,onServed,saved,saveProgress,showList){
 if(!dishes.length)return;
 const session={served:false};
 const rows=dishes.map(d=>{
  const prev=saved[d.rowId];
  const keep=prev?.signature===d.signature?prev:{};
  return {...d,due:d.unknown?null:serveAt-d.lead*60000,status:keep.status||'waiting',index:keep.index||0,
   started:keep.started||0,stepEnd:keep.stepEnd||0,announced:!!keep.announced,timerAnnounced:!!keep.timerAnnounced};
 });
 function persist(){
  saveProgress(Object.fromEntries(rows.map(r=>[r.rowId,{signature:r.signature,status:r.status,index:r.index,started:r.started,stepEnd:r.stepEnd,announced:r.announced,timerAnnounced:r.timerAnnounced}])));
 }
 persist();
 const clock=ts=>new Date(ts).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false});
 const target=document.querySelector('#inline-meal');if(!target)return;
 const box=document.createElement('section');box.dataset.inline='';
 box.className='meal-console';box.setAttribute('aria-labelledby','mc-title');
 target.replaceChildren(box);
 const seconds=ms=>fmt(Math.ceil(Math.max(0,ms)/1000));
 const when=r=>r.unknown?'原文用时待核对':clock(r.due)+' · 开饭前 '+r.lead+' 分钟';
 function stepClock(r){
  const step=r.plan.steps[r.index];
  const minutes=step?minutesOf(step):0;
  r.stepEnd=minutes?Date.now()+minutes*60000:0;r.timerAnnounced=false;
  if(minutes && /慢炖|焖煮|小火.{0,7}[煮炖焖]|炖至/.test(step.title+' '+step.text) && caution(r,step).includes('mc-wait')){
   window.KitchenSound?.play('soup-simmer');
  }
 }
 function caution(r,step){
  const words=[step.title,String(step.text||'').split('〔')[0]].join(' ');
  if(/洗切备料|准备食材/.test(step.title))return '';
  if(/快炒|爆炒|翻炒|煎至|不停搅拌|不断搅拌|翻面|大火收汁/.test(words))
   return '<strong class="mc-attend">守在锅边 · 留意火候</strong>';
  if(/慢炖|焖煮|小火.{0,7}[煮炖焖]|冷藏|冷却|静置|上锅蒸|盖盖蒸|蒸软|蒸至|蒸熟|蒸制|烘烤|启动.{0,10}(加热|程序)|加热程序|冷藏定型|炖至/.test(words))
   return '<strong class="mc-wait">等待中 · '+esc(window.KitchenLocalEngine.memory('simmer_wait'))+' 留意炉火与计时。</strong>';
  if(r.kind==='wok'&&/热锅|入锅|下锅|炒熟|锅中炒/.test(words))
   return '<strong class="mc-attend">守在锅边 · 留意火候</strong>';
  return '';
 }
 function rowCard(r,i){
  const name=esc(r.plan.name),step=r.plan.steps[r.index]||{};
  const action=(v,label)=>'<button type="button" class="secondary" data-row="'+i+'" data-act="'+v+'">'+label+'</button>';
  const due=r.due!==null&&r.due<=Date.now();
  const status=r.status==='done'?'已完成':r.status==='active'?'进行中':due?'待开始':r.unknown?'手动安排':'待开始';
  let body='';
  if(r.status==='waiting'){
   body=(r.unknown?'<p>核对原文后，选择合适的开始时间。</p>':'<p data-count="due" data-i="'+i+'"></p>')+
    action('start',due||r.unknown?'开始这道菜':'提前开始');
  }else if(r.status==='active'){
   body='<p>第 '+(r.index+1)+' / '+r.plan.steps.length+' 步 · '+esc(step.title)+'</p><p>'+esc(step.text).replace(/([\u4e00-\u9fff]{1,6}\s*\d+(?:\.\d+)?\s*(?:毫升|克|勺|瓣))/g,'<b class="mc-dose">$1</b>')+'</p>'+
    (step.gap&&r.plan.origin?window.KitchenSourceUI.sourceLink(r.plan.origin,'打开原文'):'')+
    caution(r,step)+(r.stepEnd?'<p data-count="step" data-i="'+i+'"></p>'+(r.stepEnd>Date.now()&&caution(r,step).includes('mc-wait')?'<button type="button" class="mc-skip-wait" data-row="'+i+'" data-act="skip">演示快进</button>':''):'')+
    (r.minutes?'<small data-count="dish" data-i="'+i+'"></small>':'')+
    action('next',r.index+1===r.plan.steps.length?'这道菜完成了':'完成这一步');
  }
  return '<article class="mc-card" data-wait="'+(r.status==='active'&&r.stepEnd>Date.now()&&caution(r,step).includes('mc-wait'))+'" data-state="'+r.status+'" data-due="'+(due&&r.status==='waiting')+'" data-expanded="'+expandedWait.has(i)+'"><header><small>'+when(r)+'</small><b>'+status+'</b></header><h3>' +name+'</h3>'+(r.plan.schoolRef?'<aside><span class="src-tag" data-src="verified">已核原句</span> '+esc(r.plan.schoolRef.quote)+' · <a href="'+esc(r.plan.schoolRef.url)+'" target="_blank" rel="noopener noreferrer">'+esc(r.plan.schoolRef.author)+'</a></aside>':'')+body+(r.stepEnd>Date.now()&&r.status==='active'&&caution(r,step).includes('mc-wait')?'<button type="button" class="mc-expand" data-expand="'+i+'" aria-expanded="'+expandedWait.has(i)+'">'+(expandedWait.has(i)?'收起计时详情':'展开计时详情')+'</button>':'')+'</article>';
 }
 const expandedWait=new Set();
 function render(){
  const done=rows.filter(r=>r.status==='done').length;
  box.innerHTML='<header class="mc-header"><div><h2 id="mc-title">'+(done===rows.length?'这桌做好了':'整桌跟做')+'</h2><span>'+done+' / '+rows.length+' 道完成 · 预计 '+clock(serveAt)+' 开饭</span></div><div class="mc-tools"><button class="secondary" data-shopping>采购清单</button><button type="button" class="secondary" data-serve>跳过步骤，直接上桌</button></div></header>'+
   (done===rows.length?'<p class="mc-finish"><button type="button" class="primary" data-serve>上桌，去我的餐桌</button></p>':'<p class="mc-up" role="status"></p>')+
   '<div class="mc-grid">'+rows.map(rowCard).join('')+'</div>';
  updateClocks();
 }
 function updateClocks(){
  const at=Date.now(),next=rows.find(r=>r.status==='waiting'&&r.due!==null);
  const up=box.querySelector('.mc-up');
  if(up){
   const due=rows.filter(r=>r.status==='waiting'&&r.due!==null&&r.due<=at);
   const message=due.length?'现在该开始：'+due.map(r=>r.plan.name).join('、'):next?'下一道 · '+next.plan.name+'（'+when(next)+'）':rows.some(r=>r.status==='waiting')?'用时待核对的菜可手动开始。':'各道菜可分别推进，做好一道就确认一道。';
   if(up.textContent!==message)up.textContent=message;
  }
  for(const el of box.querySelectorAll('[data-count]')){
   const r=rows[Number(el.dataset.i)],type=el.dataset.count;
   el.textContent=type==='due'?(r.due<=at?'':'距离开始 '+seconds(r.due-at)):
    type==='step'?(r.stepEnd<=at?'本步计时结束，请检查实际进度':'本步倒计时 '+seconds(r.stepEnd-at)):
    '这道菜预计剩余 '+seconds(r.started+r.minutes*60000-at);
  }
 }
 function tick(){
  const at=Date.now();
  let changed=false;
  for(const r of rows){
   if(r.status==='waiting'&&r.due!==null&&r.due<=at&&!r.announced){r.announced=true;changed=true;}
   if(r.status==='active'&&r.stepEnd&&r.stepEnd<=at&&!r.timerAnnounced){r.timerAnnounced=true;changed=true;}
  }
  if(changed){persist();window.KitchenSound?.play('alarm');render();}else updateClocks();
 }
 box.addEventListener('click',e=>{
  const toggle=e.target.closest('[data-expand]');if(toggle){const i=Number(toggle.dataset.expand);if(expandedWait.has(i))expandedWait.delete(i);else expandedWait.add(i);render();box.querySelector('[data-expand="'+i+'"]')?.focus({preventScroll:true});return}
  if(e.target.closest('[data-shopping]')){showList();return;}

  if(e.target.closest('[data-serve]')){
   if(!session.served&&onServed())session.served=true;
   return;
  }
  const b=e.target.closest('[data-act]');if(!b)return;
  const r=rows[Number(b.dataset.row)];
  if(b.dataset.act==='start'&&r.status==='waiting'){r.status='active';r.started=Date.now();stepClock(r);}
  else if(b.dataset.act==='skip'&&r.status==='active'&&r.stepEnd>Date.now()){r.stepEnd=Date.now();r.timerAnnounced=true;}
  else if(b.dataset.act==='next'&&r.status==='active'){
   if(r.index+1>=r.plan.steps.length){r.status='done';r.stepEnd=0;}
   else {r.index++;stepClock(r);}
  }
  persist();render();
  (box.querySelector('[data-row="'+b.dataset.row+'"]')||box.querySelector('[data-serve],[data-act]')||box.querySelector('[data-close]')).focus({preventScroll:true});
 });
 render();tick();
 const interval=setInterval(()=>{if(box.isConnected)tick();else clearInterval(interval);},500);
}

function open(p, name, flow=null) {
 if (!p?.steps?.length) return;
 mealPages=flow; plan = p; title = name || p.name; index = 0; timers = new Map();
 lastFocus = document.activeElement;
 host = document.createElement('section');
 host.className = 'cook-mode'; host.setAttribute('role', 'dialog'); host.setAttribute('aria-modal', 'true'); host.setAttribute('aria-label', '下厨模式：' + title);
 host.addEventListener('click', act);
 document.addEventListener('keydown', key);
 document.body.append(host); document.body.classList.add('is-cooking');
 const studioDialog = document.querySelector('#studio-dialog'); if (studioDialog?.open) studioDialog.close();
 render(); keepAwake();
 if (!reduce.matches) host.animate([{opacity: 0, transform: 'translateY(16px)'}, {opacity: 1, transform: 'none'}], {duration: 260, easing: 'ease-out'});
}
function close() {
 document.removeEventListener('keydown', key);
 host?.remove(); host = null; document.body.classList.remove('is-cooking');
 clearInterval(tick); tick = 0; timers.clear();
 try { wake?.release(); } catch {} wake = null;
 lastFocus?.focus?.({preventScroll: true});
}
window.KitchenCook = {open, openMeal, close, minutesOf};
})();
