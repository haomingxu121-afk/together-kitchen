// 知乎链接导入：尝试读取原文、核对食材，保留可核对的做法和出处，确认后放进备菜台。
// 服务未配置时支持粘贴菜名与编号步骤。
// 2. 一键分享到知乎：把今天这桌（或日记里的一页）写成一张“如何评价……”的问答卡，看山以答主的口气答：“谢邀，人在厨房”。
//    手机上直接调出系统分享，选知乎；电脑上一键复制回答、保存图片、打开知乎去发。知乎没有开放带内容的发布链接，所以是“复制 + 打开”。
(() => {
'use strict';
const KD = window.KitchenDesign, KV = window.KitchenVessel;
const ingredients = KD.ingredients;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nm = id => ingredients[id]?.name || id;

// ---------- 链接 → 一道菜 ----------
const ALIAS = { tomato: ['西红柿', '番茄'], potato: ['马铃薯', '洋芋', '土豆'], egg: ['鸡蛋', '蛋'], bokchoy: ['上海青', '小油菜', '青菜'], napa: ['大白菜', '白菜'], cabbage: ['包菜', '卷心菜', '圆白菜', '手撕包菜'],
  beef: ['牛腱子肉','牛腱','牛腩','牛肉','肥牛'], belly: ['五花肉', '红烧肉', '五花'], ribs: ['排骨'], lambribs: ['羊排'], lamb: ['羊肉'], wings: ['鸡翅'], chicken: ['鸡腿','鸡胸', '鸡肉', '鸡丁', '鸡'], duck: ['鸭'],
  seabass: ['鲈鱼'], salmon: ['三文鱼'], shrimp: ['虾仁'], prawn: ['大虾', '鲜虾', '白灼虾'], tofu: ['豆腐'], eggplant: ['茄子'], pepper: ['青椒', '尖椒', '线椒', '杭椒', '螺丝椒'], cucumber: ['黄瓜'], broccoli: ['西兰花', '花椰菜'],
  carrot: ['胡萝卜'], pumpkin: ['南瓜'], lotus: ['莲藕', '藕'], onion: ['洋葱'], shiitake: ['香菇'], enoki: ['金针菇'], oyster: ['杏鲍菇'], spinach: ['菠菜'], lettuce: ['生菜'], zucchini: ['西葫芦'], beans: ['豆角', '四季豆', '芸豆'], pork: ['猪肉', '肉丝', '肉片', '肉末', '肉沫', '肉馅', '猪肉末'] };
// v31：对照表用。原文提到、但算作调味的东西；厨房里没有、只能略过的常见食材。
const SEASON = ['孜然粒', '孜然', '辣椒粉', '蒜末', '蒜瓣', '大蒜', '蒜', '姜丝', '姜片', '姜末', '生姜', '姜', '小葱', '葱花', '大葱', '葱', '小米辣', '干辣椒', '花椒', '八角', '香菜', '生抽', '老抽', '蚝油', '豆瓣酱', '料酒', '白糖', '冰糖', '香油', '芝麻油', '醋', '盐', '淀粉', '鸡精', '十三香'];
const MISSING = ['木耳', '粉丝', '腊肉', '香肠', '豆芽', '韭菜', '芹菜', '山药', '冬瓜', '丝瓜', '苦瓜', '年糕', '面条', '米饭', '玉米', '秋葵', '蒜苔', '蒜薹', '荷兰豆', '鱿鱼', '花甲', '鸡胗', '腐竹', '豆干', '火腿'];
// 常见菜名直接对应（菜名里不带食材名的那些）
const DISHES = { 地三鲜: ['eggplant', 'potato', 'pepper'], 鱼香茄子: ['eggplant', 'pork'], 麻婆豆腐: ['tofu', 'pork'], 宫保鸡丁: ['chicken'], 可乐鸡翅: ['wings'], 回锅肉: ['belly', 'pepper'], 罗宋汤: ['tomato', 'brisket', 'potato', 'carrot'] };
// 已收录链接标题；只用于无法取到原文时的案板识别。
const knownTitles={'/p/2060773607542887717':'土豆炖牛腩，家常硬菜，汤汁醇厚'};
const SOUP_NOISE = /汤汁|汤底|汤水|浓汤汁|原汤|高汤|拌饭/g, DRINK = /饮品|果汁|蔬菜汁|豆浆|奶昔|米糊|破壁机/;
const METHODS = [['清蒸', '蒸'], ['蒸', '蒸'], ['红烧', '烧'], ['焖', '焖'], ['炖', '炖'], ['凉拌', '拌'], ['拍', '拌'], ['白灼', '灼'], ['焯', '焯'], ['爆炒', '炒'], ['清炒', '炒'], ['炒', '炒'], ['煎', '煎'], ['烤', '烤'], ['炸', '炸'], ['煮', '煮']];
function sourceURL(value) {
  try {
    const u=new URL(value);
    if (!['https:','http:'].includes(u.protocol)||!/(^|\.)zhihu\.com$/i.test(u.hostname)||u.username||u.password||u.port) return '';
    u.protocol='https:';return u.href;
  } catch {return '';}
}
function matchesSource(input,result) {
  if(!sourceURL(input)||!sourceURL(result))return false;
  const a=new URL(input), b=new URL(result);
  const identity=p=>p.match(/\/(?:answer|ans)\/(\d+)(?:\/|$)/)?.[1];
  const article=p=>p.match(/\/(?:p|art)\/(\d+)(?:\/|$)/)?.[1];
  if(identity(a.pathname))return identity(a.pathname)===identity(b.pathname);
  if(article(a.pathname))return article(a.pathname)===article(b.pathname);
  const question=a.pathname.match(/^\/question\/(\d+)\/?$/);
  if(question){
    const q=b.pathname.match(/^\/question\/(\d+)(?:\/|$)/);
    return q?q[1]===question[1]:!!identity(b.pathname);
  }
  return a.hostname===b.hostname&&a.pathname===b.pathname;
}
function clipboardInput(data) {
  if (!data) return '';
  const plain=data.getData('text/plain') || data.getData('text');
  const html=data.getData('text/html');
  if (!html) return plain;
  const origin=window.KitchenOrigin;
  const fromPlain=origin.shareText(plain);
  if (fromPlain.url && fromPlain.body) return plain;
  const visible=origin.sourceLayout(html);
  const fromHtml=origin.shareText(visible);
  if (fromPlain.url && !fromPlain.body && !/(?:食材|做法|[。！？])/.test(fromHtml.body)) return plain;
  const link=fromPlain.url || fromHtml.url;
  const text=plain.trim()&&!fromPlain.url ? plain : visible;
  return link&&!origin.shareText(text).url ? text+'\n'+link : text;
}
function parse(text) {
  const shared=window.KitchenOrigin.shareText(text),body=shared.body,url=shared.url;
  let title=shared.title||body.split(/\n|(?:^|\s)1\s*[、.．]/)[0].replace(/[【】「」\[\]]/g,' ').replace(/[-—|｜]\s*知乎.*$/,'')
    .replace(/[-—]\s*[^-—\s]{1,20}的回答/g,'').replace(/发布于.*$/,'').trim();
  let sourceTitle=shared.title;
  if(!title&&url){
    const path=new URL(url).pathname;
    const hit=Object.values(KD.sourceMap||{}).find(s=>[s.url,s.readUrl].some(v=>sourceURL(v)&&new URL(v).pathname===path));
    sourceTitle=title=hit?.title||knownTitles[path]||'';
  }
  return {url,title:title.slice(0,100),sourceTitle,author:shared.author,body};
}
function vesselFor(name,words,kind,drink) {
  if(drink)return 'cup';
  if(['炖菜','烧菜','汤'].includes(kind)||/汤|羹|煲|炖|红烧牛腩|焖牛腩/.test(name.replace(SOUP_NOISE,'')))return 'pot';
  return /炖锅|砂锅里.{0,8}(?:炖|焖)|小火炖/.test(words)?'pot':'plate';
}
function dishName(title, ids, vessel, excerpt = '') {
  for (const n of Object.keys(DISHES)) if (title.includes(n)) return n;
  for (const src of [title, excerpt]) {
    const m = String(src || '').match(/([\u4e00-\u9fa5]{2,10})的(?:家常)?做法/);
    if (!m) continue;
    const t = m[1].replace(/^.*(这个|那个|一个|一道|一份|一款|分享|教你|个)/, '');
    if (t.length >= 2 && t.length <= 8 && ids.some(id => ALIAS[id]?.some(a => t.includes(a)) || t.includes(nm(id)))) return t;
  }
  const t = title.replace(/^(请问|求问)?(如何|怎样|怎么|在家)(才能)?(做|煮|炖|炒|烧)?(出|好)?(一道|一盘|一锅|好吃的|地道的|正宗的|家常的)*/, '').replace(/(怎么|如何|怎样).*$/, '').replace(/(的(家常)?做法|做法|教程|攻略|食谱|菜谱).*$/, '')
    .replace(/[？?!！。，,].*$/, '').replace(/^(的|一道|一盘)/, '').trim();
  if (t.length >= 2 && t.length <= 10 && ids.some(id => ALIAS[id]?.some(a => t.includes(a)) || t.includes(nm(id)))) return t;
  const n = ids.map(nm).join('');
  return vessel === 'pot' && /汤|羹/.test(title.replace(SOUP_NOISE,'')) ? n+'汤' : vessel === 'cup' ? n+'饮' : n;
}
// 服务端大模型给出的结果：只认目录里存在的食材、切法和做法
function describeItem(item) {
  const g=ingredients[item.id];
  return [item.part||g.name,g.cuts.find(c=>c.id===item.cut)?.name,g.methods.find(m=>m.id===item.method)?.name].filter(Boolean).join(' · ');
}
function importMushroomSauce(dish,words,mapping){
  const request=window.KitchenSauce?.mushroomSauceRequest(words);
  if(!request?.grams||!['plate','pot'].includes(KV.vesselOf(dish)))return;
  dish.seasonings={...dish.seasonings,香菇酱:request.grams};
  const basis=request.measured?'片段写了 '+request.grams+' 克，请按原文人数核对':'原文用量未换算，厨房先配 '+request.grams+' 克';
  mapping.push({said:'香菇酱',kind:'season',to:'已加入调味。'+basis+'，可在案板调整'});
}
function fromModel(data,requested) {
  const src=data?.source||{},url=sourceURL(src.url);
  if(!url||!matchesSource(requested,url)||!String(src.excerpt||'').trim())return null;
  if(data.mode==='extract'||window.KitchenTechnique.detect(String(src.title||''),String(src.excerpt))){
    const result=recognize(url,String(src.title||''),String(src.excerpt),'excerpt');
    if(!result.ok)return null;
    if(result.origin)result.origin.author=String(src.author||'').slice(0,40);
    return {...result,author:String(src.author||'').slice(0,48)};
  }
  const name=String(data.name||'').trim().slice(0,24),items=[];
  const vessel=vesselFor(name,String(src.excerpt),data.origin?.kind,DRINK.test(name));
  for(const it of Array.isArray(data.items)?data.items:[]) {
    const g=Object.hasOwn(ingredients,it?.id)?ingredients[it.id]:null;
    if(!g||g.category==='dessert'&&!(vessel==='cup'&&KV.cupFoods[it.id]?.fruit)||items.some(i=>i.id===it.id))continue;
    if(!g.cuts.some(c=>c.id===it.cut)||!g.methods.some(m=>m.id===it.method))continue;
    items.push({id:it.id,cut:it.cut,method:it.method,prep:'none'});if(items.length>=4)break;
  }
  if(!items.length)return null;
  const dish={...KD.createDish(),items,name:name||items.map(i=>nm(i.id)).join(''),vessel};
  if(vessel!=='plate')KV.normalize(dish);
  const ids=dish.items.map(i=>i.id),mapping=[];
  for(const row of Array.isArray(data.mapping)?data.mapping.slice(0,24):[]) {
    const said=String(row?.said||'').slice(0,32);if(!said)continue;
    const item=dish.items.find(i=>i.id===row.to);
    const kind=item?'ok':row.kind==='season'?'season':'skip';
    mapping.push({said,kind,to:item?describeItem(item):String(row.note||(kind==='season'?'列入调味':'本次未加入')).slice(0,80)});
  }
  if(!mapping.length)dish.items.forEach(i=>mapping.push({said:nm(i.id),kind:'ok',to:describeItem(i)}));
  const origin=window.KitchenOrigin?.clean({...data.origin,ids,author:src.author});
  importMushroomSauce(dish,[name,...mapping.filter(r=>r.kind==='season').map(r=>r.said),...(origin?.steps||[]).map(s=>s.text)].join('。'),mapping);
  applyOrigin(dish,mapping,origin);
  return {ok:true,url,title:String(src.title||name).slice(0,100),author:String(src.author||'').slice(0,48),name:dish.name,dish,ids,vessel,mapping,origin};
}
function fromText(text) {
  return pastedDish(parse(text));
}
function pastedDish({url,title,body,author}) {
  const rec=recognize(url,title,body,'pasted');
  if(author&&rec.ok){rec.author=author;if(rec.origin)rec.origin.author=author;}
  return rec;
}
// v31：原文口味归到厨房里最接近的一种；对照表里加两行，说清做法怎么处理
const ENGINE_FLAVOR = {红烧:'braise',酱香:'soy',香辣:'spicy',酸辣:'spicy',蒜香:'garlic'};
const FLAVOR_WORD = {braise:'红烧',soy:'酱香',spicy:'香辣',garlic:'蒜香'};
function applyOrigin(dish, mapping, origin) {
  if (!origin && KV.vesselOf(dish) === 'pot' && !dish.flavor && /烧|焖|炖|卤/.test(dish.name || '') && !/[汤羹]/.test((dish.name || '').replace(/汤汁/g, '')) && dish.items.some(i => ['brisket','belly','ribs','lambribs','duck','wings'].includes(i.id))) {
    dish.flavor = 'braise';
    mapping.push({ said: '做法', to: '原文步骤没读到。炖肉类家常菜先按「红烧」排（炒糖色、上色、小火炖），菜谱里会标明；读到原文后以原文为准', kind: 'season' }); return;
  }
  if (!origin) { mapping.push({ said: '做法', to: '原文里没读到成形的步骤，先按厨房模板排，菜谱里会标明', kind: 'season' }); return; }
  const f = ENGINE_FLAVOR[origin.flavor];
  if (f) dish.flavor = f === 'braise' && KV.vesselOf(dish) !== 'pot' ? 'soy' : f;
  if (origin.techniques.length) mapping.push({ said: origin.techniques.map(t => t.name).join('、'), to: origin.flavor ? '原文是' + origin.flavor + (f && dish.flavor!=='braise' && FLAVOR_WORD[dish.flavor]!==origin.flavor ? '，厨房按' + FLAVOR_WORD[dish.flavor] + '近似' : '') : '照原文', kind: 'season' });
  mapping.push({ said: '做法 ' + origin.steps.length + ' 步', to: '照原文' + (origin.partial ? '，其余步骤需到原文核对' : ''), kind: 'ok' });
}
function originPreview(rec) {
  const o = rec?.ok && rec.origin;
  if (!o) return '';
  const cov=window.KitchenOrigin.coverage(o,o.path==='pasted'?'pasted':'excerpt');
  const scope=(o.path==='pasted'?'本次粘贴片段':'知乎接口摘要')+(cov.numbered?' · 已读编号 '+cov.seen.join('、'):' · 已定位 '+cov.count+' 段原句')+'。完整步骤请到原文核对。';
  return '<p class="zh-hint">'+esc(scope)+'</p><details class="zh-origin" open><summary>'+(o.path==='pasted'?'粘贴片段':'知乎原文')+'做法 · ' + o.steps.length + ' 步' + (o.partial ? '（后面没读完）' : '') + '</summary><ol>' +
    o.steps.map(s => '<li' + (o.numbered ? ' value="' + s.n + '"' : '') + '>' + (/^第 \d+ 步$/.test(s.title) ? '' : '<b>' + esc(s.title) + '</b> ') + esc(s.text) + '</li>').join('') + '</ol></details>';
}
function recognize(url,title,excerpt,path='excerpt',allowUntitledSteps=false,truncated=false) {
  const words=title+'。'+(excerpt||'');
  if (!url && path!=='kitchen') return { ok: false, why: '这不是知乎的链接。在知乎点“复制链接”再粘贴过来。' };
  if (!title && !excerpt) return { ok: false, url, why: '只有链接、没有标题，看山认不出是哪道菜。在知乎点“复制链接”时会连标题一起复制，或者在链接后面写上菜名。' };
  const drink = DRINK.test(words) || /鲜榨|冰沙|打汁/.test(words) ||
    Object.values(KV.cupFoods).some(f=>f.fruit && words.includes(f.short+'汁'));
  const aliases = {...ALIAS};
  if (/(?:食材[：:]|主料[：:]|用料[：:]|[、，,])\s*瘦肉(?=[、，,\n\d]|切)/.test(words)){
    aliases.pork=['瘦肉',...aliases.pork];
  }
  if (drink) for (const [id,f] of Object.entries(KV.cupFoods)) {
    if (f.fruit) aliases[id]=[f.short,...(id==='orange'?['甜橙','鲜橙']:id==='kiwi'?['奇异果']:[])];
  }
  const found = [], hits = [];
  for (const [n, ids] of Object.entries(DISHES)) if (words.includes(n)) { found.push(...ids); ids.forEach(id => hits.push([n, id])); }
  // 先找长的别名，免得“鸡蛋”被拆成“鸡”和“蛋”
  let rest=words.replace(/鸡精|鸡汤块|鸡粉|蚝油|豆瓣酱|香菇酱/g, '　');
  for (const [id, al] of Object.entries(aliases).flatMap(([id, list]) => list.map(a => [id, a])).sort((a, b) => b[1].length - a[1].length)) {
    if (!ingredients[id] || !rest.includes(al)) continue;
    if (!found.includes(id)) found.push(id);
    if (!hits.some(h => h[0] === al)) hits.push([al, id]);
    rest = rest.split(al).join('　');
  }
  const ids = found.filter(id => ingredients[id] && (ingredients[id].category !== 'dessert' || drink && KV.cupFoods[id]?.fruit)).slice(0, 4);
  if (!ids.length) return { ok: false, url, title, why: '「' + title.slice(0, 24) + '」里没认出案板上有的食材。可以在链接后面补一句菜名，比如“番茄炒蛋”。' };
  let vessel=vesselFor(title,words,'',drink);
  if (vessel === 'cup' && !ids.every(id => KV.cupFoods[id])) vessel = 'plate';
  const methodWords=words.replace(/炒(?:出)?糖色|上糖色|糖色/g,' ');
  const mk = METHODS.find(([k]) => methodWords.includes(k));
  const named=vessel==='plate' && words.includes('地三鲜') && ids.length===3 && ids.every(id=>DISHES.地三鲜.includes(id))
    ? window.DishNotebook?.recipe('three-treasures') : null;
  const items = ids.map(id => {
    const base=named?.items.find(([food])=>food===id);
    const g=ingredients[id],names=aliases[id]||[g.name];
    const parts=methodWords.split(/[。；，、！？\n]/).filter(t=>names.some(w=>t.includes(w)));
    const clause=parts.find(t=>METHODS.some(([k])=>t.includes(k)));
    const style=METHODS.find(([k])=>clause?.includes(k))||mk;
    const m=style && g.methods.find(x=>x.name.includes(style[1])||x.name.includes(style[0]));
    const shape=parts.join('，');
    const cut=g.cuts.find(c=>shape.includes(c.name)||c.shape&&shape.includes(c.shape)) ||
      g.cuts.find(c=>({slices:/切(?:成)?(?:薄|厚)?片/,strips:/切(?:成)?(?:细)?[丝条]/,cubes:/切(?:成)?(?:小)?[块丁]|滚刀块|切大块/,dice:/切(?:成)?(?:小)?丁/,segments:/切(?:成)?(?:小)?段/,mince:/剁碎|切末/,snapped:/掰(?:成)?(?:小)?段/})[c.id]?.test(shape));
    const implied=({肉末:'mince',肉沫:'mince',肉馅:'mince',猪肉末:'mince',肉丝:'strips',肉片:'slices'})[hits.find(h=>h[1]===id)?.[0]];
    const cut2=cut||(implied&&g.cuts.find(c=>c.id===implied));
    return {id,cut:cut2?.id||base?.[1]||(vessel==='pot'&&g.cuts.find(c=>/块|丁/.test(c.name))?.id)||g.cuts[0].id,method:m?.id||base?.[2]||g.methods[0].id,prep:'none'};
  });
  const dish = { ...KD.createDish(), items };
  if (vessel==='cup' && /牛奶|奶昔/.test(words) && KV.addins?.milk) dish.addins=['milk'];
  if (vessel !== 'plate') { dish.vessel = vessel; KV.normalize(dish); }
  let name = dishName(title, ids, vessel, excerpt).slice(0, 16);
  const literal=String(excerpt||'').trim();
  const body=literal===title?'':literal;
  for(const i of items){
    if(i.id==='beef')i.part=words.match(/牛腩|牛腱/)?.[0];
    if(i.id==='chicken')i.part=words.match(/鸡腿|鸡胸/)?.[0];
  }
  dish.name=name;
  window.KitchenTechnique.imported(dish,title,body,name);
  for(const item of items){
    if(dish.technique!=='stirfry' || !ingredients[item.id].cuts.some(c=>c.id==='torn'))continue;
    const names=aliases[item.id]||[nm(item.id)];
    if(body.split(/[，。；\n]/).some(clause=>names.some(n=>clause.includes(n))&&/用手撕|手撕成|撕成/.test(clause)))item.cut='torn';
  }
  name=dish.name;vessel=dish.vessel||'plate';
  if(body&&url) dish.reading={technique:dish.technique,quote:body.slice(0,12000),...window.KitchenTechnique.measures(body,dish)};
  const mapping = [];
  for (const item of items) {
    const g = ingredients[item.id], said = hits.filter(h => h[1] === item.id).map(h => h[0]);
    mapping.push({ said: [...new Set(said)].join('、') || g.name, to: g.name + ' · ' + (g.cuts.find(c => c.id === item.cut)?.name || '') + ' · ' + (g.methods.find(m => m.id === item.method)?.name || ''), kind: 'ok' });
  }
  let left=words;
  const season=SEASON.filter(w=>{if(!left.includes(w))return false;left=left.split(w).join('　');return true;});
  if (season.length) mapping.push({ said: season.slice(0, 6).join('、'), to: '原文调味，份量见原文', kind: 'season' });
  const overflow=[...new Set(hits.filter(([,id])=>!ids.includes(id)).map(([word])=>word))];
  if(overflow.length)mapping.push({said:overflow.join('、'),to:'超过四样主料，本次未加入',kind:'skip'});
  const missing = MISSING.filter(w => rest.includes(w));
  if (missing.length) mapping.push({ said: missing.join('、'), to: '厨房里没有，已略过', kind: 'skip' });
  const origin = window.KitchenOrigin?.fromText(excerpt, { ids, path, allowUntitledSteps, kind:vessel==='pot' ? (/汤|羹/.test(name.replace(SOUP_NOISE,''))?'汤':'炖菜') : '' });
  if(origin&&truncated)origin.partial=true;
  importMushroomSauce(dish,words,mapping);
  if(!dish.technique||origin){const flavor=dish.flavor;applyOrigin(dish, mapping, origin);if(dish.technique)dish.flavor=flavor;}
  for(const row of mapping.filter(x=>x.kind==='ok')){const it=items.find(i=>(hits.filter(h=>h[1]===i.id).map(h=>h[0]).includes(row.said)||row.said===nm(i.id)));if(it)row.to=describeItem(it);}
  return { ok: true, url, title, name, dish, ids, vessel, mapping, origin, why: '从「' + title.slice(0, 30) + '」里认出' + ids.map(nm).join('、') + (mk ? '，按' + mk[0] + '来做' : '') + '。' };
}

function repairLegacy(raw) {
  const src=raw?.source;
  if(!src||!sourceURL(src.url)||!/原链接|链接里|帮我|[-—]\s*[^-—]{1,24}的(?:文章|回答)|这段话/.test(src.title||''))return raw;
  const fixed=parse(src.title+' '+src.url);
  const title=window.KitchenOrigin.shareText(src.title).title||knownTitles[new URL(src.url).pathname];
  if(!title||title===src.title)return raw;
  const source={...src,title};
  const snapshot=window.KitchenSourceUI?.snapshot;
  if(raw.origin||src.basis!=='title'||!snapshot||!src.snapshot||src.snapshot!==snapshot(raw))return {...raw,source};
  const result=recognize(fixed.url,title,'');
  if(!result.ok||!result.dish.items.every(i=>raw.items?.some(j=>i.id===j.id))||result.dish.items.length!==raw.items?.length)return {...raw,source};
  const repaired={...raw,vessel:result.vessel,flavor:result.dish.flavor,
    items:raw.items.map(i=>({...i,...result.dish.items.find(j=>j.id===i.id)})),source};
  if(raw.name===src.title||raw.name===raw.items.map(i=>nm(i.id)).join(''))repaired.name=result.name;
  source.snapshot=snapshot(repaired);
  return repaired;
}
// ---------- 一键分享到知乎 ----------
const hourWord = () => { const h = new Date().getHours(); return h < 10 ? '今早' : h < 14 ? '今天中午' : h < 18 ? '今天下午' : '今晚'; };
function skyLine() {
  const T = window.KitchenSeasons?.term?.(), w = window.KitchenSeasons?.cachedWeather?.();
  if (!T) return '';
  return '今天' + T.name + (w ? '，' + (w.src === 'venue' ? (w.city || '展场') : '外面') + w.label + (w.temp != null ? ' ' + w.temp + '°' : '') : '') + '，' + (w && ['rain', 'drizzle', 'snow', 'storm'].includes(w.kind) ? '窝在家里吃最舒服。' : T.season === 'winter' ? '吃点热乎的刚好。' : T.season === 'summer' ? '清爽一点刚好。' : '正是吃应季菜的时候。');
}
// o：{dishName(d), taste(d) → 一句口味, people}
function tableAnswer(table, o) {
  const ds = table.dishes.slice(0, 8), names = ds.map(d => o.dishName(d)), when = hourWord();
  const question = ds.length === 1 ? '如何评价我' + when + '做的「' + names[0] + '」？' : '如何评价我' + when + '摆的这一桌：' + names.slice(0, 3).join('、') + (ds.length > 3 ? '等 ' + ds.length + ' 道' : '') + '？';
  const lines = ['谢邀，人在厨房，刚吃完。'];
  lines.push('先说结论：' + (ds.length >= 3 ? '有荤有素，摆得很像样，可以打 9 分。' : ds.length === 2 ? '两道搭得刚好，一个人吃也不寂寞。' : '一道就把这顿饭撑住了，诚意满满。'));
  ds.slice(0, 4).forEach((d, i) => {
    const items = d.items.map(x => nm(x.id)), v = KV.vesselOf(d), taste = (o.taste?.(d) || '').replace(/[。.]$/, '');
    lines.push((i + 1) + '. 「' + names[i] + '」：' + (v === 'pot' ? '一锅' : v === 'cup' ? '一杯' : '') + items.join('配') + (taste ? '，' + taste : '') + '。');
  });
  const sky = skyLine(); if (sky) lines.push(sky);
  lines.push('以上。做法和买菜清单都在「一起厨房」里，想抄作业的可以来找我。');
  lines.push('—— 看山（' + (o.people || table.people || 1) + ' 人份，吃得很干净）');
  return { question, returnLink:o.returnLink, answer: lines.join('\n\n'), tags: '#一起厨房 #家常菜 #今天吃什么', dishes: ds.map((d, i) => ({ name: names[i], recipe: d })) };
}
function diaryAnswer(day) {
  const rows = day.rows, d = new Date(day.t);
  return { question: '和一只看山一起做饭是一种什么体验？', answer: ['谢邀，人在厨房。', '翻一页我的厨房日记给你看——' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日：', ...day.text, '以上。我叫看山，住在「一起厨房」里，负责陪做饭和夸人。'].join('\n\n'),
    tags: '#一起厨房 #做饭日记', dishes: rows.slice(0, 4).map(r => ({ name: r.name, recipe: r.recipe || {...KD.createDish(),name:r.name,items:r.items,vessel:r.vessel,flavor:r.flavor,addins:r.addins} })) };
}

// 画一张问答卡（1080 宽）：问题、看山的回答、这几道菜的食材图、底部来源
const rr = (x, a, b, w, h, r) => { x.beginPath(); if (x.roundRect) { x.roundRect(a, b, w, h, r); return; } x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };
function wrap(ctx, text, max) {
  const out = [];
  for (const para of String(text).split('\n')) {
    const start = out.length;
    let line = '';
    // Keep trailing punctuation with its preceding character when wrapping canvas text.
    const units = para.match(/[^，。！？；：、…）】」』”’][，。！？；：、…）】」』”’]*|[，。！？；：、…）】」』”’]+/gu) || [];
    for (const unit of units) {
      if (line && ctx.measureText(line + unit).width > max) { out.push(line); line = ''; }
      line += unit;
    }
    // A short last line can take the preceding whole clause, e.g. “负责陪做饭和夸人。”
    if (out.length > start && line.length <= 2) {
      const previous = out[out.length - 1];
      const tail = previous.match(/^(.+[，、：])([^，、：]+)$/u);
      if (tail && ctx.measureText(tail[2] + line).width <= max) {
        out[out.length - 1] = tail[1];
        line = tail[2] + line;
      }
    }
    out.push(line);
  }
  return out;
}
async function card(post) {
  const W = 1080, P = 72, font = '"PingFang SC","Hiragino Sans GB","Noto Sans CJK SC","Microsoft YaHei",sans-serif', serif = '"STKaiti","KaiTi","Songti SC","Noto Serif CJK SC",serif';
  const c = document.createElement('canvas'), x = c.getContext('2d');
  x.font = '700 54px ' + font; const q = wrap(x, post.question, W - P * 2);
  x.font = '400 36px ' + font; const body = post.answer.split('\n\n').slice(0, 9).join('\n');
  let a = wrap(x, body, W - P * 2); if (a.length > 26) a = [...a.slice(0, 25), '……'];
  const dishRows = Math.ceil(post.dishes.length / 4);
  const H = 120 + q.length * 74 + 150 + a.length * 58 + 60 + dishRows * 230 + 140;
  c.width = W; c.height = H;
  x.fillStyle = '#fbf8ef'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#ffffff'; rr(x, 36, 36, W - 72, H - 72, 36); x.fill();
  x.strokeStyle = '#e6dfcb'; x.lineWidth = 2; x.stroke();
  let y = 130; x.fillStyle = '#1f2520'; x.font = '700 54px ' + font;
  for (const l of q) { x.fillText(l, P, y); y += 74; }
  y += 24;
  const facePath = 'assets/chef-face.webp';
  const face = await window.kitchenLoadArtImage(await window.kitchenArtDataURL(facePath)).catch(() => null);
  if (face) { x.save(); x.beginPath(); x.arc(P + 34, y + 30, 34, 0, Math.PI * 2); x.clip(); x.drawImage(face, P, y - 4, 68, 68); x.restore(); }
  x.fillStyle = '#1f2520'; x.font = '700 34px ' + font; x.fillText('看山', P + 88, y + 22);
  x.fillStyle = '#8a8f80'; x.font = '400 28px ' + font; x.fillText('一起厨房里的做饭搭子 · 刚刚', P + 88, y + 62);
  y += 130; x.fillStyle = '#2c312b'; x.font = '400 36px ' + font;
  for (const l of a) { x.fillText(l, P, y); y += 58; }
  if (post.dishes.length) {
    y += 20;
    const columns = Math.min(4, post.dishes.length), bw = (W - P * 2 - (columns - 1) * 20) / columns;
    const pictures = await Promise.all(post.dishes.map(d => window.kitchenPosterDishImage(d.recipe)));
    post.dishes.forEach((d,i) => {
      const bx = P + i % columns * (bw + 20), by = y + Math.floor(i / columns) * 230;
      x.fillStyle = '#f4f1e4'; rr(x, bx, by, bw, 200, 24); x.fill();
      const image = pictures[i], scale = Math.min((bw-18)/image.naturalWidth,140/image.naturalHeight);
      const iw = image.naturalWidth * scale, ih = image.naturalHeight * scale;
      x.drawImage(image,bx+(bw-iw)/2,by+6+(140-ih)/2,iw,ih);
      x.fillStyle = '#244b39'; x.font = '700 29px ' + serif; x.textAlign = 'center';
      const short = wrap(x,d.name,bw-18);
      x.fillText(short.length > 1 ? short[0].slice(0,-1)+'…' : short[0], bx+bw/2,by+178);
      x.textAlign = 'left';
    });
    y += dishRows * 230;
  }
  x.strokeStyle = '#ece6d4'; x.beginPath(); x.moveTo(P, y); x.lineTo(W - P, y); x.stroke();
  x.fillStyle = '#753759'; x.font = '700 30px ' + serif; x.fillText('一起厨房 · 和看山一起，做一桌好菜', P, y + 62);
  x.fillStyle = '#8a8f80'; x.font = '400 26px ' + font; x.fillText(post.tags, P, y + 104);
  return new Promise(res => c.toBlob(b => res(b), 'image/png'));
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { }
  const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.append(t); t.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch { } t.remove(); return ok;
}
const importExample = `👩🏻‍🍳做法↓

鸡蛋加少许盐打散，下锅炒熟盛出备用。

锅底留油，蒜末爆香，倒入切好的青椒丝，大火翻炒至断生。

倒入炒好的鸡蛋，加少许生抽、盐调味，快速翻拌均匀就能出锅，清爽不油腻，老少皆宜。

孜然鸡胸肉
干香孜然、微咸微辣，肉质紧实超解馋

作者：挑剔的味蕾
链接：https://www.zhihu.com/question/2256762428/answer/2107177875602399740`;

async function copyImportExample(section) {
  const copied = await copy(importExample);
  if (!section.isConnected) return;
  const status = section.querySelector('[data-zhihu-example-status]');
  const input = section.querySelector('#zh-link');
  let manual = section.querySelector('[data-zhihu-example-manual]');
  if (copied) {
    manual?.remove();
    status.textContent = input.disabled ? '已复制两道菜的示例。' : '已复制。粘贴到导入框，就能勾选这两道菜。';
    if (!input.disabled) input.focus({preventScroll:true});
    return;
  }
  if (!manual) {
    manual = document.createElement('textarea');
    manual.setAttribute('data-zhihu-example-manual', '');
    manual.setAttribute('aria-label', '手动复制两道菜示例');
    manual.readOnly = true;
    manual.rows = 4;
    manual.value = importExample;
    status.after(manual);
  }
  status.textContent = '示例已选中，请用系统的复制命令，再粘贴到导入框。';
  manual.focus();
  manual.select();
  manual.setSelectionRange(0, manual.value.length);
}
let activeDialog = null;
async function open(post) {
  activeDialog?.close();
  const dlg = document.createElement('dialog'); dlg.className = 'zh-dialog'; dlg.setAttribute('aria-labelledby', 'zh-title');
  dlg.innerHTML = `<header><h2 id="zh-title">分享到知乎</h2><button type="button" class="round" data-zh="close" aria-label="关闭">×</button></header>
   <p class="zh-hint">看山把这顿饭写成了一条知乎回答。问题和回答都可以改，改好再发。</p>
   <label class="zh-field"><span>问题</span><input type="text" maxlength="60" value="${esc(post.question)}"></label>
   <label class="zh-field"><span>回答</span><textarea rows="9">${esc(post.answer + '\n\n' + post.tags)}</textarea></label>
   ${post.returnLink ? '<label class="zh-field"><span>'+(post.returnLink.localShare?'同桌菜单码 · 朋友可以在收藏册粘贴':'同桌菜单链接 · 朋友点开就能照做')+'</span><input data-zh-return readonly value="'+esc(post.returnLink.value)+'"></label>' : ''}
   <figure class="zh-card"><span class="zh-loading">正在画问答卡…</span></figure>
   <div class="zh-acts"><button type="button" class="primary" data-zh="share" hidden>分享…（选知乎）</button><button type="button" class="primary" data-zh="copy">复制回答</button><button type="button" class="secondary" data-zh="save">保存问答卡</button><a class="secondary" data-zh="go" href="https://www.zhihu.com/" target="_blank" rel="noopener noreferrer">打开知乎去发</a></div>
   <p class="zh-status" role="status"></p>`;
  activeDialog = dlg; document.body.append(dlg); dlg.showModal();
  const st = dlg.querySelector('.zh-status'), qi = dlg.querySelector('input'), ta = dlg.querySelector('textarea'), fig = dlg.querySelector('.zh-card');
  let blob = null, url = '', revision = 0, timer = 0;
  const save = dlg.querySelector('[data-zh="save"]'), share = dlg.querySelector('[data-zh="share"]');
  const draw = async (id) => {
    const parts = ta.value.split('\n\n'), tags = parts[parts.length - 1].startsWith('#') ? parts.pop() : '';
    let next = null;
    try { next = await card({ ...post, question: qi.value.trim() || post.question, answer: parts.join('\n\n'), tags }); } catch {}
    if (id !== revision || !dlg.open) return;
    if (url) URL.revokeObjectURL(url);
    blob = next; url = blob ? URL.createObjectURL(blob) : '';
    fig.innerHTML = url ? `<img src="${url}" alt="问答卡预览">` : '<span class="zh-loading">这台设备画不了图，可以复制文字。</span>';
    save.disabled = !blob;
    const file = blob && new File([blob], '一起厨房-看山的回答.png', { type:'image/png' });
    share.hidden = !(file && navigator.canShare?.({files:[file]}));
  };
  function redraw() {
    clearTimeout(timer); const id = ++revision;
    save.disabled = true; share.hidden = true;
    timer = setTimeout(() => draw(id), 250);
  }
  save.disabled = true; draw(++revision);
  qi.addEventListener('input', redraw); ta.addEventListener('input', redraw);
  const full = () => qi.value.trim() + '\n\n' + ta.value.trim() + (post.returnLink ? '\n\n'+(post.returnLink.localShare?'来做同一桌菜。打开一起厨房，在「收藏册」粘贴菜单码：':'来做同一桌菜：')+post.returnLink.value : '');
  dlg.addEventListener('click', async e => {
    const b = e.target.closest('[data-zh]'); if (!b) { if (e.target === dlg) dlg.close(); return; }
    const k = b.dataset.zh;
    if (k === 'close') dlg.close();
    else if (k === 'copy') st.textContent = (await copy(full())) ? '问题和回答都复制好了。去知乎提问或写想法，粘贴就行。' : '复制没成功，可以手动选中回答复制。';
    else if (k === 'save' && url) { const a = document.createElement('a'); a.href = url; a.download = '一起厨房-看山的回答.png'; a.click(); st.textContent = '问答卡已保存，发知乎时可以作为配图。'; }
    else if (k === 'go') { st.textContent = await copy(full()) ? '已复制回答，可以粘贴到知乎。' : '可回到这里手动复制回答。'; }
    else if (k === 'share' && blob) {
      try { await navigator.share({ title: qi.value.trim(), text: full(), files: [new File([blob], '一起厨房-看山的回答.png', { type: 'image/png' })] }); st.textContent = '已交给系统分享。'; }
      catch (err) { if (err?.name !== 'AbortError') st.textContent = '系统分享没打开，可以用“复制回答”和“保存问答卡”。'; }
    }
  });
  dlg.addEventListener('close', () => { clearTimeout(timer); revision++; if (url) URL.revokeObjectURL(url); dlg.remove(); if (activeDialog === dlg) activeDialog = null; });
}
function canReadZhihu() {
  return document.documentElement.hasAttribute('data-zhihu-api') && /^https?:$/.test(location.protocol) && navigator.onLine !== false;
}
function zhihuApiURL(operation) {
  return (document.documentElement.dataset.zhihuApi || '') + '/api/zhihu/' + operation;
}
let pendingImport=null;

function cancelImport(){pendingImport?.cancel()}
function previewImport(text,confirm,roomLeft=()=>8){
 const parsed=parse(text);
 if(pendingImport?.text===text){pendingImport.dialog.focus();return}
 cancelImport();
 const catalog=Object.entries(ingredients).filter(([id,g])=>g.category!=='dessert'||KV.cupFoods[id]?.fruit)
   .map(([id,g])=>({id,name:g.name,cuts:g.cuts.map(c=>c.id+':'+c.name).join('|'),methods:g.methods.map(m=>m.id+':'+m.name).join('|')}));
 const dialog=document.createElement('dialog');dialog.className='zh-dialog zh-import';
 dialog.setAttribute('aria-label','从知乎找菜');dialog.innerHTML='<header><h2>从知乎找菜</h2><button type="button" data-import-close aria-label="关闭">×</button></header><div class="zh-import-scroll"><div data-import-body role="status"></div><details class="zh-supplement" data-import-supplement hidden><summary>补充菜名或原文</summary><label class="zh-field">粘贴这篇里的菜名或做法，多道菜可以分行写<textarea data-import-extra rows="4" maxlength="12000" placeholder="番茄炒蛋&#10;清炒上海青"></textarea></label><button type="button" class="secondary" data-import-parse>识别这些菜</button><small role="status" data-import-extra-status></small></details><p data-import-count role="status" hidden></p></div><div class="zh-acts"><button type="button" class="secondary" data-import-close>换一条链接</button><button type="button" class="primary" data-import-confirm disabled>放进备菜台</button></div>';
 const body=dialog.querySelector('[data-import-body]'),ok=dialog.querySelector('[data-import-confirm]'),count=dialog.querySelector('[data-import-count]');
 const supplement=dialog.querySelector('[data-import-supplement]'),extra=dialog.querySelector('[data-import-extra]'),extraStatus=dialog.querySelector('[data-import-extra-status]');
 const controller=new AbortController();
 let chosen,choices=[],finished=false,manual=false;
 const networkNote='已读到知乎返回的摘要。可核对原句，也可在下方补充完整做法。';
 const unclearMenu='这段正文里有多组食材和做法。请在下方把每道菜名放在各自做法前，单独占一行，再识别一次。';
 function hasSeparateRecipes(value){
   return String(value||'').split(/(?:主要食材|食材|用料|原料|主料)\s*[：:]/).slice(1)
     .filter(group=>/(?:做法|制作步骤|烹饪步骤)\s*[：:↓\n]/.test(group)).length>1;
 }
 function cancel(){if(finished)return;finished=true;controller.abort();if(dialog.open)dialog.close();dialog.remove();if(pendingImport?.dialog===dialog)pendingImport=null}
 function makeMenu(rows,source,basis,truncated=false){
   if(!source?.url||!Array.isArray(rows))return null;
   const seen=new Set(),menu=[];
   for(const row of rows){
     const name=String(row?.name||'').trim().slice(0,32);
     if(!name||seen.has(name))continue;
     seen.add(name);
     const excerpt=String(row.text||'').slice(0,12000);
     const rec=hasSeparateRecipes(excerpt)?{ok:false,why:unclearMenu}:
       recognize(source.url,name,excerpt,basis==='pasted'?'pasted':'excerpt',!!row.inferredName,truncated&&row===rows.at(-1));
     rec.title=name;
     rec.name=name;
     if(rec.ok){
       rec.dish.name=name;
       if(rec.origin)rec.origin.author=source.author||'';
     }
     menu.push({...rec,inferredName:!!row.inferredName,sourceBasis:excerpt?basis:'title'});
   }
   if(menu.length>=2)return {menu,source,basis,truncated,selected:new Set()};
   if(basis==='excerpt'&&menu[0]?.sourceBasis==='excerpt')return {dish:menu[0],source,basis,truncated};
   return null;
 }
 function splitMenu(value,source,basis,truncated=false){
   const excerpt=basis==='excerpt';
   return makeMenu(window.KitchenOrigin.splitDishes?.(value,{catalog,excerpt}),source,basis,truncated);
 }
 function selected(){
   if(!chosen)return [];
   if(!chosen.menu)return chosen.dish?.ok?[chosen.dish]:[];
   return chosen.menu.filter((rec,i)=>chosen.selected.has(i)&&rec.ok);
 }
 function updateCount(){
   const picks=selected(),limit=roomLeft();
   ok.disabled=!picks.length||picks.length>limit;
   ok.textContent=chosen?.menu?'将所选 '+picks.length+' 道放进备菜台':'放进备菜台';
   count.hidden=!chosen?.menu;
   if(chosen?.menu){
     count.textContent='已选 '+picks.length+' 道 · 备菜台还可放 '+limit+' 道';
     body.querySelectorAll('[data-import-dish]').forEach(input=>{
       const i=Number(input.value);
       input.disabled=!chosen.menu[i].ok||(!input.checked&&picks.length>=limit);
     });
   }
 }
 function mapping(rec,basis){
   const p=KD.makePlan(rec.dish,1),q=rec.dish.reading?.quote;
   const author=rec.author||chosen?.source?.author||'作者未提供';
   const points=q?'<section class="origin-recipe" data-src="verified"><h4>答主的要点</h4><blockquote>'+esc(q)+'</blockquote><p>'+esc(author)+' · '+window.KitchenSourceUI.sourceLink(rec,rec.title||'查看原文')+'</p></section>':'';
   const basisNote=p.sourceMeasured?p.measureNote:rec.origin?'材料表按厨房模板估算':'厨房模板，未采用原文的用量和步骤';
   const saidLabel=basis==='title'?'菜名提到':basis==='pasted'?'片段提到':'摘要提到';
   return points+'<p data-src="'+(p.sourceMeasured?'verified':'kitchen')+'">'+esc(basisNote)+'</p>'+ '<table class="zh-map"><thead><tr><th>'+saidLabel+'</th><th>厨房里</th></tr></thead><tbody>'+(rec.mapping||[]).map(m=>'<tr class="is-'+esc(m.kind)+'"><td data-label="'+saidLabel+'">'+esc(m.said)+'</td><td data-label="厨房里">'+esc(m.to)+'</td></tr>').join('')+'</tbody></table>'+originPreview(rec);
 }
 function menuItem(rec,index){
   const stepCount=rec.origin?.steps.length||0;
   const coverage=stepCount?'原文做法 '+stepCount+' 步'+(rec.origin.partial?'（片段）':''):rec.sourceBasis==='title'?'仅有菜名':'未识别到原文步骤';
   const summary=rec.ok?[rec.inferredName?'按做法暂拟菜名':'',rec.ids.map(nm).join('、'),coverage].filter(Boolean).join(' · '):rec.why||'厨房里暂时没有匹配的食材';
   const detail=rec.ok?'<details><summary>看食材和做法</summary>'+mapping(rec,rec.sourceBasis)+'</details>':'';
   const selected=chosen.selected.has(index)?' checked':'';
   return '<div class="zh-menu-item"><label><input type="checkbox" data-import-dish value="'+index+'"'+selected+(rec.ok?'':' disabled')+'>'+
     '<span><strong>'+esc(rec.name)+'</strong><small>'+esc(summary)+'</small></span></label>'+detail+'</div>';
 }
 function render(note,index=0){
   if(finished)return;
   chosen=choices[index];const rec=chosen?.dish,menu=chosen?.menu,source=chosen?.source;
   const matched=menu?menu.some(r=>r.ok):rec?.ok;
   window.KitchenSound?.play(matched?'resolve-ok':'resolve-fail');
   const select=choices.length>1?'<label class="zh-field">选一条回答<select data-import-pick>'+choices.map((c,i)=>'<option value="'+i+'" '+(i===index?'selected':'')+'>'+esc(c.basis==='pasted'?'你粘贴的片段':c.source.author||'回答 '+(i+1))+' · '+esc(c.menu?c.menu.length+' 道菜':c.dish?.ok?c.dish.name:'暂未识别')+'</option>').join('')+'</select></label>':'';
   const results=menu?'<fieldset class="zh-menu"><legend>这篇提到 '+menu.length+' 道菜，想做哪几道？</legend>'+menu.map(menuItem).join('')+'</fieldset>':rec?.ok?'<h3>'+esc(rec.name)+'</h3>'+mapping(rec,chosen.basis):'<p>'+esc(chosen?.needsHeadings?unclearMenu:parsed.url?'可以把原文里的菜名或做法粘贴在下面，看山会逐道识别。':rec?.why||'请先粘贴知乎链接。')+'</p>';
   body.innerHTML='<p class="zh-hint">'+esc(note)+'</p>'+select+results+(source?'<a class="pet-cite" target="_blank" rel="noopener noreferrer" href="'+esc(source.url)+'">原文 · '+esc([source.author,source.title||'打开知乎'].filter(Boolean).join(' · '))+' ↗</a>'+(source.excerpt?'<details class="zh-excerpt"><summary>看原文摘要</summary><blockquote>'+esc(source.excerpt.slice(0,600))+'</blockquote></details>':''):'');
   supplement.hidden=!parsed.url;supplement.open=!!parsed.url&&!matched;
   updateCount();
 }
 function localEntry(local,previous){
   const source=local.url?{url:local.url,title:local.sourceTitle||previous?.title||'知乎原文',author:local.author||previous?.author||''}:null;
   const found=splitMenu(local.body,source,'pasted')||splitMenu(local.title,source,'pasted');
   if(found)return found;
   if(source && hasSeparateRecipes(local.body))return {needsHeadings:true,basis:'pasted',source};
   const rec=pastedDish(local);
   if(source && rec.ok)rec.title=local.sourceTitle||previous?.title||rec.name;
   return {dish:rec,basis:rec.origin||rec.dish?.reading?'pasted':'title',source};
 }
 const pasted=localEntry(parsed);
 function offlineMenu(){
   if(!parsed.url)return null;
   const key=new URL(parsed.url);key.search='';key.hash='';
   const menus=window.KitchenAnswerMenus||{};
   const known=menus[key.href]||Object.entries(menus).find(([url])=>/\/(?:answer|p)\/\d+\/?$/.test(key.pathname)&&matchesSource(key.href,url))?.[1];
   return known&&makeMenu(known.dishes,{url:key.href,title:known.title,author:known.author},'excerpt');
 }
 function fallback(note){
   const known=offlineMenu();
   if(known&&pasted.basis==='title'){
     choices=[known];render('这篇的菜名已收录，可离线选择。');return;
   }
   choices=[pasted];render(pasted.basis==='pasted'?'按你粘贴的内容核对。':note);
 }
 pendingImport={text,dialog,cancel};
 dialog.addEventListener('close',cancel);dialog.addEventListener('cancel',cancel);
 dialog.addEventListener('change',e=>{
   if(e.target.matches('[data-import-pick]'))selectAnswer(Number(e.target.value));
   if(chosen?.menu&&e.target.matches('[data-import-dish]')){
     const index=Number(e.target.value);
     if(e.target.checked&&chosen.menu[index]?.ok)chosen.selected.add(index);else chosen.selected.delete(index);
     updateCount();
   }
 });
 dialog.addEventListener('click',e=>{
   if(e.target.closest('[data-import-close]')){cancel();return;}
   if(e.target.closest('[data-import-parse]')){
     const value=extra.value.trim();
     if(!value){extraStatus.textContent='先粘贴一个菜名或一段原文。';extra.focus();return;}
     const source=chosen?.source||pasted.source;
     const local=parse(value);
     if(local.url&&!matchesSource(source.url,local.url)){
       extraStatus.textContent='这段文字附有另一篇的链接。请点「换一条链接」单独导入。';return;
     }
     manual=true;controller.abort();
     const entry=localEntry({...local,url:local.url||source.url},source);
     choices=[entry];extraStatus.textContent='';render('根据你为这条链接补充的内容识别。');return;
   }
   if(e.target===ok&&!ok.disabled){
     const picks=selected().map(r=>({...r,sourceBasis:r.sourceBasis||chosen.basis,snapshot:window.KitchenSourceUI?.snapshot(r.dish),author:chosen.source?.author||r.author||''}));
     if(!picks.length)return;
     ok.disabled=true;
     if(confirm(chosen.menu?picks:picks[0]))cancel();
     else {updateCount();count.hidden=false;count.textContent='剩余位置不足，请减少选择，或先从备菜台取走一道。';}
   }
 });
 document.body.append(dialog);dialog.showModal();
 if(!parsed.url){fallback('请提供知乎链接');return}
 if(pasted.needsHeadings){choices=[pasted];render('根据你粘贴的原文识别。');return}
 if(pasted.menu || pasted.basis==='pasted'&&pasted.dish?.ok){
   choices=[pasted];render('根据你粘贴的原文识别。');return;
 }
 if(!canReadZhihu()){fallback('当前离线，可用已收录的链接或粘贴原文。');return}
 function selectAnswer(index) {
   const entry=choices[index];
   render(entry?.truncated?'知乎只返回了回答的一部分。可先选摘要里认出的菜，也可粘贴其余原文继续导入。':networkNote,index);
 }
 supplement.hidden=false;body.textContent='看山在读这条回答…';
 const timer=setTimeout(()=>controller.abort(),18000);
 (async()=>{
   const response=await fetch(zhihuApiURL('resolve'),{
     method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({url:parsed.url,title:parsed.sourceTitle||(!parsed.body||parsed.body===parsed.title?parsed.title:'')}),signal:controller.signal
   });
   const data=await response.json().catch(()=>null);
   if(finished||manual)return;
   if(!response.ok||data?.provider!=='zhihu'){
     const note=data?.code==='not_configured'?'此站尚未配置知乎读取服务':
       response.status===403?'知乎读取未获授权':
       response.status===429?'知乎读取次数暂时受限':'暂时无法读取这条知乎链接';
     fallback(note+'，可以在下方粘贴原文继续。');return;
   }
   const cards=(Array.isArray(data.sources)?data.sources:[]).filter(c=>c?.title&&matchesSource(parsed.url,c.url)).slice(0,6);
   choices=cards.map(c=>{
     const source={url:sourceURL(c.url),title:String(c.title).slice(0,160),author:String(c.author||'').slice(0,48),excerpt:window.KitchenOrigin.shareText(c.excerpt).body};
     const menu=splitMenu(source.excerpt,source,'excerpt',!!c.truncated);
     if(menu)return menu;
     // Do not infer a single dish from the pooled ingredients of a roundup.
     if(hasSeparateRecipes(source.excerpt)||/(?:合集|(?:分享|推荐|整理|教你|收录)[^。！？\n]{0,12}(?:[2-9两二三四五六七八九十]|\d{2})\s*道|[2-9两二三四五六七八九十]\s*道[^。！？\n]{0,8}(?:家常菜|下饭菜|小炒))/.test(source.title+'。'+source.excerpt)){
       return {basis:'excerpt',source,truncated:!!c.truncated};
     }
     const dish=recognize(source.url,source.title,source.excerpt,'excerpt',false,!!c.truncated);
     if(dish.origin){
       dish.origin.author=source.author;
     }
     return {basis:source.excerpt?'excerpt':'title',source,dish,truncated:!!c.truncated};
   });
   if(!choices.length){fallback('知乎没有返回与这条链接对应的摘要，可以在下方粘贴原文。');return;}
   const first=Math.max(0,choices.findIndex(c=>c.menu||c.dish?.ok));
   selectAnswer(first);
 })().catch(()=>{if(!finished&&!manual)fallback('暂时无法读取知乎，可以在下方粘贴原文继续。')})
   .finally(()=>clearTimeout(timer));

}

function findForm(dish={}){
 const ids=(dish.items||[]).map(i=>i.id).filter(id=>Object.hasOwn(ingredients,id));
 return '<form class="zh-find" data-zh-find data-items="'+esc(ids.join(','))+'" data-vessel="'+esc(KV.vesselOf(dish))+'"><label>从知乎找一道<input type="search" maxlength="140" name="dishQuery" placeholder="输入菜名，例如土豆炖牛腩"></label>'+
   (ids.length?'<small>结合案板上的'+esc(ids.map(nm).join('、'))+'一起找。</small>':'')+
   '<button class="secondary" type="submit">找菜谱</button><div data-find-results role="status" aria-live="polite"></div></form>';
}
const findRuns=new WeakMap();
document.addEventListener('kitchen-preview-form',async event=>{
 const form=event.target;if(!form.matches?.('[data-zh-find]'))return;
 event.preventDefault();
 const query=form.elements.dishQuery.value.trim(),items=form.dataset.items.split(',').filter(Boolean),target=form.querySelector('[data-find-results]');
 if(!query&&!items.length){target.textContent='先输入菜名或在案板上选择食材。';return;}
 findRuns.get(form)?.abort();const run=new AbortController();findRuns.set(form,run);
 const external='<a href="https://www.zhihu.com/search?type=content&amp;q='+encodeURIComponent([query,...items.map(nm),'做法'].join(' '))+'" target="_blank" rel="noopener noreferrer">到知乎搜索 ↗</a>';
 if(!canReadZhihu()){target.innerHTML='离线版可在下面粘贴原文和链接。 '+external;return;}
 target.textContent='正在知乎查找菜谱…';const timer=setTimeout(()=>run.abort(),12000);
 try{
  const response=await fetch(zhihuApiURL('find'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query,items,vessel:form.dataset.vessel}),signal:run.signal});
  if(!response.ok)throw Error();
  const payload=await response.json();if(!Array.isArray(payload))throw Error();
  if(findRuns.get(form)!==run)return;
  const rows=payload.filter(r=>sourceURL(r.url)&&typeof r.title==='string').slice(0,5);
  target.innerHTML=rows.length?'<ol>'+rows.map(r=>'<li><a target="_blank" rel="noopener noreferrer" href="'+esc(sourceURL(r.url))+'">'+esc(r.title)+' ↗</a><small>'+esc(r.author||'作者未提供')+' · '+(Number.isSafeInteger(r.votes)?r.votes+' 赞同':'赞同数未提供')+(r.hasSteps?' · 摘要含编号步骤':'')+'</small><p>'+esc(r.excerpt||'')+'</p><button type="button" class="secondary" data-find-pick data-title="'+esc(r.title)+'" data-url="'+esc(sourceURL(r.url))+'">预览这道菜</button></li>').join('')+'</ol>':'没有找到可导入的菜谱。 '+external;
 }catch{if(findRuns.get(form)===run)target.innerHTML='实时搜索暂不可用，可以粘贴原文或链接。 '+external;}
 finally{clearTimeout(timer);}
});
document.addEventListener('click',event=>{
 const button=event.target.closest?.('[data-find-pick]');if(!button||!sourceURL(button.dataset.url))return;
 document.dispatchEvent(new CustomEvent('kitchen-find-select',{detail:{url:button.dataset.url,title:button.dataset.title}}));
});

window.KitchenZhihu = { repairLegacy, recognizeName:name=>recognize('',name,'','kitchen'),findForm,copyImportExample,previewImport,cancelImport,parse,clipboardInput,fromText,fromModel,matchesSource,sourceURL, tableAnswer, diaryAnswer, card, shareTable: (table, o) => open(tableAnswer(table, o)), shareDiary: day => day && open(diaryAnswer(day)), isLink: t => !!window.KitchenOrigin.shareText(t).url };
})();


