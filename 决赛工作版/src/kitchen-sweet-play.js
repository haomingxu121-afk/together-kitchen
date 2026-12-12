(() => {
'use strict';
const R=window.KitchenSweetRecipes, key='together-kitchen.sweet-collection.v1';
let memory={seen:{}};
function read(){
 try{const saved=JSON.parse(localStorage.getItem(key));if(saved?.seen && typeof saved.seen==='object')memory={seen:saved.seen};}catch{}
 return memory;
}
function record(spec){
 const s=R.clean(spec);if(!s)return;
 const data=read();data.seen[s.base+'-'+s.texture]=true;
 try{localStorage.setItem(key,JSON.stringify(data));}catch{}
}
function album(){
 const {seen}=read();
 const rows=Object.entries(R.bases).map(([id,b])=>'<article><b>'+b.short+'</b><div>'+b.texture.map((t,i)=>{
   const done=seen[id+'-'+i]===true;
   return '<button type="button" data-do="nav" data-val="sweet" data-ks-collect="'+id+'" data-texture="'+i+'" class="ks-collect '+(done?'is-lit':'')+'" aria-label="'+b.short+' '+t+' '+(done?'已做':'未做')+'"><span>'+window.KitchenSweetStudio.sectionView({...R.fresh(id),texture:i})+'</span>'+t+'<small>'+(done?'已做':'未做')+'</small></button>';
 }).join('')+'</div></article>');
 const count=Object.entries(R.bases).reduce((total,[id,b])=>total+b.texture.filter((_,i)=>seen[id+'-'+i]).length,0);
 return '<details class="ks-play-panel"><summary>甜品图鉴 · '+count+' / 33</summary><div class="ks-collection">'+rows.join('')+'</div></details>';
}
document.addEventListener('click',event=>{
 const button=event.target.closest?.('[data-ks-collect]');
 if(button)window.KitchenSweetStudio.select(button.dataset.ksCollect,Number(button.dataset.texture));
},true);
window.KitchenSweetPlay={album,record};
})();
