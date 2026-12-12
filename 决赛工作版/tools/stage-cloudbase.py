"""Prepare a static CloudBase deployment from an already rebuilt Pages directory."""
import argparse
import hashlib
import re
import shutil
from pathlib import Path

project = Path(__file__).resolve().parents[1]
default_gateway = 'https://passing-buzzard-d8f548ska11577b0-1408432768.ap-shanghai.app.tcloudbase.com'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('output', type=Path, help='new or empty deployment directory')
parser.add_argument('--gateway', default=default_gateway, help='public HTTPS origin of the CloudBase API')
parser.add_argument('--pages', type=Path, default=project / 'pages', help='Pages build directory')
args = parser.parse_args()
pages, output = args.pages.resolve(), args.output.resolve()
gateway = args.gateway.rstrip('/')
if not re.fullmatch(r'https://[A-Za-z0-9.-]+(?::[0-9]+)?', gateway):
    parser.error('--gateway must be an HTTPS origin without a path')
if output == pages or pages in output.parents or output in pages.parents:
    parser.error('choose a deployment directory separate from the Pages build')
if output.exists() and (not output.is_dir() or any(output.iterdir())):
    parser.error('deployment directory must be new or empty')

html = (pages / 'index.html').read_text()
if 'document.documentElement.dataset.zhihuApi' not in (pages / 'kitchen.js').read_text():
    parser.error('the Pages bundle is stale; rebuild with tools/rebuild.py before staging')
for old, new in [
    ('<html data-zhihu-api ', f'<html data-zhihu-api="{gateway}" '),
    ("connect-src 'self';", f"connect-src 'self' {gateway};")
]:
    if html.count(old) != 1:
        parser.error(f'unexpected Pages HTML: expected exactly one {old!r}')
    html = html.replace(old, new)

# New HTML references content-addressed files. Existing bookmarks and cached HTML
# can still use the original names when the deployment replaces the previous files.
versioned = {}
for asset in [pages / 'kitchen.js', pages / 'kitchen-data.json', *sorted(pages.glob('*.css'))]:
    digest = hashlib.sha256(asset.read_bytes()).hexdigest()[:12]
    name = f'{asset.stem}.{digest}{asset.suffix}'
    pattern = r"""(['"])""" + re.escape(asset.name) + r"""\1"""
    html, count = re.subn(pattern, lambda match: match[1] + name + match[1], html)
    if not count:
        parser.error(f'Pages HTML does not reference {asset.name}')
    versioned[asset] = name

ignore = shutil.ignore_patterns('.*', '_worker.js', '_routes.json', '_headers', '_redirects', 'functions')
shutil.copytree(pages, output, ignore=ignore, dirs_exist_ok=True)
for asset, name in versioned.items():
    shutil.copyfile(asset, output / name)
(output / 'index.html').write_text(html)
print(f'Prepared {output} with API origin {gateway}')
