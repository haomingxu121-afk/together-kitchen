// Interactive crop ledger, recipe notebook and personal cooking notes.
(() => {
'use strict';
const J=window.KitchenJournal,KD=window.KitchenDesign;
const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const control=(action,label,value='')=>'<button type="button" class="secondary" data-story="'+action+'" data-value="'+esc(value)+'">'+esc(label)+'</button>';
const rowKey=r=>String(r.id||r.t+'-'+r.name);
const recipe=r=>r.recipe||{name:r.name,items:r.items,vessel:r.vessel,flavor:r.flavor,addins:r.addins};
const validURL=url=>window.KitchenZhihu?.sourceURL?.(url)||'';
const getURL=r=>validURL(r?.recipe?.source?.url||r?.url||'');
let dlg=null,monthPicture=null;
function open(title,body){
 if(!dlg){dlg=document.createElement('dialog');dlg.className='meal-story-dialog';dlg.setAttribute('aria-labelledby','meal-story-title');document.body.append(dlg);dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});}
 dlg.innerHTML='<header><h2 id="meal-story-title">'+esc(title)+'</h2>'+control('close','关闭')+'</header><div class="meal-story-body">'+body+'</div>';
 if(!dlg.open)dlg.showModal();
}
function garden(id){
 const matches=J.list().filter(r=>r.items.some(i=>i.id===id)).reverse();
 if(!KD.ingredients[id])return;
 open(KD.ingredients[id].name+'的菜园账本','<p>和看山一起用'+esc(KD.ingredients[id].name)+'做过 '+matches.length+' 道。</p><ul>'+matches.map(r=>'<li><span>'+esc(r.name)+'</span>'+control('again','再做一次',rowKey(r))+'</li>').join('')+'</ul>');
}
function seasonal(){
 const term=window.KitchenSeasons?.term?.()?.name||'';
 const id=J.seasonalCropIDs()[0];
 return '<div class="jr-season season-basket"><span>'+esc(term)+'的菜篮 · '+esc(KD.ingredients[id].name)+'</span>'+control('season','放上案板',id)+'</div>';
}
function sources(){
 const grouped=new Map();
 function entry(url,d){
  const key=JSON.stringify([url,d.source?.dishName||d.name||'']);
  if(!grouped.has(key))grouped.set(key,{key,url,d,rows:[]});
  return grouped.get(key);
 }
 for(const d of window.KitchenRoom?.sourceRecipes?.()||[]){const url=validURL(d.source?.url);if(url)entry(url,d);}
 for(const r of J.list().slice().reverse()){const url=getURL(r);if(url)entry(url,recipe(r)).rows.push(r);}
 return [...grouped.values()];
}
function sourceBook(){
 const list=sources();
 return '<details class="jr-source-book"><summary>我的知乎菜谱本 · '+list.length+' 道</summary>'+
 (list.length?'<ul>'+list.map(r=>'<li>'+control('source',r.d.source?.dishName||r.d.name||r.d.source?.title||'打开菜谱',r.key)+'<small>'+ (r.rows.length?'做过 '+r.rows.length+' 次':'已导入')+'</small></li>').join('')+'</ul>':'<p>从知乎带一道菜进备菜台，原文和你做过的版本都会收在这里。</p><button type="button" class="secondary" data-do="nav" data-val="zhcook">从知乎找一道</button>')+'</details>';
}
function changes(d){
 const old=d.source?.snapshot;
 if(!old)return '这份旧记录没有导入时的配方可供比较。';
 const now=window.KitchenSourceUI?.snapshot(d);
 if(old===now)return '保留了导入时的食材、刀工和调味。';
 const byId=s=>Object.fromEntries(s.split(';').slice(2).map(q=>q.split('/')).filter(q=>KD.ingredients[q[0]]).map(q=>[q[0],q]));
 const before=byId(old),after=byId(now),edits=[];
 for(const id of Object.keys(before))if(!after[id])edits.push('去掉了'+KD.ingredients[id].name);
 for(const [id,it] of Object.entries(after)){
  const g=KD.ingredients[id],was=before[id];if(!was){edits.push('加了'+g.name);continue;}
  if(was[1]!==it[1])edits.push(g.name+'改成'+(g.cuts.find(x=>x.id===it[1])?.name||'另一种切法'));
  if(was[2]!==it[2])edits.push(g.name+'改用'+(g.methods.find(x=>x.id===it[2])?.name||'另一种做法'));
  if(was[3]!==it[3]||was[4]!==it[4])edits.push('调整了'+g.name+'的处理或用量');
 }
 return edits.length?edits.join('，')+'。':'调整过器皿、加料或整道调味。';
}
function sourceInfo(key){
 const one=sources().find(x=>x.key===key);if(!one)return;
 const {d,url,rows}=one,original=d.origin?window.KitchenSourceUI.recipe(window.KitchenLocalEngine.originalPlan(d,2)):'<p>已保存菜名和食材，原文步骤可以通过下方链接核对。</p>';
 open(d.source?.dishName||d.name||'知乎菜谱','<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">知乎原文 · '+esc(d.source?.title||'打开链接')+' ↗</a>'+original+'<h3>我的制作记录</h3>'+
 (rows.length?'<ul>'+rows.map(r=>'<li><div>'+esc(r.name)+'<p>'+esc(changes(recipe(r)))+'</p></div>'+control('again','再做一次',rowKey(r))+control('note','写回知乎',rowKey(r))+'</li>').join('')+'</ul>':'<p>已导入，开饭后会记下这一版。</p>')+control('adopt','用导入的版本再做',key));
}
const storedNoteKey='together-kitchen.recipe-notes.v1';
const getNotes=()=>{try{return JSON.parse(localStorage.getItem(storedNoteKey))||{};}catch{return {}}};
function note(id){
 const row=J.list().find(r=>rowKey(r)===id),url=getURL(row);if(!row||!url)return;
 const d=recipe(row);
 const taste=window.KitchenDine?.classify(d,row.people||1);
 const reaction=window.KitchenDine?.reactions?.[taste]?.label||'';
 const notes=getNotes();
 const text=Object.hasOwn(notes,id)?notes[id]:'我照着「'+(d.source?.title||row.name)+'」做了'+row.name+'。\n'+changes(d)+
  (reaction?'\n游戏里，看山试吃时的反应是「'+reaction+'」。':'')+
  (row.tasteNote?'\n我的饭后反馈是「'+row.tasteNote+'」。':'')+'\n\n做得满意的地方：\n下次想调整的地方：\n\n原文：'+url;
 const ui=window.KanshanCopyPack.uiCopy.writeBack,E=window.KitchenLocalEngine,delta=E.comparison(d,row),blind=E.blindCode(d);
 if(d.source?.snapshot&&d.source.snapshot!==window.KitchenSourceUI.snapshot(d)&&!delta.edits.some(e=>e.kind==='seasoning'))delta.edits.push({origin:'导入时的处理方式',mine:changes(d)});
 const compare='<section class="write-back"><h3>'+esc(ui.cardTitle)+'</h3>'+
 (delta.edits.length?'<table><thead><tr><th>'+ui.originCol+'</th><th>'+ui.mineCol+'</th></tr></thead><tbody>'+delta.edits.map(x=>'<tr><td>'+esc(x.origin)+'</td><td>'+esc(x.mine)+'</td></tr>').join('')+'</tbody></table>':'')+
 (!delta.known?'<p>旧记录未保存导入时的调料用量。</p>':!delta.edits.length?'<p>'+ui.diffEmpty+'</p>':'')+
 '<p>调料用量按两人份比较。</p></section>';
 const challenge='<section class="writeback-challenge"><h3>'+ui.challengeCtaTitle+'</h3><p>'+ui.challengeCtaDesc+'</p>'+
 (blind.code?'<label>盲猜我改了哪一味<textarea readonly id="story-code" rows="2">'+esc(blind.code)+'</textarea></label>'+control('copyBlind',ui.copyCodeButton):'<p>'+esc(blind.error)+'</p>')+'</section>';
 open('写回知乎：'+row.name,compare+challenge+'<label>我的实做笔记<textarea id="story-note" data-id="'+esc(id)+'" rows="7" maxlength="3000">'+esc(text)+'</textarea></label><p>按真实体验补上口感和得失，再复制到原文下发表。</p><div>'+control('copy','复制笔记')+' <a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">打开知乎原文 ↗</a></div><p role="status" data-note-status></p>');
}
function monthStats(){
 const now=new Date(),rows=J.list().filter(r=>{const d=new Date(r.t);return d.getFullYear()===now.getFullYear()&&d.getMonth()===now.getMonth();});
 const counts=new Map();for(const r of rows)for(const i of r.items)counts.set(i.id,(counts.get(i.id)||0)+1);
 const top=[...counts].sort((a,b)=>b[1]-a[1])[0];
 const g=J.garden(),crops=[...g.back,...g.front].filter(p=>p.count>0);
 return {label:now.getFullYear()+' 年 '+(now.getMonth()+1)+' 月',dishes:rows.length,top:top&&top[1]>=2?(KD.ingredients[top[0]]?.name||top[0])+' · '+top[1]+' 次' :'暂未重复使用',crops:crops.length,links:new Set(rows.map(getURL).filter(Boolean)).size};
}
function month(){
 const m=monthStats(),canvas=document.createElement('canvas');canvas.width=900;canvas.height=620;const g=canvas.getContext('2d');
 g.fillStyle='#fbf5e7';g.fillRect(0,0,900,620);g.fillStyle='#294d3c';g.fillRect(0,0,900,126);g.font='bold 42px serif';g.fillStyle='#fff8de';g.fillText('一起厨房 · 我的月度回顾',48,77);g.fillStyle='#355642';g.font='30px sans-serif';g.fillText(m.label,50,193);
 const lines=['一起上桌 '+m.dishes+' 道菜','最常用的食材：'+m.top,'当前菜园生长着 '+m.crops+' 种作物','本月做过的菜来自 '+m.links+' 篇知乎原文'];g.font='30px sans-serif';lines.forEach((line,i)=>g.fillText(line,58,275+i*76));monthPicture=canvas.toDataURL('image/png');
 open('月度回顾卡','<img class="jr-month-image" alt="'+esc(m.label+'；'+lines.join('；'))+'" src="'+monthPicture+'">'+control('download','保存分享图'));
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-story]');if(!b)return;const k=b.dataset.story,v=b.dataset.value;
 if(k==='close'){dlg?.close();return;}if(k==='crop'){garden(v);return;}if(k==='month'){month();return;}
 if(k==='source'){sourceInfo(v);return;}if(k==='note'){note(v);return;}
 if(k==='copy'||k==='copyBlind'){const box=dlg.querySelector(k==='copy'?'#story-note':'#story-code'),st=dlg.querySelector('[data-note-status]');try{await navigator.clipboard.writeText(box.value);st.textContent=k==='copy'?'笔记已复制。':'盲猜挑战码已复制。';}catch{box.focus();box.select();st.textContent='已选中文字，可按复制键。';}return;}
 if(k==='download'&&monthPicture){const a=document.createElement('a');a.download='一起厨房-'+monthStats().label+'-月度回顾.png';a.href=monthPicture;a.click();return;}
 let dish;
 if(k==='again'){const row=J.list().find(r=>rowKey(r)===v);if(row)dish=recipe(row);}
 if(k==='adopt')dish=sources().find(r=>r.key===v)?.d;
 if(k==='season'){const g=KD.ingredients[v];if(g)dish={items:[{id:v,cut:g.cuts[0].id,method:g.methods[0].id,prep:'none'}]};}
 if(dish){dlg?.close();window.KitchenRoom.adoptDish(dish,'放上案板了，接着做。');}
});
document.addEventListener('input',e=>{if(e.target.id!=='story-note')return;try{const notes=getNotes();notes[e.target.dataset.id]=e.target.value.slice(0,3000);localStorage.setItem(storedNoteKey,JSON.stringify(notes));}catch{}});
window.KitchenMealStories={garden,seasonal,sourceBook,month,monthStats,note,control,rowKey};
})();
