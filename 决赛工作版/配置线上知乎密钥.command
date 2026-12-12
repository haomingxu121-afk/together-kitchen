#!/usr/bin/python3
import datetime
import getpass
import hashlib
import hmac
import http.client
import json
from pathlib import Path
import shutil
import subprocess
import sys
import time
from urllib.parse import urlencode

ENV = 'passing-buzzard-d8f548ska11577b0'
FUNCTION = 'kitchen-zhihu-import'
TARGET = {'EnvId': ENV, 'FunctionName': FUNCTION}
SITE = f'https://{ENV}-1408432768.tcloudbaseapp.com'
GATEWAY = f'{ENV}-1408432768.ap-shanghai.app.tcloudbase.com'
KEY = 'ZHIHU_ACCESS_SECRET'


class SetupError(Exception):
    pass


def request(host, method, path, headers, body=None):
    # No redirect handling: credentials only reach the named HTTPS endpoint.
    conn = http.client.HTTPSConnection(host, timeout=20)
    try:
        conn.request(method, path, body=body, headers=headers)
        response = conn.getresponse()
        try:
            data = json.loads(response.read())
        except (UnicodeError, ValueError):
            data = None
        return response.status, data
    finally:
        conn.close()


def credentials():
    base = Path.home() / '.workbuddy-ai/binaries/node/versions'
    candidates = sorted(base.glob('*/bin/tcb'), key=lambda path: path.stat().st_mtime, reverse=True)
    if shutil.which('tcb'):
        candidates.insert(0, Path(shutil.which('tcb')))
    if not candidates:
        raise SetupError('找不到本机 CloudBase CLI（tcb）。')
    cli = candidates[0]
    node = cli.parent / 'node'
    cmd = [str(node), str(cli)] if node.is_file() else [str(cli)]
    # The CLI's documented temporary-session output stays in this subprocess pipe.
    result = subprocess.run(cmd + ['secrets', 'get', '-e', ENV, '--json'], cwd='/',
                            stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                            stderr=subprocess.DEVNULL, timeout=30, check=False)
    try:
        payload = json.loads(result.stdout[result.stdout.index(b'{'):])
        session = payload.get('data', payload)
        if (result.returncode == 0 and session.get('isTemporary') is True
                and session.get('envId') == ENV and all(session.get(k) for k in ('secretId', 'secretKey', 'token'))):
            return session
    except (ValueError, TypeError, AttributeError):
        pass
    raise SetupError(f'腾讯云登录尚未就绪。请在终端运行 "{cli}" login，登录后重新双击本工具。')


def cloud(action, params, session):
    host = 'tcb.tencentcloudapi.com'
    body = json.dumps(dict(TARGET, **params), separators=(',', ':')).encode()
    timestamp = str(int(time.time()))
    date = datetime.datetime.fromtimestamp(int(timestamp), datetime.timezone.utc).strftime('%Y-%m-%d')
    scope = date + '/tcb/tc3_request'
    names = 'content-type;host'
    canonical = ('POST\n/\n\ncontent-type:application/json\nhost:' + host + '\n\n' +
                 names + '\n' + hashlib.sha256(body).hexdigest())
    sign_text = '\n'.join(('TC3-HMAC-SHA256', timestamp, scope, hashlib.sha256(canonical.encode()).hexdigest()))
    signing_key = ('TC3' + session['secretKey']).encode()
    for component in (date, 'tcb', 'tc3_request'):
        signing_key = hmac.digest(signing_key, component.encode(), 'sha256')
    signature = hmac.new(signing_key, sign_text.encode(), 'sha256').hexdigest()
    headers = {
        'Content-Type': 'application/json', 'Host': host, 'X-TC-Token': session['token'],
        'X-TC-Action': action, 'X-TC-Version': '2018-06-08', 'X-TC-Region': 'ap-shanghai',
        'X-TC-Timestamp': timestamp,
        'Authorization': (f"TC3-HMAC-SHA256 Credential={session['secretId']}/{scope}, "
                          f"SignedHeaders={names}, Signature={signature}")
    }
    status, payload = request(host, 'POST', '/', headers, body)
    data = payload.get('Response') if isinstance(payload, dict) else None
    if status != 200 or not isinstance(data, dict) or data.get('Error') or not data.get('RequestId'):
        raise SetupError(f'腾讯云未确认 {action}。请检查当前账号的云函数配置权限后重试。')
    return data


def current(session):
    data = cloud('GetFunction', {'ShowCode': 'FALSE'}, session)
    rows = (data.get('Environment') or {}).get('Variables')
    if data.get('FunctionName') != FUNCTION or not isinstance(rows, list):
        raise SetupError('未能读取目标函数完整的环境变量。')
    values = {}
    for row in rows:
        name, value = row.get('Key'), row.get('Value')
        if (not isinstance(name, str) or not isinstance(value, str) or name in values
                or (value and set(value) == {'*'})):
            raise SetupError('腾讯云返回了不完整或隐藏的环境变量，无法安全合并。')
        values[name] = value
    allowed = values.get('KITCHEN_ALLOWED_ORIGINS', '').split(',')
    if SITE not in [item.strip() for item in allowed]:
        raise SetupError('目标函数的来源配置与当前厨房网址不符，请检查 KITCHEN_ALLOWED_ORIGINS。')
    return values, data.get('Status')


