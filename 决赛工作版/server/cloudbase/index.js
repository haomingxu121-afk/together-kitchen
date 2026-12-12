const { isIP } = require('node:net');

// pack.py puts the generated Pages module next to this SCF entry point.
const worker = import('./worker.mjs').then(module => module.default);
const workerEnv = { ZHIHU_ACCESS_SECRET: process.env.ZHIHU_ACCESS_SECRET };
const kitchenOrigins = new Set((process.env.KITCHEN_ALLOWED_ORIGINS || '')
  .split(',').map(value => value.trim()).filter(value => value.startsWith('https://')));

function json(status, error) {
  return Response.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } });
}

function corsOrigin(headers) {
  const origin = headers.get('origin');
  if (!origin || !URL.canParse(origin)) return null;
  const site = new URL(origin);
  if (site.protocol !== 'https:' || site.origin !== origin) return null;
  if (kitchenOrigins.has(origin) || site.host === headers.get('host')?.toLowerCase()) return origin;
  return null;
}

function preflight(headers) {
  const method = headers.get('access-control-request-method');
  const requestedHeaders = (headers.get('access-control-request-headers') || '')
    .toLowerCase().split(',').map(value => value.trim()).filter(Boolean);
  if (method !== 'POST' || requestedHeaders.some(name => name !== 'content-type')) {
    return json(403, '不支持的跨域请求。');
  }
  return new Response(null, { status: 204, headers: {
    'Access-Control-Allow-Methods': 'POST',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '600'
  } });
}

async function toGateway(response, origin) {
  const headers = Object.fromEntries(response.headers);
  headers.vary = 'Origin, Access-Control-Request-Method, Access-Control-Request-Headers';
  if (origin) headers['access-control-allow-origin'] = origin;
  return { statusCode: response.status, headers, body: await response.text(), isBase64Encoded: false };
}

exports.main = async event => {
  // Depending on gateway path passthrough, /api/zhihu may already be stripped.
  const path = String(event?.path || '').split('?')[0];
  const route = /^\/(?:api\/zhihu\/)?(find|resolve)$/.exec(path);
  if (!route) return toGateway(json(404, '没有这个接口'));
  const method = String(event.httpMethod || '').toUpperCase();
  if (method !== 'POST' && method !== 'OPTIONS') return toGateway(json(405, '请使用 POST'));

  const headers = new Headers(event.headers || {});
  const origin = corsOrigin(headers);
  if (!origin) return toGateway(json(403, '请在一起厨房的导入页操作'));
  if (method === 'OPTIONS') return toGateway(preflight(headers), origin);

  // Validate the public origin above before forwarding through the worker's same-origin check.
  const url = new URL('/api/zhihu/' + route[1], origin);
  url.search = new URLSearchParams(event.queryStringParameters || {});
  const forward = new Headers({ origin });
  for (const name of ['content-type', 'content-length']) {
    if (headers.has(name)) forward.set(name, headers.get(name));
  }
  const ip = event.requestContext?.sourceIp || headers.get('x-real-ip');
  if (isIP(ip || '')) forward.set('cf-connecting-ip', ip);

  const body = event.isBase64Encoded
    ? Buffer.from(event.body || '', 'base64')
    : event.body;
  const request = new Request(url, { method, headers: forward, body });
  const response = await (await worker).fetch(request, workerEnv);
  return toGateway(response, origin);
};
