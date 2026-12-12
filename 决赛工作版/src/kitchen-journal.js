// 一起厨房 · 菜园记账和看山的厨房日记（v29）。
// 每端上桌一道菜（含从知乎链接摆上桌、配餐单独上桌），就记一笔：哪天、几点、什么菜、用了哪些食材、给谁做、当时的节气和天气。
// 菜园：主页的菜园按这本账长——做过几次番茄，番茄就长到第几茬；常做鸡蛋，篱笆边会多几只鸡；很久没来，菜园长草。
// 日记：按天翻，每天一页，看山用自己的口气记下来；本月小结在最上面。只存在这台设备上（localStorage）。
// 地址里加 ?demo=1 用一份示范账本（不写进你的设备），比赛演示时菜园和日记都有东西看。
(() => {
'use strict';
const KD = window.KitchenDesign, KV = window.KitchenVessel;
const ingredients = KD.ingredients;
const key = 'together-kitchen.journal.v1';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nm = id => ingredients[id]?.name || id;
const demo = new URLSearchParams(location.search).get('demo') === '1';
let memoryLog = null;

// ---------- 账本 ----------
function readLog() {
  if (demo) return memoryLog ||= demoLog();
  try {
    const list = JSON.parse(localStorage.getItem(key));
    if (!Array.isArray(list)) return [];
    return list.filter(r => r && Number.isFinite(r.t) && Array.isArray(r.items))
      .map(r => ({...r, items:r.items.filter(i => i && Object.hasOwn(ingredients,i.id)), forWhom:Array.isArray(r.forWhom) ? r.forWhom : []}))
      .filter(r => r.items.length);
  } catch { return []; }
}
function writeLog(list) {
  if (demo) { memoryLog = list; return; }
  try { localStorage.setItem(key, JSON.stringify(list.slice(-400))); } catch { }
}
// dish：cleanDish 之后的菜；o：{name, people, src:'serve'|'zhihu'|'meal', url}
function record(dish, o = {}) {
  const items = (dish?.items || []).filter(i => ingredients[i.id]).map(i => ({ id: i.id, cut: i.cut, method: i.method }));
  if (!items.length) return null;
  const w = window.KitchenSeasons?.cachedWeather?.(), t = window.KitchenSeasons?.term?.(new Date());
  const prepId=typeof o.prepId==='string'?o.prepId.slice(0,100):'';
  const list=readLog();
  if(prepId&&list.some(row=>row.prepId===prepId))return null;
  const row = { id: KD.localId(), ...(prepId?{prepId}:{}), t: Date.now(), name: String(o.name || dish.name || '').slice(0, 32) || items.map(i => nm(i.id)).join(''), items, vessel: KV.vesselOf(dish), flavor: dish.flavor || '',
    addins: dish.addins || [], people: o.people || 1, forWhom: (dish.forWhom || []).map(p => String(p.name || '').slice(0, 12)).filter(Boolean),
    term: t?.name || '', weather: w ? { kind: w.kind, label: w.label, temp: w.temp, venue: w.src === 'venue' ? (w.city || '展场') : '' } : null, src: o.src || 'serve', url: o.url || '' };
  try{const home=window.KitchenGarden?.useFor?.(items.map(i=>i.id),row.id);if(home?.length){row.home=home;row.plots=window.KitchenGarden.receiptPlots(row.id)}}catch{}
  row.recipe = structuredClone(dish);
  const displaced = list.length >= 400 ? list.slice(0, list.length - 399) : [];
  writeLog([...list, row].slice(-400));
  const before=counts(list);
  if(items.some(i=>PLANT[i.id] && !before[i.id]))window.KitchenSound?.play('sprout');
  // Keep displaced rows only in the temporary undo receipt, outside the persisted journal.
  if (displaced.length) Object.defineProperty(row,'displaced',{value:displaced});

  return row;
}

function noteTaste(id,choice){
  if(!id||!Object.hasOwn(NOTE,choice))return;
  const rows=readLog(),row=rows.find(r=>r.id===id);if(row){row.tasteNote=NOTE[choice];writeLog(rows);}
}
function undoEntries(receipts) {
  const entries = Array.from(receipts || []).filter(Boolean);
  if (!entries.length) return;
  let list = readLog();
  for (const row of entries.reverse()) {
    if (!list.some(r => r.id === row.id)) continue;
    window.KitchenGarden?.restoreFor?.(row.id);
    list = [...(row.displaced || []), ...list.filter(r => r.id !== row.id)];
  }
  writeLog(list.slice(-400));
}

// ---------- 菜园 ----------
const PLANT = { tomato: 'tomato', eggplant: 'eggplant', pepper: 'pepper', cucumber: 'cucumber', zucchini: 'zucchini', beans: 'beans',
  napa: 'leafy', cabbage: 'leafy', bokchoy: 'leafy', lettuce: 'leafy', spinach: 'leafy', broccoli: 'broccoli',
  carrot: 'carrot', potato: 'potato', onion: 'onion', pumpkin: 'pumpkin', lotus: 'lotus', shiitake: 'mushroom', oyster: 'mushroom', enoki: 'mushroom' };
const VINE = new Set(['tomato', 'eggplant', 'pepper', 'cucumber', 'zucchini', 'beans']);
const HEN = new Set(['egg', 'chicken', 'wings']);
function seasonalCropIDs(){
 const term=window.KitchenSeasons?.term?.()?.name||'';
 if(/立冬|小雪|大雪|冬至|小寒|大寒/.test(term))return ['napa','carrot','shiitake'];
 if(/立春|雨水|惊蛰|春分|清明|谷雨/.test(term))return ['spinach','bokchoy','broccoli'];
 if(/立夏|小满|芒种|夏至|小暑|大暑/.test(term))return ['cucumber','tomato','zucchini'];
 return ['pumpkin','lotus','potato'];
}
function levelsFor(id){return seasonalCropIDs().includes(id)?[2,5]:[3,6];}
function stageOf(id,n){const [grow,ripe]=levelsFor(id);return n>=ripe?3:n>=grow?2:n>=1?1:0;}

function counts(list = readLog()) {
  const c = Object.create(null);
  for (const r of list) for (const i of r.items) c[i.id] = (c[i.id] || 0) + 1;
  return c;
}
function garden() {
  const list = readLog(), c = counts(list);
  const last = list.length ? list[list.length - 1].t : 0, idle = last ? Math.floor((Date.now() - last) / 864e5) : 0;
  const ranked = Object.entries(c).filter(([id]) => PLANT[id]).sort((a, b) => b[1] - a[1]);
  let back = ranked.filter(([id]) => VINE.has(id)).slice(0, 5).map(([id, n]) => ({ id, kind: PLANT[id], count: n, stage: stageOf(id,n), name: nm(id) }));
  let front = ranked.filter(([id]) => !VINE.has(id)).slice(0, 7).map(([id, n]) => ({ id, kind: PLANT[id], count: n, stage: stageOf(id,n), name: nm(id) }));
  const empty = !list.length;
  // 还没做过饭：先撒几颗种子
  if (empty) { back = [{ id: 'tomato', kind: 'tomato', count: 0, stage: 0, name: '番茄' }, { id: 'tomato', kind: 'tomato', count: 0, stage: 0, name: '番茄' }]; front = [{ id: 'bokchoy', kind: 'leafy', count: 0, stage: 0, name: '上海青' }, { id: 'carrot', kind: 'carrot', count: 0, stage: 0, name: '胡萝卜' }]; }
  const henCount = [...HEN].reduce((n, id) => n + (c[id] || 0), 0);
  const meats = Object.entries(c).filter(([id]) => !PLANT[id] && !HEN.has(id)).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, name: nm(id), count: n }));
  return { empty, total: list.length, back, front, hens: Math.min(3, Math.ceil(henCount / 3)), weeds: idle >= 7 ? Math.min(5, 1 + Math.floor((idle - 7) / 4)) : 0, idle, last,
    ledger: Object.entries(c).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, name: nm(id), count: n })), meats };
}
// 看山看着菜园说一句
function gardenLine() {
  const g = garden();
  if (g.empty) return '菜园还空着。做一道菜，这里就长出一样。';
  if (g.weeds) return '好久没一起做饭了，菜园都长草了……今天做点什么？';
  const top = [...g.back, ...g.front].sort((a, b) => b.count - a.count)[0];
  if (top?.stage >= 3) return '菜园里的' + top.name + '结了一大片，都是我们一起做出来的。';
  if (top) return top.name + (top.stage === 1 ? '已经发芽，再用它做 ' + (levelsFor(top.id)[0] - top.count) + ' 道菜就能长大。' : '已经长大，再用它做 ' + (levelsFor(top.id)[1] - top.count) + ' 道菜就能成熟。');
  return '我们一起做了 ' + g.total + ' 道菜了。';
}

