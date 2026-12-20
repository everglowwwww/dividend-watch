"""One-off anonymous test. Expose only counts and dates, never archives or account details."""
import json, os, re, requests, time
from pathlib import Path
from datetime import date
api='https://here.now/api/v1/publish'
headers={'X-HereNow-Client':'codex/direct-api'}
def request(method,url,**kwargs):
    try:
        r=requests.request(method,url,timeout=25,**kwargs)
    except requests.RequestException as err:
        raise SystemExit(type(err).__name__) from None
    if not r.ok:
        raise SystemExit(f'{method} {r.status_code}')
    return r
def main():
    status=json.loads(Path('data/status.json').read_text())
    assert status['ok'] and status['run']==os.environ['GITHUB_RUN_ID']
    page="""<!doctype html><html lang=zh-CN><meta charset=utf-8><meta name=robots content=noindex,nofollow><meta name=viewport content="width=device-width,initial-scale=1"><title>云端同步测试</title>
<style>body{background:#080809;color:white;font:16px/1.7 system-ui;margin:16vh auto;width:min(88%,420px)}main{padding:26px;background:#151516;border-radius:20px}b{color:#ff7818}h1{font-size:24px}p{color:#aaaab0}</style>
<main><b>云端同步测试</b><h1 id="state">正在读取测试数据…</h1><p id="info">此页仅供访问测试，24 小时后失效。</p></main>
<script>fetch('./probe.json',{cache:'no-store'}).then(r=>r.json()).then(d=>{document.getElementById('state').textContent='同步成功 · 第 '+d.version+' 版';document.getElementById('info').textContent=d.date+'　共 '+d.rows+' 条记录。页面仅供临时测试。'}).catch(()=>document.getElementById('state').textContent='网页已打开，未收到数据')</script></html>""".encode()
    for version in [1,2]:
        data=dict(version=version,rows=sum(map(int,status['total'].values())),date=str(date.fromisoformat(min(status['last'].values()))))
        files={'index.html':(page,'text/html; charset=utf-8'),'probe.json':(json.dumps(data).encode(),'application/json')}
        post={'files':[dict(path=k,size=len(v[0]),contentType=v[1]) for k,v in files.items()]}
        if version==1:
            p=request('POST',api,headers=headers,json=post).json()
            slug=p['slug']
            assert re.fullmatch('[a-z0-9-]+',slug)
            url=f'https://{slug}.here.now/'
            claim=p['claimToken']
            print('temporary site',url,'expires',p.get('expiresAt'),flush=True)
        else:
            p=request('PUT',api+'/'+slug,headers=headers,json=dict(post,claimToken=claim)).json()
        u=p['upload']
        for f in u['uploads']:
            request('PUT',f['url'],data=files[f['path']][0],headers=f['headers'])
        assert u['finalizeUrl'].startswith(api+'/')
        request('POST',u['finalizeUrl'],headers=headers,json={'versionId':u['versionId']})
        for attempt in range(6):
            time.sleep(2)
            got=request('GET',url+'probe.json?v='+str(version)+'&n='+str(attempt))
            if got.content==files['probe.json'][0]: break
        else: raise SystemExit('Version check failed')
        print('verified',version,data,flush=True)
if __name__=='__main__': main()
