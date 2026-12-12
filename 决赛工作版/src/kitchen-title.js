// 山屋开场。手绘灶间淡入室外，角色入场后镜头停在可操作的主页。
// 横屏、竖屏与夜景使用本地底画，天气和菜园仍由存档驱动。底画载入失败时显示矢量山屋。
// 首次约四秒，回访使用短版，减少动态效果时直接到主页。
(() => {
'use strict';
const root = document.getElementById('kitchen-opening');
if (!root) return;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const seenKey = 'together-kitchen.title.v1';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FRAMES = ['side', 'step', 'pass', 'turn', 'front', 'lower', 'cheer', 'release', 'lift', 'bend'];

// ---------- 小工具 ----------
const R = n => Math.round(n * 10) / 10;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// 过一串点画一条顺滑的曲线（Catmull-Rom 转三次贝塞尔）
function curve(pts, closed) {
  const n = pts.length, P = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  let d = `M${R(pts[0][0])} ${R(pts[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = P(i - 1), b = P(i), c = P(i + 1), e = P(i + 2);
    d += `C${R(b[0] + (c[0] - a[0]) / 6)} ${R(b[1] + (c[1] - a[1]) / 6)} ${R(c[0] - (e[0] - b[0]) / 6)} ${R(c[1] - (e[1] - b[1]) / 6)} ${R(c[0])} ${R(c[1])}`;
  }
  return closed ? d + 'Z' : d;
}
// 一团不规则的圆：树冠、竹叶、菜叶都用它
function blob(cx, cy, rx, ry, rnd, n = 9, amp = .13) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i + (rnd() - .5) * .35) / n * Math.PI * 2, k = 1 + (rnd() * 2 - 1) * amp;
    pts.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k]);
  }
  return curve(pts, true);
}
const dot = (x, y, r) => `M${R(x - r)} ${R(y)}a${R(r)} ${R(r)} 0 1 0 ${R(2 * r)} 0a${R(r)} ${R(r)} 0 1 0 ${R(-2 * r)} 0z`;
const wave = (x, s) => Math.sin(x * .0047 + s) * .5 + Math.sin(x * .0113 + s * 1.7) * .3 + Math.sin(x * .029 + s * 2.9) * .2;

// ---------- 两种构图：横屏 16:9，竖屏 9:16 ----------
// 世界按画面高度缩放；左右各多画出一截，宽一点、窄一点的屏幕都不会露边。
const LAYOUTS = {
  wide: {
    W: 1600, H: 900, x0: -1100, x1: 2700,
    sun: [1252, 292], moon: [1236, 236],
    far: [[505, 120, 1.3], [548, 92, 4.1]], mid: [[598, 46, 2.2], [634, 30, 5.3]], meadow: 650,
    terrace: [150, 566], village: [[-60, 598], [1460, 604]],
    cottage: { x: 900, y: 700, s: 1 }, bamboo: { x: 668, y: 690, s: 1 },
    back: { x: 1198, y: 684, h: 440, w: 380 }, front: { x: 30, y: 900, top: 60, reach: 540, s: 1 }, ground: 724,
    garden: { x: 1030, y: 786, s: 1 }, path: [[-260, 834], [140, 816], [440, 798], [640, 778], [776, 758]],
    actor: { x: 396, y: 784, h: 270 },
    clouds: [[150, 190, 1.15, 0], [520, 96, .8, 1], [930, 210, 1.3, 2], [1420, 120, .95, 3], [1760, 238, .75, 4], [-260, 300, .9, 5], [2150, 160, 1.1, 6]],
    birds: 196, crane: 82, tufts: [[470, 852], [560, 866], [700, 880], [980, 852], [1150, 866], [1330, 880], [300, 852], [1480, 866], [820, 880]],
  },
  tall: {
    W: 900, H: 1600, x0: -900, x1: 1800,
    sun: [706, 602], moon: [690, 548],
    far: [[838, 120, 1.3], [884, 92, 4.1]], mid: [[934, 50, 2.2], [972, 34, 5.3]], meadow: 990,
    terrace: [-80, 904], village: [[-320, 934], [800, 940]],
    cottage: { x: 560, y: 1066, s: .86 }, bamboo: { x: 352, y: 1052, s: .86 },
    back: { x: 812, y: 1048, h: 400, w: 330 }, front: { x: -60, y: 1320, top: 560, reach: 330, s: .78 }, ground: 1088,
    garden: { x: 642, y: 1146, s: .7 }, path: [[-220, 1238], [120, 1216], [320, 1194], [446, 1150]],
    actor: { x: 258, y: 1196, h: 350 },
    clouds: [[60, 400, .95, 0], [560, 300, .7, 1], [820, 470, 1, 2], [-200, 560, .8, 3], [1120, 380, .8, 4]],
    birds: 470, crane: 72, tufts: [[80, 1236], [400, 1222], [520, 1250], [700, 1236], [820, 1222], [180, 1262]],
  },
};

// ---------- 光：跟着钟点换（地址里加 ?time=dawn|day|dusk|night 可以直接看某个时段） ----------
function backdropFor(time,mode){
  return time==='night' ? (mode==='tall'?'assets/scenes/mountain-kitchen-night-portrait.webp':'assets/scenes/mountain-kitchen-night.webp')
    : mode==='tall' ? 'assets/scenes/mountain-kitchen-portrait.webp' : 'assets/scenes/mountain-kitchen.webp';
}
function timeOfDay() {
  const q = new URLSearchParams(location.search).get('time');
  if (['dawn', 'day', 'dusk', 'night'].includes(q)) return q;
  const h = new Date().getHours();
  return h >= 5 && h < 10 ? 'dawn' : h >= 10 && h < 16 ? 'day' : h >= 16 && h < 19 ? 'dusk' : 'night';
}

// ---------- 共用的渐变和滤镜：颜色都取 CSS 变量，换时段不用重画 ----------
const st = (o, v, a) => `<stop offset="${o}" style="stop-color:var(--${v})${a != null ? `;stop-opacity:${a}` : ''}"/>`;
function defs(L) {
  const [sx] = L.sun;
  return `<svg class="tt-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
 <linearGradient id="tt-far" x1="0" y1="0" x2="0" y2="1">${st(0, 'far-0')}${st(.5, 'far-1')}${st(1, 'haze')}</linearGradient>
 <linearGradient id="tt-far2" x1="0" y1="0" x2="0" y2="1">${st(0, 'far-2')}${st(.6, 'far-1')}${st(1, 'haze')}</linearGradient>
 <linearGradient id="tt-sunside" gradientUnits="userSpaceOnUse" x1="${sx - 1000}" y1="0" x2="${sx + 600}" y2="0">${st(0, 'key', 0)}${st(.66, 'key', .5)}${st(.8, 'key', .95)}${st(1, 'key', .2)}</linearGradient>
 <linearGradient id="tt-shadeside" gradientUnits="userSpaceOnUse" x1="${sx - 1500}" y1="0" x2="${sx}" y2="0">${st(0, 'cool', .45)}${st(1, 'cool', 0)}</linearGradient>
 <linearGradient id="tt-mid" x1="0" y1="0" x2="0" y2="1">${st(0, 'mid-lit')}${st(.14, 'mid-0')}${st(1, 'mid-1')}</linearGradient>
 <linearGradient id="tt-mid2" x1="0" y1="0" x2="0" y2="1">${st(0, 'grass-lit')}${st(.16, 'mid-2')}${st(1, 'grass-1')}</linearGradient>
 <linearGradient id="tt-meadow" x1="0" y1="0" x2="0" y2="1">${st(0, 'grass-lit')}${st(.08, 'grass-0')}${st(.5, 'grass-1')}${st(1, 'grass-2')}</linearGradient>
 <linearGradient id="tt-front" x1="0" y1="0" x2="0" y2="1">${st(0, 'grass-0')}${st(.35, 'grass-1')}${st(1, 'grass-2')}</linearGradient>
 <linearGradient id="tt-path" x1="0" y1="0" x2="0" y2="1">${st(0, 'path-lit')}${st(1, 'path')}</linearGradient>
 <radialGradient id="tt-fol" cx=".66" cy=".26" r=".9">${st(0, 'fol-lit')}${st(.42, 'fol')}${st(1, 'fol-dark')}</radialGradient>
 <radialGradient id="tt-fol-far" cx=".66" cy=".28" r=".9">${st(0, 'mid-lit')}${st(.5, 'mid-0')}${st(1, 'mid-1')}</radialGradient>
 <radialGradient id="tt-bamboo" cx=".7" cy=".3" r=".9">${st(0, 'fol-lit')}${st(.5, 'bam')}${st(1, 'fol-dark')}</radialGradient>
 <linearGradient id="tt-trunk" x1="0" y1="0" x2="1" y2="0">${st(0, 'bark-dark')}${st(.62, 'bark')}${st(.9, 'bark-lit')}${st(1, 'bark')}</linearGradient>
 <linearGradient id="tt-wall" x1="0" y1="0" x2="1" y2="0">${st(0, 'wall-shade')}${st(.55, 'wall')}${st(1, 'wall-lit')}</linearGradient>
 <linearGradient id="tt-wall-side" x1="0" y1="0" x2="1" y2="1">${st(0, 'wall-lit')}${st(1, 'wall')}</linearGradient>
 <linearGradient id="tt-eave" x1="0" y1="0" x2="0" y2="1">${st(0, 'shadow', .55)}${st(1, 'shadow', 0)}</linearGradient>
 <linearGradient id="tt-ao" x1="0" y1="0" x2="0" y2="1">${st(0, 'shadow', 0)}${st(1, 'shadow', .45)}</linearGradient>
 <linearGradient id="tt-roof" x1=".9" y1="0" x2=".1" y2="1">${st(0, 'roof-lit')}${st(.45, 'roof')}${st(1, 'roof-dark')}</linearGradient>
 <linearGradient id="tt-timber" x1="0" y1="0" x2="1" y2="0">${st(0, 'timber-dark')}${st(.7, 'timber')}${st(1, 'timber-lit')}</linearGradient>
 <radialGradient id="tt-win" cx=".5" cy=".62" r=".75">${st(0, 'win-hot')}${st(.55, 'win')}${st(1, 'win-deep')}</radialGradient>
 <linearGradient id="tt-door" x1="0" y1="0" x2="0" y2="1">${st(0, 'win-deep')}${st(.55, 'win')}${st(1, 'win-hot')}</linearGradient>
 <radialGradient id="tt-spill" cx=".5" cy="0" r="1">${st(0, 'win-hot', .8)}${st(1, 'win', 0)}</radialGradient>
 <radialGradient id="tt-shadow" cx=".5" cy=".5" r=".5">${st(0, 'shadow', .5)}${st(1, 'shadow', 0)}</radialGradient>
 <radialGradient id="tt-mist" cx=".5" cy=".5" r=".5">${st(0, 'haze', .9)}${st(.6, 'haze', .45)}${st(1, 'haze', 0)}</radialGradient>
 <linearGradient id="tt-soil" x1="0" y1="0" x2="0" y2="1">${st(0, 'soil-lit')}${st(1, 'soil')}</linearGradient>
 <radialGradient id="tt-tomato" cx=".66" cy=".3" r=".8"><stop offset="0" stop-color="#ffb08a"/><stop offset=".35" stop-color="#e24a32"/><stop offset="1" stop-color="#8e2416"/></radialGradient>
 <radialGradient id="tt-cabbage" cx=".6" cy=".3" r=".9">${st(0, 'leaf-lit')}${st(.6, 'leaf')}${st(1, 'fol-dark')}</radialGradient>
 <radialGradient id="tt-lantern" cx=".62" cy=".36" r=".7"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".95"/><stop offset=".45" stop-color="#ff8a4a" stop-opacity=".35"/><stop offset="1" stop-color="#6a140a" stop-opacity=".55"/></radialGradient>
 <radialGradient id="tt-cloud" gradientUnits="userSpaceOnUse" cx="300" cy="30" r="260">${st(0, 'cloud-lit')}${st(.5, 'cloud')}${st(1, 'cloud-shade')}</radialGradient>
 <linearGradient id="tt-cloud-base" gradientUnits="userSpaceOnUse" x1="0" y1="80" x2="0" y2="135">${st(0, 'cloud-shade', 0)}${st(1, 'cloud-shade', .85)}</linearGradient>
 <linearGradient id="tt-snowg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f7fb" stop-opacity=".95"/><stop offset=".5" stop-color="#e9eef5" stop-opacity=".8"/><stop offset="1" stop-color="#dfe6ef" stop-opacity=".7"/></linearGradient>
 <filter id="tt-b1" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.1"/></filter>
 <filter id="tt-b3" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>
 <filter id="tt-b8" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8"/></filter>
 <filter id="tt-b20" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>
</defs></svg>`;
}

// ---------- 远山、半山 ----------
function range(L, [base, h, seed], fill) {
  const pts = [];
  for (let x = L.x0; x <= L.x1; x += 40) {
    const peak = Math.pow(1 - Math.abs(Math.sin(x * .0042 + seed)), 2.2);
    pts.push([x, base - h * (.35 + .45 * peak + .2 * wave(x, seed * 2.3))]);
  }
  const ridge = curve(pts, false), body = ridge + `L${L.x1} ${base + 160}L${L.x0} ${base + 160}Z`;
  return `<path d="${body}" fill="url(#${fill})"/><path d="${body}" fill="url(#tt-shadeside)"/><path d="${ridge}" fill="none" stroke="url(#tt-sunside)" stroke-width="3.2" filter="url(#tt-b1)"/>`;
}
function rolling(L, [base, h, seed], fill) {
  const pts = [];
  for (let x = L.x0; x <= L.x1; x += 60) pts.push([x, base - h * (.5 + .5 * wave(x * .7, seed))]);
  const ridge = curve(pts, false);
  return { pts, svg: `<path d="${ridge}L${L.x1} ${base + 400}L${L.x0} ${base + 400}Z" fill="url(#${fill})"/><path d="${ridge}" fill="none" stroke="url(#tt-sunside)" stroke-width="4" filter="url(#tt-b3)"/>` };
}
// 半山的小树：沿着山脊一丛一丛，底下埋进山里，颜色淡、像隔着一层雾
function treeLine(pts, rnd, every, size, dy) {
  let s = '';
  for (let i = 0; i < pts.length - 1; i++) {
    if (rnd() > every) continue;
    const [x, y] = pts[i], n = 1 + (rnd() * 4 | 0);
    for (let k = 0; k < n; k++) {
      const r = size * (.6 + rnd() * .55), cx = x + k * size * .9 + rnd() * 8;
      s += `<path d="${scallop(cx, y + dy + r * .15, r * .85, r, rnd, 8)}" fill="url(#tt-fol-far)"/>`;
    }
  }
  return `<g class="tt-grove">${s}</g>`;
}
// 茶田：顺着山坡一层一层的弧线
function terraces(cx, top) {
  let s = '';
  for (let i = 0; i < 8; i++) {
    const y = top + i * 10, w = 110 + i * 24;
    s += `<path d="M${cx - w} ${y + 8}Q${cx} ${y - 9} ${cx + w} ${y + 8}" class="tt-terrace" stroke-width="${R(3 + i * .3)}"/>`;
  }
  return `<g class="tt-terraces">${s}</g>`;
}
// 远处的人家：几间小白屋，夜里窗户亮
function hamlet(x, y, s, rnd) {
  let out = '', win = '';
  for (let i = 0; i < 4; i++) {
    const hx = x + i * 46 * s + rnd() * 12, w = (22 + rnd() * 12) * s, h = (14 + rnd() * 6) * s;
    out += `<path d="M${R(hx)} ${R(y)}v${R(-h)}h${R(w)}v${R(h)}z" class="tt-hamlet-wall"/><path d="M${R(hx - 4 * s)} ${R(y - h)}l${R(w / 2 + 4 * s)} ${R(-10 * s)} ${R(w / 2 + 4 * s)} ${R(10 * s)}z" class="tt-hamlet-roof"/>`;
    win += `M${R(hx + w * .35)} ${R(y - h * .6)}h${R(4 * s)}v${R(4 * s)}h${R(-4 * s)}z`;
  }
  return out + `<path d="${win}" class="tt-hamlet-win"/>`;
}

// ---------- 树 ----------
// 树冠的一团：边缘是一圈向外鼓的小弧（菜花一样的轮廓），动画电影里常见的画法
function scallop(cx, cy, rx, ry, rnd, n = 11) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i + (rnd() - .5) * .3) / n * Math.PI * 2, k = 1 + (rnd() - .5) * .16;
    pts.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k]);
  }
  let d = `M${R(pts[0][0])} ${R(pts[0][1])}`;
  for (let i = 1; i <= n; i++) {
    const [x, y] = pts[i % n], [px, py] = pts[i - 1], r = Math.hypot(x - px, y - py) * (.56 + rnd() * .16);
    d += `A${R(r)} ${R(r)} 0 0 1 ${R(x)} ${R(y)}`;
  }
  return d + 'Z';
}
// clumps: [[x, y, r], …]。背光的先画、受光的后画；每团有暗面、本色、受光的亮顶和几片闪光的叶子
function foliage(clumps, rnd, o = {}) {
  const ox = o.cx ?? 0, oy = o.cy ?? 0;
  const list = clumps.map(c => [...c, (c[0] - ox) / (o.w || 1) - (c[1] - oy) / (o.h || 1) + rnd() * .3]).sort((a, b) => a[3] - b[3]);
  let base = '', caps = '', spark = '';
  for (const [x, y, r, lit] of list) {
    base += `<path d="${scallop(x + r * .1, y + r * .17, r * 1.02, r * .92, rnd)}" fill="var(--fol-dark)" opacity=".8"/><path d="${scallop(x, y, r, r * .9, rnd)}" fill="url(#tt-fol)"/>`;
    if (lit > -.1) caps += `<path d="${scallop(x + r * .24, y - r * .28, r * .58, r * .46, rnd, 8)}"/>`;
    if (lit > .25) for (let k = 0; k < 3; k++) { const a = -Math.PI * (.08 + rnd() * .5), d = r * (.78 + rnd() * .16); spark += dot(x + Math.cos(a) * d, y + Math.sin(a) * d * .9, r * (.035 + rnd() * .02)); }
  }
  return `${base}${o.shade ? `<g class="tt-shade" style="opacity:${o.shade}">${list.map(([x, y, r]) => `<path d="${scallop(x, y, r, r * .9, seeded(Math.round(x * 7 + y)))}"/>`).join('')}</g>` : ''}<g class="tt-cap">${caps}</g><path class="tt-spark" d="${spark}"/>`;
}
function tree(x, y, h, w, seed) {
  const rnd = seeded(seed), cy = y - h * .64, rx = w / 2, ry = h * .36, t = w * .05;
  let trunk = `<path d="M${R(x - t * 1.7)} ${y}C${R(x - t)} ${R(y - h * .2)} ${R(x - t * .7)} ${R(y - h * .4)} ${R(x - t * .5)} ${R(cy)}L${R(x + t * .6)} ${R(cy)}C${R(x + t * .9)} ${R(y - h * .4)} ${R(x + t * 1.1)} ${R(y - h * .2)} ${R(x + t * 2)} ${y}Z" fill="url(#tt-trunk)"/>`;
  trunk += `<path d="M${R(x)} ${R(y - h * .42)}Q${R(x - w * .16)} ${R(y - h * .5)} ${R(x - w * .28)} ${R(cy + ry * .1)}M${R(x + t * .3)} ${R(y - h * .48)}Q${R(x + w * .16)} ${R(y - h * .56)} ${R(x + w * .3)} ${R(cy)}" stroke="var(--bark)" stroke-width="${R(t * .9)}" fill="none" stroke-linecap="round"/>`;
  trunk += `<path d="M${R(x + t * 1.2)} ${R(y - 4)}C${R(x + t * .9)} ${R(y - h * .2)} ${R(x + t * .7)} ${R(y - h * .32)} ${R(x + t * .5)} ${R(y - h * .4)}" stroke="var(--bark-lit)" stroke-width="${R(t * .25)}" fill="none" opacity=".7"/>`;
  const clumps = [];
  for (let i = 0; i < 16; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * .76;
    clumps.push([x + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d * .9, w * (.15 + rnd() * .09)]);
  }
  const shadow = `<ellipse cx="${R(x - w * .55)}" cy="${R(y + 10)}" rx="${R(w * .8)}" ry="${R(h * .06)}" fill="url(#tt-shadow)"/>`;
  return `<g class="tt-tree">${shadow}${trunk}<path d="${scallop(x, cy + ry * .05, rx * .86, ry * .84, rnd, 13)}" fill="var(--fol-dark)"/>${foliage(clumps, rnd, { cx: x, cy, w: rx, h: ry })}</g>`;
}
// 画面左上角压过来的一大片树冠（离镜头近、背光），树干在左边缘，地上一片树荫
function canopy(F) {
  const rnd = seeded(9), { x, y, top, reach, s } = F;
  let trunk = `<path d="M${R(x - 60 * s)} ${y + 40}C${R(x - 40 * s)} ${R(y - 200 * s)} ${R(x - 20 * s)} ${R(top + 260 * s)} ${R(x + 10 * s)} ${R(top + 120 * s)}L${R(x + 70 * s)} ${R(top + 150 * s)}C${R(x + 40 * s)} ${R(top + 300 * s)} ${R(x + 46 * s)} ${R(y - 200 * s)} ${R(x + 70 * s)} ${y + 40}Z" fill="url(#tt-trunk)"/>`;
  trunk += `<path d="M${R(x + 30 * s)} ${R(top + 240 * s)}Q${R(x + reach * .32)} ${R(top + 130 * s)} ${R(x + reach * .7)} ${R(top + 90 * s)}" stroke="var(--bark)" stroke-width="${R(18 * s)}" fill="none" stroke-linecap="round"/>`;
  // 离镜头近、背光：整根树干压暗，只留右边一道亮边
  trunk += `<path d="M${R(x - 60 * s)} ${y + 40}C${R(x - 40 * s)} ${R(y - 200 * s)} ${R(x - 20 * s)} ${R(top + 260 * s)} ${R(x + 10 * s)} ${R(top + 120 * s)}L${R(x + 70 * s)} ${R(top + 150 * s)}C${R(x + 40 * s)} ${R(top + 300 * s)} ${R(x + 46 * s)} ${R(y - 200 * s)} ${R(x + 70 * s)} ${y + 40}Z" fill="var(--fol-dark)" opacity=".5"/>`;
  trunk += `<path d="M${R(x + 58 * s)} ${y}C${R(x + 38 * s)} ${R(y - 220 * s)} ${R(x + 34 * s)} ${R(top + 320 * s)} ${R(x + 56 * s)} ${R(top + 170 * s)}" stroke="var(--bark-lit)" stroke-width="${R(5 * s)}" fill="none" opacity=".6"/>`;
  const clumps = [];
  for (let i = 0; i < 22; i++) {
    const k = rnd(), cx = x - 200 * s + k * (reach + 200 * s), cy = top + (rnd() * 1.1 - .25) * 250 * s * (1 - k * .5);
    clumps.push([cx, cy, (70 + rnd() * 50) * s * (1 - k * .35)]);
  }
  return `<g class="tt-tree tt-canopy">${trunk}${foliage(clumps, rnd, { cx: x + reach * .3, cy: top + 60 * s, w: reach, h: 220 * s, shade: .32 })}</g>`;
}
// 竹林：细竹竿一节一节，叶子是一簇一簇往下垂的细长叶
const lance = (x, y, len, wid, a) => {
  const c = Math.cos(a), s = Math.sin(a), tx = x + c * len, ty = y + s * len, mx = x + c * len * .45, my = y + s * len * .45;
  return `M${R(x)} ${R(y)}Q${R(mx - s * wid)} ${R(my + c * wid)} ${R(tx)} ${R(ty)}Q${R(mx + s * wid)} ${R(my - c * wid)} ${R(x)} ${R(y)}Z`;
};
function bamboo({ x, y, s }) {
  const rnd = seeded(77), tone = { dark: '', mid: '', lit: '' };
  let stalks = '', mass = '';
  for (let i = 0; i < 10; i++) {
    const bx = x + (i - 4.5) * 14 * s + rnd() * 8, top = y - (310 + rnd() * 150) * s, lean = (rnd() - .35) * 60 * s, wd = (4.5 + rnd() * 2.5) * s;
    stalks += `<path d="M${R(bx)} ${y}Q${R(bx + lean * .3)} ${R((y + top) / 2)} ${R(bx + lean)} ${R(top)}" stroke="var(--bam-stalk)" stroke-width="${R(wd)}" fill="none" stroke-linecap="round"/><path d="M${R(bx + wd * .3)} ${y}Q${R(bx + lean * .3 + wd * .3)} ${R((y + top) / 2)} ${R(bx + lean + wd * .3)} ${R(top)}" stroke="var(--key)" stroke-width="${R(wd * .28)}" fill="none" opacity=".35"/>`;
    for (let k = 1; k < 8; k++) {
      const t = k / 8, nx = bx + lean * t * t, ny = y + (top - y) * t;
      stalks += `<path d="M${R(nx - wd * .8)} ${R(ny)}h${R(wd * 1.6)}" stroke="var(--bam-node)" stroke-width="${R(1.6 * s)}"/>`;
    }
    for (let k = 0; k < 6; k++) {
      const t = .42 + rnd() * .58, nx = bx + lean * t * t, ny = y + (top - y) * t, dir = rnd() < .5 ? -1 : 1;
      const bxe = nx + dir * (14 + rnd() * 16) * s, bye = ny - (4 + rnd() * 8) * s;
      stalks += `<path d="M${R(nx)} ${R(ny)}L${R(bxe)} ${R(bye)}" stroke="var(--bam-node)" stroke-width="${R(1.4 * s)}"/>`;
      for (let j = 0; j < 6; j++) {
        const a = (dir > 0 ? .15 : Math.PI - .15) + dir * (rnd() * 1.4 - .2) + .5, len = (22 + rnd() * 14) * s;
        const key = (Math.cos(a) > .2 && rnd() < .75) || rnd() < .15 ? 'lit' : rnd() < .5 ? 'mid' : 'dark';
        tone[key] += lance(bxe, bye, len, 4.2 * s, a);
      }
    }
    if (i % 3 === 0) mass += `<path d="${scallop(bx + lean * .7, top + 70 * s, 50 * s, 60 * s, rnd, 9)}" fill="var(--fol-dark)" opacity=".55"/>`;
  }
  return `<g class="tt-bamboo">${mass}${stalks}<path d="${tone.dark}" fill="var(--fol-dark)"/><path d="${tone.mid}" fill="var(--bam)"/><path d="${tone.lit}" fill="var(--fol-lit)" opacity=".9"/></g>`;
}

// ---------- 小厨房 ----------
// 局部坐标：宽 440、地面在 y=350，原点放在 (220,350)。白墙木梁、梅紫瓦顶、两扇亮着的格子窗、开着的门、辣椒串、一摞蒸笼。
function cottage({ x, y, s }) {
  const T = `translate(${R(x - 220 * s)} ${R(y - 350 * s)}) scale(${s})`;
  const sag = k => 9 * Math.sin(Math.PI * k);
  let tiles = '', tileLit = '', caps = '';
  for (let i = 0; i <= 22; i++) {
    const k = i / 22;
    tiles += `M${R(92 + 268 * k)} 108L${R(18 + 326 * k)} ${R(206 + sag(k))}`;
    tileLit += `M${R(94.5 + 268 * k)} 108L${R(21 + 326 * k)} ${R(203 + sag(k))}`;
  }
  for (let i = 0; i <= 23; i++) { const k = i / 23; caps += dot(16 + 332 * k, 210 + sag(k), 4); }
  const lattice = (x0, y0, w, h) => {
    let d = '';
    for (let i = 1; i < 4; i++) d += `M${x0 + w * i / 4} ${y0}v${h}M${x0} ${y0 + h * i / 4}h${w}`;
    return `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="url(#tt-win)"/><path d="${d}" stroke="var(--timber-dark)" stroke-width="2.4"/>` +
      `<rect x="${x0 - 5}" y="${y0 - 5}" width="${w + 10}" height="${h + 10}" fill="none" stroke="url(#tt-timber)" stroke-width="7"/><path d="M${x0 - 10} ${y0 + h + 7}h${w + 20}" stroke="var(--timber-dark)" stroke-width="6" stroke-linecap="round"/><path d="M${x0 - 8} ${y0 + h + 5}h${w + 16}" stroke="var(--timber-lit)" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`;
  };
  const chili = Array.from({ length: 6 }, (_, i) => `<path d="M144 ${222 + i * 8}q${i % 2 ? 9 : -9} 2 ${i % 2 ? 5 : -5} 11" stroke="#c8321f" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M144 ${222 + i * 8}q${i % 2 ? 6 : -6} 1 ${i % 2 ? 4 : -4} 6" stroke="#ff9a6a" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".7"/>`).join('');
  const steamer = (yy, w) => `<rect x="${266 - w / 2}" y="${yy}" width="${w}" height="15" rx="4" fill="var(--steamer)" stroke="var(--timber-dark)" stroke-width="2"/><path d="M${272 - w / 2} ${yy + 5}h${w - 12}M${272 - w / 2} ${yy + 10}h${w - 12}" stroke="var(--timber)" stroke-width="1.4" opacity=".7"/><path d="M${262 + w / 2} ${yy + 3}v10" stroke="var(--key)" stroke-width="2.4" opacity=".6"/>`;
  return `<g class="tt-cottage" transform="${T}">
 <path d="M34 352L-130 386Q80 410 290 398L330 352Z" fill="var(--shadow)" opacity=".32" filter="url(#tt-b8)"/>
 <path d="M40 200h290v152H40z" fill="url(#tt-wall)"/>
 <path d="M330 200l68-16v150l-68 18z" fill="url(#tt-wall-side)"/>
 <path d="M330 200l68-16-34-72z" fill="var(--wall-lit)"/>
 <path d="M40 200h290v50H40z" fill="url(#tt-eave)"/><path d="M40 200h290v50H40z" fill="url(#tt-eave)" opacity=".5"/>
 <path d="M330 200l68-16v22l-68 18z" fill="url(#tt-eave)" opacity=".6"/>
 <path d="M40 312h290v40H40z" fill="url(#tt-ao)"/>
 <path d="M36 340h298v14H36z" fill="var(--stone)"/><path d="M334 340l66-17v13l-66 18z" fill="var(--stone-lit)"/><path d="M48 347h12M84 345h18M130 348h10M176 346h16M232 347h14M278 345h16" stroke="var(--stone-dark)" stroke-width="2" opacity=".6"/>
 <path d="M40 202h10v138H40zM320 202h10v138h-10z" fill="url(#tt-timber)"/><path d="M394 186h6v148h-6z" fill="var(--timber-lit)" opacity=".8"/>
 <path d="M36 198h296v10H36z" fill="url(#tt-timber)"/><path d="M332 198l68-16v9l-68 17z" fill="var(--timber-lit)"/>
 ${lattice(66, 240, 56, 52)}${lattice(258, 240, 56, 52)}
 <path d="M160 352v-92h66v92z" fill="url(#tt-door)"/>
 <path d="M160 260h15v92h-15z" fill="var(--timber-dark)" opacity=".85"/><path d="M182 352v-24h40v24z" fill="var(--win-deep)" opacity=".55"/><path d="M188 328q14-14 28 0z" fill="var(--timber-dark)" opacity=".6"/><path d="M196 318q-4-8 0-14M204 316q-4-8 0-14" stroke="var(--win-hot)" stroke-width="2" fill="none" opacity=".6"/>
 <path d="M154 256h78v8h-78z" fill="url(#tt-timber)"/><path d="M154 260h6v92h-6zM226 260h6v92h-6z" fill="url(#tt-timber)"/>
 <path d="M150 352h86l10 9h-106z" fill="var(--stone-lit)"/>
 <g class="tt-chili"><path d="M144 208v12" stroke="#7a5a2e" stroke-width="2"/>${chili}<path d="M141 214q3-6 6 0" stroke="#5b8a3c" stroke-width="3" fill="none"/></g>
 <g class="tt-steamers">${steamer(336, 50)}${steamer(322, 48)}${steamer(308, 46)}<path d="M249 306q17-8 34 0z" fill="var(--steamer)" stroke="var(--timber-dark)" stroke-width="2"/></g>
 <path d="M358 100L434 186q4 6 -2 10l-10 2-66-84z" fill="url(#tt-roof)"/><path d="M360 101L432 185" stroke="var(--roof-lit)" stroke-width="3" opacity=".8"/><path d="M356 114L422 198" stroke="var(--roof-dark)" stroke-width="4"/><path d="M432 186q8-2 10-12-1 10-6 16z" fill="var(--roof-dark)"/>
 <path d="M86 104H364L350 205Q182 224 14 206Z" fill="url(#tt-roof)"/>
 <path d="${tiles}" stroke="var(--roof-dark)" stroke-width="3.2" opacity=".5"/>
 <path d="${tileLit}" stroke="var(--roof-lit)" stroke-width="1.5" opacity=".45"/>
 <path d="M84 134Q220 142 358 134M74 160Q216 170 356 160M62 186Q214 198 352 186" stroke="var(--roof-dark)" stroke-width="2" fill="none" opacity=".3"/>
 <path d="M14 206Q182 224 350 205" stroke="var(--roof-dark)" stroke-width="9" fill="none" stroke-linecap="round"/>
 <path d="${caps}" fill="var(--roof-lit)" opacity=".85"/>
 <path d="M14 206q-12-2-18-14 6 6 16 4zM350 205q10-4 14-14-2 9-10 16z" fill="var(--roof-dark)"/>
 <path d="M76 104H372" stroke="var(--roof-dark)" stroke-width="13" stroke-linecap="round"/><path d="M80 99H368" stroke="var(--roof-lit)" stroke-width="3" stroke-linecap="round" opacity=".8"/>
 <path d="M72 104q-12-4-10-20 6 8 16 10zM376 104q12-4 10-20-6 8-16 10z" fill="var(--roof-dark)"/>
 <path class="tt-snowroof" d="M86 104H364L350 205Q182 224 14 206Z" fill="#eef3f8"/>
 <path class="tt-snowcap" d="M78 97H370q8 0 4 8l-5 8Q220 122 84 114l-7-8q-4-9 1-9zM10 203Q182 221 354 202l2 8Q182 231 8 211zM362 104l70 82-4 7-70-82z" fill="#f7f9fc"/>
 <g class="tt-chimney"><path d="M292 124v-62h22v58z" fill="var(--brick)"/><path d="M314 62l9-4v58l-9 4z" fill="var(--brick-lit)"/><path d="M288 56h30l9-4v9l-9 4h-30z" fill="var(--brick-dark)"/><path d="M296 74h16M296 90h16M296 106h16M303 62v12M300 74v16M306 90v16" stroke="var(--brick-dark)" stroke-width="1.6"/><path d="M286 126q18-6 40-8" stroke="var(--roof-dark)" stroke-width="4" fill="none"/><path class="tt-snowcap" d="M286 54h32l10-5v6l-10 5h-32z" fill="#f7f9fc"/></g>
</g>`;
}
const houseAt = (H, lx, ly) => [H.x + (lx - 220) * H.s, H.y + (ly - 350) * H.s];

// ---------- 菜园：按你做过的菜长（kitchen-journal.js 记的账） ----------
// 后排搭竹架的是番茄、茄子、青椒、黄瓜、西葫芦、豆角；前排是叶菜、西兰花、胡萝卜、土豆、洋葱、南瓜、菌菇、莲藕。
// 做过 1 次冒芽、3 次长高、6 次结果；还没做过饭时只有几棵小苗和一块“做一道，种一样”的牌子。
const SHOWCASE = { empty: false, total: 0, back: Array.from({ length: 5 }, () => ({ kind: 'tomato', stage: 2 })), front: ['leafy', 'carrot', 'onion', 'leafy', 'carrot', 'onion', 'leafy'].map(kind => ({ kind, stage: 2 })), hens: 0, weeds: 0, showcase: true };
const sprout = (x, y) => `<path d="M${x} ${y}v-11" stroke="var(--leaf)" stroke-width="2.4"/><path d="M${x} ${y - 9}q-10-7-12 2q8 4 12-2zM${x} ${y - 10}q9-9 13-1q-8 5-13 1z" fill="var(--leaf-lit)"/>`;
const FRUIT = {
  tomato: (x, y, r) => `<circle cx="${R(x)}" cy="${R(y)}" r="${R(r)}" fill="url(#tt-tomato)"/><path d="M${R(x - 3)} ${R(y - r + 1)}l3 2 3-2" stroke="#3f6a2a" stroke-width="1.8" fill="none"/>`,
  eggplant: (x, y, r) => `<ellipse cx="${R(x)}" cy="${R(y + r * .7)}" rx="${R(r * .62)}" ry="${R(r * 1.45)}" fill="#5b2468"/><ellipse cx="${R(x - r * .18)}" cy="${R(y + r * .4)}" rx="${R(r * .16)}" ry="${R(r * .7)}" fill="#b27cc0" opacity=".55"/><path d="M${R(x - 4)} ${R(y - r * .6)}h8l-4 5z" fill="#3f6a2a"/>`,
  pepper: (x, y, r) => `<path d="M${R(x)} ${R(y - r)}q${R(r)} ${R(r * .5)} ${R(r * .35)} ${R(r * 2.4)}q-${R(r * .35)} ${R(r * .5)} -${R(r * .7)} 0q-${R(r * .55)}-${R(r * 1.4)} ${R(r * .35)}-${R(r * 2.4)}z" fill="#3e8a35"/><path d="M${R(x + r * .2)} ${R(y - r * .4)}q${R(r * .3)} ${R(r * .9)} 0 ${R(r * 1.6)}" stroke="#9fd27a" stroke-width="1.4" fill="none" opacity=".7"/>`,
  cucumber: (x, y, r) => `<rect x="${R(x - r * .42)}" y="${R(y - r * .3)}" width="${R(r * .84)}" height="${R(r * 2.8)}" rx="${R(r * .42)}" fill="#3a7633"/><path d="M${R(x - r * .1)} ${R(y)}v${R(r * 2.1)}" stroke="#a7d47f" stroke-width="1.3" stroke-dasharray="2 3"/>`,
  zucchini: (x, y, r) => `<rect x="${R(x - r * .55)}" y="${R(y - r * .3)}" width="${R(r * 1.1)}" height="${R(r * 3)}" rx="${R(r * .55)}" fill="#4f8a3a"/><path d="M${R(x)} ${R(y)}v${R(r * 2.3)}" stroke="#b9dd8c" stroke-width="1.2" opacity=".7"/>`,
  beans: (x, y, r) => `<path d="M${R(x)} ${R(y - r)}q3 ${R(r * 1.4)} -1 ${R(r * 2.8)}M${R(x + 5)} ${R(y - r * .6)}q2 ${R(r * 1.2)} 0 ${R(r * 2.4)}" stroke="#5a9a3c" stroke-width="3" fill="none" stroke-linecap="round"/>`
};
function vine(p, px, py, rnd, i) {
  const st = p.stage, sw = `class="tt-sway" style="--i:${i};transform-origin:${px}px ${py}px"`;
  if (!st) return `<g ${sw}>${sprout(px, py)}</g>`;
  const h = [0, 52, 86, 112][st];
  let s = st >= 2 ? `<path d="M${px - 14} ${py + 4}L${px - 4} ${py - h}M${px + 14} ${py + 4}L${px + 4} ${py - h}M${px - 12} ${py - h * .55}h24" stroke="var(--bamboo-dry)" stroke-width="3.2" stroke-linecap="round"/>` : `<path d="M${px + 6} ${py + 4}V${py - h}" stroke="var(--bamboo-dry)" stroke-width="2.6" stroke-linecap="round"/>`;
  let leaf = '', fruit = '';
  for (let k = 0; k < [0, 3, 5, 7][st]; k++) { const lx = px + (rnd() - .5) * (18 + st * 10), ly = py - 10 - k * (h / ([0, 3, 5, 7][st] + 1)) - rnd() * 6, r = 8 + st * 2.5 + rnd() * 5; leaf += `<path d="${blob(lx, ly, r, r * .7, rnd, 7, .25)}" fill="url(#tt-cabbage)"/>`; }
  const f = FRUIT[p.kind] || FRUIT.tomato;
  for (let k = 0; k < [0, 0, 2, 4][st] + (p.count >= 10 ? 1 : 0); k++) fruit += f(px + (rnd() - .5) * 34, py - 24 - rnd() * (h - 36), 6 + rnd() * 3);
  return s + `<g ${sw}>${leaf}${fruit}</g>`;
}
function crop(p, px, py, rnd, i) {
  const st = p.stage, sw = `class="tt-sway" style="--i:${i + 5};transform-origin:${px}px ${py}px"`;
  if (!st) return `<g ${sw}>${sprout(px, py)}</g>`;
  const k = [0, .6, .85, 1.1][st];
  switch (p.kind) {
    case 'carrot': return `<g ${sw}>${Array.from({ length: 2 + st }, (_, j) => `<path d="M${px} ${py}q${R((j - st / 2) * 5)} ${-14 * k} ${R((j - st / 2) * 4)} ${R(-34 * k)}" stroke="var(--leaf)" stroke-width="3.6" fill="none" stroke-linecap="round"/>`).join('')}<path d="M${R(px - 6 * k)} ${py}h${R(12 * k)}l${R(-6 * k)} ${R(10 * k)}z" fill="#e8823a"/></g>`;
    case 'potato': return `<g ${sw}>${[[-9, -12], [8, -14], [0, -22]].map(([dx, dy]) => `<path d="${blob(px + dx * k, py + dy * k, 11 * k, 8 * k, rnd, 7, .25)}" fill="url(#tt-cabbage)"/>`).join('')}${st >= 3 ? `<circle cx="${px - 3}" cy="${py - 30}" r="3" fill="#f6f0ff"/><circle cx="${px + 5}" cy="${py - 27}" r="3" fill="#f6f0ff"/>` : ''}</g>`;
    case 'onion': return `<g ${sw}>${Array.from({ length: 3 + st }, (_, j) => `<path d="M${px} ${py - 4}q${R((j - 1.5) * 3)} ${-18 * k} ${R((j - 1.5) * 5)} ${R(-40 * k)}" stroke="var(--leaf)" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('')}${st >= 2 ? `<ellipse cx="${px}" cy="${py - 3}" rx="${R(7 * k)}" ry="${R(6 * k)}" fill="#e9d7e6"/>` : ''}</g>`;
    case 'pumpkin': return `<path d="${blob(px - 12, py - 6, 12, 7, rnd, 7, .2)}" fill="url(#tt-cabbage)"/><g ${sw}><ellipse cx="${px + 4}" cy="${R(py - 7 * k)}" rx="${R(15 * k)}" ry="${R(10 * k)}" fill="${st === 1 ? '#7fa64a' : '#e98b2f'}"/><path d="M${px + 4} ${R(py - 16 * k)}v${R(18 * k)}M${R(px - 4 * k)} ${R(py - 15 * k)}q-3 ${R(8 * k)} 0 ${R(16 * k)}M${R(px + 12 * k)} ${R(py - 15 * k)}q3 ${R(8 * k)} 0 ${R(16 * k)}" stroke="${st === 1 ? '#5f8a36' : '#c0621f'}" stroke-width="1.6" fill="none"/><path d="M${px + 4} ${R(py - 17 * k)}l3-6" stroke="#5b8a3c" stroke-width="3" stroke-linecap="round"/></g>`;
    case 'mushroom': return `<rect x="${px - 20}" y="${py - 8}" width="40" height="12" rx="6" fill="#8a5a36"/><path d="M${px - 18} ${py - 6}h36" stroke="#b07a4a" stroke-width="1.5"/><g ${sw}>${Array.from({ length: st + 1 }, (_, j) => { const x = px - 12 + j * 9; return `<path d="M${x} ${py - 8}v-7" stroke="#efe4cf" stroke-width="3"/><path d="M${x - 6} ${py - 14}q6-9 12 0z" fill="#9a5a34"/>`; }).join('')}</g>`;
    case 'lotus': return `<ellipse cx="${px}" cy="${py - 6}" rx="18" ry="10" fill="#8a5232"/><ellipse cx="${px}" cy="${py - 12}" rx="16" ry="5" fill="#6f9aa8"/><g ${sw}><path d="M${px} ${py - 12}v${R(-14 * k)}" stroke="#5b8a3c" stroke-width="2"/><ellipse cx="${px - 4}" cy="${R(py - 12 - 14 * k)}" rx="${R(11 * k)}" ry="${R(5 * k)}" fill="#5e9a4a"/>${st >= 2 ? `<path d="M${px + 6} ${py - 12}v-20" stroke="#5b8a3c" stroke-width="2"/><path d="M${px + 6} ${py - 32}q-6-8 0-14q6 6 0 14zM${px + 6} ${py - 32}q-9-4-8-11q6 1 8 11zM${px + 6} ${py - 32}q9-4 8-11q-6 1-8 11z" fill="#f2a6c0"/>` : ''}</g>`;
    case 'broccoli': return `<g ${sw}><path d="M${px} ${py}v${R(-12 * k)}" stroke="#7fa65a" stroke-width="4"/>${Array.from({ length: 3 + st * 2 }, () => `<circle cx="${R(px + (rnd() - .5) * 18 * k)}" cy="${R(py - 14 * k - rnd() * 10 * k)}" r="${R(5 * k + 2)}" fill="${rnd() < .5 ? '#3f7a3a' : '#5a9a45'}"/>`).join('')}</g>`;
    default: return `<ellipse cx="${px + 8}" cy="${py + 2}" rx="24" ry="5" fill="var(--shadow)" opacity=".3"/><g ${sw}><path d="${blob(px, py - 12 * k, 20 * k, 15 * k, rnd, 8, .1)}" fill="url(#tt-cabbage)"/><path d="M${R(px - 12 * k)} ${R(py - 10 * k)}Q${px} ${R(py - 34 * k)} ${R(px + 12 * k)} ${R(py - 10 * k)}" fill="var(--leaf-lit)" opacity=".8"/><path d="M${px} ${R(py - 4 * k)}v${R(-20 * k)}" stroke="var(--leaf-vein)" stroke-width="2"/></g>`;
  }
}
function garden({ x, y, s }, G) {
  const rnd = seeded(31), T = `translate(${x} ${y}) scale(${s})`;
  let soil = '', plants = '', front = '', fence = '', weeds = '';
  for (const [row, dy, len] of [[0, -40, 360], [1, 0, 390]]) {
    soil += `<path d="M${-10 + row * 14} ${dy}Q${len / 2} ${dy - 12} ${len + row * 12} ${dy}l8 16Q${len / 2} ${dy + 6} ${-18 + row * 14} ${dy + 16}z" fill="url(#tt-soil)"/><path d="M${-6 + row * 14} ${dy + 2}Q${len / 2} ${dy - 9} ${len + row * 12} ${dy + 2}" stroke="var(--soil-lit)" stroke-width="2" fill="none" opacity=".7"/>`;
  }
  for (let i = 0; i < 5; i++) plants += G.back[i] ? vine(G.back[i], 30 + i * 74, -40, rnd, i) : '';
  for (let i = 0; i < 7; i++) front += G.front[i] ? crop(G.front[i], 26 + i * 54, 2, rnd, i) : `<ellipse cx="${26 + i * 54}" cy="2" rx="9" ry="3" fill="var(--soil)" opacity=".6"/>`;
  // 好久没来：垄沟里长草
  for (let i = 0; i < G.weeds * 3; i++) { const wx = 10 + rnd() * 360, wy = rnd() < .5 ? -32 : 8; weeds += `<path d="M${R(wx)} ${wy}l-4-12M${R(wx)} ${wy}l1-15M${R(wx)} ${wy}l6-11" stroke="#4f6a2f" stroke-width="2.2" stroke-linecap="round"/>`; }
  for (let i = 0; i < 15; i++) {
    const fx = -24 + i * 29, h = 46 + (i % 2) * 6;
    fence += `<path d="M${fx} 42v${-h}" stroke="var(--bamboo-dry)" stroke-width="6.5" stroke-linecap="round"/><path d="M${fx + 2} 40v${-h + 4}" stroke="var(--key)" stroke-width="1.6" opacity=".55"/>`;
  }
  fence += `<path d="M-30 14Q190 6 410 14M-30 30Q190 22 410 30" stroke="var(--bamboo-dry)" stroke-width="4.5" fill="none"/><path d="M-30 12Q190 4 410 12" stroke="var(--key)" stroke-width="1.4" fill="none" opacity=".5"/><path d="M-60 50Q190 66 440 50" stroke="var(--shadow)" stroke-width="14" fill="none" opacity=".18" filter="url(#tt-b3)"/>`;
  return { back: `<g transform="${T}"><path d="M-40 50Q180 70 420 52L470 30Q200 0 -60 20Z" fill="var(--shadow)" opacity=".22" filter="url(#tt-b8)"/>${soil}${weeds}</g>`, sway: `<g transform="${T}">${plants}${front}</g>`, fence: `<g transform="${T}">${fence}</g>` };
}
// 常做鸡蛋、鸡肉：篱笆边多几只鸡，低头啄米
const henSVG = `<svg viewBox="0 0 40 34" aria-hidden="true"><g class="tt-hen-body"><ellipse cx="18" cy="20" rx="13" ry="10" fill="#fbf7ee"/><path d="M6 18q-6-8 0-12 3 6 4 10z" fill="#efe6d4"/><circle cx="29" cy="11" r="6" fill="#fbf7ee"/><path d="M27 5q2-4 4 0 2-3 3 1z" fill="#d8402e"/><path d="M34 11l5 1.5-5 1.5z" fill="#f2b03a"/><circle cx="30.5" cy="10" r="1.2" fill="#2a2a2a"/><path d="M14 22q6 4 12 0" stroke="#e2d6bd" stroke-width="2" fill="none"/></g><path d="M15 29v4M21 29v4" stroke="#f2b03a" stroke-width="2"/></svg>`;

// ---------- 草地、小路、野花 ----------
// 后面的草坡（在小厨房那一层，房子立在上面）
function backMeadow(L) {
  const pts = [];
  for (let x = L.x0; x <= L.x1; x += 80) pts.push([x, L.meadow - 14 * wave(x, 9) - 6]);
  return `<path d="${curve(pts, false)}L${L.x1} ${L.H + 200}L${L.x0} ${L.H + 200}Z" fill="url(#tt-meadow)"/>` +
    `<path d="${curve(pts, false)}" stroke="url(#tt-sunside)" stroke-width="5" fill="none" filter="url(#tt-b3)"/>` +
    `<ellipse cx="${R(L.sun[0] - 200)}" cy="${R(L.meadow + 40)}" rx="${R(L.W * .5)}" ry="38" fill="var(--key)" opacity=".28" filter="url(#tt-b20)"/>` +
    `<path class="tt-snowground" d="${curve(pts, false)}L${L.x1} ${L.H + 200}L${L.x0} ${L.H + 200}Z" fill="url(#tt-snowg)"/>`;
}
// v26：小路一直通到门口的台阶下。最后两点按门的位置算：先走到门正下方，再正对着门收成和门一样宽的一截。
// 门前那一小段画在房子那一层（被台阶压住），其余的画在前面的地上，两层叠在一起看是一条路。
function pathShape(L) {
  const H = L.cottage, s = H.s, [dx, dy] = houseAt(H, 193, 357), p = [...L.path, [dx - 10 * s, dy + 36 * s], [dx, dy]], n = p.length;
  const near = 66, far = 38 * s, a = [], b = [];
  p.forEach(([x, y], i) => {
    const hw = near + (far - near) * Math.pow(i / (n - 1), .8);
    if (i === n - 1) { a.push([x - hw, y]); b.push([x + hw, y]); return; }
    const [px, py] = p[Math.max(0, i - 1)], [qx, qy] = p[i + 1], tx = qx - px, ty = qy - py, l = Math.hypot(tx, ty) || 1;
    a.push([x + ty / l * hw, y - tx / l * hw * .55]); b.push([x - ty / l * hw, y + tx / l * hw * .55]);
  });
  const d = `${curve(a, false)}L${R(b.at(-1)[0])} ${R(b.at(-1)[1])}${curve(b.slice().reverse(), false).replace(/^M[^C]*/, '')}Z`;
  return { p, a, b, d };
}
function pathSVG(L, rnd, stones) {
  const P = pathShape(L);
  let s = `<path d="${P.d}" fill="url(#tt-path)"/><path d="${curve(P.a, false)}" stroke="var(--grass-1)" stroke-width="5" fill="none" opacity=".4" filter="url(#tt-b1)"/><path d="${curve(P.b, false)}" stroke="var(--grass-1)" stroke-width="6" fill="none" opacity=".32" filter="url(#tt-b1)"/>`;
  if (stones) for (let i = 1; i < P.p.length - 2; i++) {
    const [x, y] = P.p[i], w = 30 - i * 3.4;
    s += `<path d="${blob(x + 6, y, w, w * .38, rnd, 8, .2)}" fill="var(--path-stone)"/><path d="M${R(x - w * .4)} ${R(y - w * .3)}q${R(w * .6)} -5 ${R(w * 1.1)} 0" stroke="var(--path-lit)" stroke-width="2" fill="none"/>`;
  }
  return s;
}
// 前面的地（离镜头近的那一层）：小路、草叶、野花、树荫和光斑
function frontGround(L) {
  const rnd = seeded(5), { H, W } = L, top = L.ground, pts = [];
  for (let x = L.x0; x <= L.x1; x += 90) pts.push([x, top + 6 * wave(x * 1.3, 3)]);
  let s = `<path d="${curve(pts, false)}L${L.x1} ${H + 200}L${L.x0} ${H + 200}Z" fill="url(#tt-front)"/>`;
  s += `<path d="${curve(pts, false)}" stroke="var(--grass-lit)" stroke-width="3" fill="none" opacity=".28" filter="url(#tt-b3)"/>`;
  // 小路：只画在前面这块地上（剪掉地平线以上的部分，门口那一截在房子那一层）
  s += `<defs><clipPath id="tt-gclip"><path d="${curve(pts, false)}L${L.x1} ${H + 200}L${L.x0} ${H + 200}Z"/></clipPath></defs><g clip-path="url(#tt-gclip)">${pathSVG(L, rnd, true)}</g>`;
  // 光斑：太阳从右上方照下来，在草地和小路上落几块亮
  s += `<g filter="url(#tt-b20)" class="tt-dapple">${[[.62, .3, .2, .05], [.4, .5, .12, .04], [.8, .55, .16, .05]].map(([fx, fy, rw, rh]) => `<ellipse cx="${R(W * fx)}" cy="${R(top + (H - top) * fy)}" rx="${R(W * rw)}" ry="${R(H * rh)}" fill="var(--key)" opacity=".32"/>`).join('')}</g>`;
  // 草叶的笔触：一种颜色合成一条 path
  const ink = { 'grass-dark': '', 'grass-0': '', 'grass-lit': '' };
  for (let i = 0; i < 560; i++) {
    const x = L.x0 * .5 + rnd() * (L.x1 * .9 - L.x0 * .5), y = top + 8 + Math.pow(rnd(), .8) * (H + 120 - top);
    const len = 7 + (y - top) * .04 + rnd() * 6, lean = (rnd() - .4) * len * .6;
    const k = rnd() < .45 ? 'grass-dark' : rnd() < .6 ? 'grass-0' : 'grass-lit';
    ink[k] += `M${R(x)} ${R(y)}q${R(lean * .3)} ${R(-len * .5)} ${R(lean)} ${R(-len)}`;
  }
  for (const [k, d] of Object.entries(ink)) s += `<path d="${d}" stroke="var(--${k})" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>`;
  const fl = { 'flower-a': '', 'flower-b': '', 'flower-c': '' };
  for (let i = 0; i < 96; i++) {
    const x = L.x0 * .4 + rnd() * (L.x1 * .8 - L.x0 * .4), y = top + 16 + rnd() * (H - top), r = 1.7 + (y - top) * .014;
    fl[['flower-a', 'flower-b', 'flower-c'][i % 3]] += dot(x, y, r);
  }
  for (const [k, d] of Object.entries(fl)) s += `<path d="${d}" fill="var(--${k})" opacity=".9"/>`;
  // 树荫：左边那棵大树的荫，和镜头后面看不见的树投在最前面的一道影子
  const F = L.front;
  s += `<g class="tt-shadows" filter="url(#tt-b20)"><ellipse cx="${R(F.x + F.reach * .2)}" cy="${R(top + (H - top) * .55)}" rx="${R(F.reach * .9)}" ry="${R((H - top) * .5)}" fill="var(--shadow)" opacity=".34"/>` +
    `<path d="M${L.x0} ${H - 40}Q${R(W * .3)} ${H - 90} ${R(W * .55)} ${H - 30}T${L.x1} ${H - 50}V${H + 200}H${L.x0}Z" fill="var(--shadow)" opacity=".3"/></g>`;
  s += `<path class="tt-snowground" d="${curve(pts, false)}L${L.x1} ${H + 200}L${L.x0} ${H + 200}Z" fill="url(#tt-snowg)"/>`;
  s += `<g filter="url(#tt-b8)">${[[.05, .4], [.12, .7], [.22, .5]].map(([fx, fy]) => `<ellipse cx="${R(F.x + F.reach * fx * 2)}" cy="${R(top + (H - top) * fy)}" rx="${R(F.reach * .09)}" ry="${R((H - top) * .035)}" fill="var(--key)" opacity=".38"/>`).join('')}</g>`;
  return s;
}

// ---------- 前景：离镜头很近、虚掉的草 ----------
function near(L) {
  const rnd = seeded(12), { H, W } = L;
  let dark = '', lit = '';
  for (let i = 0; i < 74; i++) {
    const side = rnd() < .5, x = side ? L.x0 * .25 + rnd() * (-L.x0 * .25 + W * .2) : W * .8 + rnd() * ((L.x1 - W) * .25 + W * .2), y = H + 30;
    const len = 50 + rnd() * 120, lean = (rnd() - .5) * 80;
    dark += `M${R(x)} ${y}q${R(lean * .2)} ${R(-len * .6)} ${R(lean)} ${R(-len)}q${R(-lean * .15)} ${R(len * .45)} ${R(-lean * .4 + 14)} ${R(len)}z`;
    if (rnd() < .35) lit += `M${R(x + 4)} ${y - 10}q${R(lean * .2)} ${R(-len * .55)} ${R(lean * .9)} ${R(-len * .9)}`;
  }
  return `<g filter="url(#tt-b3)"><path d="${dark}" fill="var(--near)"/><path d="${lit}" stroke="var(--grass-lit)" stroke-width="3" fill="none" opacity=".4"/></g>`;
}

// ---------- 天上 ----------
function stars(L, rnd) {
  let d = '', b = '';
  for (let i = 0; i < 150; i++) {
    const x = L.x0 * .5 + rnd() * (L.x1 - L.x0 * .5), y = rnd() * L.far[0][0] * .84, big = rnd() > .9;
    if (big) b += `<circle class="tt-twinkle" style="--i:${i % 7}" cx="${R(x)}" cy="${R(y)}" r="2"/>`;
    else d += dot(x, y, .8 + rnd() * .9);
  }
  return `<g class="tt-stars"><path d="${d}"/>${b}</g>`;
}
function cloudSVG(seed, lit) {
  const rnd = seeded(seed), n = 6 + (seed % 3);
  let base = '', puffs = '', hi = '';
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), x = 54 + t * 352, h = Math.sin(Math.PI * t), r = 24 + h * 44 + rnd() * 16, y = 128 - r * .78 - h * 16;
    base += `<circle cx="${R(x - 6)}" cy="${R(y + 12)}" r="${R(r)}"/>`;
    puffs += `<circle cx="${R(x)}" cy="${R(y)}" r="${R(r)}"/>`;
    if (rnd() < .85) hi += `<circle cx="${R(x + r * .3)}" cy="${R(y - r * .32)}" r="${R(r * .58)}"/>`;
  }
  return `<svg viewBox="0 0 460 160" aria-hidden="true"><defs><clipPath id="tt-cc${seed}">${puffs}</clipPath></defs><g filter="url(#tt-b1)"><g fill="var(--cloud-shade)" opacity=".75">${base}</g><g fill="url(#tt-cloud)">${puffs}</g><rect x="0" y="70" width="460" height="90" fill="url(#tt-cloud-base)" clip-path="url(#tt-cc${seed})"/></g><g fill="var(--cloud-lit)" opacity="${lit}" filter="url(#tt-b3)" clip-path="url(#tt-cc${seed})">${hi}</g></svg>`;
}
const birdSVG = n => `<svg viewBox="0 0 220 90" aria-hidden="true">${Array.from({ length: n }, (_, i) => {
  const x = 14 + i * 28 + (i % 2) * 10, y = 26 + ((i * 37) % 44), s = .8 + (i % 3) * .14;
  return `<g transform="translate(${x} ${y}) scale(${s})"><g class="tt-bird" style="--i:${i}"><path d="M-12 0q6-7 12 0q6-7 12 0" fill="none" stroke="var(--bird)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g></g>`;
}).join('')}</svg>`;

// ---------- 会动的小东西 ----------
const pos = (L, x, y, w, h) => `left:${R(x / L.W * 100)}%;top:${R(y / L.H * 100)}%;width:${R(w / L.W * 100)}%;height:${R(h / L.H * 100)}%`;
const leafSVG = i => `<svg viewBox="0 0 20 12" aria-hidden="true"><path d="M1 6q8-8 18 0-8 8-18 0z" fill="var(--${['fol-lit', 'leaf-fall', 'fol'][i % 3]})"/><path d="M2 6h15" stroke="var(--fol-dark)" stroke-width=".8" opacity=".5"/></svg>`;
const flySVG = (a, b) => `<svg viewBox="0 0 30 24" aria-hidden="true"><g class="tt-wing"><path d="M15 12Q4-2 2 8q0 8 13 4z" fill="${a}"/><path d="M15 12Q26-2 28 8q0 8-13 4z" fill="${a}"/><path d="M15 13Q6 22 9 23q4 1 6-10zM15 13q9 9 6 10-4 1-6-10z" fill="${b}"/></g><path d="M15 6v13" stroke="#3a2a22" stroke-width="2" stroke-linecap="round"/></svg>`;
const lanternSVG = `<svg viewBox="0 0 40 80" aria-hidden="true"><path d="M20 0v14" stroke="var(--timber-dark)" stroke-width="2"/><ellipse cx="20" cy="34" rx="15" ry="19" fill="#c9341f"/><ellipse class="tt-lantern-lit" cx="20" cy="34" rx="15" ry="19" fill="url(#tt-lantern)"/><path d="M10 34q10-24 20 0q-10 24-20 0" fill="none" stroke="#8e1e10" stroke-width="1.4" opacity=".6"/><path d="M11 16h18M11 52h18" stroke="#e7b94c" stroke-width="4" stroke-linecap="round"/><path d="M20 53v12M17 65h6" stroke="#e7b94c" stroke-width="2.4"/><path d="M18 65l-2 12M20 65v13M22 65l2 12" stroke="#d8402e" stroke-width="1.6"/></svg>`;

// 看山挎的篮子：里面是应用里真的食材图
const basket = `<span class="tt-basket" aria-hidden="true"><svg class="tt-basket-back" viewBox="0 0 100 70"><path d="M14 30Q50-26 86 30" fill="none" stroke="#6e4620" stroke-width="7" stroke-linecap="round"/><path d="M17 27Q50-21 83 27" fill="none" stroke="#d29c5e" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="50" cy="30" rx="44" ry="9" fill="#4e3014"/></svg>
 <img class="tt-veg v1" src="assets/diy-bokchoy.webp" alt="" draggable="false"><img class="tt-veg v2" src="assets/diy-tomato.webp" alt="" draggable="false"><img class="tt-veg v3" src="assets/diy-egg.webp" alt="" draggable="false"><img class="tt-veg v4" src="assets/diy-tomato.webp" alt="" draggable="false">
 <svg class="tt-basket-body" viewBox="0 0 100 70"><defs><linearGradient id="tt-wicker" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7e5026"/><stop offset=".6" stop-color="#c99257"/><stop offset=".88" stop-color="#f2cc90"/><stop offset="1" stop-color="#a8723a"/></linearGradient></defs><path d="M6 30h88l-9 36H15z" fill="url(#tt-wicker)"/><path d="M9 40h82M12 50h76M14 59h72" stroke="#86562a" stroke-width="2.4" opacity=".7"/><path d="M26 30l-3 36M40 30l-1 36M54 30v36M68 30l2 36M82 30l3 36" stroke="#94642f" stroke-width="2" opacity=".55"/><path d="M4 30h92" stroke="#6e4620" stroke-width="7" stroke-linecap="round"/><path d="M8 28h84" stroke="#f6d49c" stroke-width="2" stroke-linecap="round" opacity=".8"/></svg></span>`;
// 眨眼和打哈欠：盖在正面那一帧的眼睛上
const umbrella = `<svg class="tt-umbrella" viewBox="0 0 120 110" aria-hidden="true"><path d="M8 52Q60-12 112 52Q98 44 86 52Q73 42 60 52Q47 42 34 52Q22 44 8 52z" fill="#8a3f66"/><path d="M60 6Q40 20 34 52M60 6Q80 20 86 52M60 6v46" stroke="#b9678f" stroke-width="2.2" fill="none"/><path d="M60 2v6" stroke="#5a2a44" stroke-width="4" stroke-linecap="round"/><path d="M60 52v44q0 9 8 9t8-8" stroke="#6b4a2e" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;
const eyes = `<svg class="tt-eyes" viewBox="0 0 444 444" aria-hidden="true"><g fill="#fbe5cf"><ellipse cx="173" cy="115" rx="14" ry="17"/><ellipse cx="274" cy="115" rx="14" ry="17"/></g><path d="M160 116q13 9 26 0M261 116q13 9 26 0" stroke="#3a2a22" stroke-width="6" fill="none" stroke-linecap="round"/></svg>`;

const sign = `<div class="tt-sign"><div class="tt-sign-in">
 <svg class="tt-ropes" viewBox="0 0 600 140" preserveAspectRatio="none" aria-hidden="true"><path d="M150 0v140M450 0v140" stroke="#5e3d1c" stroke-width="6"/><path d="M150 0v140M450 0v140" stroke="#c9a064" stroke-width="2.4" stroke-dasharray="7 7"/></svg>
 <div class="tt-plank"><svg class="tt-board" viewBox="0 0 600 200" aria-hidden="true"><defs>
  <linearGradient id="tt-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2a865"/><stop offset=".5" stop-color="#c3843f"/><stop offset="1" stop-color="#9a5f27"/></linearGradient>
  <linearGradient id="tt-wood-sheen" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a1e08" stop-opacity=".3"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset=".85" stop-color="#ffe9b8" stop-opacity=".35"/><stop offset="1" stop-color="#3a1e08" stop-opacity=".12"/></linearGradient>
  <linearGradient id="tt-inset" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f2810"/><stop offset="1" stop-color="#8a4f22"/></linearGradient></defs>
  <rect x="12" y="20" width="576" height="166" rx="28" fill="#3a1e08" opacity=".5"/>
  <rect x="10" y="8" width="580" height="170" rx="28" fill="url(#tt-wood)"/>
  <path d="M40 46q120-14 250 0t270-6M30 100q150 12 300-2t240 8M44 150q160-12 300 0t224-4M70 70q40 8 90 0M420 128q50-8 100 2" stroke="#8a4e1c" stroke-width="2.6" fill="none" opacity=".42"/>
  <ellipse cx="470" cy="62" rx="16" ry="7" fill="none" stroke="#8a4e1c" stroke-width="2.4" opacity=".42"/>
  <rect x="10" y="8" width="580" height="170" rx="28" fill="url(#tt-wood-sheen)"/>
  <rect x="36" y="32" width="528" height="122" rx="18" fill="url(#tt-inset)" opacity=".42"/>
  <rect x="36.5" y="32.5" width="527" height="121" rx="17.5" fill="none" stroke="#ffd9a0" stroke-opacity=".35" stroke-width="1.5"/>
  <path d="M38 22q262-14 524 0" stroke="#fff1d0" stroke-width="3" stroke-linecap="round" opacity=".55"/>
  <circle cx="150" cy="22" r="9" fill="#4a3018"/><circle cx="148" cy="20" r="3" fill="#c9a064"/><circle cx="450" cy="22" r="9" fill="#4a3018"/><circle cx="448" cy="20" r="3" fill="#c9a064"/>
  <g transform="translate(552 26)"><path d="M0 18q-22-24-4-34 18 8 4 34z" fill="#4f8a3c"/><path d="M4 16q24-20 34-4-12 16-34 4z" fill="#6aa34e"/><circle cx="6" cy="24" r="17" fill="url(#tt-tomato)"/><path d="M-2 10q8 4 16 0M6 8v6" stroke="#2f5a2a" stroke-width="3.5" fill="none" stroke-linecap="round"/><ellipse cx="0" cy="18" rx="5" ry="3.5" fill="#fff" opacity=".55"/></g>
  <g transform="translate(30 160)"><path d="M0 0q10-22 30-18-4 20-30 18z" fill="#6aa34e"/><path d="M8 2q18-6 34 6-18 12-34-6z" fill="#4f8a3c"/></g>
 </svg><h1 class="tt-title">一起厨房</h1></div>
 <p class="tt-ribbon"><span>和看山一起，做一桌好菜</span></p>
</div></div>`;

const phoneHome = matchMedia('(max-width:760px), (orientation:landscape) and (max-width:940px) and (max-height:530px)');

const homeIcon = glyph => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyph}</svg>`;
const bookIcon = homeIcon('<path d="M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2zM5 17a2 2 0 0 1 2-2h12M9 7h6M9 10h4"/>');
const flameIcon = homeIcon('<path d="M13 2c1 5-2 6-2 9 2 0 3-2 4-3 3 3 4 6 3 9-1 3-3 4-6 4s-6-2-6-6c0-5 5-7 7-13z"/>');
const potIcon = homeIcon('<path d="M4 12h16l-1 5a4 4 0 0 1-4 3H9a4 4 0 0 1-4-3l-1-5ZM2 13h2m16 0h2M7 9h10M10 6c-2-2 2-2 0-4m4 4c-1-1 1-2 0-3"/>');
const arrowIcon = homeIcon('<path d="M5 12h13m-5-5 5 5-5 5"/>');

function sceneHTML(o, L, mode, cls, painted = true) {
  const rnd = seeded(42), { W, H } = L;
  const lead = o.draft ? `接着做「${esc(o.draft)}」` : '开始做饭';
  const tableLabel = o.waiting ? '备菜台 · '+o.waiting+' 道待开饭' : o.dishes ? `我的餐桌 · ${o.dishes} 道` : '我的餐桌';
  const badge = o.stars && o.stars.max ? `<small class="tt-badge" aria-label="，已得 ${o.stars.have} 颗星，共 ${o.stars.max} 颗">★ ${o.stars.have} ／ ${o.stars.max}</small>` : '';
  const compact = phoneHome.matches;
  const gardenButton = window.KitchenGarden?.homeButton?.() || '';
  const tourButton = window.KitchenGuide?.tourButton?.() || '';
  const friendLabel = window.KitchenDiy?.friendLabel?.();
  const friendButton = friendLabel ? `<button type="button" data-tt="daily"><span>${esc(friendLabel)}</span></button>` : '';
  const tableAction = o.waiting ? 'tray' : 'table';
  const tableButton = `<button type="button" class="tt-btn" data-tt="${tableAction}" style="--i:2"><span>${tableLabel}</span></button>`;
  const planDiary = `<button type="button" class="tt-note tt-plan" data-tt="plan">本餐计划</button><button type="button" class="tt-note" data-tt="diary">${bookIcon}<span>看山的日记</span></button>`;
  const demoButton = '<button type="button" data-tt="demo" class="tt-demo-route">快速体验路线</button>';
  const community = '<details class="tt-community" hidden></details>';
  const weatherSource = '<details class="tt-wx-source" hidden><summary>和风天气</summary><div></div></details>';
  const phoneIndex = `<details class="tt-home-index"><summary>${bookIcon}我的厨房</summary><div class="tt-home-index-items">${planDiary}${gardenButton ? tableButton : ''}${friendButton}${weatherSource}${community}</div></details>`;
  const svg = (c, body) => `<svg class="tt-art ${c}" viewBox="0 0 ${W} ${H}" overflow="visible" aria-hidden="true">${body}</svg>`;
  const midA = rolling(L, L.mid[0], 'tt-mid'), midB = rolling(L, L.mid[1], 'tt-mid2');
  const G = window.KitchenJournal?.garden?.() || SHOWCASE, g = garden(L.garden, G), Hs = L.cottage, s = Hs.s, A = L.actor, [sx, sy] = L.sun, [mx, my] = L.moon, F = L.front;
  const hasGarden=!G.showcase&&(G.hens>0||[...G.back,...G.front].some(p=>p.count>0));
  const [chx, chy] = houseAt(Hs, 309, 52), [lx, ly] = houseAt(Hs, 240, 206), [dx, dy] = houseAt(Hs, 193, 306);
  const [w1x, w1y] = houseAt(Hs, 94, 266), [w2x, w2y] = houseAt(Hs, 286, 266), doorY = Hs.y;
  const motes = Array.from({ length: mode === 'wide' ? 28 : 18 }, (_, i) => {
    const x = sx - 820 + rnd() * 980, y = sy - 40 + rnd() * (H - sy - 80);
    return `<i class="tt-mote" style="left:${R(x / W * 100)}%;top:${R(y / H * 100)}%;--i:${i};--s:${R(.5 + rnd())}"></i>`;
  }).join('');
  const flies = Array.from({ length: 14 }, (_, i) => `<i class="tt-firefly" style="left:${R((-W * .1 + rnd() * W * 1.2) / W * 100)}%;top:${R((L.meadow + 20 + rnd() * (H - L.meadow - 160)) / H * 100)}%;--i:${i}"></i>`).join('');
  const smoke = Array.from({ length: 7 }, (_, i) => `<i style="--i:${i}"></i>`).join('');
  const clouds = L.clouds.map(([x, y, k, i]) => `<div class="tt-cloud" style="${pos(L, x, y, 460 * k, 160 * k)};--i:${i}">${cloudSVG(11 + i * 7, i % 2 ? .75 : .95)}</div>`).join('');
  const tufts = L.tufts.map(([x, y], i) => `<svg class="tt-tuft" style="${pos(L, x - 26, y - 40, 52, 40)};--i:${i}" viewBox="0 0 40 30" aria-hidden="true"><path d="M8 30q2-16-4-24M16 30q0-20 4-28M24 30q2-14 10-20M14 30q-6-10-12-12" stroke="var(--grass-1)" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M16 30q0-18 4-26M24 30q2-12 9-18" stroke="var(--grass-lit)" stroke-width="1.4" fill="none" stroke-linecap="round"/>${i % 2 ? '' : `<circle cx="22" cy="6" r="3.6" fill="var(--flower-${'abc'[i % 3]})"/><circle cx="22" cy="6" r="1.4" fill="#f6d365"/>`}</svg>`).join('');
  const leaves = [0, 1, 2, 3, 4].map(i => `<span class="tt-leaf" style="${pos(L, F.x + F.reach * (.15 + i * .15), F.top + (160 + (i % 3) * 50) * F.s, 22, 13)};--i:${i}">${leafSVG(i)}</span>`).join('');
  const frames = FRAMES.map(f => window.KitchenCostumeFrame.frame(f,"tt-frame f-"+f)).join('');
  const hens = Array.from({ length: G.hens || 0 }, (_, i) => `<div class="tt-hen" style="${pos(L, L.garden.x - (60 + i * 46) * L.garden.s, L.garden.y + (8 + (i % 2) * 22) * L.garden.s, 46 * L.garden.s, 40 * L.garden.s)};--i:${i}">${henSVG}</div>`).join('');
  const today = new Date(), T = window.KitchenSeasons?.term?.(today);
  const backdrop = backdropFor(time,mode);

  return `<div class="tt-stage ${painted ? 'tt-painted' : ''} ${cls}" tabindex="-1" data-mode="${mode}" data-home-layout="${compact ? 'compact' : 'full'}" data-time="${time}" data-season="${T?.season || 'summer'}" data-weather="none" style="--crane:${L.crane}vh">
 ${defs(L)}
 <div class="tt-sky" aria-hidden="true"></div>
 ${painted ? '<div class="tt-location" aria-hidden="true"><img class="tt-landscape" src="'+backdrop+'" alt="" fetchpriority="high"></div>' : ''}
 <div class="tt-world" aria-hidden="true" style="aspect-ratio:${W}/${H}">
  ${painted ? '' : `<div class="tt-layer l-sky" style="--d:.18">${svg('', stars(L, seeded(3)))}<div class="tt-moon" style="${pos(L, mx - 44, my - 44, 88, 88)}"></div></div>`}
  ${painted ? '' : `<div class="tt-layer l-sun" style="--d:.42"><div class="tt-sunglow" style="${pos(L, sx - 560, sy - 560, 1120, 1120)}"></div><div class="tt-sun" style="${pos(L, sx - 36, sy - 36, 72, 72)}"></div></div>
  <div class="tt-layer l-cloud" style="--d:.3">${clouds}</div>`}
  <div class="tt-layer l-birds" style="--d:.4"><div class="tt-birds" style="top:${R(L.birds / H * 100)}%">${birdSVG(7)}</div><div class="tt-birds b2" style="top:${R((L.birds + 64) / H * 100)}%">${birdSVG(4)}</div></div>
  ${painted ? '' : `<div class="tt-layer l-far" style="--d:.56">${svg('', range(L, L.far[0], 'tt-far2') + `<ellipse cx="${sx - 300}" cy="${L.far[0][0] + 4}" rx="1500" ry="44" fill="url(#tt-mist)"/>` + range(L, L.far[1], 'tt-far') + `<ellipse cx="${sx - 500}" cy="${L.far[1][0] + 18}" rx="1800" ry="58" fill="url(#tt-mist)"/>`)}
   <div class="tt-mistband m1" style="${pos(L, L.x0 * .6, L.far[1][0] - 50, (L.x1 - L.x0) * .8, 120)}"></div></div>
  <div class="tt-layer l-mid" style="--d:.7">${svg('', midA.svg + treeLine(midA.pts, seeded(8), .38, 15, 4) + terraces(L.terrace[0], L.terrace[1]) + hamlet(L.village[0][0], L.village[0][1], 1, seeded(9)) + hamlet(L.village[1][0], L.village[1][1], .9, seeded(10)) + `<ellipse cx="${W * .45}" cy="${L.mid[0][0] + 22}" rx="1600" ry="40" fill="url(#tt-mist)" opacity=".85"/>` + midB.svg + treeLine(midB.pts, seeded(18), .3, 22, 6))}
   <div class="tt-mistband m2" style="${pos(L, L.x0 * .6, L.mid[1][0] - 46, (L.x1 - L.x0) * .8, 110)}"></div></div>
  <div class="tt-layer l-house" style="--d:.86">${svg('', backMeadow(L) + tree(L.back.x, L.back.y, L.back.h, L.back.w, 21) + bamboo(L.bamboo) + pathSVG(L, seeded(5), false) + cottage(Hs))}
   <div class="tt-smoke" style="${pos(L, chx - 70 * s, chy - 300 * s, 140 * s, 300 * s)}">${smoke}</div>
   <div class="tt-winglow" style="${pos(L, w1x - 80 * s, w1y - 70 * s, 160 * s, 140 * s)}"></div><div class="tt-winglow b" style="${pos(L, w2x - 80 * s, w2y - 70 * s, 160 * s, 140 * s)}"></div><div class="tt-winglow door" style="${pos(L, dx - 90 * s, dy - 80 * s, 180 * s, 170 * s)}"></div>
   <div class="tt-lantern-wrap" style="${pos(L, lx - 22 * s, ly, 44 * s, 88 * s)}"><div class="tt-lanternglow"></div>${lanternSVG}</div></div>`}
  <div class="tt-layer l-ground" style="--d:1">${painted ? (hasGarden ? svg('tt-live-garden',g.back+g.sway+g.fence) : '') : `${svg('', frontGround(L) + `<path class="tt-spill" d="M${R(dx - 40 * s)} ${R(doorY + 4)}L${R(dx + 44 * s)} ${R(doorY + 4)}L${R(dx + 150 * s)} ${R(doorY + 96 * s)}L${R(dx - 120 * s)} ${R(doorY + 96 * s)}Z" fill="url(#tt-spill)" filter="url(#tt-b8)"/>` + g.back)}
   ${svg('tt-garden', g.sway)}${svg('', g.fence + canopy(F))}
   ${tufts}`}
   ${hens}
   <div class="tt-actor" style="${pos(L, A.x - A.h / 2, A.y - A.h * .92, A.h, A.h)}">${umbrella}
    <span class="tt-actor-shadow"></span>
    <div class="tt-cast">${frames}</div>
    <div class="tt-actor-body">${frames}${eyes}<span class="tt-yawn">哈～</span></div>${basket}
   </div>
   <div class="tt-leaves">${leaves}</div>
   <div class="tt-flyzone" style="${pos(L, L.garden.x, L.garden.y - 200 * L.garden.s, 400 * L.garden.s, 180 * L.garden.s)}"><div class="tt-fly f1">${flySVG('#f0a33c', '#f6c75a')}</div><div class="tt-fly f2">${flySVG('#f6d0dc', '#e7a3bd')}</div></div>
   <div class="tt-fireflies">${flies}</div></div>
  <div class="tt-layer l-near" style="--d:1.2">${painted ? '' : svg('', near(L))}<div class="tt-motes">${motes}</div></div>
 </div>
 <div class="tt-overcast" aria-hidden="true"></div><div class="tt-fogwash" aria-hidden="true"></div>
 <div class="tt-rain" aria-hidden="true"><i></i><i></i></div><div class="tt-snow" aria-hidden="true"><i></i><i></i></div><div class="tt-flash" aria-hidden="true"></div>
 <div class="tt-rays" aria-hidden="true"></div>
 <div class="tt-grade" aria-hidden="true"></div>
 <div class="tt-grain" aria-hidden="true"></div>
 <div class="tt-bars" aria-hidden="true"><i></i><i></i></div>
 <div class="tt-ui">
  ${painted ? '<header class="tt-film-title"><h1>一起厨房</h1><p>和看山一起，做一桌好菜</p>'+ (compact ? '' : tourButton) +'</header>' : sign}
  <p class="tt-say" role="status" hidden></p>
  ${compact ? '' : community}
  <nav class="tt-menu" aria-label="开始">
   <button type="button" class="tt-btn is-main" data-tt="board" style="--i:0">${compact ? potIcon : ''}<span>${lead}</span>${compact ? arrowIcon : ''}</button>
   <div class="tt-btn tt-challenge-entry" style="--i:1">
    <button type="button" data-tt="diy">${compact ? flameIcon : ''}<span>看山挑战</span>${badge}</button>
    ${compact ? '' : friendButton}
   </div>
   ${compact && gardenButton ? gardenButton : tableButton}
   <div class="tt-links">${compact ? tourButton : ''}${demoButton}</div>
  </nav>
  <button type="button" class="tt-skip" data-tt="skip">点一下跳过</button>
  <button type="button" class="tt-kanshan-hit" data-tt="poke" aria-label="和看山打个招呼">${compact ? '<span class="tt-poke-label" aria-hidden="true">打个招呼</span>' : ''}</button>
  ${hasGarden ? `<div class="tt-garden-hit" aria-label="我的菜园"><button type="button" class="tt-garden-tag" data-gd="go">进菜园</button>${[...G.back.map((p,i)=>({p,x:5+i*17,y:12})),...G.front.map((p,i)=>({p,x:4+i*12.8,y:61}))].filter(({p})=>p.count>0).map(({p,x,y})=>`<button type="button" class="tt-crop-button" style="left:${x}%;top:${y}%" data-story="crop" data-value="${esc(p.id)}" title="${esc(p.name)} · ${p.count} 次" aria-label="${esc(p.name)}，查看做过的菜"></button>`).join('')}</div>` : ''}
  <div class="tt-corner">${compact ? '' : gardenButton}<button type="button" class="tt-chip" data-tt="sky" title="今日日期"><b>${today.getMonth()+1}月${today.getDate()}日</b><span class="tt-wx"></span></button>${compact ? phoneIndex : weatherSource + planDiary}</div>
 </div>
 <div class="tt-curtain" aria-hidden="true"></div>
</div>`;
}

// ---------- 胶片颗粒：现做一张小噪点图 ----------
let grainURL = '';
function grainTexture() {
  if (grainURL) return grainURL;
  try {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), d = x.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255 | 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); grainURL = `url(${c.toDataURL()})`;
  } catch { grainURL = 'none'; }
  return grainURL;
}

// ---------- 动 ----------
let stage = null, timers = [], onGo = null, onSettle = null, phase = 'off', walkTimer = 0, idleTimer = 0, sayTimer = 0, blinkTimer = 0, fullRun = true, opts = {}, mode = '', time = 'dawn';
const later = (ms, f) => { const t = setTimeout(f, ms); timers.push(t); return t; };
const modeNow = () => innerWidth / Math.max(1, innerHeight) < 1.2 ? 'tall' : 'wide';
function frame(name) { stage?.querySelectorAll('.tt-frame').forEach(i => i.classList.toggle('on', i.classList.contains('f-' + name))); if (stage) stage.dataset.pose = name; }
function walk(on) {
  clearInterval(walkTimer); stage.classList.toggle('is-walking', on);
  if (!on) return;
  const seq = ['side', 'step', 'pass', 'step']; let k = 0; frame(seq[0]);
  walkTimer = setInterval(() => { k = (k + 1) % seq.length; frame(seq[k]); }, 150);
}
// 看山站到起点：fromX 是“几个身位”，不给就放到画面左边外面
function offstage(fromX) {
  const a = stage.querySelector('.tt-actor'), r = a.getBoundingClientRect(), s = stage.getBoundingClientRect();
  const dx = fromX == null ? -(r.right - s.left) - r.width * .15 : fromX * r.width;
  a.style.transition = 'none'; a.style.transform = `translateX(${R(dx)}px)`;
}
function enter(ms) {
  const a = stage.querySelector('.tt-actor'); void a.offsetWidth;
  a.style.transition = `transform ${ms}ms cubic-bezier(.3,.05,.45,1)`; a.style.transform = 'none';
}
// 太阳在屏幕上的位置：光柱、暖光从这里发出来
function placeSun() {
  if (!stage) return;
  const L = LAYOUTS[mode], h = stage.clientHeight, w = h * L.W / L.H, left = (stage.clientWidth - w) / 2;
  stage.style.setProperty('--sun-sx', R(left + L.sun[0] / L.W * w) + 'px');
  stage.style.setProperty('--sun-sy', R(L.sun[1] / L.H * h) + 'px');
}
function placeHit() {
  const a = stage?.querySelector('.tt-actor-body'), hit = stage?.querySelector('.tt-kanshan-hit');
  if (!a || !hit) return;
  const actor = a.parentElement;
  actor.style.removeProperty('translate');
  const s = stage.getBoundingClientRect(), bodyRect = a.getBoundingClientRect();
  const basketRect = actor.querySelector('.tt-basket').getBoundingClientRect();
  const right = Math.max(bodyRect.right, basketRect.right);
  const bottom = Math.max(bodyRect.bottom, basketRect.bottom);
  let shift = 0;
  for (const el of stage.querySelectorAll('.tt-menu,.tt-demo-route')) {
    const box = el.getBoundingClientRect();
    if (bodyRect.left < box.right && right > box.left) shift = Math.max(shift, bottom + 16 - box.top);
  }
  if (shift > 0) actor.style.translate = '0 -' + Math.ceil(shift) + 'px';
  const r = a.getBoundingClientRect();
  Object.assign(hit.style, { left: R(r.left - s.left + r.width * .22) + 'px', top: R(r.top - s.top + r.height * .06) + 'px', width: R(r.width * .56) + 'px', height: R(r.height * .86) + 'px' });
  const say = stage.querySelector('.tt-say');
  say.dataset.cx = R(r.left - s.left + r.width * .5);
  say.style.bottom = Math.ceil(s.bottom - r.top + 5) + 'px';
  if (!say.hidden) placeSpeech(say);
  // 菜园热区：按世界坐标换到屏幕上
  const L = LAYOUTS[mode], gh = stage.querySelector('.tt-garden-hit'), h = stage.clientHeight, w = h * L.W / L.H, left = (stage.clientWidth - w) / 2, k = h / L.H, G0 = L.garden;
  if (gh) Object.assign(gh.style, { left: R(left + (G0.x - 20 * G0.s) * w / L.W) + 'px', top: R((G0.y - 150 * G0.s) * k) + 'px', width: R(420 * G0.s * w / L.W) + 'px', height: R(200 * G0.s * k) + 'px' });
}
// ---------- 天气和节气 ----------
const WX = { clear: 'clear', partly: 'partly', cloudy: 'cloudy', fog: 'fog', drizzle: 'rain', rain: 'rain', snow: 'snow', storm: 'storm' };
let weatherNow = null;
function applyWeather(w) {
  weatherNow = w || null;
  if (!stage) return;
  stage.dataset.weather = w ? WX[w.kind] || 'none' : 'none';
  const chip = stage.querySelector('.tt-wx');
  const locate = navigator.geolocation && window.KitchenSeasons?.canLocate?.();
  const place = w?.src === 'demo' ? '演示 · ' : w?.src === 'venue' ? (w.city ? '展场 ' + w.city : '展场') + ' · ' : w?.src === 'place' ? '我的位置 · ' : w?.src === 'ip' ? '附近 · ' : '';
  if (chip) chip.textContent = w ? place + w.label + (w.temp != null ? ' ' + w.temp + '°' : '') : (locate ? '用我的位置' : '');
  const sources = stage.querySelector('.tt-wx-source');
  if (sources) {
    sources.hidden = !w || w.src === 'demo';
    const links = sources.querySelector('div'); links.replaceChildren();
    if (!sources.hidden) {
      if (locate) {
        const choice = document.createElement('button'); choice.type = 'button';
        choice.dataset.tt = w.src === 'place' ? 'forget-place' : 'place';
        choice.textContent = w.src === 'place' ? '清除已选位置' : '用我的位置';
        links.append(choice);
      }
      for (const entry of ['https://www.qweather.com/', ...(w.attributions || [])]) {
        const a = document.createElement('a');
        try {
          const url = new URL(entry);
          if (url.protocol !== 'https:') throw Error();
          a.href = url.href; a.target = '_blank'; a.rel = 'noopener noreferrer';
          a.textContent = url.hostname === 'www.qweather.com' ? '和风天气' : '数据署名 · ' + url.hostname;
        } catch { a.textContent = entry; }
        links.append(a);
      }
    }
  }
}
function loadWeather() {
  const K = window.KitchenSeasons; if (!K) return;
  K.weather().then(w => { if (stage) applyWeather(w); }).catch(() => { });
}
async function skyTap(requestPlace = false) {
  const K = window.KitchenSeasons, T = K?.term?.(new Date()); if (!K) return;
  if ((requestPlace || !weatherNow) && navigator.geolocation && K.canLocate?.()) {
    const chip = stage.querySelector('.tt-wx'); if (chip) chip.textContent = '定位中…';
    try { applyWeather(await K.useMyPlace()); } catch (err) { if (!stage) return; applyWeather(weatherNow); stage.dataset.busy = '1'; say((err.message || '暂时取不到天气') + '。' + (T ? T.line : ''), 3600); return; }
  }
  if (!stage) return;
  stage.dataset.busy = '1'; frame('release');
  say([T?.line, K.weatherLine(weatherNow)].filter(Boolean).join(' '), 4200);
}
// 每天第一次来主页，看山先打个招呼：节气、天气
function greet() {
  const K = window.KitchenSeasons, J = window.KitchenJournal, k = 'together-kitchen.greet.v1', today = new Date().toDateString();
  let seen = ''; try { seen = localStorage.getItem(k) || ''; } catch { }
  if ((seen === today && !J?.demo) || reduced.matches || !K) return;
  try { localStorage.setItem(k, today); } catch { }
  later(1800, () => { if (phase !== 'title' || stage.dataset.busy) return; stage.dataset.busy = '1'; frame('release'); say(window.KitchenCommunity?.hotLine() || [K.term(new Date()).line, K.weatherLine(weatherNow)].filter(Boolean).slice(0, 2).join(' '), 5200); });
}
function settle(skipped) {
  // 动画的最后一帧 = 主页
  if (!stage) return;
  timers.forEach(clearTimeout); timers = []; walk(false);
  const a = stage.querySelector('.tt-actor'); a.style.transition = 'none'; a.style.transform = 'none';
  if (skipped) stage.classList.add('is-skipped');
  stage.classList.remove('is-intro', 'is-short');
  stage.classList.add('is-title', 'is-lit', 'is-panned', 'is-signed', 'is-menu', 'is-set', 'is-open');
  frame('front'); phase = 'title'; requestAnimationFrame(placeHit);
  try { localStorage.setItem(seenKey, '1'); } catch { }
  stage.querySelector('.tt-skip').hidden = true;
  stage.querySelector('.tt-menu').inert = false; stage.querySelector('.tt-corner').inert = false; stage.querySelector('.tt-kanshan-hit').tabIndex = 0;
  const active = document.activeElement;
  if (opts.focus !== false && (!active || active === document.body || stage.contains(active))) stage.querySelector('.tt-btn.is-main')?.focus({ preventScroll: true });
  idle(); blink(); window.KitchenCommunity?.fillTrend(stage.querySelector('.tt-community')); greet();
  onSettle?.();
}
// 主页上看山自己待着：呼吸、摊手、举手打招呼、比耶、低头看看篮子；夜里会打哈欠
function idleList() {
  const base = [['front', 3400], ['release', 1300], ['front', 2800], ['lift', 900], ['cheer', 1000], ['front', 3200], ['bend', 1400], ['front', 2600]];
  if (time === 'night') base.splice(5, 0, ['yawn', 1900], ['front', 2400]);
  return base;
}
function idle() {
  clearTimeout(idleTimer); let k = 0;
  const step = () => {
    if (phase !== 'title') return;
    if (stage.dataset.busy) { idleTimer = setTimeout(step, 1200); return; }
    const list = idleList(), [p, ms] = list[k++ % list.length];
    stage.classList.toggle('is-yawning', p === 'yawn'); frame(p === 'yawn' ? 'front' : p);
    idleTimer = setTimeout(step, reduced.matches ? 6000 : ms);
  };
  idleTimer = setTimeout(step, 2200);
}
// 眨眼：只在正面那一帧上眨，隔两三秒一次，偶尔连眨两下
function blink() {
  clearTimeout(blinkTimer);
  if (reduced.matches) return;
  const once = ms => { stage?.classList.add('is-blink'); setTimeout(() => stage?.classList.remove('is-blink'), ms); };
  const go = () => {
    if (phase !== 'title') return;
    if (stage.dataset.pose === 'front' && !stage.classList.contains('is-yawning')) { once(130); if (Math.random() < .25) setTimeout(() => once(110), 280); }
    blinkTimer = setTimeout(go, 2200 + Math.random() * 2600);
  };
  blinkTimer = setTimeout(go, 1600);
}
const LINES = () => {
  const h = new Date().getHours();
  const first = { dawn: '早呀！篮子里是刚摘的番茄。', day: h < 14 ? '午饭吃什么？我帮你配。' : '下午好，来做点什么吧。', dusk: '晚饭时间到！今天想吃什么？', night: '这么晚了，做点简单的？我陪你。' }[time];
  const K = window.KitchenSeasons, J = window.KitchenJournal;
  return [first, window.KitchenCommunity?.hotLine(), K?.term?.(new Date()).line, K?.weatherLine?.(weatherNow), J?.gardenLine?.(), '番茄、鸡蛋、青菜，今天的篮子很新鲜。', opts.draft ? `「${opts.draft}」还在案板上，接着做？` : '点「开始做饭」，我们一起上案板。', '想被我点单？去「看山挑战」。', time === 'night' ? '萤火虫出来了，菜园里好安静。' : '菜园里的番茄红了。', '我会跟着你，一步一步做。'];
};
let lineIdx = 0;
function placeSpeech(el) {
  // 看山站在屏幕边上时，气泡往里挪，尾巴仍指着看山
  const cx = Number(el.dataset.cx) || el.offsetLeft, w = el.offsetWidth, vw = stage.clientWidth, x = Math.max(w / 2 + 8, Math.min(cx, vw - w / 2 - 8));
  el.style.left = R(x) + 'px'; el.style.setProperty('--tail', R(Math.max(18, Math.min(w - 18, cx - x + w / 2))) + 'px');
}

function say(text, ms = 2800) {
  const el = stage.querySelector('.tt-say');
  window.KitchenSound?.voice?.('normal'); el.textContent = text; el.hidden = false;
  placeHit();
  el.classList.remove('is-in'); void el.offsetWidth; el.classList.add('is-in');
  clearTimeout(sayTimer); sayTimer = setTimeout(() => { el.hidden = true; delete stage.dataset.busy; frame('front'); }, ms);
}
function poke() {
  if (phase !== 'title') { skip(); return; }
  stage.dataset.busy = '1'; stage.classList.remove('is-yawning'); frame('cheer');
  const lines = LINES().filter(Boolean); say(lines[lineIdx++ % lines.length]);
}
function skip() { if (phase === 'intro' || phase === 'loading') settle(true); }
function run(short) {
  phase = 'intro'; fullRun = !short;
  stage.querySelector('.tt-menu').inert = true; stage.querySelector('.tt-corner').inert = true; stage.querySelector('.tt-kanshan-hit').tabIndex = -1;
  // 时间线（毫秒）。灶间淡出后看山走进院子，放下篮子，标题及菜单入场。
  const T = short ? { light: 30, pan: 0, enter: 60, walk: 900, bars: 0, sign: 200, menu: 1300, from: -1.1 }
    : { light: 45, pan: 380, enter: 1000, walk: 1750, bars: 2570, sign: 2780, menu: 3650, from: null };
  offstage(T.from); frame('side');
  requestAnimationFrame(() => {
    if (phase !== 'intro') return;
    later(T.light, () => stage.classList.add('is-lit'));
    later(T.pan, () => stage.classList.add('is-panned'));
    later(T.enter, () => { walk(true); enter(T.walk); });
    later(T.enter + T.walk, () => { walk(false); frame('turn'); });
    later(T.enter + T.walk + 180, () => frame('lower'));
    later(T.enter + T.walk + 560, () => { stage.classList.add('is-set'); frame('front'); });
    later(T.enter + T.walk + 820, () => frame('cheer'));
    later(T.bars, () => stage.classList.add('is-open'));
    later(T.sign, () => stage.classList.add('is-signed'));
    later(T.menu, () => stage.classList.add('is-menu'));
    later(Math.max(T.menu + 600, T.enter + T.walk + (short ? 1100 : 1500)), () => settle());
  });
}
let homeObserver;
function paint(cls, painted = true) {
  mode = modeNow();
  root.innerHTML = sceneHTML(opts, LAYOUTS[mode], mode, cls + (reduced.matches ? ' is-still' : ''), painted);
  stage = root.querySelector('.tt-stage');
  homeObserver = new ResizeObserver(() => { if (phase === 'title') placeHit(); });
  homeObserver.observe(stage);
  homeObserver.observe(stage.querySelector('.tt-menu'));
  const scenery = stage.querySelector('.tt-landscape');
  const current = stage;
  scenery?.addEventListener('error', () => {
    if (stage !== current || phase === 'off') return;
    stop(); paint('is-instant', false); settle(true);
  }, {once:true});
  stage.style.setProperty('--grain', grainTexture());
  placeSun(); applyWeather(weatherNow); loadWeather();
}
// o: { intro, full, draft, dishes, stars:{have,max}, time, focus, onGo(where), onSettle() }
function start(o = {}) {
  stop();
  opts = o; onGo = o.onGo || null; onSettle = o.onSettle || null; time = o.time || timeOfDay();
  let seen = false; try { seen = localStorage.getItem(seenKey) === '1'; } catch { }
  const intro = !reduced.matches && o.intro !== false, short = intro && seen && !o.full;
  paint(!intro ? 'is-instant' : short ? 'is-intro is-short is-panned is-open' : 'is-intro');
  phase = 'loading';
  const firstStage = stage;
  const imgs = [...stage.querySelectorAll('img')];
  return Promise.all(imgs.map(i => i.decode().catch(() => { }))).then(() => {
    if (phase !== 'loading' || stage !== firstStage) return;
    if (!intro) settle(); else run(short);
  });
}
function stop() { homeObserver?.disconnect(); timers.forEach(clearTimeout); timers = []; clearTimeout(idleTimer); clearInterval(walkTimer); clearTimeout(sayTimer); clearTimeout(blinkTimer); phase = 'off'; }
function go(where) { stop(); onGo?.(where); }
root.addEventListener('click', e => {
  if (e.target.closest('[data-kitchen-music],[data-kitchen-sound],.vol-menu')) return;
  const index = stage?.querySelector('.tt-home-index[open]');
  if (index && !index.contains(e.target)) index.open = false;
  const b = e.target.closest('[data-tt]');
  if (!b) { if (phase === 'intro') skip(); return; }
  const k = b.dataset.tt;
  if (k === 'skip') skip();
  else if (k === 'poke') poke();
  else if (k === 'sky' || k === 'place') { if (phase === 'title') skyTap(k === 'place'); }
  else if (k === 'forget-place') { window.KitchenSeasons?.forget(); applyWeather(null); loadWeather(); }
  else if (phase === 'title' && k === 'daily') { go('diy');window.KitchenDiy?.openHomeDaily(); }
  else if (phase === 'title') go(k);
  else skip();
});
root.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const index = stage?.querySelector('.tt-home-index[open]');
  if (!index) return;
  index.open = false;
  index.querySelector('summary').focus();
  e.stopPropagation();
});
function key(e) {
  if ((phase === 'intro' || phase === 'loading') && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) { e.preventDefault(); skip(); return true; }
  return false;
}
reduced.addEventListener?.('change', () => { stage?.classList.toggle('is-still', reduced.matches); if (phase === 'intro') settle(true); });
let resizeTimer = 0;
addEventListener('resize', () => {
  if (!stage || phase === 'off') return;
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (modeNow() !== mode || (stage.dataset.homeLayout === 'compact') !== phoneHome.matches) { stop(); paint('is-instant'); phase = 'intro'; settle(); return; }
    placeSun(); if (phase === 'title') placeHit();
  }, 120);
});
function refreshDaily() {
 if(phase==='off')return;
 const label=stage?.querySelector('[data-tt="daily"] span');
 if(label&&window.KitchenDiy){const text=window.KitchenDiy.friendLabel();label.textContent=text;label.parentNode.hidden=!text;}
}
window.KitchenTitle = { timeOfDay,modeNow,backdropFor,start, stop, skip, key, refreshDaily, _debug: () => ({ phase, fullRun, mode, time }) };
})();