// ---------- 日记 ----------
const WEEK = '日一二三四五六';
const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const pick = (arr, seed) => arr[Math.abs(seed) % arr.length];
const hash = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return h; };
function mealNotes() {
  try { const x = JSON.parse(localStorage.getItem('together-kitchen.taste-memory.v2')); return Array.isArray(x) ? x.filter(e => e && Number.isFinite(e.at) && e.name) : []; } catch { return []; }
}
const NOTE = { salt: '淡一点', garlic: '少点蒜', oil: '少点油', keep: '就照这份' };
function days(list = readLog()) {
  const groups = new Map(), seen = new Set(), times = Object.create(null), terms = new Set();
  for (const r of list) {
    const k = dayKey(r.t);
    // 节气只在进入这个节气后第一次下厨的那页提一句，免得每页都“今天小雪”
    if (!groups.has(k)) { groups.set(k, { key: k, t: r.t, rows: [], newTerm: !!r.term && !terms.has(r.term) }); if (r.term) terms.add(r.term); }
    // 第一次用的食材、第几次做这道
    const fresh = r.items.map(i => i.id).filter(id => !seen.has(id));
    fresh.forEach(id => seen.add(id));
    times[r.name] = (times[r.name] || 0) + 1;
    groups.get(k).rows.push({ ...r, fresh, nth: times[r.name] });
  }
  const notes = mealNotes();
  return [...groups.values()].reverse().map(g => ({ ...g, text: diaryText(g, notes.filter(n => dayKey(n.at) === g.key)) }));
}
function diaryText(g, notes) {
  const seed = hash(g.key), first = g.rows[0], h = new Date(first.t).getHours(), out = [];
  const w = g.rows.find(r => r.weather)?.weather, term = first.term;
  // 开头：几点、天气、节气
  const when = h < 5 || h >= 22 ? '这么晚了你还在做饭，我陪着。' : h < 10 ? '一大早就进厨房了。' : h < 14 ? '中午这顿是我们一起做的。' : h < 17 ? '下午有空，做了点吃的。' : '晚饭时间，厨房里亮着灯。';
  const sky = w?.venue ? w.venue + '当时是' + w.label + '，' : w ? (w.kind === 'rain' || w.kind === 'drizzle' ? '外面在下雨，' : w.kind === 'snow' ? '外面下雪了，' : w.kind === 'storm' ? '外面打雷，' : w.temp != null && w.temp <= 5 ? '外面只有 ' + w.temp + '°，' : w.temp != null && w.temp >= 30 ? '外面 ' + w.temp + '°，热得很，' : '') : '';
  out.push((term && g.newTerm ? '今天' + term + '。' : '') + sky + when);
  { const homeIds=[...new Set(g.rows.flatMap(r=>r.home||[]))]; if(homeIds.length) out.push('今天用了院子里自己种的'+homeIds.map(nm).join('、')+'。'); }
  // 同一天做了好几次的同一道菜，合成一句
  const uniq = [];
  for (const r of g.rows) { const u = uniq.find(x => x.name === r.name); if (u) { u.times++; u.nth = r.nth; u.fresh = [...new Set([...u.fresh, ...r.fresh])]; } else uniq.push({ ...r, times: 1 }); }
  for (const r of uniq.slice(0, 4)) {
    const parts = [];
    const what = r.vessel === 'pot' ? ((r.recipe?.demoSimmer||window.KitchenStew?.(r.recipe||r)||r.items.some(i=>['brisket','ribs'].includes(i.id)&&i.method==='simmer'))?'炖了一锅':'煮了一锅') : r.vessel === 'cup' ? '打了一杯' : '做了';
    parts.push((r.src === 'zhihu' ? (r.recipe?.source?.basis==='excerpt'?'参考知乎回答摘要，':'从知乎链接的标题获得灵感，') : r.src === 'meal' ? '另配了一道，' : '') + what + '「' + r.name + '」' + (r.times > 1 ? '，一天做了 ' + r.times + ' 回' : ''));
    if (r.nth >= 2) parts.push('这是第 ' + r.nth + ' 次做它了' + (r.nth >= 3 ? '，越来越熟练' : ''));
    if (r.fresh.length) parts.push('第一次用' + r.fresh.slice(0, 2).map(nm).join('和'));
    if (r.forWhom.length) parts.push('是做给' + r.forWhom.slice(0, 2).join('和') + '的');
    else if (r.people > 1) parts.push('给 ' + r.people + ' 个人吃');
    if (r.flavor === 'spicy' || r.items.some(i => i.id === 'pepper')) parts.push(pick(['我辣得直吸气', '辣得我冒火，但停不下来'], seed));
    if (r.vessel === 'pot' && w && ['rain', 'drizzle', 'snow', 'storm'].includes(w.kind)) parts.push('这种天喝热汤刚刚好');
    out.push(parts.join('，') + '。');
  }
  if (uniq.length > 4) out.push('还有 ' + (uniq.length - 4) + ' 道，写不下了。');
  for (const n of notes.slice(0, 2)) if (NOTE[n.choice]) out.push('饭后你说「' + n.name + '」下次' + NOTE[n.choice] + '，我记住了。');
  out.push(g.rows.length >= 3 ? '一共摆了 ' + g.rows.length + ' 道，像过节一样。' : pick(['吃饱了，明天见。', '今天也好好吃饭了。', '菜园里又冒出一点新芽。', '碗是你洗的，我负责夸。'], seed));
  return out;
}
function monthSummary(list = readLog()) {
  const now = new Date(), m = list.filter(r => Date.now() - r.t < 30 * 864e5);
  if (!m.length) return null;
  const c = counts(m), top = Object.entries(c).sort((a, b) => b[1] - a[1])[0], names = Object.create(null);
  for (const r of m) names[r.name] = (names[r.name] || 0) + 1;
  const fav = Object.entries(names).sort((a, b) => b[1] - a[1])[0];
  return { month: now.getMonth() + 1, dishes: m.length, kinds: Object.keys(c).length, days: new Set(m.map(r => dayKey(r.t))).size, topIng: nm(top[0]), topIngN: top[1], fav: fav[0], favN: fav[1] };
}
function art(r) {
  try {
    const d = r.recipe || {...KD.createDish(), items:r.items, vessel:r.vessel, addins:r.addins || [], flavor:r.flavor || ''};
    return window.dishArtMarkup?.(d, { compact:true }) || '';
  } catch { return ''; }
}
const img = id => window.KitchenPantry?.image?.(id) || '';
function page() {
  const list = readLog(), g = garden(), ms = monthSummary(list), all = days(list), T = window.KitchenSeasons?.term?.();
  const head = `<header class="page-heading"><div><h1 tabindex="-1">看山的厨房日记</h1><p>我们一起做过的每一顿，看山都记着。只存在这台设备上。${demo ? '（现在看的是示范账本）' : ''}</p></div></header>`;
  if (!list.length) return head + (window.KitchenMealStories?.seasonal()||'') + `<section class="jr-empty diary-empty"><img src="assets/diary-first-page.webp" alt="日记本的第一页，画着一株番茄幼苗"><div><h2>日记本还是空的</h2><p>挑一样你喜欢的食材，做道菜端上桌。看山会记下这一天，也会替你照看菜园。</p><button type="button" class="primary" data-do="nav" data-val="board">去案板做第一道</button></div></section>`;
  const ledger = g.ledger.slice(0, 14).map(x => `<li><button type="button" data-story="crop" data-value="${esc(x.id)}"><img src="${esc(img(x.id))}" alt=""><span>${esc(x.name)}</span><b>×${x.count}</b></button></li>`).join('');
  const sum = ms ? `<p class="jr-sum">最近 30 天，我们一起做了 <b>${ms.dishes}</b> 道菜，用了 <b>${ms.kinds}</b> 种食材，进了 <b>${ms.days}</b> 天厨房。${ms.favN>=2?'最常做「'+esc(ms.fav)+'」（'+ms.favN+' 次）。':''}${ms.topIngN>=2?'最常用'+esc(ms.topIng)+'（'+ms.topIngN+' 次）。':''}</p>` : `<p class="jr-sum">最近 30 天还没开张。上一次一起做饭是 ${new Date(g.last).getMonth() + 1} 月 ${new Date(g.last).getDate()} 日。</p>`;
  const gardenText=gardenLine();
  const detail=(/^我们一起做了/.test(gardenText)?'':gardenText)+(g.hens?' 篱笆边养了 '+g.hens+' 只鸡。':'');
  const board = `<section class="jr-ledger" aria-labelledby="jr-ledger-title"><div class="jr-ledger-head"><h2 id="jr-ledger-title">菜园账本</h2><small>${T ? '今天' + esc(T.period) + (T.daysToNext ? '，再过 ' + T.daysToNext + ' 天' + esc(T.next) : '') : ''}</small></div>${sum}
   ${detail?'<p class="jr-garden">'+esc(detail)+'</p>':''}<ul class="jr-chips">${ledger}</ul>${window.KitchenMealStories?.seasonal()||''}${window.KitchenMealStories?.control('month','分享本月回顾卡')||''}</section>`;
  const entries = all.slice(0, 40).map((d, k) => {
    const dt = new Date(d.t), r0 = d.rows[0], w = d.rows.find(r => r.weather)?.weather;
    const meta = [r0.term, w ? (w.venue ? w.venue + ' · ' : '') + w.label + (w.temp != null ? ' ' + w.temp + '°' : '') : ''].filter(Boolean).join(' · ');
    const dishes = d.rows.map(r => `<li>${r.items.slice(0, 3).map(i => `<img src="${esc(img(i.id))}" alt="">`).join('')}<span>${esc(r.name)}</span>${/^https:\/\/(?:[a-z0-9-]+\.)*zhihu\.com\//i.test(r.url || '') ? `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">知乎原文 ↗</a>${window.KitchenMealStories?.control('note','写回知乎',window.KitchenMealStories.rowKey(r))||''}` : ''}</li>`).join('');
    return `<article class="jr-page" style="--tilt:${(k % 3 - 1) * .35}deg"><header><h2>${dt.getMonth() + 1} 月 ${dt.getDate()} 日 <small>周${WEEK[dt.getDay()]}</small></h2>${meta ? `<span>${esc(meta)}</span>` : ''}</header>
     <div class="jr-body"><div class="jr-text">${d.text.map(p => `<p>${esc(p)}</p>`).join('')}<p class="jr-sign">—— 看山</p></div><button type="button" class="jr-doodle jr-stack" data-jr-day="${esc(d.key)}" data-n="${Math.min(3,d.rows.length)}" aria-label="看这一天做的 ${d.rows.length} 道菜">${d.rows.slice(0,3).map(r=>`<span>${art(r)}</span>`).join('')}${d.rows.length>1?`<b>${d.rows.length} 道 · 点开看</b>`:''}</button></div>
     <div class="jr-stamps">${[...new Set(d.rows.flatMap(r=>[...(r.plots||[]).map(i=>'<span class="diary-stamp" data-kind="garden">菜园第 '+Number(i)+' 畦</span>'),...(r.url?['<span class="diary-stamp" data-kind="zhihu">'+(r.recipe?.origin&&!r.recipe.school&&!Object.keys(r.recipe.swaps||{}).length?'知乎原方':'知乎来源')+'</span>']:[]),...(r.recipe?.challenge?['<span class="diary-stamp" data-kind="challenge">挑战转真做</span>']:[]),...(r.tasteNote?['<span class="diary-stamp" data-kind="taste">'+esc(r.tasteNote)+'</span>']:[])]))].join('')}</div><ul class="jr-dishes">${dishes}</ul><div class="jr-acts"><button type="button" class="text-btn" data-do="zhihuDiary" data-val="${esc(d.key)}">分享这页到知乎</button></div></article>`;
  }).join('');
  return head + board + `<section class="jr-book" aria-label="日记">${entries}</section>`+window.KitchenNext.to('diary');
}
function day(k) { return days().find(d => d.key === k) || null; }

// ---------- 示范账本 ----------
function demoLog() {
  const plan = [
    [27, 19, '番茄炒蛋', 'plate', ['tomato', 'egg'], 'clear', 12], [26, 8, '南瓜饮', 'cup', ['pumpkin', 'carrot'], 'partly', 6], [24, 19, '莲藕排骨汤', 'pot', ['ribs', 'lotus'], 'rain', 9],
    [22, 12, '蒜蓉西兰花', 'plate', ['broccoli'], 'cloudy', 11], [20, 19, '番茄炒蛋', 'plate', ['tomato', 'egg'], 'clear', 10], [18, 20, '地三鲜', 'plate', ['eggplant', 'potato', 'pepper'], 'partly', 8],
    [15, 18, '清蒸鲈鱼', 'plate', ['seabass'], 'clear', 7], [15, 18, '青菜豆腐汤', 'pot', ['tofu', 'bokchoy'], 'clear', 7], [12, 22, '番茄牛腩汤', 'pot', ['tomato', 'brisket'], 'drizzle', 5],
    [9, 19, '拍黄瓜', 'plate', ['cucumber'], 'clear', 9], [7, 8, '胡萝卜炒蛋', 'plate', ['carrot', 'egg'], 'fog', 3], [5, 19, '番茄炒蛋', 'plate', ['tomato', 'egg'], 'cloudy', 4],
    [3, 19, '白菜豆腐汤', 'pot', ['napa', 'tofu'], 'snow', -1], [1, 12, '香菇鸡汤', 'pot', ['chicken', 'shiitake'], 'cloudy', 2], [1, 12, '清炒上海青', 'plate', ['bokchoy'], 'cloudy', 2]
  ];
  const K = window.KitchenSeasons, L = K?.kinds || {};
  return plan.map(([ago, h, name, vessel, ids, kind, temp]) => {
    const d = new Date(); d.setDate(d.getDate() - ago); d.setHours(h, 20, 0, 0);
    return { t: +d, name, vessel, items: ids.map(id => ({ id, cut: ingredients[id].cuts[0].id, method: ingredients[id].methods[0].id })), flavor: '', addins: vessel === 'cup' ? ['milk'] : [],
      people: ago % 3 ? 2 : 3, forWhom: ago === 12 ? ['妈妈'] : [], term: K?.term?.(d)?.name || '', weather: { kind, label: L[kind] || '', temp }, src: ago === 22 ? 'zhihu' : 'serve', url: ago === 22 ? 'https://www.zhihu.com/' : '' };
  });
}
window.KitchenJournal = { record, noteTaste, undoEntries, list: readLog, seasonalCropIDs, garden, gardenLine, days, day, monthSummary, page, demo };
})();
