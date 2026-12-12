// 看山挑战 · 分享：把一盘菜和它所在的关卡编进链接（#diy=…），朋友打开后在自己的浏览器里重新打分。
// 链接里只放“菜”本身，不放分数：分数永远由打开的人本地重算，改链接也骗不了星星。
// 部署了 Worker 并绑定 KV 时，可以换成短链接（#diy=s.xxxxxxxx），没有就用长链接。纯函数 + 两个可选的网络调用。
(() => {
'use strict';
const VERSION=1,MAX=4096;
const b64e=s=>{const bytes=new TextEncoder().encode(s);let bin='';bytes.forEach(b=>bin+=String.fromCharCode(b));return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const b64d=s=>{const bin=atob(s.replace(/-/g,'+').replace(/_/g,'/'));return new TextDecoder().decode(Uint8Array.from(bin,c=>c.charCodeAt(0)))};
const short=(s,n)=>String(s??'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n);

// 压成最短的样子：items 用 [id, method]，空的字段不写
function pack({level,dish,steps,from,day,dailyVersion}){
 const d=dish||{};
 const o={v:VERSION,d:{c:d.vessel||'plate',i:(d.items||[]).map(x=>[x.id,x.method])}};
 const j=Object.entries(d.jars||{}).filter(([,n])=>n>0);if(j.length)o.d.j=Object.fromEntries(j);
 if(d.sweets?.length)o.d.s=d.sweets;
 if(d.heat)o.d.h=1;
 if(level)o.l=level;
 if(/^\d{4}-\d{2}-\d{2}$/.test(day||''))o.day=day;
 if(o.day&&dailyVersion===2)o.dv=2;
 if(Number.isFinite(steps)&&steps>0)o.n=steps|0;
 const f=short(from,12);if(f)o.f=f;
 return o;
}
function unpack(o){
 if(o?.v===4&&o.kind==='order'&&Array.isArray(o.d)&&[3,4].includes(o.d.length)){
  const [title,description,foods,jars]=o.d,order={version:4,title,description,foods,...(o.d.length===4?{jars}:{}),answer:o.a,...(o.s==='seasonings'?{scope:o.s}:{})};
  return window.KitchenFriendRules.referenceError(order)?null:{order};
 }
 if(o?.v===3&&o.kind==='order'&&Array.isArray(o.d)&&o.d.length===3){
  const [title,description,foods]=o.d;
  try{return {order:window.KitchenFriendRules.generate({title,description,foods})}}catch{return null}
 }
 if(o?.v===2&&o.kind==='order'&&(o.order?.version==null||o.order.version===2)&&typeof window!=='undefined'&&window.KitchenFriendOrder&&!window.KitchenFriendOrder.validate(o.order))return {order:o.order};
 if(!o||o.v!==VERSION||typeof o.d!=='object')return null;
 const items=(Array.isArray(o.d.i)?o.d.i:[]).slice(0,12).filter(Array.isArray).map(([id,method])=>({id:short(id,24),method:short(method,24)}));
 const jars={};for(const [k,n] of Object.entries(o.d.j||{}).slice(0,20))if(Number.isFinite(n))jars[short(k,24)]=n;
 const dish={vessel:short(o.d.c,8)||'plate',items,jars,sweets:(Array.isArray(o.d.s)?o.d.s:[]).slice(0,6).map(s=>short(s,24)),heat:!!o.d.h};
 return {...(/^\d{4}-\d{2}-\d{2}$/.test(o.day||'')?{day:o.day,...(o.dv===2?{dailyVersion:2}:{})}:{}),level:typeof o.l==='string'&&/^\d-\d$/.test(o.l)?o.l:null,dish,steps:Number.isFinite(o.n)?Math.max(0,Math.min(999,o.n|0)):0,from:short(o.f,12)};
}
function encode(share){return b64e(JSON.stringify(pack(share)))}
function decode(code){
 try{
  if(typeof code!=='string'||!code||code.length>MAX||!/^[A-Za-z0-9_-]+$/.test(code))return null;
  return unpack(JSON.parse(b64d(code)));
 }catch{return null}
}
const isShort=code=>/^s\.[A-Za-z0-9]{6,16}$/.test(code||'');

// ---------- 可选：短链接（需要 Worker + KV，见 worker/README.md） ----------
// 第一次发现没有接口（静态托管返回 404/405/501）就记住，这次打开页面不再请求
let dead=false;
const gone=res=>{if([404,405,501].includes(res.status))dead=true;return dead};
function api(){
 const c=window.KITCHEN_AI||{};
 if(dead||c.disabled)return null;
 if(c.endpoint)return c.endpoint.replace(/\/api\/kanshan\/?$/,'');
 return typeof location!=='undefined'&&'file:'.startsWith('http')?'':null;
}
async function withTimeout(url,opt,ms=5000){
 const ctrl=new AbortController(),t=setTimeout(()=>ctrl.abort(),ms);
 try{return await fetch(url,{...opt,signal:ctrl.signal})}finally{clearTimeout(t)}
}
// 换短链接：失败就返回 null，调用方用长链接
async function shorten(code){
 const base=api();if(base===null||(window.KITCHEN_AI||{}).share===false||link('').startsWith('#'))return null;
 try{
  const res=await withTimeout(base+'/api/share',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code})});
  if(!res.ok){gone(res);return null}const data=await res.json();
  return typeof data?.id==='string'&&/^[A-Za-z0-9]{6,16}$/.test(data.id)?'s.'+data.id:null;
 }catch{return null}
}
async function expand(shortCode){
 const base=api();if(base===null||!isShort(shortCode))return null;
 try{
  const res=await withTimeout(base+'/api/share/'+shortCode.slice(2),{method:'GET'});
  if(!res.ok)return null;const data=await res.json();
  return typeof data?.code==='string'?data.code:null;
 }catch{return null}
}
// 看山现想一句评语：只接受 4–48 个字的一句话，不带链接和标签；不合格就当没有
const okLine=t=>typeof t==='string'&&(t=t.replace(/\s+/g,' ').trim(),t.length>=4&&t.length<=48&&!/https?:|www\.|[<>{}]/i.test(t));
async function comment(body){
 const base=api();if(base===null)return null;
 try{
  const res=await withTimeout(base+'/api/diy-comment',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)},6000);
  if(!res.ok){gone(res);return null}const data=await res.json();
  const t=String(data?.line??'').replace(/\s+/g,' ').trim().replace(/^[“"「]|[”"」]$/g,'');
  return okLine(t)?t:null;
 }catch{return null}
}
function link(code){
 const placed=typeof location!=='undefined' && /^https?:$/.test('file:') && !['localhost','127.0.0.1','[::1]'].includes(location.hostname);
 const base=placed?location.origin+location.pathname:'';
 return base+'#diy='+code;
}
const encodeOrder=order=>b64e(JSON.stringify(order.version===4?
 {v:4,kind:'order',d:[order.title,order.description,order.foods,...(order.jars===undefined?[]:[order.jars])],a:order.answer,...(order.scope==='seasonings'?{s:'seasonings'}:{})}:order.version===3?
 {v:3,kind:'order',d:[order.title,order.description,order.foods]}:{v:2,kind:'order',order}));
const api_={encode,encodeOrder,decode,pack,unpack,isShort,shorten,expand,comment,okLine,link,apiBase:api,MAX};
if(typeof window!=='undefined')window.KitchenDiyShare=api_;
if(typeof module!=='undefined')module.exports=api_;
})();
