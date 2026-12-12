"""Build both static Pages and self-contained file:// deliverables from the Step 2C media archive."""
import argparse
import base64
import gzip
import json
import re
import zipfile
from pathlib import Path

parser = argparse.ArgumentParser()
project = Path(__file__).resolve().parents[1]
previous = project.parent / '一起厨房-v39-Step-2C'
parser.add_argument('--base', type=Path, default=previous/'一起厨房-Step-2C-离线版.html')
parser.add_argument('--order', type=Path, default=previous/'src/script-order.txt')
args = parser.parse_args()
src = project/'src'
shell = (src/'shell.html').read_text()
archive = re.search(r'<script id="kitchen-preview"[^>]*>([^<]+)', args.base.read_text())
pack = json.loads(gzip.decompress(base64.b64decode(archive[1])))
base_scripts = dict(zip(args.order.read_text().splitlines(), pack['scripts']))
audio_files = sorted((project/'assets/audio').glob('*.mp3'))
pack['audio'] = {p.stem:'data:audio/mpeg;base64,'+base64.b64encode(p.read_bytes()).decode() for p in audio_files}
order = (src/'script-order.txt').read_text().splitlines()
modules = {n:(src/n).read_text() if (src/n).is_file() else base_scripts[n] for n in order}
css_files = ['style.css','theme-ghibli-apple.css','theme-ghibli-watercolor.css','theme-ghibli-bright-pages.css','theme-kitchen-nav.css','theme-home-mobile.css','theme-demo-route.css','theme-board-shelf.css','theme-kanshan-slip.css']
pack['css'] = '\n'.join((src/n).read_text() for n in css_files)
pack['scripts'] = list(modules.values())
pack['copyPack'] = json.loads((project/'kanshan-copy-pack.json').read_text())
def compact(data):
    return json.dumps(data, ensure_ascii=False, separators=(',',':'))
compressed = gzip.compress(compact(pack).encode(), compresslevel=8, mtime=0)
opening_art = 'assets/opening/kanshan-cooking.webp'
opening_bytes = (project/opening_art).read_bytes()
offline = shell.replace(opening_art, 'data:image/webp;base64,'+base64.b64encode(opening_bytes).decode())
(project/'一起厨房-Step-3-离线版.html').write_text(offline.replace('__PAYLOAD__',base64.b64encode(compressed).decode()))
pages = project/'pages'
files = []
def emit(name, content):
    dest = pages/name
    dest.parent.mkdir(parents=True,exist_ok=True)
    if isinstance(content,bytes):
        dest.write_bytes(content)
    else:
        dest.write_text(content)
    files.append(name)

emit(opening_art,opening_bytes)
for name,uri in pack['images'].items():
    emit(name,base64.b64decode(uri.split(',',1)[1]))
for bank,folder in [('kitchen-audio-bank.js','assets/sounds'),('assets/soundscape/offline.js','assets/soundscape')]:
    source = modules.pop(bank)
    for key,value in json.loads(source.split('=',1)[1].strip().rstrip(';')).items():
        emit(f'{folder}/{key}.mp3',base64.b64decode(value))
for path in audio_files:
    emit('assets/audio/'+path.name,path.read_bytes())
# Local sharing uses a compact code inside file:// and a navigable link on Pages.
modules['design-room.js']=modules['design-room.js'].replace("const localShare='file:'==='file:'","const localShare=location.protocol==='file:'")
emit('kitchen.js','\n;\n'.join(modules.values()))
for n in css_files:
    emit(n,(src/n).read_text())
# Related articles are read only when opened.
for name,article in pack['recipes'].items():
    emit('reading/'+name,article)
