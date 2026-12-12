// 我的餐桌 · 看山的小饭厅（v24）。
// 餐桌从俯视的木圆桌，换成开场那间饭厅：菜按透视摆在桌上，热菜冒热气，窗边的光里有灰尘在飘，桌上铺了一条桌旗。
// 看山站在桌子后面胡吃海喝：走到一道菜前，筷子（喝汤用勺子）伸过去夹一口，嚼几下，按这道菜给反应——
// 辣的冒火流汗、汤喝得冒热气、饮料咕咚一口闷、甜品冒心、海鲜鲜掉眉毛、肉吃得流口水、番茄炒蛋是家的味道……
// 点哪盘菜，看山就先吃哪盘；点看山，它打个嗝，告诉你这桌它最爱哪道。系统开了减少动画时它不走动，点盘子直接说感受。
(() => {
'use strict';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let H = { bowl: () => '', plan: () => ({ name: '' }), taste: () => ({ level: 'balanced', title: '' }) };
const ing = () => window.KitchenDesign.ingredients;
const KP = () => window.KitchenPairing;
const KV = () => window.KitchenVessel;
const FRAMES = ['front', 'side', 'step', 'pass', 'turn', 'release', 'lower', 'bend', 'lift', 'cheer'];

// ---------- 看山吃到这道菜的反应 ----------
const FATTY = new Set(['belly', 'ribs', 'lambribs', 'wings', 'duck', 'brisket']);
const R = {
  spicy:   { label: '辣得冒火，停不下来', sound: '嘶哈嘶哈', fx: 'spicy', poses: [['lift', 600], ['front', 2000]], tool: 'chop',
    lines: d => ['嘶——好辣！但筷子停不下来！', d.drink ? '辣得我冒火了，先喝口' + d.drink + '压一压。' : '辣得我冒火了，水！水呢？', '这口' + d.main + '，够劲！'] },
  soup:    { label: '一口热汤，浑身暖了', sound: '呼噜噜', fx: 'soup', poses: [['front', 2600]], tool: 'spoon',
    lines: d => ['呼——这汤喝完浑身都暖了。', '汤底好鲜，我再盛一碗。', d.name + '，炖得真到位。'] },
  sip:     { label: '咕咚咕咚一口闷', sound: '咕咚', fx: 'sip', poses: [['release', 2400]], tool: 'straw',
    lines: d => ['咕咚咕咚——好喝！', d.name + '，再来一杯！', '顺滑，一点渣都没有。'] },
  sweet:   { label: '甜到心里了', sound: '嗷呜', fx: 'sweet', poses: [['cheer', 1200], ['front', 1300]], tool: 'spoon',
    lines: d => ['甜到心里了！', '饭后来这个，刚刚好。', d.name + '，我能再吃一碗。'] },
  salty:   { label: '有点咸，得配米饭', sound: '咳咳', fx: 'salty', poses: [['release', 2500]], tool: 'chop',
    lines: () => ['嗯……有点咸，配米饭刚好。', '我喝口水再吃。', '下次生抽少放半勺就完美了。'] },
  sour:    { label: '酸得眯起眼', sound: '嘶～酸', fx: 'sour', poses: [['lift', 2500]], tool: 'chop',
    lines: () => ['哇，好酸！眼睛都眯起来了。', '酸得开胃，再来一口。'] },
  strong:  { label: '味儿真冲', sound: '咳', fx: 'salty', poses: [['release', 2500]], tool: 'chop',
    lines: () => ['味儿有点冲，我缓一缓。', '这道下饭，得配一大碗米饭。'] },
  fresh:   { label: '鲜掉眉毛', sound: '嗯——', fx: 'fresh', poses: [['cheer', 1200], ['front', 1300]], tool: 'chop',
    lines: d => ['鲜！鲜得眉毛要掉了。', '这' + d.main + '真弹牙。', '一点腥味都没有，火候正好。'] },
  meaty:   { label: '大口吃肉，香迷糊了', sound: '啊呜', fx: 'meaty', poses: [['cheer', 1000], ['front', 1500]], tool: 'chop',
    lines: d => ['香迷糊了……再来一块！', '肉！是肉！', d.soft ? '这' + d.main + '炖得软烂，一抿就化。' : '这' + d.main + '好嫩，一点都不柴。'] },
  homey:   { label: '家的味道', sound: '嗯！', fx: 'homey', poses: [['front', 2500]], tool: 'chop',
    lines: () => ['就是这个味，家里的味道。', '番茄炒蛋，我能吃三碗饭。', '汤汁拌饭，绝了。'] },
  crunchy: { label: '咔嚓咔嚓，脆！', sound: '咔嚓', fx: 'crunchy', poses: [['front', 2500]], tool: 'chop',
    lines: d => ['脆！清清爽爽。', '吃完肉再来一口' + d.main + '，正好解腻。', '咔嚓咔嚓，听着就好吃。'] },
  veggie:  { label: '软糯入味', sound: '吧唧', fx: 'homey', poses: [['release', 2500]], tool: 'chop',
    lines: d => [d.main + '吸满了汁，软软的。', '清淡，但一点都不寡。'] },
  garlic:  { label: '蒜香扑鼻', sound: '香！', fx: 'garlic', poses: [['front', 2500]], tool: 'chop',
    lines: () => ['蒜香冲上来了！', '这个蒜，香得我直点头。'] },
  yum:     { label: '好吃！', sound: '吧唧', fx: 'homey', poses: [['cheer', 2400]], tool: 'chop',
    lines: d => ['好吃！', '嗯嗯，' + d.name + '不错。'] }
};
// 看山最爱的顺序（吃完一圈说“最爱哪道”）
const LOVE = ['homey', 'meaty', 'fresh', 'sweet', 'soup', 'spicy', 'garlic', 'crunchy', 'sip', 'veggie', 'yum', 'sour', 'strong', 'salty'];
function classify(d, people) {
  const items = d.items || [], v = KV().vesselOf(d), ids = items.map(i => i.id), A = id => KP().attr(id);
  const taste = (() => { try { return H.taste(d, people) || {}; } catch { return {}; } })(), title = taste.title || '';
  if (d?.sweet || d?.bake || d?.vessel==='dessert' || window.KitchenSweet?.active?.(d)) return 'sweet';
  if (v === 'cup') return 'sip';
  if (v === 'pot') return window.KitchenStew?.(d) ? (d.items.some(i=>window.KitchenDesign.ingredients[i.id]?.category==='meat')?'meaty':'veggie') : 'soup';
  if (d.flavor === 'spicy' || /辣/.test(title) || (d.seasonings?.小米椒 || 0) > 0) return 'spicy';
  if (taste.level === 'strong') return /咸|齁/.test(title) ? 'salty' : /酸/.test(title) ? 'sour' : 'strong';
  if (ids.includes('tomato') && ids.includes('egg')) return 'homey';
  if (ids.some(id => A(id).kind === 'sea')) return 'fresh';
  if (ids.some(id => FATTY.has(id)) || ids.some(id => ['meat', 'poultry'].includes(A(id).kind))) return 'meaty';
  if (d.flavor === 'garlic') return 'garlic';
  const veg = ids.length && ids.every(id => ['leaf', 'veg', 'root', 'mushroom', 'bean'].includes(A(id).kind));
  if (veg) return items.some(i => (KP().texNow?.(i) || A(i.id).tex[0]) === 'crisp') ? 'crunchy' : 'veggie';
  return 'yum';
}
function info(d, i, t) {
  const kind = classify(d, t.people), items = d.items || [];
  const main = items.find(x => ['meat', 'poultry', 'sea'].includes(KP().attr(x.id).kind)) || items[0];
  const cup = t.dishes.find(x => KV().vesselOf(x) === 'cup');
  let name = ''; try { name = H.plan(d, t.people).name; } catch { }
  return { i, kind, name, warning:window.KitchenTechnique?.warning(d), sweet:d.sweet, main: main ? ing()[main.id]?.name || '' : '这道', soft: ['simmer', 'stew', 'steam', 'roast'].includes(main?.method),
    drink: cup && cup !== d ? (() => { try { return H.plan(cup, t.people).name; } catch { return ''; } })() : '',
    hot: kind!=='sweet' && !items.every(x => ['cold'].includes(x.method)) && KV().vesselOf(d) !== 'cup',
    color: ({ red: '#e0483a', yellow: '#f2c14e', green: '#6fae4f', white: '#efe6d2', orange: '#f08a3a', brown: '#8a5a3a', purple: '#7a4a86' })[KP().attr(main?.id).color] || '#c98a4a' };
}
// 菜卡片上的小标签：“看山吃完：辣得冒火，停不下来”
function chip(d, people) { const k = classify(d, people); return `<small class="tile-dine is-${k}">看山吃完：${esc(R[k].label)}</small>`; }

// ---------- 画 ----------
// 盘子在桌面上的位置（场景宽高的百分比）。桌面是一个椭圆：中心 (51.56, 76.2)，半轴 24.9 × 9.0。
function seats(n) {
  if (!n) return [];
  if (n === 1) return [[51.5, 76.6]];
  if (n === 2) return [[42, 76.6], [61.5, 76.6]];
  const back = Math.floor(n / 2), front = n - back, out = [];
  const row = (k, y, lo, hi) => { for (let j = 0; j < k; j++) out.push([k === 1 ? (lo + hi) / 2 : lo + (hi - lo) * j / (k - 1), y]); };
  row(back, 71.8, back > 2 ? 37.5 : 42, back > 2 ? 65.5 : 61);
  row(front, 81.2, front > 2 ? 36 : 40.5, front > 2 ? 67 : 62.5);
  return out;
}
const plateW = n => n === 1 ? 20 : n === 2 ? 17 : n <= 4 ? 13 : n <= 6 ? 11.5 : 8.9;
const FACE = `<svg class="dine-face" viewBox="0 0 444 444" overflow="visible" aria-hidden="true">
 <g class="f-blush"><ellipse cx="146" cy="158" rx="24" ry="12" fill="#f39aa0" opacity=".65"/><ellipse cx="300" cy="158" rx="24" ry="12" fill="#f39aa0" opacity=".65"/></g>
 <g class="f-sour-brows"><path d="M161 95q8 0 16 6m93 0q8-6 16-6" stroke="#624635" stroke-width="4" fill="none" stroke-linecap="round"/></g>
 <g class="f-sweat"><path d="M318 64q16 22 0 34q-16-12 0-34z" fill="#8cc4e6" stroke="#5a9cc4" stroke-width="3"/><path d="M344 108q11 15 0 23q-11-8 0-23z" fill="#8cc4e6" stroke="#5a9cc4" stroke-width="3"/></g>
 <g class="f-fire"><path class="fl1" d="M236 186q40-10 70 6-22 2-30 16 30-2 54 20-40 8-66-12 4 14-6 24-14-26-22-54z" fill="#f26b3a"/><path class="fl2" d="M240 190q30-6 50 6-14 4-18 12 20 2 34 16-28 2-46-12z" fill="#f6c14e"/></g>
 <g class="f-steam"><path d="M170 20q-12-16 0-32t0-32M222 4q-12-16 0-32t0-32M274 20q-12-16 0-32t0-32" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".85"/></g>
 <g class="f-hearts"><path class="h1" d="M330 60c-10-10-24 2-12 14l12 12 12-12c12-12-2-24-12-14z" fill="#e0607a"/><path class="h2" d="M100 50c-8-8-19 2-10 11l10 10 10-10c9-9-2-19-10-11z" fill="#f08aa0"/><path class="h3" d="M300 -10c-7-7-17 2-9 10l9 9 9-9c8-8-2-17-9-10z" fill="#e0607a"/></g>
 <g class="f-sparkle" fill="#f2c14e"><path d="M120 80l6 14 14 6-14 6-6 14-6-14-14-6 14-6z"/><path d="M330 76l5 11 11 5-11 5-5 11-5-11-11-5 11-5z"/><path d="M222 0l4 9 9 4-9 4-4 9-4-9-9-4 9-4z"/></g>
 <g class="f-drool"><path d="M248 186q10 26 2 50q-10 8-14-2q-2-20 12-48z" fill="#bfe4f4" stroke="#7cb8d8" stroke-width="3"/></g>
 <g class="f-bubbles" fill="none" stroke="#9fd0e6" stroke-width="4"><circle class="b1" cx="339" cy="150" r="10"/><circle class="b2" cx="356" cy="120" r="7"/><circle class="b3" cx="334" cy="96" r="5"/></g>
 <g class="f-crumbs"><rect class="c1" x="250" y="190" width="10" height="10" rx="2" fill="#7cb342"/><rect class="c2" x="196" y="196" width="9" height="9" rx="2" fill="#9ccf7a"/><rect class="c3" x="270" y="176" width="8" height="8" rx="2" fill="#7cb342"/></g>
 <g class="f-aroma" stroke="#c9a26e" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"><path d="M400 150q-20-12-40 0t-40 0"/><path d="M410 176q-22-12-44 0t-44 0"/></g>
</svg>`;
const lamp = `<svg class="dine-lamp" viewBox="0 0 120 220" aria-hidden="true"><defs><radialGradient id="table-lamp-light"><stop stop-color="#fff2c8"/><stop offset="1" stop-color="#fff2c8" stop-opacity="0"/></radialGradient></defs><path d="M60 0v120" stroke="#5c4a3a" stroke-width="3"/><path d="M22 168q38-56 76 0z" fill="#f2c14e" stroke="#8a5a2e" stroke-width="4" stroke-linejoin="round"/><path d="M50 122h20l4 12H46z" fill="#8a5a2e"/><ellipse cx="60" cy="170" rx="40" ry="7" fill="#fff3c8"/><ellipse class="dine-lamp-glow" cx="60" cy="182" rx="56" ry="34" fill="#ffe9a8" opacity=".35"/></svg>`;
// A low-contrast woven linen runner leaves the silhouette of a sauce bowl readable.
const runner = `<svg class="dine-runner" viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
 <defs><pattern id="dine-weave" width="6" height="5" patternUnits="userSpaceOnUse"><rect width="6" height="5" fill="#e5cfab"/><path d="M0 1h6M2 0v5" stroke="#ad926c" stroke-width=".55" opacity=".38"/></pattern></defs>
 <path d="M120 60Q500 20 880 60L940 140Q500 190 60 140Z" fill="url(#dine-weave)" stroke="#b29773" stroke-width="3"/>
 <g fill="none" stroke="#758776" opacity=".85"><path d="M115 68Q500 29 885 68M68 132Q500 179 932 132" stroke-width="5"/><path d="M111 74Q500 36 889 74M73 126Q500 172 927 126" stroke-width="2"/></g>
</svg>`;
const dessertLimit = 3;
const isDessert = dish => !!(dish?.sweet || dish?.bake || dish?.vessel==='dessert' || window.KitchenSweet?.active?.(dish));
function scene(t, { gift = false, vacancies = dessertLimit, room = 8 } = {}) {
  const n=t.dishes.length, desserts=t.dishes.filter(isDessert).length;
  const needsVeg=desserts>0&&!t.dishes.some(d=>d.items.some(i=>window.KitchenDesign.ingredients[i.id]?.category==='vegetable')),hasMain=t.dishes.some(d=>!isDessert(d)&&['plate','pot'].includes(KV().vesselOf(d))),free=gift||!hasMain?0:Math.max(0,Math.min(1,8-n,room,needsVeg?1:vacancies));
  const positions=seats(n+free), w=plateW(positions.length);
  // Keep savoury plates together; use the rightmost seats for the dessert service.
  const ordered=positions.slice().sort((a,b)=>a[0]-b[0] || a[1]-b[1]);
  const ordinary=ordered.slice(0,n-desserts);
  const sweet=ordered.slice(n-desserts).sort((a,b)=>a[1]-b[1] || a[0]-b[0]);
  let mainIndex=0,sweetIndex=0;
  const S=t.dishes.map(d=>isDessert(d)?sweet[sweetIndex++]:ordinary[mainIndex++]);
  const sweetSeat=sweet.slice(desserts).map(([x,y],i)=>`<button type="button" class="dine-sweet-seat" style="left:${x}%;top:${y}%" data-do="${needsVeg?'balanceAdd':'nav'}" data-val="${needsVeg?'veg':'sweet'}" aria-label="${needsVeg?'加道青菜':'添加第 '+(desserts+i+1)+' 份饭后甜品'}">＋${needsVeg?'加道青菜':'甜品'}</button>`).join('');
  const plates = t.dishes.map((d, i) => {
    const [x, y] = S[i], cup = KV().vesselOf(d) === 'cup', inf = info(d, i, t);
    const food = H.bowl(d,true);
    const hotDishArt = !isDessert(d) && !cup;
    return `<button type="button" class="dine-plate${isDessert(d)?' is-dessert':''}${cup ? ' is-cup' : ''}${y < 75 ? ' is-back' : ''}" data-do="spotDish" data-val="${i}" style="left:${x}%;top:${y}%;--w:${cup ? w * .62 : w}%" aria-label="${esc(inf.name)}：让看山尝一口">
     <span class="dine-food"${hotDishArt ? ' style="transform:none"' : ''}>${food}</span>${inf.hot ? '<span class="dine-steam" aria-hidden="true"><i></i><i></i><i></i></span>' : ''}<span class="dine-tag">${esc(inf.name)}</span></button>`;
  }).join('');
  const motes = Array.from({ length: 10 }, (_, k) => `<i style="--k:${k};left:${14 + (k * 37) % 22}%;top:${24 + (k * 53) % 40}%"></i>`).join('');
  return `<section class="dine" aria-label="看山的小饭厅"${n ? '' : ' data-empty="1"'}>
 <div class="dine-world">
  <img class="dine-room" src="assets/scenes/dining-room.webp" alt="">
  <div class="dine-beam" aria-hidden="true"></div><div class="dine-motes" aria-hidden="true">${motes}</div>
  ${lamp}
  <div class="dine-actor" aria-hidden="true"><div class="dine-body">${FRAMES.map(f => window.KitchenCostumeFrame.frame(f,"dine-frame f-"+f)).join('')}${FACE}</div></div>
  <button type="button" class="dine-poke" aria-label="和看山说说话"></button>
  <div class="dine-front" aria-hidden="true"></div>
  ${runner}
  ${plates}${sweetSeat}
  <div class="dine-fx" aria-hidden="true"></div>
  <div class="dine-say" role="status" aria-live="polite" hidden></div>
 </div>
</section>`;
}

// ---------- 动 ----------
let el = null, table = null, list = [], timers = [], loopTimer = 0, walkTimer = 0, pos = 51.5, face = 1, busy = false, order = [], round = 0, io = null, onScreen = true, sig = '', tasted = new Set();
const later = (ms, f) => { const t = setTimeout(f, ms); timers.push(t); return t; };
function clear() { timers.forEach(clearTimeout); timers = []; clearTimeout(loopTimer); clearInterval(walkTimer); }
function frame(p) { el?.querySelectorAll('.dine-frame').forEach(i => i.classList.toggle('on', i.classList.contains('f-' + p))); if (el) el.dataset.pose = p; }
function setFx(k) { if (el) { if (k) el.dataset.fx = k; else delete el.dataset.fx; } }
function place(x, ms) {
  const a = el.querySelector('.dine-actor');
  a.style.transition = ms ? `left ${ms}ms cubic-bezier(.45,0,.35,1)` : 'none'; a.style.left = x + '%'; a.style.setProperty('--face', face);
  el.querySelector('.dine-poke').style.left = x + '%'; pos = x;
}
function walkTo(x, done) {
  x = Math.max(34, Math.min(69, x));
  const dist = Math.abs(x - pos);
  if (reduced.matches || dist < 1.5) { place(x, 0); done?.(); return; }
  face = x > pos ? 1 : -1; const ms = Math.round(500 + dist * 45);
  const seq = ['side', 'step', 'pass', 'step']; let k = 0; frame(seq[0]); el.classList.add('is-walking');
  clearInterval(walkTimer); walkTimer = setInterval(() => { k = (k + 1) % 4; frame(seq[k]); }, 140);
  place(x, ms);
  later(ms, () => { clearInterval(walkTimer); el.classList.remove('is-walking'); face = 1; el.querySelector('.dine-actor').style.setProperty('--face', 1); frame('turn'); later(150, () => { frame('front'); done?.(); }); });
}
function say(text, ms = 2600, mood = 'normal') {
  const b = el.querySelector('.dine-say'); if (!b) return;
  if (onScreen && !document.hidden) window.KitchenSound?.voice?.(mood);
  b.textContent = text; b.hidden = false; b.style.left = pos + '%';
  b.classList.remove('is-in'); void b.offsetWidth; b.classList.add('is-in');
  clearTimeout(say.t); say.t = setTimeout(() => { b.hidden = true; }, ms);
}
function pop(text, color) {
  const fx = el.querySelector('.dine-fx'), s = document.createElement('span');
  s.className = 'dine-pop'; s.textContent = text; s.style.left = (pos + 7) + '%'; if (color) s.style.color = color;
  fx.append(s); setTimeout(() => s.remove(), 1400);
}
// 筷子（或勺子、吸管）伸到盘里夹一口，再送回看山嘴边
function diningSound(cue) {
  if (el?.isConnected && onScreen && !document.hidden) window.KitchenSound?.play(cue);
}
function tasteSound(kind) {
  return kind === 'sip' ? 'gulp' : kind === 'soup' ? 'sip' : 'chew';
}
function bite(it, done) {
  const scene = el;
  const world = el.querySelector('.dine-world'), W = world.clientWidth, Hh = world.clientHeight;
  const plate = el.querySelector(`.dine-plate[data-val="${it.i}"]`), pr = plate.getBoundingClientRect(), wr = world.getBoundingClientRect();
  const actorW = W * .24, mouth = { x: pos / 100 * W + actorW * .02, y: .84 * Hh - actorW + actorW * .43 + actorW * .066 };
  const dish = { x: pr.left - wr.left + pr.width * .5, y: pr.top - wr.top + pr.height * .42 };
  const fx = el.querySelector('.dine-fx'), tool = document.createElement('span');
  tool.className = 'dine-tool is-' + R[it.kind].tool; tool.innerHTML = '<i class="morsel" style="background:' + it.color + '"></i>';
  fx.append(tool);
  const a = tool.animate([
    { transform: `translate(${mouth.x}px,${mouth.y}px) rotate(-30deg)`, opacity: 0 },
    { transform: `translate(${mouth.x}px,${mouth.y}px) rotate(-30deg)`, opacity: 1, offset: .1 },
    { transform: `translate(${dish.x}px,${dish.y}px) rotate(10deg)`, opacity: 1, offset: .45 },
    { transform: `translate(${dish.x}px,${dish.y - 6}px) rotate(4deg)`, opacity: 1, offset: .58 },
    { transform: `translate(${mouth.x}px,${mouth.y}px) rotate(-30deg)`, opacity: 1, offset: .92 },
    { transform: `translate(${mouth.x}px,${mouth.y}px) rotate(-30deg)`, opacity: 0 }
  ], { duration: 1100, easing: 'ease-in-out' });
  tool.classList.add('is-going');
  later(560, () => { if (R[it.kind].tool === 'chop') diningSound('chopsticks'); plate.classList.remove('is-bitten'); void plate.offsetWidth; plate.classList.add('is-bitten'); tool.classList.add('has-food'); });
  a.onfinish = () => { tool.remove(); if (el === scene && scene.isConnected) done?.(); };
}
function react(it) {
  const r = R[it.kind], sweet=it.sweet, base=window.KitchenSweetRecipes?.bases[sweet?.base];
  const lines=base?['正餐吃完了，尝一口'+base.short+'。'+base.texture[sweet.texture]+'的口感正好。',sweet.tops?.length?'这口能尝到'+sweet.tops.map(k=>window.KitchenSweetRecipes.tops[k].name).join('和')+'。':'这一小口'+base.short+'，刚好收尾。']:r.lines(it);
  if (it.kind === 'spicy') diningSound('spicy');
  setFx(r.fx); pop(r.sound, '#753759');
  let t = 0; for (const [p, ms] of r.poses) { later(t, () => frame(p)); t += ms; }
  const mood=it.warning||['spicy','sour','salty','strong'].includes(it.kind)?'sad':'happy';
  say(it.warning||lines[(round + it.i) % lines.length], Math.max(2400, t),mood);
  tasted.add(it.i); el.querySelector(`.dine-plate[data-val="${it.i}"]`)?.classList.add('is-tasted');
  return t;
}
function eat(it, then) {
  busy = true; el.querySelectorAll('.dine-plate').forEach(p => p.classList.toggle('is-eating', p.dataset.val === String(it.i)));
  if (reduced.matches) { if (it.kind !== 'spicy') diningSound(tasteSound(it.kind)); setFx(''); frame('front'); const t = react(it); later(t, () => { setFx(''); busy = false; then?.(); }); return; }
  const servedPlate=el.querySelector('.dine-plate[data-val="'+it.i+'"]');
  walkTo(parseFloat(servedPlate?.style.left)||seats(list.length)[it.i][0], () => {
    setFx(''); frame('lower');
    bite(it, () => {
      frame('front'); el.classList.add('is-chewing'); diningSound(tasteSound(it.kind)); pop(it.kind === 'soup' ? '呼噜' : it.kind === 'sip' ? '咕咚' : '嚼嚼');
      later(700, () => {
        el.classList.remove('is-chewing');
        const t = react(it);
        later(t + 200, () => { setFx(''); frame('front'); busy = false; el.querySelectorAll('.dine-plate').forEach(p => p.classList.remove('is-eating')); then?.(); });
      });
    });
  });
}
function favourite() { return [...list].sort((a, b) => LOVE.indexOf(a.kind) - LOVE.indexOf(b.kind))[0]; }
function next() {
  if (!el || !onScreen || document.hidden) { loopTimer = setTimeout(next, 1500); return; }
  if (busy) return;
  if (!order.length) {
    if (tasted.size >= list.length && list.length && round === 0) {
      // 吃完一圈：拍拍肚子打个嗝，说最爱哪道
      round++; setFx('homey'); frame('cheer'); pop('嗝～');
      const f = favourite(); say('吃饱了……这桌我最爱「' + f.name + '」。', 3200);
      later(3400, () => { setFx(''); frame('front'); });
      loopTimer = setTimeout(next, 9000); return;
    }
    order = [...list.filter(x=>x.kind!=='sweet'),...list.filter(x=>x.kind==='sweet')].map(x=>x.i);
  }
  const it = list[order.shift()];
  if (!it) { loopTimer = setTimeout(next, 2000); return; }
  eat(it, () => { loopTimer = setTimeout(next, round ? 5200 + Math.random() * 3000 : 900); });
}
function mount(root, t, opts = {}) {
  const box = root?.querySelector('.dine');
  if (!box) { unmount(); return; }
  const s = JSON.stringify(t.dishes) + t.people;
  if (box === el && s === sig) return;
  clear(); el = box; table = t; sig = s; busy = false; order = []; round = 0; tasted = new Set(); pos = 51.5; face = 1;
  list = t.dishes.map((d, i) => info(d, i, t));
  place(51.5, 0); frame('front');
  io?.disconnect(); io = new IntersectionObserver(es => { onScreen = es[0].isIntersecting; }, { threshold: .25 }); io.observe(box);
  if (!list.length) {
    frame('release'); say('桌上还空着，我筷子都拿好了。', 60000);
    return;
  }
  busy = true;
  later(500, () => { frame('cheer'); setFx('sweet'); say(opts.fresh ? '上菜啦！' + (list.length > 1 ? list.length + ' 道，我先尝哪个呢……' : '我先尝一口。') : '开饭啦！' + list.length + ' 道菜，我挨个尝尝。', 2200); });
  later(2600, () => { setFx(''); frame('front'); busy = false; if (order.length) { const i = order.shift(); eat(list[i], () => { loopTimer = setTimeout(next, 900); }); } else next(); });
}
function unmount() { clear(); io?.disconnect(); io = null; el = null; sig = ''; }
// 点盘子：看山先吃这一盘（正在吃的那口吃完就过去）
function eatNow(i) {
  if (!el || !list[i]) return false;
  if (busy) { order = [i, ...order.filter(x => x !== i)]; return true; }
  clearTimeout(loopTimer); order = order.filter(x => x !== i);
  eat(list[i], () => { loopTimer = setTimeout(next, round ? 5200 : 900); });
  return true;
}
document.addEventListener('click', e => {
  const p = e.target.closest('.dine-poke'); if (!p || !el || !list.length) { if (p && el && !list.length) say('去案板做一道吧，我在这儿等着。', 2600); return; }
  if (busy) return;
  frame('cheer'); setFx('homey'); pop('嗝～');
  const f = favourite(), gap = window.KitchenPairing?.tableGap?.(table);
  say(tasted.size ? '这桌我最爱「' + f.name + '」。' + (gap ? gap.gap + '，下次补上？' : '') : '别急，我这就开吃！', 3000);
  later(1400, () => { setFx(''); frame('front'); });
});

window.KitchenDine = { configure: h => { H = { ...H, ...h }; }, dessertLimit, isDessert, scene, mount, unmount, eat: eatNow, chip, classify, reactions: R, seats };
})();