def zhihu_get(path, secret):
    return request('developer.zhihu.com', 'GET', path, {
        'Authorization': 'Bearer ' + secret, 'X-Request-Timestamp': str(int(time.time())),
        'Content-Type': 'application/json'
    })


def zhihu_code(data):
    value = str(data.get('Code', '')) if isinstance(data, dict) else ''
    return value if value.isascii() and value.isdecimal() and len(value) <= 8 else None


def check_zhihu_search(secret):
    print('正在向知乎校验菜谱搜索权限…', flush=True)
    path = '/api/v1/content/zhihu_search?' + urlencode({'Query': '番茄炒蛋', 'Count': '1'})
    status, data = zhihu_get(path, secret)
    code = zhihu_code(data)
    content = data.get('Data') if isinstance(data, dict) else None
    if status == 200 and code == '0' and isinstance(content, dict) and isinstance(content.get('Items'), list):
        return

    detail = f'HTTP {status}，知乎业务码 {code or "缺失"}'
    if code == '20001' or status in (401, 403):
        # A free quota query separates account authentication from permission to use search.
        try:
            quota_status, quota = zhihu_get('/api/v1/quota?APIIDs=zhihu_search', secret)
        except (OSError, http.client.HTTPException):
            quota_status, quota = None, None
        quota_code = zhihu_code(quota)
        if quota_status == 200 and quota_code == '0':
            raise SetupError(f'知乎已接受 Access Secret，但搜索接口拒绝访问（{detail}）。'
                             '到开放平台「个人中心 → 用量统计」查看「知乎搜索」，或联系知乎开放平台。')
        raise SetupError(f'知乎未通过鉴权（{detail}）。请确认 Mac 自动设置日期与时间已开启，'
                         '到 https://developer.zhihu.com/profile 新建 Access Secret，复制完整密钥后重试。')
    if code in ('30001', '30002') or status == 429:
        raise SetupError(f'知乎搜索触发限流或额度限制（{detail}）。'
                         '请查看开放平台「个人中心 → 用量统计」中的「知乎搜索」额度后重试。')
    if code == '30003':
        raise SetupError(f'知乎拒绝此次搜索请求（{detail}）。请联系 openplatform@zhihu.com 并提供业务码。')
    raise SetupError(f'知乎未返回可用的搜索结果（{detail}）。可稍后重试或联系 openplatform@zhihu.com。')


def setup(secret):
    check_zhihu_search(secret)

    print('正在更新腾讯测试站的知乎配置…', flush=True)
    session = credentials()
    values, state = current(session)
    if state != 'Active':
        raise SetupError('云函数正在更新或尚未就绪，请稍后再试。')
    if values.get(KEY) != secret:
        values[KEY] = secret
        variables = [{'Key': k, 'Value': v} for k, v in values.items()]
        cloud('UpdateFunctionConfiguration', {'Environment': {'Variables': variables}}, session)
    print('正在等待配置生效并验证线上搜索…', flush=True)
    for attempt in range(15):
        if attempt:
            time.sleep(3)
        active, state = current(session)
        if state != 'Active' or active.get(KEY) != secret:
            continue
        if any(active.get(k) != v for k, v in values.items() if k != KEY):
            raise SetupError('验证时检测到其他环境变量发生了变化，请核对腾讯云中的函数配置。')
        status, result = request(GATEWAY, 'POST', '/api/zhihu/find',
                                 {'Origin': SITE, 'Content-Type': 'application/json'},
                                 json.dumps({'query': '番茄炒蛋'}).encode())
        if status == 200 and isinstance(result, list):
            print(f'已生效。线上菜谱搜索返回 {len(result)} 条结果。\n打开厨房：{SITE}/#zhcook')
            return
        if status not in (502, 503, 504):
            raise SetupError(f'函数配置已确认，线上搜索返回 HTTP {status}。请检查网关与知乎服务状态。')
    raise SetupError('腾讯云已接受配置，线上搜索尚未通过。稍后重新运行可再次验证。')


def main():
    print('一起厨房 · 配置腾讯测试站的知乎密钥\n从 https://developer.zhihu.com/profile 获取 Access Secret。')
    if not sys.stdin.isatty():
        raise SetupError('请在终端里直接打开本工具，以隐藏输入密钥。')
    secret = getpass.getpass('粘贴 Access Secret 后按回车。直接按回车取消（输入隐藏）：').strip()
    if not secret:
        print('已取消。')
        return
    if not secret.isascii() or any(ord(char) < 33 or ord(char) > 126 for char in secret):
        raise SetupError('密钥包含空格或无效字符，请重新复制。')
    setup(secret)


if __name__ == '__main__':
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        print('\n已取消。')
    except SetupError as exc:
        sys.exit(str(exc))
    except (OSError, http.client.HTTPException, subprocess.SubprocessError):
        sys.exit('连接或本机 CLI 操作未完成。检查网络和腾讯云登录后，可重新运行。')
    except (TypeError, ValueError, AttributeError, KeyError):
        sys.exit('服务返回的数据格式与预期不同，请检查腾讯云或知乎的服务状态。')