emit('reading/source-notes.html',pack['sourceNotes'])
metadata={key:pack[key] for key in ('galleryNames','knowledge','workshop','copyPack')}
metadata['audio'] = {p.stem:'assets/audio/'+p.name for p in audio_files}
metadata['images']={key:key for key in pack['images']}
emit('kitchen-data.json',compact(metadata))
online = shell.replace("connect-src 'none'","connect-src 'self'").replace("img-src data:", "img-src 'self' data:").replace("media-src data:", "media-src 'self' data:").replace("font-src data:", "font-src 'self' data:")
online = online.replace('<html lang="zh-CN"', '<html data-zhihu-api lang="zh-CN"', 1)
online = re.sub(r'<script id="kitchen-preview".*?</script>', '', online, count=1, flags=re.S)
a=online.index('  const encoded=')
b=online.index('  const images=',a)
online=online[:a]+"""  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const fetchRetry=async(url,tries=3)=>{
    let last;
    for(let i=0;i<tries;i++){
      try{
        const res=await fetch(i?url+'?retry='+i:url);
        if(res.ok)return res;
        last=Error(url+' '+res.status);
      }catch(error){last=error;}
      if(i<tries-1)await wait(300*(i+1));
    }
    throw last||Error(url);
  };
  const loadStyle=(name,attempt=0)=>new Promise(resolve=>{
    const link=document.createElement('link');link.rel='stylesheet';
    link.href=attempt?name+'?retry='+attempt:name;
    let settled=false;
    link.onload=()=>{if(settled)return;settled=true;resolve(name);};
    link.onerror=()=>{
      if(settled)return;settled=true;link.remove();
      if(attempt<2){
        console.warn('[一起厨房] 样式加载失败，正在重试：'+name);
        setTimeout(()=>loadStyle(name,attempt+1).then(resolve),300*(attempt+1));
      }else{
        console.warn('[一起厨房] 样式加载失败，已跳过：'+name);
        (window.__kitchenStyleFailures=window.__kitchenStyleFailures||[]).push(name);
        resolve(name);
      }
    };
    document.head.append(link);
  });
  const [pack]=await Promise.all([fetchRetry('kitchen-data.json').then(r=>{
    progress(30,'食材下锅…',1000);return r.json();
  }),..."""+compact(css_files)+""".map(name=>loadStyle(name))]);
  progress(60,'翻炒中，香味出来啦…',1300);
"""+online[b:]
online=online.replace("window.self===window.top&&location.protocol==='file:'","window.self===window.top").replace("document.addEventListener('click',e=>{\n   const a=e.target.closest('a[href]')","document.addEventListener('click',async e=>{\n   const a=e.target.closest('a[href]')")
online=online.replace("const article=source?pack.sourceNotes:pack.recipes[path.split('/').at(-1)];","const name=source?'source-notes.html':path.split('/').at(-1);\n   const article=await fetch('reading/'+encodeURIComponent(name)).then(r=>r.ok?r.text():'').catch(()=>'');")
a=online.index('  const style=document.createElement')
b=online.index('  if(!window.KitchenRoom)',a)
online=online[:a]+"""  await new Promise((resolve,reject)=>{const js=document.createElement('script');js.src='kitchen.js';js.onload=resolve;js.onerror=reject;document.body.append(js)});
"""+online[b:]
# Preload the executable while the theme and tiny configuration are being read.
online=online.replace('</head>','<link rel="preload" as="script" href="kitchen.js"></head>')
emit('index.html',online)
# Ship a single Pages module, including the existing official public-content client.
entry = project/'server'/'pages.mjs'
imports, worker = entry.read_text().split('\n', 1)
module_path = re.fullmatch(r"import \{ zhihuResolve, zhihuFind \} from '([^']+)';", imports)
if not module_path:
    raise ValueError('Expected the Pages entry to import the public-content client')
public_client = re.sub(r'^export ', '', (entry.parent/module_path[1]).read_text(), flags=re.M)
emit('_worker.js', public_client+'\n'+worker)
emit('_routes.json', compact({'version':1,'include':['/api/zhihu/*'],'exclude':[]}))
emit('.nojekyll','')
with zipfile.ZipFile(project/'pages.zip','w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for name in sorted(files):
        z.write(pages/name,name)
print(len(files),'files;',len(online.encode()),'byte index')
