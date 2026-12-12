const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'kitchen-scf-'));
const api = 'api.example.test';
const site = 'https://kitchen.example.test';
const answer = 'https://www.zhihu.com/question/12345/answer/56789';
const recipe = { Url: answer, Title: '番茄炖牛肉', AuthorName: '测试厨师', ContentType: 'answer', ContentText: '番茄切块，牛肉炖至软烂。' };
function event(pathname, body, origin = site) {
  return { path: pathname, httpMethod: 'POST', headers: { Host: api, Origin: origin, 'Content-Type': 'application/json' },
    requestContext: { sourceIp: '192.0.2.8' }, body: JSON.stringify(body), isBase64Encoded: false };
}

async function verify() {
  const archive = path.join(temp, 'function.zip');
  execFileSync('python3', [path.resolve(__dirname, '../server/cloudbase/pack.py'), archive]);
  execFileSync('python3', ['-m', 'zipfile', '-e', archive, temp]);
  assert.deepEqual(fs.readdirSync(temp).sort(), ['function.zip', 'index.js', 'worker.mjs']);
  assert.deepEqual(fs.readFileSync(path.join(temp, 'worker.mjs')), fs.readFileSync(path.resolve(__dirname, '../pages/_worker.js')));

  process.env.KITCHEN_ALLOWED_ORIGINS = site;
  delete process.env.ZHIHU_ACCESS_SECRET;
  const entry = path.join(temp, 'index.js');
  let { main } = require(entry);
  const post = event('/api/zhihu/find', { query: '番茄' });
  const off = await main(post);
  assert.equal(off.statusCode, 503);
  assert.equal(JSON.parse(off.body).code, 'not_configured');
  assert.equal(off.headers['access-control-allow-origin'], site);
  assert.equal((await main(event('/find', {}, 'https://' + api))).statusCode, 503);
  assert.equal((await main({ ...post, httpMethod: 'GET' })).statusCode, 405);
  assert.equal((await main({ ...post, path: '/api/zhihu/other' })).statusCode, 404);
  for (const origin of [undefined, 'null', site + '.example.net', site + '/foo']) {
    const headers = { ...post.headers, 'X-Forwarded-Host': 'untrusted.example.net' };
    if (origin) headers.Origin = origin;
    else delete headers.Origin;
    const denied = await main({ ...post, headers });
    assert.equal(denied.statusCode, 403);
    assert.equal(denied.headers['access-control-allow-origin'], undefined);
  }
  const options = { ...post, httpMethod: 'OPTIONS', headers: { ...post.headers,
    'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' } };
  const preflight = await main(options);
  assert.equal(preflight.statusCode, 204);
  assert.equal(preflight.headers['access-control-allow-origin'], site);
  assert.equal(preflight.headers['access-control-allow-methods'], 'POST');
  assert.equal(preflight.headers['access-control-allow-headers'], 'Content-Type');
  assert.equal((await main({ ...options, headers: { ...options.headers, 'Access-Control-Request-Headers': 'Authorization' } })).statusCode, 403);

  // A new instance simulates adding a platform-side credential after deployment.
  process.env.ZHIHU_ACCESS_SECRET = 'fixture-only';
  delete require.cache[require.resolve(entry)];
  main = require(entry).main;
  const calls = [];
  global.fetch = async (input, init) => {
    const url = new URL(input);
    assert.equal(url.origin, 'https://developer.zhihu.com');
    assert.equal(init.headers.Authorization, 'Bearer fixture-only');
    calls.push(url);
    return Response.json({ Code: 0, Data: { Items: [recipe], Paging: { IsEnd: true } } });
  };
  const find = await main(post);
  assert.equal(find.statusCode, 200);
  assert.equal(JSON.parse(find.body)[0].url, answer);
  assert.equal(calls[0].pathname, '/api/v1/content/zhihu_search');
  assert.match(calls[0].searchParams.get('Query'), /番茄/);
  const resolve = event('/resolve', { url: answer });
  resolve.body = Buffer.from(resolve.body).toString('base64');
  resolve.isBase64Encoded = true;
  const result = await main(resolve);
  assert.equal(result.statusCode, 200);
  assert.equal(JSON.parse(result.body).sources[0].excerpt, recipe.ContentText);
  assert.equal(calls[1].pathname, '/api/v1/content/question_answers');
  assert.equal(calls[1].searchParams.get('QuestionUrl'), 'https://www.zhihu.com/question/12345');
  assert.equal((await main({ ...post, body: 'bad-json' })).statusCode, 400);
  assert.equal((await main({ ...post, body: 'a'.repeat(8193) })).statusCode, 413);
  assert.equal(calls.length, 2);
}

verify().then(() => console.log('CloudBase function package, gateway events, CORS, search and import passed.'))
  .catch(err => { console.error(err); process.exitCode = 1; })
  .finally(() => fs.rmSync(temp, { recursive: true, force: true }));
