"""Build the dashboard using a validated archive. Never copy credentials or source files."""
import hashlib, json, math, shutil
from datetime import datetime
from pathlib import Path

ASSETS=('index.html','guide.html','style.css','app.js','stats.js','decision.js','guide.js','echarts.min.js','mark.svg','NOTICE','LICENSE')

def build():
    data=json.loads(Path('data/daily.json').read_text())
    status=json.loads(Path('data/status.json').read_text())
    series={}
    for c in ('H30269','000922'):
        rows=[]
        for d,r in sorted(data[c].items()):
            datetime.strptime(d,'%Y%m%d')
            assert len(r)==8 and all(isinstance(v,(int,float)) and math.isfinite(v) for v in r), 'Invalid archive row'
            assert r[0]>0 and r[1]>0 and r[5]>0, 'Invalid price or PE'
            rows.append([d,*r])
        assert len(rows)>3000, 'Historical archive missing'
        series[c]=rows
    fallback={c:[rows[-1][0]]*3 for c,rows in series.items()}
    dates=status.get('dates',fallback)
    dates={c:[d or series[c][-1][0] for d in dates[c]] for c in series}
    snap=dict(checked=status['checked'],errors=status['errors'],series=series,dates=dates,gaps=status.get('gaps',{c:0 for c in series}))
    dest=Path('dist')
    if dest.exists():shutil.rmtree(dest)
    dest.mkdir()
    for name in ASSETS:
        shutil.copyfile(Path('web')/name,dest/name)
    for page in ('index.html','guide.html'):
        content=(dest/page).read_text()
        for asset in ASSETS:
            if asset.endswith(('.js','.css')):
                version=hashlib.sha256((dest/asset).read_bytes()).hexdigest()[:12]
                content=content.replace('="/'+asset+'"','="/'+asset+'?v='+version+'"')
        (dest/page).write_text(content)
    (dest/'snapshot.json').write_text(json.dumps(snap,ensure_ascii=False,allow_nan=False,separators=(',',':'))+'\n')
    (dest/'robots.txt').write_text('User-agent: *\nDisallow: /\n')
    (dest/'health.json').write_text(json.dumps(dict(checked=status['checked'],run=status['run'],ok=status['ok'],total={c:len(rows) for c,rows in series.items()},last={c:rows[-1][0] for c,rows in series.items()})))
    print('Built', {c:len(rows) for c,rows in series.items()})
if __name__=='__main__':build()
