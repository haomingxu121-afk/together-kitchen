// 今晚这桌的总结：什么时候开火（倒推开饭时间）、荤素和咸淡搭得怎样、还缺什么、给谁要注意什么。
(() => {
'use strict';
const KD = window.KitchenDesign, KV = window.KitchenVessel;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function kindOf(dish) {
 const v = KV.vesselOf(dish);
 if (v === 'dessert') return 'dessert';
 if (v === 'pot') return (dish.demoSimmer||window.KitchenStew?.(dish)||dish.items.some(i=>['brisket','ribs'].includes(i.id)&&i.method==='simmer'))?'slow':'soup';
 if (v === 'cup') return 'drink';
 const ms = dish.items.map(i => i.method);
 if(ms.includes('whitecut')&&ms.every(m=>['whitecut','cold','blanch'].includes(m)))return 'poached';
 if (ms.every(m => ['cold', 'blanch'].includes(m)) || dish.sauce && ms.every(m => ['cold', 'blanch', 'steam'].includes(m))) return 'cold';
 if (ms.some(m => ['simmer', 'roast'].includes(m))) return 'slow';
 if (ms.some(m => m === 'steam')) return 'steam';
 return 'wok';
}
// 每道菜什么时候开始：长的先开，炒菜和凉拌、现打的饮品留到最后。
function schedule(table) {
 const rows = table.dishes.map((d, i) => {
  const plan = KD.makePlan(d, table.people), kind = kindOf(d), min = Math.max(5, plan.minutes || KV.estimate(d) || 10);
  const unconfirmed=!!(plan.origin&&!plan.minutes);
  const lead = unconfirmed?plan.origin.timedMinutes:kind === 'drink' ? (plan.hot ? min + 2 : 5) : kind === 'cold' ? Math.max(min, 10) : kind === 'wok' ? min + 2 : min + 5;
  const note = {poached:'微沸浸熟，稍晾后用干净的刀分切摆盘',dessert:['pudding','basque'].includes(d.sweet?.base)?'预热烤箱，烘烤后放凉，再冷藏定型':d.bake||d.sweet&&!window.KitchenSweetRecipes?.bases?.[d.sweet.base]?.fridge?'预热烤箱，按配方烘烤，再出炉放凉':'提前冷藏定型，临上桌再装饰',soup:'先煮汤底，再下易熟的食材，煮熟即可出锅', slow: '炖煮期间不用一直守着', steam: '上锅后可以去切别的菜', wok: '要守在锅边，最后再炒，出锅就上桌', cold: '先切好放冰箱，临吃再拌', drink: plan.hot ? '加热程序走完正好开饭' : '现打现喝，最后再打'}[kind];
  return {i,name:plan.name,kind,lead,min,unconfirmed,note:unconfirmed?'原文部分步骤没有标时，完整用时请核对原文。':note};
 });
 return rows.sort((a, b) => b.lead - a.lead);
}
function balance(table, getTaste) {
 // 按“道”数：一道菜里有肉就算一道荤菜，有菜就算一道素菜（荤素搭配的菜两边都算）。
 const cats = {meat: 0, veg: 0, protein: 0};
 for (const d of table.dishes) {
  const cs = new Set(d.items.map(it => KD.ingredients[it.id]?.category));
  if (cs.has('meat')) cats.meat++; else if (cs.has('protein')) cats.protein++; else if (cs.has('vegetable')) cats.veg++;
 }
 const kinds = table.dishes.map(kindOf), strong = table.dishes.filter(d => getTaste(d).level === 'strong').length;
 const hasSoup = table.dishes.some(d=>KV.vesselOf(d)==='pot'), hasDrink = kinds.includes('drink');
 const vegDishes = table.dishes.filter(d => d.items.some(i => KD.ingredients[i.id].category === 'vegetable')).length;
 const missing = [];
 if (!vegDishes) missing.push('还没有一道蔬菜，可以加个白灼青菜');
 if (!cats.meat && !cats.protein) missing.push('没有肉、蛋或豆腐，吃完可能不太顶饱');
 if (strong >= 2 && strong === table.dishes.length) missing.push('每道都是重口，配一道清淡的会更舒服');
 if (table.dishes.length >= 2 && !hasSoup && !hasDrink) missing.push('没有汤水，可以切到“一锅汤”做个快手汤');
 if (kinds.filter(k => k === 'wok').length >= 3) missing.push('有三道以上要现炒，一个灶会手忙脚乱，可以把一道改成蒸或凉拌');
 return {cats, kinds, strong, hasSoup, hasDrink, missing};
}
function verdicts(table, b) {
 const n = table.dishes.length, out = [];
 const shape = [b.cats.meat ? '有荤' : '', b.cats.veg ? '有素' : '', b.hasSoup ? '有汤' : '', b.hasDrink ? '有喝的' : ''].filter(Boolean).join('、');
 const kindName = {poached:'白切菜',dessert:'甜品', soup:'汤', slow:'炖菜', steam:'蒸菜', wok:'炒菜', cold:'凉菜', drink:'饮品'};
 if (n === 1) out.push('先有一道' + kindName[b.kinds[0]] + '打底。');
 else if (!b.missing.length) out.push(shape + (b.strong && b.strong < n ? '，有重有轻，这桌挺像样。' : '，这桌挺像样。'));
 else out.push(shape ? shape + '，再补一样就更完整了。' : '先把第一道做好，再慢慢添。');
 if (b.strong) out.push(b.strong + ' 道重口配 ' + (n - b.strong) + ' 道清淡的，' + (n - b.strong ? '吃起来有张有弛。' : '记得多备点米饭和水。'));
 else{const hot=table.dishes.filter(d=>d.flavor==='spicy'||d.sauce?.spoons?.chili||d.sauce?.spoons?.chilioil||d.sauce?.spoons?.shiitakeSauce||d.seasonings?.香菇酱>0||KD.boardFlavorings(d).some(m=>m.ingredients.some(r=>['chili','chilioil','chilipowder','shiitakeSauce'].includes(r.id)))).length;out.push(hot?'有 '+hot+' 道带辣，其余偏清淡，整桌不会太刺激。':'整桌偏清淡，适合想吃得舒服一点的晚上。')}
 out.push('按下面的顺序准备，让各道菜尽量一起上桌。');
 if (table.dishes.some(d => d.forWhom?.length)) out.push('这桌照顾到了' + [...new Set(table.dishes.flatMap(d => (d.forWhom || []).map(p => p.name)))].join('、') + '的口味。');
 return out;
}
function render(table, {getTaste, line = 0, recommendation, groceryCount = 0, served = false} = {}) {
 if (!table?.dishes?.length) return '';
 const b = balance(table, getTaste), rows = schedule(table), lines = verdicts(table, b).filter(line=>!served||!line.includes('按下面的顺序')), say = lines[line % lines.length];
 if(served)b.missing=recommendation?[recommendation]:[];
 const total = rows[0]?.lead || 0;
 const uncertain=rows.filter(r=>r.unconfirmed),known=Math.max(0,...uncertain.map(r=>r.lead));
 const totalText=uncertain.length?(known?'原文已标 '+known+' 分钟，整桌用时待核对':'整桌用时待核对'):'约 '+total+' 分钟';
 const diners = [...new Set(table.dishes.flatMap(d => (d.forWhom || []).map(p => p.name)))];
 const conflicts = table.dishes.flatMap(d => window.KitchenDiners.conflicts(d).map(c => KD.makePlan(d, table.people).name + '：' + window.KitchenDiners.conflictText(c)));
 const icon = {poached:'浸',dessert:'甜',soup: '煮', slow: '炖', steam: '蒸', wok: '炒', cold: '拌', drink: '杯'};
 return '<section class="table-summary-card" aria-labelledby="sum-title"><header><span class="sum-face"><img src="assets/chef-face.webp" alt=""></span><div><h2 id="sum-title">看山的今晚总结</h2><p class="sum-say">' + esc(say) + '</p></div>' +
  (lines.length > 1 ? '<button type="button" class="text-btn" data-do="summaryNext">换一句</button>' : '') + '</header>' +
  '<dl class="sum-stats"><div><dt>菜</dt><dd>' + table.dishes.length + ' 道</dd></div><div><dt>备餐时间</dt><dd>' + esc(totalText) + '</dd></div><div><dt>要买</dt><dd>' + groceryCount + ' 样</dd></div><div><dt>荤 · 素 · 蛋豆（道）</dt><dd>' + b.cats.meat + ' · ' + b.cats.veg + ' · ' + b.cats.protein + '</dd></div>' + (diners.length ? '<div><dt>给谁吃</dt><dd>' + esc(diners.join('、')) + '</dd></div>' : '') + '</dl>' +
  (served?'':'<h3>什么时候开始准备</h3><ol class="sum-timeline">' + rows.map(r => '<li><span class="sum-when">' + (r.unconfirmed?(r.lead?'已标 '+r.lead+' 分钟':'用时待核对'):'开饭前 '+r.lead+' 分钟') + '</span><span class="sum-kind k-' + r.kind + '">' + icon[r.kind] + '</span><div><b>' + esc(r.name) + '</b><small>' + esc(r.note) + '</small></div>' + '<button type="button" class="text-btn" data-do="cookDish" data-val="' + r.i + '">下厨</button></li>').join('') + '<li class="sum-end"><span class="sum-when">开饭</span><span class="sum-kind k-done">✓</span><div><b>上桌</b></div></li></ol>') +
  (b.missing.length ? '<h3>还可以补一补</h3><ul class="sum-missing">' + b.missing.map(m => '<li>' + esc(m) + '</li>').join('') + '</ul>' : '') +
  (conflicts.length ? '<h3>忌口提醒</h3><ul class="sum-missing is-warn">' + conflicts.map(m => '<li>' + esc(m) + '</li>').join('') + '</ul>' : '') +
  '</section>';
}
window.KitchenTableSummary = {render, schedule, balance};
})();
