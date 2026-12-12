(() => {
 'use strict';
 const script=document.currentScript;
 const foods=window.KitchenDesign.ingredients;
 const categories={plating:'摆盘与搭配',drinks:'水果饮品',baking:'烤箱烘焙',home:'家常菜经验',prep:'选材与备料',heat:'火候与口感',order:'下锅顺序',flavor:'调味与少油',dessert:'甜品与水果捞',all:'全部（含甜品）'};
 const aliases={seabass:'鱼 鱼肉 鲈鱼',salmon:'鱼肉 鲑鱼',duck:'鸭肉 鸭子 啤酒鸭',wings:'鸡肉 鸡翅中',lamb:'羊肉片 羊腿',cabbage:'卷心菜 圆白菜 手撕包菜',prawn:'带壳虾 白灼虾',brisket:'牛肉 牛腩块',napa:'大白菜 白菜心',oyster:'杏鲍菇 菌菇',tomato:'西红柿',egg:'炒蛋 蛋花 滑蛋',bokchoy:'青菜 绿叶菜',potato:'马铃薯 土豆丝',tofu:'老豆腐 北豆腐 豆制品',beans:'四季豆 油豆角 芸豆',shrimp:'白灼虾 海鲜',chicken:'鸡肉 鸡丁',pork:'里脊 肉丝'};
 const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let cards=[],category='home',ingredient='',query='',context=[],contextOnly=false,status='loading';

 const labels={
 "tomato-egg-separate": [
  "番茄炒蛋",
  "stirfry"
 ],
 "eggplant-steam-before-dressing": [
  "拌茄条",
  "cold"
 ],
 "tofu-slices-dry-before-pan": [
  "香煎豆腐",
  ""
 ],
 "egg-push-from-edge": [
  "番茄炒蛋",
  "stirfry"
 ],
 "tofu-add-after-broth": [
  "煨豆腐",
  "braise"
 ],
 "eggplant-steam-for-less-oil": [
  "烧茄子",
  "braise"
 ],
 "greens-drain": [
  "炒青菜",
  "stirfry"
 ],
 "greens-stem-first": [
  "炒青菜",
  "stirfry"
 ],
 "greens-small-pan": [
  "炒青菜",
  "stirfry"
 ],
 "greens-season-last": [
  "炒青菜",
  "stirfry"
 ],
 "greens-blanch-dressing": [
  "白灼青菜",
  ""
 ],
 "beef-quick-pan": [
  "小炒牛肉",
  "stirfry"
 ],
 "beef-grab-marinade": [
  "小炒牛肉",
  "stirfry"
 ],
 "beef-simmer-thickness": [
  "",
  "soup"
 ],
 "tomato-even-wedges": [
  "番茄炒蛋",
  "stirfry"
 ],
 "tomato-peel-cross": [
  "",
  ""
 ],
 "tomato-reduce-juice": [
  "番茄炒蛋",
  "stirfry"
 ],
 "tomato-egg-sugar": [
  "番茄炒蛋",
  "stirfry"
 ],
 "egg-drizzle-into-soup": [
  "菊花脑蛋花汤",
  "soup"
 ],
 "tofu-serve-sauce": [
  "蒸豆腐",
  "steam"
 ],
 "potato-rinse-shreds": [
  "炒土豆丝",
  "stirfry"
 ],
 "potato-pick-waxy": [
  "",
  "braise"
 ],
 "beans-stew-variety": [
  "焖豆角",
  "braise"
 ],
 "beans-pork-pot": [
  "豆角炖肉",
  "braise"
 ],
 "pork-stir-strips": [
  "青椒炒肉丝",
  "stirfry"
 ],
 "pork-stir-order": [
  "青椒炒肉丝",
  "stirfry"
 ],
 "chicken-slice-sear": [
  "香煎鸡胸肉",
  ""
 ],
 "chicken-sauce-last": [
  "香煎鸡胸肉",
  ""
 ],
 "shrimp-quiet-water": [
  "白灼虾",
  ""
 ],
 "lamb-scallion": [
  "葱爆羊肉",
  "stirfry"
 ],
 "lamb-ribs-blanch": [
  "炖羊排",
  "braise"
 ],
 "belly-render": [
  "",
  ""
 ],
 "ribs-lotus-after": [
  "莲藕排骨汤",
  "soup"
 ],
 "ribs-steam-spread": [
  "蒸排骨",
  "steam"
 ],
 "wing-cola": [
  "可乐鸡翅",
  "braise"
 ],
 "duck-low-simmer": [
  "焖鸭腿",
  "braise"
 ],
 "duck-render-first": [
  "焖鸭腿",
  "braise"
 ],
 "fish-aromatics": [
  "清蒸鲈鱼",
  "steam"
 ],
 "salmon-dry-sear": [
  "香煎三文鱼",
  ""
 ],
 "prawn-hot-water": [
  "白灼虾",
  ""
 ],
 "broccoli-sauce-end": [
  "凉拌西兰花",
  "cold"
 ],
 "napa-heart-shred": [
  "凉拌白菜心",
  "cold"
 ],
 "cabbage-tear": [
  "手撕包菜",
  "stirfry"
 ],
 "spinach-drain": [
  "清炒菠菜",
  "stirfry"
 ],
 "lettuce-pick-crunch": [
  "白灼生菜",
  ""
 ],
 "cucumber-smash": [
  "拍黄瓜",
  "cold"
 ],
 "cucumber-last": [
  "黄瓜炒肉",
  "stirfry"
 ],
 "pepper-after-duck": [
  "青椒焖鸭",
  "braise"
 ],
 "carrot-steam-check": [
  "蒸时蔬",
  "steam"
 ],
 "onion-lamb": [
  "缸缸肉",
  "braise"
 ],
 "pumpkin-steam": [
  "蒸南瓜",
  "steam"
 ],
 "lotus-sweet-sour": [
  "糖醋藕片",
  ""
 ],
 "shiitake-slice": [
  "",
  "stirfry"
 ],
 "oyster-tomato": [
  "番茄煮杏鲍菇",
  ""
 ],
 "enoki-steam-spread": [
  "蒸金针菇",
  "steam"
 ],
 "zucchini-options": [
  "炒西葫芦",
  "stirfry"
 ],
 "brisket-tomato": [
  "番茄炖牛腩",
  "braise"
 ],
 "brisket-original": [
  "炖牛腩",
  "braise"
 ],
 "onion-low-heat": [
  "炒洋葱",
  "stirfry"
 ],
 "pepper-standalone": [
  "烤青椒",
  ""
 ],
 "oyster-stir-guide": [
  "香煎杏鲍菇",
  ""
 ],
 "plate-rim": [
  "",
  "stirfry"
 ],
 "family-menu": [
  "",
  ""
 ],
 "fruit-smoothie": [
  "草莓香蕉果昔",
  ""
 ],
 "fruit-juice": [
  "苹果橙汁",
  ""
 ],
 "cookie-shape": [
  "曲奇",
  ""
 ],
 "cookie-butter": [
  "曲奇",
  ""
 ],
 "cake-set": [
  "戚风蛋糕",
  ""
 ]
};
 const verified=c=>c?.review?.status==='verified'&&typeof c.quote==='string'&&c.quote.trim().length>=4;
 const inCategory=(c,id)=>id==='all'||(id==='home'?c.category!=='dessert':c.category===id);
 function compatible(card,items){
  if(card.id==='tomato-egg-separate')return items.length===2&&items.some(i=>i.id==='tomato'&&['stir','simmer'].includes(i.method));
  return true;
 }
 function followsRecipe(card,dish){
  const item=id=>dish.items.find(row=>row.id===id);
  switch(card.id){
   case 'cucumber-smash':return item('cucumber')?.cut==='crushed';
   case 'napa-heart-shred':return item('napa')?.cut==='strips';
   case 'tomato-even-wedges':return item('tomato')?.method!=='cold';
   case 'beef-grab-marinade':return item('beef')?.prep==='marinate';
   // The source uses a different cooking sequence from the game's current plate template.
   case 'eggplant-steam-for-less-oil':case 'chicken-sauce-last':case 'cucumber-last':case 'pepper-after-duck':return false;
   default:return true;
  }
 }
 function matching(items){
  const selected=new Map(items.map(item=>[item.id,item]));
  return cards.filter(card=>compatible(card,items)).filter(({match})=>match.items.length && match.items.every(id=>selected.has(id))&&
   Object.entries(match.methods||{}).every(([id,values])=>values.includes(selected.get(id)?.method))&&
   Object.entries(match.cuts||{}).every(([id,values])=>values.includes(selected.get(id)?.cut)))
   .sort((a,b)=>Number(!!b.source)-Number(!!a.source)||specificity(b)-specificity(a));
 }
 function specificity({match}){
  return match.items.length*4+Object.keys(match.methods||{}).length*2+Object.keys(match.cuts||{}).length;
 }
 function suited(dishes){
  return [...new Set(dishes.flatMap(dish=>matching(dish.items)))];
 }
 function readContext(node){return JSON.parse(node.dataset.knowledge)}
 function plainDishes(dishes){
  return (Array.isArray(dishes)?dishes:[dishes]).map(dish=>({items:dish.items.map(({id,cut,method})=>({id,cut,method}))}));
 }
 function cardMarkup(card,full=false){
  const {source}=card,confirmed=verified(card);
  const reference=source?'<a href="'+escape(source.url)+'" target="_blank" rel="noopener noreferrer">'+escape((source.author?source.author+' · ':'')+source.title)+' ↗</a>':'<small class="knowledge-meta">一起厨房 · '+(card.category==='dessert'?'应用试配笔记':'配方提示')+'</small>';
  return '<article class="knowledge-card" data-technique="'+escape(card.id)+'">'+
   (full?'<small class="knowledge-meta">'+escape(card.match.items.map(id=>foods[id].name).join(' · '))+'　'+escape(categories[card.category])+'</small>':'')+
   '<h3>'+escape(card.question)+'</h3>'+(source&&!confirmed?'<small class="knowledge-meta">厨房笔记 · 原文待核对</small>':'')+'<p>'+escape(card.advice)+'</p>'+
   '<details><summary>适用条件与来源</summary><p>'+escape(card.limit)+'</p>'+(confirmed?'<blockquote>'+escape(card.quote)+'</blockquote><small>'+escape(source.location||'')+'</small>'+(card.review.note?'<p>'+escape(card.review.note)+'</p>':''):source?'<small>这条链接可作相关阅读。作者段落、具体用量与条件尚待核对。</small>':'')+'</details>'+
   reference+'</article>';
 }
 function contextual(dishes,index=0){
  const matched=suited(dishes);
  if(!matched.length)return '';
  return '<section class="knowledge-cards" aria-label="知乎经验"><header class="knowledge-context-head"><div><small>看山帮你查做法</small><strong>这道菜可以参考</strong></div>'+
   (matched.length>1?'<button type="button" class="text-btn" data-knowledge-next>换一条 <small>'+(index+1)+'/'+matched.length+'</small></button>':'')+
   '</header>'+cardMarkup(matched[index])+
   '<button type="button" class="text-btn knowledge-more" data-do="browseKnowledge" data-val="">翻看经验库 →</button></section>';
 }
 function render(dishOrDishes,fallback=''){
  const dishes=plainDishes(dishOrDishes);
  return '<div data-knowledge="'+escape(JSON.stringify(dishes))+'">'+(contextual(dishes)||fallback)+'</div>';
 }
 function chooseFrom(button){
  const holder=button.closest('[data-knowledge]');
  if(!holder)return;
  context=readContext(holder);contextOnly=true;category='all';ingredient='';query='';
 }
 function searchTerms(value){
  const clean=value.trim().toLowerCase().replace(/[？?，,。！!]/g,'').replace(/怎么|如何|可以|为什么|怎样|一下|才会|不容易/g,' ').trim();
  return clean.split(/\s+/).filter(Boolean);
 }
 function score(card,terms){
  const food=card.match.items.map(id=>foods[id].name+' '+(aliases[id]||'')).join(' ');
  const fields=[card.question,card.advice,card.limit,food,(card.keywords||[]).join(' '),categories[card.category]];
  return terms.reduce((total,term)=>{
   const candidates=term.length>=4?[term,...Array.from({length:term.length-1},(_,i)=>term.slice(i,i+2))]:[term];
   return total+candidates.reduce((hits,word,i)=>hits+fields.reduce((n,f,j)=>n+(f.toLowerCase().includes(word)?(j===0||j===3?3:1):0),0)*(i===0?3:1),0);
  },0);
 }
 function results(){
  if(status==='loading')return '<p class="knowledge-empty">正在打开经验库…</p>';
  if(status==='failed')return '<p class="knowledge-empty">经验库暂时打不开。请刷新再试。</p>';
  const pool=contextOnly?suited(context):cards,terms=searchTerms(query);
  const shown=pool.filter(c=>inCategory(c,category)&&(!ingredient||c.match.items.includes(ingredient)))
   .map(card=>({card,rank:score(card,terms)}))
   .filter(item=>!terms.length||item.rank>0).sort((a,b)=>b.rank-a.rank);
  if(!shown.length){
   const link=query.trim()?'<a href="https://www.zhihu.com/search?type=content&amp;q='+encodeURIComponent(query.trim())+'" target="_blank" rel="noopener noreferrer">去知乎搜这个问题 ↗</a>':'';
   return '<p class="knowledge-empty">这个筛选下还没有收录经验。可以换个食材或分类。 '+link+'</p>';
  }
  const counts='<p class="knowledge-count">找到 '+shown.length+' 条经验</p>';
  return counts+'<div class="knowledge-list">'+shown.map(({card})=>cardMarkup(card,true)).join('')+'</div>';
 }
 function categoryList(){
  const pool=contextOnly?suited(context):cards;
  return Object.entries(categories).map(([id,label])=>{
   const total=pool.filter(c=>inCategory(c,id)).length;
   return '<button type="button" data-knowledge-category="'+id+'" aria-pressed="'+(id===category)+'">'+label+' <small>'+total+'</small></button>';
  }).join('');
 }
 function page(){
  return '<header class="page-heading"><div><h1 tabindex="-1">看山的做菜经验</h1><p>查食材、火候和下锅顺序，顺手翻翻知乎答主是怎么做的。</p></div></header>'+
   '<div class="sweet-tabs"><button class="secondary" data-do="browsePublic">查公开食谱</button><a class="secondary artbook-link" href="菜品图鉴.html">菜品图鉴</a><a class="secondary" href="#room">逛手绘厨房</a><button class="secondary" data-do="labBrowse">试用 12 张调味卡</button></div>'+ 
   '<div class="knowledge-layout"><aside class="knowledge-sidebar" aria-label="经验分类">'+categoryList()+'</aside>'+
   '<section class="knowledge-pane"><div class="knowledge-filters">'+
   '<label>问看山<input type="search" data-knowledge-query placeholder="比如：豆腐煎之前怎么办" value="'+escape(query)+'"></label>'+
   '<label>食材<select data-knowledge-ingredient><option value="">全部食材</option>'+
   Object.entries(window.KitchenPantry.groups).filter(([id])=>id!=='all').map(([aisle,label])=>'<optgroup label="'+label+'">'+Object.entries(foods).filter(([id])=>window.KitchenPantry.aisle(id)===aisle).map(([id,f])=>'<option value="'+id+'" '+(id===ingredient?'selected':'')+'>'+f.name+'</option>').join('')+'</optgroup>').join('')+
   '</select></label>'+(context.length?'<label class="knowledge-scope"><input type="checkbox" data-knowledge-scope '+(contextOnly?'checked':'')+'> 只看当前做法</label>':'')+'</div>'+
   '<div id="knowledge-results" aria-live="polite">'+results()+'</div></section></div>';
 }
 function updateResults(){
  const target=document.querySelector('#knowledge-results');
  if(target)target.innerHTML=results();
  const sidebar=document.querySelector('.knowledge-sidebar');
  if(sidebar){
   const focused=document.activeElement?.dataset.knowledgeCategory;
   sidebar.innerHTML=categoryList();
   if(focused)sidebar.querySelector('[data-knowledge-category="'+focused+'"]')?.focus();
  }
 }
 document.addEventListener('click',event=>{
  const next=event.target.closest('[data-knowledge-next]');
  if(next){
   const holder=next.closest('[data-knowledge]'),dishes=readContext(holder);
   const index=(Number(holder.dataset.index||0)+1)%suited(dishes).length;
   holder.dataset.index=index;holder.innerHTML=contextual(dishes,index);
   holder.querySelector('[data-knowledge-next]')?.focus({preventScroll:true});return;
  }
  const filter=event.target.closest('[data-knowledge-category]');
  if(filter){category=filter.dataset.knowledgeCategory;updateResults()}
 });
 document.addEventListener('input',event=>{
  if(event.target.matches('[data-knowledge-query]')){query=event.target.value;updateResults()}
 });
 document.addEventListener('change',event=>{
  const input=event.target;
  if(input.matches('[data-knowledge-ingredient]')){ingredient=input.value;updateResults()}
  if(input.matches('[data-knowledge-scope]')){contextOnly=input.checked;updateResults()}
 });
 async function loadKnowledge(){
  if('file:'==='file:'||window.KitchenPortable?.knowledge)return window.KitchenPortable.knowledge;
  const local=async name=>{
   const response=await fetch(new URL('knowledge/'+name,script.src));
   if(!response.ok)throw Error('Knowledge collection unavailable');
   return response.json();
  };
  const [knowledge,reviews]=await Promise.all([local('techniques.zh-CN.json'),local('zhihu-review.zh-CN.json').catch(()=>({}))]);
  return {...knowledge,review:reviews.cards,sourceReview:reviews.sourceMap};
 }
 const ready=loadKnowledge()
  .then(data=>{
   for(const [id,review] of Object.entries(data.sourceReview||{})){
    const source=window.KitchenDesign.sourceMap[id];
    if(!source)continue;
    Object.assign(source,{review,title:review.title||source.title,url:review.url||source.url,readUrl:review.readUrl||source.url});
    if(review.author)source.author=review.author;
   }
   cards=[...data.cards,...window.KitchenLibraryData.dessertTips,...(window.KitchenAgentTools?.additions||[])].map(c=>window.KitchenAgentTools.reviewCard(c,data.review||{}));const authors=new Map();
   for(const source of [...Object.values(data.sourceReview||{}),...Object.values(window.KitchenDesign.sourceMap||{})]){
    const key=answerKey(source.url);if(key&&source.author)authors.set(key,source.author);
   }
   for(const c of cards){
    [c.dish,c.technique]=labels[c.id]||['',''];
    if(c.source&&!c.source.author)c.source.author=authors.get(answerKey(c.source.url))||'';
   }status='ready';
   for(const holder of document.querySelectorAll('[data-knowledge]')){
    const html=contextual(readContext(holder));if(html)holder.innerHTML=html;
   }
   updateResults();
  }).catch(()=>{status='failed';updateResults()});
 // v20：知乎经验进到流程里。看山在你刚好做到那一步时带出对应的一条，能落到案板上的就给“照这个做”。
 const prepWords=[[/抓腌|腌一下|先腌|腌制/,'marinate'],[/焯水|先焯|焯一下|焯过/,'blanch'],[/撒盐|盐渍|杀水|腌出水|挤掉水/,'salt'],[/冲掉.{0,8}淀粉|冲去.{0,8}淀粉|泡水|洗掉淀粉/,'rinse'],[/煎定形|先煎一面|煎出一面|定形/,'brown'],[/去皮|烫皮|剥皮|浇烫|顺着撕掉/,'peel'],[/裹粉|薄粉|拍粉/,'coat']];
 function prepPatch(card,dish){
  const text=card.advice+' '+card.question;
  for(const id of card.match.items){
   const item=dish.items.find(i=>i.id===id),g=foods[id];if(!item||!g?.preps)continue;
   for(const [re,p] of prepWords){
    const opt=g.preps.find(x=>x.id===p);
    if(opt&&re.test(text)&&item.prep!==p)return {op:'set',id,field:'prep',value:p,label:g.name+'加一步「'+opt.name+'」'};
   }
  }
  return null;
 }
 function tipsFor(dish,focus){
  if(status!=='ready'||!dish?.items?.length)return [];
  return matching(dish.items).filter(c=>verified(c)&&c.review.templateSafe===true&&c.category!=='dessert'&&(!focus||c.match.items.includes(focus)))
   .map(card=>({card,patch:prepPatch(card,dish)}));
 }
 function searchLink(dish,needs=[]){
  const words=[...dish.items.map(i=>foods[i.id]?.name).filter(Boolean),...dish.items.slice(0,2).map(i=>foods[i.id]?.methods.find(m=>m.id===i.method)?.name).filter(Boolean),...needs].slice(0,6);
  return 'https://www.zhihu.com/search?type=content&q='+encodeURIComponent(words.join(' ')+' 家常做法');
 }
 // “记进做法”：选中的经验写进对应那一步，看做法和下厨模式里都能看到。
 const DSource=id=>window.KitchenDesign.sourceMap[id]?.url;
 function eligible(d,plan){
  const normalize=name=>String(name||'').replace(/西红柿/g,'番茄').replace(/炒鸡蛋/g,'炒蛋').replace(/清炒上海青/g,'炒青菜').replace(/^家常[·・ ]*/,'').trim();
  const name=normalize(d.name||plan.name),base=(!d.name&&plan.flavorName&&name.startsWith(plan.flavorName))?name.slice(plan.flavorName.length):name;
  const method=d.technique;
  const same=c=>c.dish?[name,base].includes(normalize(c.dish)):!!method&&c.technique===method;
  return matching(d.items).filter(c=>same(c)&&verified(c)&&c.review.templateSafe===true&&followsRecipe(c,d));
 }
 function answerKey(url){
  try{const u=new URL(url);if(!/(^|\.)zhihu\.com$/.test(u.hostname))return '';
   const m=u.pathname.match(/\/(answer|ans|p|art)\/(\d+)\/?$/);return m?(['answer','ans'].includes(m[1])?'answer':'article')+'/'+m[2]:'';}catch{return '';}
 }
 function decorate(d,plan){
  if(status!=='ready'||!d.items?.length||d.sweet||d.bake)return plan;
  const candidates=eligible(d,plan),other=[],used=[],steps=plan.steps.map(s=>({...s}));
  if(d.source)for(const s of steps){if(s.source&&(!answerKey(d.source.url)||answerKey(DSource(s.source))!==answerKey(d.source.url)))delete s.source;}
  for(const c of candidates){
   if(d.source&&(!answerKey(d.source.url)||answerKey(c.source.url)!==answerKey(d.source.url))){other.push(c);continue;}
   if(d.origin||used.length>=2||(Array.isArray(d.tips)&&!d.tips.includes(c.id)))continue;
   const names=c.match.items.map(id=>foods[id].name);
   let at=steps.findIndex(s=>names.some(n=>(s.title+s.text).includes(n))&&(c.category!=='prep'||/洗|切|备料|准备/.test(s.title)));
   if(c.id==='tomato-egg-separate')at=steps.findIndex(s=>s.title==='番茄炒软出汁');
   if(at<0)continue;
   const ref={id:c.id,title:c.source.title,url:c.source.url,author:c.source.author,quote:c.quote};
   steps[at]={...steps[at],zhihu:ref,zhihuRefs:[...(steps[at].zhihuRefs||[]),ref]};used.push(c.id);
  }
  return {...plan,steps,zhihuTips:used,otherAnswers:other};
 }
 const inner=window.KitchenDesign.makePlan;
 window.KitchenDesign.makePlan=(d={},n=2)=>{const plan=inner(d,n);if(d.technique)return plan;if(d.source)return decorate(d,plan);
  // v32：这道菜旁边列出的知乎经验，自动写进对应那一步（盘菜）。用户手动选过的以手动为准。
  if(status!=='ready'||(d.vessel&&d.vessel!=='plate')||d.sweet||d.bake||d.origin||!d.items?.length)return plan;
  const auto=!Array.isArray(d.tips)
    ?eligible(d,plan).filter(c=>c.category!=='dessert'&&c.match.items.length).slice(0,2).map(c=>c.id):[];
  const ids=Array.isArray(d?.tips)?d.tips:auto;
  if(!ids.length||status!=='ready'||!Array.isArray(plan?.steps))return plan;
  const steps=plan.steps.map(x=>({...x})),used=[];
  for(const id of ids){
   const card=eligible(d,plan).find(c=>c.id===id);if(!verified(card)||card.review.templateSafe!==true||!followsRecipe(card,d))continue;
   const names=card.match.items.flatMap(id=>[foods[id].name,foods[id].cuts.find(c=>c.id===d.items.find(i=>i.id===id)?.cut)?.shape]).filter(Boolean);
   const has=s=>names.some(nm=>(s.title+s.text).includes(nm));
   const prepStep=s=>/准备|切|洗|备料|处理/.test(s.title);
   let at=steps.findIndex(s=>has(s)&&(card.category==='prep'?prepStep(s):!prepStep(s)&&!/采购|买|核对|合味上桌/.test(s.title)));
   if(card.id==='tomato-egg-separate')at=steps.findIndex(s=>s.title==='番茄炒软出汁');
   if(card.id==='egg-push-from-edge')at=steps.findIndex(s=>/蛋/.test(s.title)&&/推/.test(s.text));
   if(at<0)continue;
   if(steps[at].text.includes(card.advice))continue;
   const caption=card.source.title+(id==='egg-drizzle-into-soup'?' · 菊花脑蛋花汤':'');
   const evidence={id,url:card.source.url,title:caption,quote:card.quote};
   steps[at]={...steps[at],text:steps[at].text+'〔知乎经验 · '+caption+'〕'+card.advice.replace(/答主/g,card.source.author||'这篇回答'),zhihu:steps[at].zhihu||evidence,zhihuRefs:[...(steps[at].zhihuRefs||[]),evidence]};used.push(id);
  }
  return {...plan,steps,zhihuTips:used};};
 window.KitchenKnowledge={verifiedFor:eligible,decorate,agentCards:()=>cards,card:id=>cards.find(c=>c.id===id),render,page,chooseFrom,ready,references:dish=>matching(dish.items).filter(verified),tipsFor,prepPatch,searchLink,status:()=>status};
})();
