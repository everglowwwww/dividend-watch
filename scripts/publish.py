"""Publish one validated static build to a fixed here.now site, then verify its snapshot."""
import hashlib,json,mimetypes,os,re,time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import requests

API='https://here.now/api/v1/publish'
CLIENT={'X-HereNow-Client':'codex/dividend-watch'}

def call(method,url,**kwargs):
    for attempt in range(3):
        try:
            r=requests.request(method,url,timeout=(10,45),**kwargs)
            if r.ok:return r
            if r.status_code<500 and r.status_code!=429:
                raise SystemExit(f'Hosting request failed ({r.status_code})')
        except requests.RequestException:
            pass
        time.sleep(attempt+1)
    raise SystemExit('Hosting request failed after retries')

def main():
    key=os.environ['HERENOW_API_KEY']
    slug=os.environ['HERENOW_SITE_SLUG']
    assert re.fullmatch(r'[a-z0-9-]+',slug)
    root=Path('dist')
    files={p.name:p for p in root.iterdir() if p.is_file()}
    assert 'snapshot.json' in files and 'health.json' in files
    manifest=[]
    for name,p in files.items():
        mime=mimetypes.guess_type(name)[0] or 'application/octet-stream'
        if mime.startswith('text/') or name.endswith(('.js','.json','.svg')):mime+='; charset=utf-8'
        manifest.append(dict(path=name,size=p.stat().st_size,contentType=mime))
    auth=dict(CLIENT,Authorization='Bearer '+key)
    result=call('PUT',API+'/'+slug,headers=auth,json={'files':manifest}).json()
    upload=result['upload']
    def put(f):
        assert f['path'] in files
        with files[f['path']].open('rb') as stream:
            payload=stream.read()
        call('PUT',f['url'],headers=f['headers'],data=payload)
    with ThreadPoolExecutor(max_workers=4) as pool:list(pool.map(put,upload['uploads']))
    assert upload['finalizeUrl']==API+'/'+slug+'/finalize'
    call('POST',upload['finalizeUrl'],headers=auth,json={'versionId':upload['versionId']})
    base=f'https://{slug}.here.now/'
    expected=hashlib.sha256(files['snapshot.json'].read_bytes()).hexdigest()
    for i in range(8):
        time.sleep(3)
        body=call('GET',base+'snapshot.json?t='+str(time.time_ns()),headers={'Cache-Control':'no-cache'}).content
        if hashlib.sha256(body).hexdigest()==expected:
            print('Published and verified',base,expected)
            return
    raise SystemExit('Published snapshot did not match build')
if __name__=='__main__':main()
