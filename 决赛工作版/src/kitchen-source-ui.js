// Imported directions and their provenance are added after all other recipe planners.
(() => {
'use strict';
const KD=window.KitchenDesign;
const previous=KD.makePlan;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function snapshot(dish) {
  const parts=(dish.items||[]).map(i=>[i.id,i.cut,i.method,i.prep||'none',i.amount??''].join('/')).sort();
  const extras=[];
  for(const [key,val] of Object.entries(dish.seasonings||{}).sort(([a],[b])=>a.localeCompare(b)))extras.push(key+'='+val);
  for(const mix of KD.boardFlavorings(dish))extras.push(mix.kind+'/'+(mix.item||'')+'/'+mix.ingredients.map(g=>g.id+'='+g.amount).sort().join(','));
  if(dish.addins?.length)extras.push(...[...dish.addins].sort());
  return [dish.vessel||'plate',dish.flavor||'',...parts,...extras].join(';');
}
function sourceLink(origin,label) {
  const url=window.KitchenZhihu.sourceURL(origin.url);
  return url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>':'';
}
function kind(dish) {
  if(dish.technique)return dish.technique==='braise';
  if(window.KitchenVessel.vesselOf(dish)!=='pot')return false;
  if(dish.origin?.kind==='汤')return false;
  if(dish.flavor==='braise')return true;
  if(['炖菜','烧菜'].includes(dish.origin?.kind))return true;
  const name=(dish.name||'').replace(/汤汁|汤底|高汤|原汤|汤水/g,'');
  return /炖|烧|焖|卤/.test(name)&&!/[汤羹]/.test(name);
}
function minutes(text) {
  const m=String(text).match(/(\d+(?:\.\d+)?)\s*(?:到|至|-|～|~)?\s*(\d+(?:\.\d+)?)?\s*(分钟|小时)/);
  if(!m)return 0;
  return Math.round(Number(m[2]||m[1])*(m[3]==='小时'?60:1));
}
function missing(from,to) {
  return {gap:true,minutes:0,title:to===Infinity?'后续步骤':from===to?'第 '+from+' 步':'第 '+from+'–'+to+' 步',text:'这段内容没有收录，请到原文查看。'};
}
KD.makePlan=(d={},n=2)=>{
  const p=previous(d,n);
  if(!d.source||!window.KitchenZhihu.sourceURL(d.source.url))return p;
  const o=window.KitchenOrigin.clean(d.origin);
  if(!o)return {...p,sourceFallback:{url:d.source.url,basis:d.source.basis}};
  const steps=[];let next=1;
  for(const s of o.steps){
    if(o.numbered&&s.n>next)steps.push(missing(next,s.n-1));
    steps.push({title:s.title,text:s.text,quote:o.path==='model'?s.quote:'',origin:o.numbered?s.n:true,minutes:minutes(s.text)});
    next=s.n+1;
  }
  if(o.partial)steps.push(missing(next,Infinity));
  const ids=(d.items||[]).map(i=>i.id).sort().join('/');
  const stale=d.source.snapshot?snapshot(d)!==d.source.snapshot:!!(o.ids.length&&ids!==[...o.ids].sort().join('/'));
  const partial=steps.some(s=>s.gap);
  const timedMinutes=steps.reduce((sum,s)=>sum+s.minutes,0);
  const minutesComplete=!partial&&steps.every(s=>s.minutes>0);
  return {...p,minutes:minutesComplete?timedMinutes:0,steps,kitchenSteps:p.steps,kanshan:[...new Set(o.techniques.map(t=>t.tip).filter(Boolean))],
    flavorName:o.flavor||p.flavorName,origin:{author:o.author||d.source.author||'',flavor:o.flavor,kind:o.kind,
      coverage:window.KitchenOrigin.coverage(o,o.path==='pasted'?'pasted':'excerpt'),path:o.path,count:o.steps.length,timedMinutes,partial,stale,url:d.source.url,title:d.source.title}};
};
function stepNote(step) {
  if(step.gap)return '原文缺步';
  return typeof step.origin==='number'?'原文第 '+step.origin+' 步':'按原文整理';
}
function recipe(p) {
  const o=p.origin;
  const provenance=o.path==='pasted'?'取自你粘贴的片段':o.path==='model'?'知乎回答 · 按原文依据整理':'知乎回答摘要';
  const steps=p.steps.map(s=>'<li'+(s.gap?' class="source-gap"':'')+'><small>'+esc(stepNote(s))+'</small><strong>'+esc(s.title)+'</strong><p>'+esc(s.text)+(s.gap?' '+sourceLink(o,'查看原文'):'')+'</p>'+(s.quote?'<details><summary>对应原句</summary><blockquote>'+esc(s.quote)+'</blockquote></details>':'')+'</li>').join('');
  return '<section class="origin-recipe"><p>'+esc(provenance)+(o.author?' · '+esc(o.author):'')+' · '+sourceLink(o,o.title||'查看来源')+'</p>'+
    (o.stale?'<p class="source-warning">你调整了这道菜，原文里的食材、调味或操作可能与当前版本不同。</p>':'')+
    (o.coverage.numbered?'<p>本次收录的原文编号：'+esc(o.coverage.seen.join('、'))+'。完整步骤可在原文核对。</p>':'')+(o.partial?'<p>有步骤未读全。开始下厨前可先到原文核对。</p>':'')+'<ol class="recipe-steps">'+steps+'</ol>'+
    (p.kanshan.length?'<h4>看山补充</h4><ul>'+p.kanshan.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':'')+
    '<p>'+esc(p.measureNote||'材料清单按人数估算。原文未给出的用量均为厨房估量。')+'</p>'+
    (p.kitchenSteps?.length?'<details><summary>厨房模板做法</summary><ol>'+p.kitchenSteps.map(t=>'<li><b>'+esc(t.title)+'</b> '+esc(t.text)+'</li>').join('')+'</ol></details>':'')+'</section>';
}
window.KitchenStew=kind;
function templateReferences(p){
 const rows=p.braiseSources||[];
 if(!rows.length)return '';
 return '<details class="origin-recipe"><summary>红烧模板参考了哪些做法</summary>'+rows.map(row=>'<p>'+sourceLink(row,row.title)+'</p>'+(row.quote?'<blockquote>'+esc(row.quote)+'</blockquote>':'')+'<p>'+esc(row.note)+'</p>').join('')+'</details>';
}
function stepSources(step){
 const sources=step.zhihuRefs||[];
 return sources.map(s=>'<details class="source-step-proof"><summary>知乎经验依据</summary><blockquote>'+esc(s.quote)+'</blockquote>'+sourceLink(s,[s.author,s.title].filter(Boolean).join(' · '))+'</details>').join('');
}
window.KitchenSourceUI={recipe,snapshot,stepNote,sourceLink,templateReferences,stepSources};
})();
