import { zhihuResolve, zhihuFind } from '../../一起厨房-v34-融合版/server/zhihu-open.mjs';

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
