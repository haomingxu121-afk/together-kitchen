(()=>{
'use strict';
/**
 * 一起厨房 · 案板技法逻辑生成器
 *
 * planTechnique(ingredients, technique)
 *   ingredients: [{ name: '五花肉', grams?: 500, kind?: 'meat', cut?: '切片', tier?: 'long' }]
 *     · kind 可省略，按名称推断：meat / seafood / root / veg / mushroom / tofu / egg / aromatic
 *     · cut 为用户在备料卡里选的切法（可省略）；grams 缺省时按品类给默认量
 *   technique: 'braise' | 'stirfry' | 'soup' | 'steam' | 'cold'
 *
 * 返回：
 *   minutes    预计总时间（分钟，含 10 分钟备料）
 *   waterMl    建议加水量（毫升）；waterNote 补充说明
 *   cuts       每样食材的切配建议 [{ name, kind, grams, cut }]
 *   tiers      下锅顺序分组 [{ tier, label, items }]，按 long → mid → last
 *   steps      步骤 [{ at, tier?, text }]，at 为从开始算起的第几分钟
 *   hints      提示句（如红烧选了肉片）
 */

const TIERS = ['long', 'mid', 'last'];
const TIER_LABEL = { long: '先下', mid: '中途下', last: '最后下' };
const PREP = 10;

// 名称推断：顺序有讲究，「鸡蛋」要先命中 egg 而不是 meat
const KIND_ORDER = ['egg', 'tofu', 'aromatic', 'mushroom', 'seafood', 'root', 'meat'];
const KIND_WORDS = {
  egg: ['蛋'],
  tofu: ['豆腐', '腐竹', '豆皮', '千张'],
  aromatic: ['葱', '姜', '蒜', '辣椒', '花椒', '八角', '香叶', '桂皮'],
  mushroom: ['菇', '蘑', '木耳', '菌'],
  seafood: ['虾', '鱼', '蟹', '贝', '鱿', '蛤'],
  root: ['土豆', '萝卜', '藕', '山药', '芋', '南瓜', '玉米', '笋'],
  meat: ['肉', '排骨', '鸡', '鸭', '牛', '羊', '猪', '五花', '里脊', '腩', '蹄', '翅'],
};
const DEFAULT_GRAMS = { meat: 300, seafood: 250, root: 200, veg: 200, mushroom: 150, tofu: 200, egg: 100, aromatic: 15 };
const KIND_TIER = { meat: 'long', aromatic: 'long', root: 'mid', mushroom: 'mid', tofu: 'mid', egg: 'mid', seafood: 'last', veg: 'last' };

const CUTS = {
  braise:  { meat: '小块（约 3 厘米）', seafood: '大段，打花刀', root: '滚刀块', veg: '大段', mushroom: '对半切', tofu: '厚块', egg: '煮熟剥壳，划几刀', aromatic: '姜切片，葱打结' },
  stirfry: { meat: '薄片（约 2 毫米，逆纹）', seafood: '去壳去线或切片', root: '细丝或薄片', veg: '段', mushroom: '切片', tofu: '小方块', egg: '打散', aromatic: '切末' },
  soup:    { meat: '中块（约 4 厘米）', seafood: '整只或大段', root: '大块', veg: '段', mushroom: '切片', tofu: '方块', egg: '打散成蛋花', aromatic: '姜切片，葱切段' },
  steam:   { meat: '薄片或剁成肉蓉', seafood: '整只，背部打花刀', root: '厚片', veg: '段', mushroom: '手撕', tofu: '厚片', egg: '打散加温水', aromatic: '切丝铺面' },
  cold:    { meat: '煮熟放凉后切薄片', seafood: '焯熟去壳', root: '细丝', veg: '段', mushroom: '手撕', tofu: '小块', egg: '煮熟切瓣', aromatic: '切末' },
};

// 炖煮类：各 tier 在锅里需要的分钟数

const STEAM = { meat: 20, seafood: 10, root: 20, veg: 8, mushroom: 12, tofu: 10, egg: 12 };
const BLANCH = { meat: 25, seafood: 3, root: 3, veg: 1, mushroom: 2, tofu: 2, egg: 10 };

const inferKind = (name = '') => KIND_ORDER.find(k => KIND_WORDS[k].some(w => name.includes(w))) || 'veg';
const isSlice = s => /片|slice/i.test(s || '');
const names = list => list.map(i => i.name).join('、');
const ofKind = (list, ...kinds) => list.filter(i => kinds.includes(i.kind));

function planTechnique(ingredients = [], technique, options = {}) {
  if (!CUTS[technique]) throw new Error('未知技法：'+technique);
  const hints = [];
  const items = ingredients.filter(i=>i && i.name).map(raw=>{
    const kind = raw.kind || inferKind(raw.name);
    const grams = Number(raw.grams)>0 ? Number(raw.grams) : DEFAULT_GRAMS[kind];
    const wet = technique==='braise' || technique==='soup';
    const tomato = /番茄|西红柿/.test(raw.name);
    const cut = raw.cut || (wet && tomato ? '月牙瓣' : kind==='meat' && isSlice(raw.name) ? '薄片' : CUTS[technique][kind]);
    const thin = kind==='meat' && isSlice(cut);
    const quick = thin || /青菜|上海青|菠菜|虾仁|鸡胸/.test(raw.name);
    const defaults = [['牛',90],['羊',70],['排骨|五花|猪肉',60],['鸡腿',30],['胡萝卜|土豆',20],['萝卜',25]];
    const minutes = defaults.find(([word])=>new RegExp(word).test(raw.name))?.[1];
    const tier = quick?'last':raw.tier || (minutes?'long':tomato || /茄子|鱼|豆腐|菇/.test(raw.name)?'mid':KIND_TIER[kind]);
    const stewMinutes = quick?2:Number(raw.stewMinutes)||minutes||(tier==='mid'?12:tier==='last'?2:30);
    if(wet && thin) hints.push(raw.method==='poach'?'肉片已经排在关火前滑熟，久炖容易柴。':'肉会柴，改成最后滑熟，或者切小块。');
    if(technique==='stirfry' && kind==='meat' && tier==='long' && !thin) hints.push('这块肉炒不烂，换成炖烧，或者切成薄片。');
    if(technique==='braise' && tier==='last' && raw.method==='simmer' && !thin) hints.push(raw.leaf?'叶子会煮烂，关火前再放。':'这种食材容易煮老，关火前再放。');
    return {name:raw.name,kind,grams,cut,tier,stewMinutes};
  });
  const empty = { technique, minutes: 0, waterMl: 0, waterNote: '', cuts: [], tiers: [], steps: [], hints };
  if (!items.length) return empty;

  // 2. 按 tier 分组，固定 long → mid → last
  const tiers = TIERS
    .map(tier => ({ tier, items: items.filter(i => i.tier === tier) }))
    .filter(g => g.items.length);

  const totalGrams = items.reduce((s, i) => s + i.grams, 0);
  const plan = BUILDERS[technique](items, tiers, totalGrams, options);

  return {
    technique,
    minutes: plan.minutes,
    waterMl: plan.waterMl,
    waterNote: plan.waterNote || '',
    cuts: items.map(({ name, kind, grams, cut }) => ({ name, kind, grams, cut })),
    tiers: tiers.map(g => ({ tier: g.tier, label: TIER_LABEL[g.tier], items: g.items.map(i => i.name) })),
    steps: [{ at: 0, text: '按切配建议备好所有食材' }, ...plan.steps],
    hints,
  };
}

// ---------- 炖煮类（braise / soup）：步骤严格按 tier 排 ----------
function simmerPlan(tech, items, tiers, waterMl) {
  const simmer = Math.max(...items.map(i=>i.stewMinutes));
  const start = tech==='braise'?PREP:0;
  const steps = [{at:start,text:'加水 '+waterMl+' 毫升，烧开后转小火。'}];
  for(const stay of [...new Set(items.map(i=>i.stewMinutes))].sort((a,b)=>b-a)){
    const batch=items.filter(i=>i.stewMinutes===stay);
    steps.push({at:start+simmer-stay,tier:batch[0].tier,text:'还剩 '+stay+' 分钟时放入'+names(batch)+'。'});
  }
  steps.push({at:start+simmer,text:tech==='braise'?'收汁到约四成。':'检查熟度后盛汤。'});
  return {minutes:start+simmer,steps};
}

// ---------- 顺序执行类：按阶段累加时间 ----------
function runStages(stages, items) {
  let at = PREP;
  const steps = [];
  for (const s of stages) {
    const list = s.kinds ? ofKind(items, ...s.kinds) : items;
    if (s.kinds && !list.length) continue;
    steps.push({ at, text: s.text(list) });
    at += s.dur(list);
  }
  return { minutes: at, steps };
}

const BUILDERS = {
  braise(items, tiers, total) {
    const waterMl = Math.round(total * 1.5); // 加水量 = 食材总量 × 1.5
    return { waterMl, ...simmerPlan('braise', items, tiers, waterMl) };
  },

  soup(items, tiers, total, options) {
    const waterMl = 350 * (Number(options.people)>0 ? Number(options.people) : 1);
    return { waterMl, ...simmerPlan('soup', items, tiers, waterMl) };
  },

  stirfry(items) {
    const preCooked = ofKind(items, 'egg', 'meat', 'seafood');
    const plan = runStages([
      { kinds: ['egg'], dur: () => 2, text: l => `${names(l)}打散，热油炒至刚凝固盛出` },
      { kinds: ['meat', 'seafood'], dur: () => 3, text: l => `${names(l)}用少许生抽、淀粉抓匀，热锅温油滑炒至变色盛出` },
      { kinds: ['aromatic'], dur: () => 1, text: l => `锅留底油，下${names(l)}爆香` },
      { kinds: ['root'], dur: () => 4, text: l => `下${names(l)}大火翻炒` },
      { kinds: ['mushroom', 'tofu', 'veg'], dur: () => 3, text: l => `下${names(l)}大火快炒` },
      { dur: () => 2, text: () => `${preCooked.length ? `倒回${names(preCooked)}，` : ''}沿锅边淋调味汁，翻匀出锅` },
    ], items);
    return { waterMl: 0, waterNote: '快炒不加水，靠大火和调味汁出味', ...plan };
  },

  steam(items) {
    const main = items.filter(i => i.kind !== 'aromatic');
    const aroma = ofKind(items, 'aromatic');
    const longest = Math.max(0, ...main.map(i => STEAM[i.kind]));
    const steps = [{ at: PREP, text: `${names(main) || '食材'}码盘${aroma.length ? `，${names(aroma)}铺面` : ''}` }];
    const start = PREP + 3; // 等水开
    // 蒸得久的先放，短的后放，同时出锅
    [...new Set(main.map(i => STEAM[i.kind]))].sort((a, b) => b - a).forEach((d, idx) => {
      const list = main.filter(i => STEAM[i.kind] === d);
      steps.push({
        at: start + longest - d,
        text: idx === 0 ? `水开后上锅，${names(list)}大火蒸 ${d} 分钟` : `放入${names(list)}，再蒸 ${d} 分钟`,
      });
    });
    steps.push({ at: start + longest, text: '出锅淋热油和豉油' });
    return { waterMl: 800, waterNote: '蒸锅底水，不入菜；中途别揭盖', minutes: start + longest + 2, steps };
  },

  cold(items) {
    const main = items.filter(i => i.kind !== 'aromatic');
    const aroma = ofKind(items, 'aromatic');
    // 同一锅水先焯清淡、时间短的，最后煮肉
    const groups = [...new Set(main.map(i => BLANCH[i.kind]))].sort((a, b) => a - b);
    const plan = runStages([
      ...groups.map(d => ({
        dur: () => d,
        text: () => {
          const list = main.filter(i => BLANCH[i.kind] === d);
          return d >= 10 ? `冷水下${names(list)}煮约 ${d} 分钟至熟透，捞出放凉` : `沸水下${names(list)}焯 ${d} 分钟，捞出过凉水`;
        },
      })),
      { dur: () => 3, text: () => `${aroma.length ? `${names(aroma)}切末，` : ''}与生抽、醋、香油调成料汁` },
      { dur: () => 3, text: () => '沥干水分，按切配改刀后淋料汁拌匀' },
    ], items);
    return { waterMl: 0, waterNote: '焯水另备一锅沸水，菜里不加水', ...plan };
  },
};


window.TechniquePlanner=Object.freeze({planTechnique});
})();
