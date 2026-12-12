import http from 'node:http';
import {createReadStream} from 'node:fs';
import {stat, realpath} from 'node:fs/promises';
import {extname, resolve, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {execFile} from 'node:child_process';
import worker from '../pages/_worker.js';

const pages = fileURLToPath(new URL('../pages',import.meta.url));
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.mp3':'audio/mpeg','.woff2':'font/woff2'};
async function asset(request) {
  if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405});
  const pathname = decodeURIComponent(new URL(request.url).pathname);
  const path = resolve(pages,'.'+(pathname==='/'?'/index.html':pathname));
  const type = types[extname(path)];
  if (!type || !path.startsWith(pages+sep) || pathname.startsWith('/_') || await realpath(path).catch(()=>null)!==path) return new Response(null,{status:404});
  const info = await stat(path);
  if (!info.isFile()) return new Response(null,{status:404});
  const body = request.method==='HEAD' ? null : Readable.toWeb(createReadStream(path));
  return new Response(body,{headers:{'Content-Type':type,'Content-Length':String(info.size)}});
}

export async function startKitchen(secret,port=0) {
  const env = {ZHIHU_ACCESS_SECRET:secret, ASSETS:{fetch:asset}};
  const server = http.createServer(async (req,res)=>{
    try {
      const host = '127.0.0.1:'+server.address().port;
      if (req.headers.host!==host) {res.writeHead(403).end();return}
      const options = {method:req.method,headers:req.headers};
      if (!['GET','HEAD'].includes(req.method)) Object.assign(options,{body:Readable.toWeb(req),duplex:'half'});
      const result = await worker.fetch(new Request('http://'+host+req.url,options),env);
      res.writeHead(result.status,Object.fromEntries(result.headers));
      if (result.body) await pipeline(Readable.fromWeb(result.body),res);
      else res.end();
    } catch {
      if (!res.headersSent) res.writeHead(400);
      res.end();
    }
  });
  await new Promise((ok,no)=>server.once('error',no).listen(port,'127.0.0.1',ok));
  return server;
}

if (process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  const server = await startKitchen(process.env.ZHIHU_ACCESS_SECRET,Number(process.env.PORT||0)).catch(err=>{
    console.error(err.code==='EADDRINUSE'?'本机导入端口正在使用。请先关闭之前的导入终端，再重新打开。':'启动导入服务失败：'+err.code);
    process.exit(1);
  });
  const url = 'http://127.0.0.1:'+server.address().port+'/#zhcook';
  console.log('知乎导入页',url);
  if (process.argv.includes('--open') && process.platform==='darwin') execFile('open',[url]);
}
