// Public content only. Protocol and field names follow Zhihu's official S3 HTTP reference.
const origin = 'https://developer.zhihu.com';
const stores = new WeakMap();
const IMPORT_EXCERPT_LIMIT=12000;
const plain = (s,limit=800) => String(s||'').replace(/<br\b[^>]*>|<\/?(?:p|li|div|h[1-6])\b[^>]*>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&nbsp;/g,' ').replace(/\n(?:[ \t]*\n)+/g,'\n').trim().slice(0,limit);
function answerText(value) {
  return String(value || '').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1')
    .replace(/(?:https?:\/\/|www\.)[^\s)）\]】，。；】<>]*/gi,'')
    .replace(/[（(]\s*[)）]/g,'').replace(/[ \t]{2,}/g,' ').trim();
}
function failure(status,message) { return Object.assign(new Error(message),{status}); }
function topic(q) {
  if (typeof q!=='string' || !q.trim() || q.length>800) throw failure(400,'请输入 1 至 800 字的查询。');
  return q.trim();
}
function sourceUrl(input) {
  try {
    const u=new URL(input);
    if (u.protocol==='https:' && !u.username && !u.password && !u.port &&
      ['www.zhihu.com','zhihu.com','zhuanlan.zhihu.com','m.zhihu.com'].includes(u.hostname) &&
      /^\/(?:tardis\/(?:bd\/ans|(?:bd|zm)\/art)\/\d+|question\/\d+(?:\/answer\/\d+)?|answer\/\d+|p\/\d+|pin\/\d+)\/?$/.test(u.pathname)) return u;
  } catch {}
  return null;
}
function identity(url) {
  const p=url.pathname.replace(/\/$/,'');
  const short=p.match(/^\/tardis\/(?:zm|bd)\/art\/(\d+)$/); if(short)return '/p/'+short[1];
  const a=p.match(/\/(?:answer|ans)\/(\d+)$/);
  return a?'answer/'+a[1]:p;
}
function items(response) { return Array.isArray(response?.Data?.Items)?response.Data.Items:[]; }
// 导入较长合集时保留后面的菜，日常搜索结果保持紧凑。
function source(item, title='', limit=800) {
  const url=sourceUrl(item.Url);
  const text=plain(item.ContentText || item.Summary, limit+1),excerpt=text.slice(0,limit);
  if (!url || !excerpt) return null;
  return {id:identity(url),title:plain(item.Title || title || '知乎回答',120),url:url.href,
    author:plain(item.AuthorName,70),excerpt,truncated:text.length>limit || /(?:…|\.\.\.)$/.test(excerpt),votes:Number.isSafeInteger(item.VoteUpCount)&&item.VoteUpCount>=0?item.VoteUpCount:null,kind:plain(item.ContentType,20),scope:'excerpt'};
}
async function request(path,env,body) {
  if (!env.ZHIHU_ACCESS_SECRET) throw failure(503,'尚未配置知乎开放平台');
  let result;
  try {
    result=await fetch(origin+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+env.ZHIHU_ACCESS_SECRET,
      'X-Request-Timestamp':String(Math.floor(Date.now()/1000)),'Content-Type':'application/json'},
      body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(11500),redirect:'error'});
  } catch { throw failure(503,'知乎服务暂时无法连接'); }
  const data=await result.json().catch(()=>null);
  const code=Number(data?.Code || 0);
  if (result.status===429 || code===30001) throw failure(429,'知乎调用频率受限');
  if (result.status===401 || result.status===403 || code===20001) throw failure(403,'知乎未接受此服务的访问凭据');
  if (!result.ok || !data || code!==0) throw failure(503,'知乎未返回可用内容，请检查权限和额度');
  return data;
}
function cached(env,key,fn) {
  if (!env.ZHIHU_ACCESS_SECRET) throw failure(503,'尚未配置知乎开放平台');
  let store=stores.get(env);if (!store) {store=new Map(); stores.set(env,store);}
  const old=store.get(key); if(old && Date.now()<old.until)return old.value;
  if(store.size>=128)store.delete(store.keys().next().value);
  const value=Promise.resolve().then(fn).catch(e=>{store.delete(key);throw e;});
  store.set(key,{until:Date.now()+300000,value});
  return value;
}
async function zhihuSearch(query,env,limit=800) {
  const q=topic(query);
  return cached(env,'s:'+q+(limit!==800?':'+limit:''),async()=>{
    const data=await request('/api/v1/content/zhihu_search?'+new URLSearchParams({Query:q,Count:'5'}),env);
    return {provider:'zhihu',sources:items(data).map(i=>source(i,'',limit)).filter(Boolean)};
  });
}
async function zhihuAnswer(query,env) {
  const q=topic(query);
  return cached(env,'a:'+q,async()=>{
    const data=await request('/v1/chat/completions',env,{model:'zhida-fast-1p5',stream:false,
      messages:[{role:'user',content:'请用 JSON 回答厨房问题。格式 {\"reply\":\"简短建议\",\"claims\":[{\"url\":\"知乎原文链接\",\"quote\":\"支持这个结论的连续原句\"}]}。每段来源必须有可逐字核对的原句。问题：'+q}]});
    const text=String(data.choices?.[0]?.message?.content||'').slice(0,5000);
    if (!text)throw failure(503,'知乎直答没有返回答案');
    let result=null;
    try{result=JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g,''));}catch{}
    const claims=Array.isArray(result?.claims)?result.claims.slice(0,5):[];
    const hits=(await zhihuSearch(q,env).catch(()=>({sources:[]}))).sources;
    const sources=[],quotes=[];
    for(const c of claims){
      const url=sourceUrl(c?.url),quote=typeof c?.quote==='string'?c.quote.trim():'';
      const source=url&&hits.find(h=>h.id===identity(url));
      if(!source||quote.length<4||quote.length>140||!source.excerpt.includes(quote)||quotes.includes(quote))continue;
      quotes.push(quote);if(!sources.some(s=>s.id===source.id))sources.push({...source,quote});
    }
    const reply=quotes.length?quotes.join(' '):claims.length?'没有找到可逐字核对的依据，相关原文可在下面查看。':answerText(result?.reply||text);
    if(!reply) throw failure(503,'知乎直答没有返回答案');
    return {provider:'zhihu',text:reply,sources};

  });
}
async function zhihuResolve(input,title,env,opts={}) {
  const limit=opts.full?IMPORT_EXCERPT_LIMIT:800;
  const u=sourceUrl(input); if(!u)throw failure(400,'请粘贴知乎问题、回答或文章原文链接。');
  const name=plain(title,100),question=u.pathname.match(/^\/question\/(\d+)(?:\/answer\/(\d+))?\/?$/);
  const key='r:'+identity(u)+':'+name+(opts.full?':full':'');
  return cached(env,key,async()=>{
    if(!question) {
      const data=await zhihuSearch(name||u.origin+u.pathname,env,limit);
      return {provider:'zhihu',sources:data.sources.filter(s=>s.id===identity(u))};
    }
    const requested=question[2],sources=[];let offset=0;
    for(let page=0;page<(requested?3:1);page++){
      const search=new URLSearchParams({QuestionUrl:'https://www.zhihu.com/question/'+question[1],Offset:String(offset),Limit:requested?'50':'5'});
      const data=await request('/api/v1/content/question_answers?'+search,env);
      for(const item of items(data)){
        const itemUrl=sourceUrl(item.Url);
        if(!itemUrl || requested && identity(itemUrl)!=='answer/'+requested)continue;
        if(!itemUrl.pathname.match(/^\/answer\//) && !itemUrl.pathname.startsWith('/question/'+question[1]+'/answer/')) continue;
        const ref=source(item,name,limit); if(ref && !sources.some(s=>s.id===ref.id))sources.push(ref);
      }
      const paging=data.Data?.Paging;
      if(sources.length||!paging||paging.IsEnd||!Number.isInteger(paging.NextOffset)||paging.NextOffset<=offset)break;
      offset=paging.NextOffset;
    }
    // 回答列表按页返回，指定回答可能排在窗口之外；只接受搜索里同一回答的摘要。
    if (opts.full && requested && !sources.length) {
      const canonical='https://www.zhihu.com/question/'+question[1]+'/answer/'+requested;
      const hits=await zhihuSearch(canonical,env,limit);
      const match=hits.sources.find(s=>{
        const sourceQuestion=new URL(s.url).pathname.match(/^\/question\/(\d+)\//);
        return s.id==='answer/'+requested && (!sourceQuestion || sourceQuestion[1]===question[1]);
      });
      if (match) sources.push(match);
    }
    return {provider:'zhihu',sources};
  });
}

// The open search API returns ContentText and VoteUpCount. Only return actual cooking candidates.
const foodNames={tomato:'番茄',potato:'土豆',egg:'鸡蛋',brisket:'牛腩',pork:'猪肉',chicken:'鸡肉',wings:'鸡翅',beans:'豆角',pepper:'青椒',tofu:'豆腐',carrot:'胡萝卜',cucumber:'黄瓜',eggplant:'茄子',onion:'洋葱',zucchini:'西葫芦',shiitake:'香菇',shrimp:'虾仁',belly:'五花肉',ribs:'排骨',pear:'梨',apple:'苹果',strawberry:'草莓',banana:'香蕉',lettuce:'生菜',beef:'牛肉',bokchoy:'青菜',spinach:'菠菜',broccoli:'西兰花',seabass:'鲈鱼',salmon:'三文鱼',lamb:'羊肉',lambribs:'羊排',duck:'鸭肉',cabbage:'包菜',pumpkin:'南瓜',prawn:'大虾',napa:'白菜',lotus:'莲藕',oyster:'杏鲍菇',enoki:'金针菇',mango:'芒果',orange:'橙子',blueberry:'蓝莓',kiwi:'猕猴桃',pomelo:'西柚',grape:'葡萄',watermelon:'西瓜',melon:'哈密瓜',peach:'桃子',avocado:'牛油果',pineapple:'菠萝',raspberry:'覆盆子',passion:'百香果',cherry:'樱桃',dragon:'火龙果',lychee:'荔枝'};
async function zhihuFind(input,env){
  if(typeof input.query!=='string'||input.query.length>140||input.items!=null&&!Array.isArray(input.items))throw failure(400,'请输入菜名或选择食材。');
  const names=(input.items||[]).slice(0,8).filter(i=>Object.hasOwn(foodNames,i)).map(i=>foodNames[i]);
  const words=[...new Set([input.query.trim(),...names].filter(Boolean))];
  if(!words.length)throw failure(400,'请输入菜名或选择食材。');
  const vessel={pot:'锅菜',cup:'饮品',dessert:'甜品'}[input.vessel]||'';
  const found=await zhihuSearch([...words,vessel,'做法'].filter(Boolean).join(' '),env,4000);
  const seen=new Set();
  return found.sources.filter(s=>!seen.has(s.id)&&seen.add(s.id)&&(!s.kind||/answer|article/i.test(s.kind))&&/answer|ans\/|\/p\/|art\//.test(s.url)).map(s=>({url:s.url,title:s.title,author:s.author,excerpt:s.excerpt.slice(0,220),votes:s.votes,hasSteps:!!globalThis.KitchenOrigin?.extract(s.excerpt).steps.length})).sort((a,b)=>Number(b.hasSteps)-Number(a.hasSteps)).slice(0,5);
}

// Cloudflare uses the same public feed as the mainland deployment.
async function zhihuHot(env){
 if(!env.ZHIHU_ACCESS_SECRET)return {status:'off',items:[]};
 return cached(env,'food-hot',async()=>{
  const rows=items(await request('/api/v1/content/hot_list?Limit=30',env));
  const picked=[];
  for(const row of rows){
   const u=sourceUrl(row.Url),title=plain(row.Title,120);
   if(!u||!title||!/菜谱|美食|烹饪|做法|炒|煎|煮|烧|炖|烤|焖|奶昔|果汁|凉拌|怎么做/.test(title))continue;
   const names=[...new Set(Object.values(foodNames).filter(n=>title.includes(n)))];
   if(names.length)picked.push({title,url:u.href,food:true,ingredients:names.slice(0,4)});
  }
  return {status:'ok',items:picked.slice(0,4),fetchedAt:Date.now()};
 });
}


const recentRequests = new Map();
function tooFrequent(client) {
  const now = Date.now();
  let entry = recentRequests.get(client);
  if (!entry || entry.until <= now) {
    if (recentRequests.size >= 2048) {
      for (const [key, row] of recentRequests) if (row.until <= now) recentRequests.delete(key);
      if (recentRequests.size >= 2048) return true;
    }
    entry = { until: now + 60000, count: 0 };
    recentRequests.set(client, entry);
  }
  return ++entry.count > 30;
}

function reply(body, status = 200) {
  return Response.json(body, {status, headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
}

function invalidInput(status, message) {
  return Object.assign(new Error(message), {status});
}

async function readInput(request) {
  const max = 8192;
  if (Number(request.headers.get('Content-Length')) > max) throw invalidInput(413,'链接或查询太长。');
  if (!request.body) throw invalidInput(400,'请输入链接或菜名。');
  const chunks = [];
  let bytes = 0;
  for await (const chunk of request.body) {
    bytes += chunk.byteLength;
    if (bytes > max) throw invalidInput(413,'链接或查询太长。');
    chunks.push(chunk);
  }
  const data = await new Response(new Blob(chunks)).json().catch(()=>null);
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw invalidInput(400,'请输入链接或菜名。');
  return data;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/zhihu/')) return env.ASSETS.fetch(request);
    const operation = url.pathname.slice('/api/zhihu/'.length);
    if (!['find','resolve'].includes(operation)) return reply({error:'没有这个接口'},404);
    if (request.method !== 'POST') return reply({error:'请使用 POST'},405);
    if (request.headers.get('Origin') !== url.origin) return reply({error:'请在一起厨房的导入页操作'},403);
    if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return reply({error:'需要 JSON 内容'},415);
    if (!env.ZHIHU_ACCESS_SECRET) return reply({code:'not_configured',error:'此站尚未配置知乎读取服务'},503);
    if (tooFrequent(request.headers.get('CF-Connecting-IP') || 'local')) return reply({error:'请稍后再试'},429);
    try {
      const input = await readInput(request);
      const result = operation === 'resolve' ? await zhihuResolve(input.url,input.title,env,{full:true}) : await zhihuFind(input,env);
      return reply(result);
    } catch (err) {
      return reply({error:err.status ? err.message : '暂时无法读取知乎'},err.status || 502);
    }
  }
};
