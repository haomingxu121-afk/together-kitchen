(() => {
'use strict';
const KB=window.KitchenKB, cards=window.KitchenLibraryData.actionCards, known=new Map(cards.map(c=>[KB.key(c),c]));
const KD=window.KitchenDesign;
function carrier(d){if(!d||d.vessel&&d.vessel!=='plate'||d.items?.length!==1)return null;
 const it=d.items[0],base=KB.dishes[it.id];return base&&base[1]===it.cut&&base[2]===it.method?it.id:null;}
function clean(raw,d){
 const id=carrier(d);if(!id||raw?.item!==id||!Array.isArray(raw.refs)||!raw.bowl?.amounts)return null;
 const amounts={};for(const [k,v] of Object.entries(raw.bowl.amounts))if(Object.hasOwn(KB.jars,k)&&Number.isFinite(v)&&v>0&&v<=1024)amounts[k]=v;
 if(!Object.keys(amounts).length)return null;
 const refs=[...new Set(raw.refs.filter(r=>known.has(r)))];
 const fraction=Number.isFinite(raw.fraction)?Math.max(0,Math.min(1,raw.fraction)):1;
 const steps=[];for(const ref of refs){for(const op of known.get(ref).apply.filter(o=>o.type==='insert_step')){
   const saved=raw.steps?.find?.(s=>s?.key===op.key);
   if(saved&&(!op.minutes||Number.isFinite(saved.minutes)))steps.push({...op,...(op.minutes?{minutes:Math.max(0,Math.min(60,saved.minutes))}:{})});
 }}
 return {item:id,bowl:{name:String(raw.bowl.name||'自调汁').slice(0,24),amounts},fraction,steps,refs};
}
const inner=KD.makePlan;
KD.makePlan=(d={},n=2)=>{
 const sc=clean(d.labSauce,d);if(!sc)return inner(d,n);
 const it=d.items[0],g=KD.ingredients[it.id],calm={...d,flavor:'light',seasonings:Object.fromEntries(Object.keys(KD.seasonings).map(k=>[k,0]))};
 delete calm.sauce;const base=inner(calm,n),veg=base.groceries.find(x=>x.name===g.name),scale=veg.qty/200;
 const rows=Object.entries(sc.bowl.amounts).map(([k,v])=>({name:({garlic:'大蒜',water:'饮用水',soy:'生抽',sugar:'糖'})[k]||KB.jars[k][0],qty:Math.round(v*scale*100)/100,unit:KB.jars[k][1]}));
 const prep={cucumber:'洗净拍开，切成一口大小，沥净表面水。',broccoli:'拆成小朵，焯熟后沥干。',eggplant:'切成粗细相近的条，蒸熟后沥去盘底积水。'}[it.id];
 const step=(title,text)=>({title,text,minutes:0});
 const steps=[...sc.steps.filter(x=>x.before==='prep').map(x=>step('核对用料',x.text)),step('先准备'+g.name,prep),step('调'+sc.bowl.name,rows.map(r=>r.name+' '+r.qty+' '+r.unit).join('、')+'。'),...sc.steps.filter(x=>x.before!=='prep').map(x=>step('用上的经验',x.text+(x.minutes?' 约 '+x.minutes+' 分钟后查看。':''))),step('拌匀上桌','本盘用这碗汁的 '+Math.round(sc.fraction*100)+'%，余下留在碗中。')];
 return {...base,name:d.name||sc.bowl.name+'拌'+g.name,flavorName:sc.bowl.name,groceries:[veg,...rows.filter(r=>r.name!=='饮用水')],steps,labSauce:sc,tips:[]};
};
let host=null;
function open(d,onApply){
 const id=carrier(d);const dlg=document.createElement('dialog');dlg.id='kb-lab';host=dlg;
 dlg.innerHTML='<div class="kb-closebar"><b>看山的调料台 · 12 张试配卡</b><button type="button" class="quiet">返回厨房</button></div><iframe title="可操作的调味知识卡"></iframe>';
 document.body.append(dlg);const frame=dlg.querySelector('iframe');frame.srcdoc=window.previewWorkshop.replace('location.hash',JSON.stringify(id?'#dish='+id:''));dlg.querySelector('button').onclick=()=>dlg.close();
 function receive(ev){if(ev.source!==frame.contentWindow||ev.data?.type!=='use-kitchen-bowl'||!id)return;
  const sc=clean(ev.data.snapshot,d);if(!sc)return;dlg.close();onApply?.(sc);
 }
 window.addEventListener('message',receive);dlg.addEventListener('close',()=>{window.removeEventListener('message',receive);dlg.remove();host=null;},{once:true});dlg.showModal();
}
window.KitchenExperience={open,clean,carrier};
})();
