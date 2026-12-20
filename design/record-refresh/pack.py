from pathlib import Path
import os,hashlib,zipfile,shutil,json,tempfile
from encode import stamp
base=Path('build/deliver')
def dump(a):return json.dumps(a,ensure_ascii=False)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
art='01-作品图集'
film='02-宣传片'
demo='03-操作实录'
screens='04-界面截图'
kit='05-作品集接入'
a=['01-cover', '02-dashboard', '03-reason', '04-trend', '05-windows', '06-archive']
s=['01-dashboard','02-reason','03-guide','04-year','05-comparison','06-mobile']
detail=json.loads((base/kit/'dividend.json').read_text())
captions=[]
for cue in Path('captions.zh.vtt').read_text().strip().split('\n\n')[1:]:
 time,text=cue.splitlines()
 captions.append([*map(stamp,time.split(' --> ')),text])
gallery=[[f'{art}/WebP/{n}.webp',ch['title']] for n,ch in zip(a,detail['chapters'])]
photos=[[f'{screens}/{n}.png',label] for n,label in zip(s,['估值看板','判断依据','指标分档','近一年分位','两只指数的点位对照','手机看板'])]
tpl=Path('review.tpl').read_text()
for key,rep in dict(LOGO=Path('../../web/mark.svg').read_text(),ART=dump(gallery),SCREENS=dump(photos),CAPTIONS=dump(captions)).items():
 tpl=tpl.replace('__'+key+'__',rep)
(base/'index.html').write_text(tpl)
for f in ['素材说明.md','分享文案.md']:shutil.copyfile(f,base/f)
shutil.copyfile('接入.md',base/kit/'接入说明.md')
items=['index.html','素材说明.md','分享文案.md',f'{art}/图集总览.jpg']
items+=[f'{art}/{folder}/{n}.{ext}' for folder,ext in [('PNG','png'),('WebP','webp')] for n in a]
items+=[f'{film}/{f}' for f in ['红利观察-20秒-网页.mp4','宣传片封面.jpg','项目预览.gif']]
items+=[f'{demo}/{f}' for f in ['操作实录-46秒.mp4','操作实录-46秒.zh.vtt','操作实录-46秒-内嵌字幕.mp4','实录封面.jpg','区间切换.gif']]
items+=[f'{screens}/{n}.png' for n in s]
extra=[f'{film}/红利观察-20秒-高清.mp4']+[kit+'/'+f for f in ['接入说明.md','dividend.svg','dividend.json','dividend/walkthrough.mp4','dividend/walkthrough.zh.vtt','dividend/walkthrough.jpg','dividend/watch/film.mp4','dividend/watch/poster.jpg']+[f'dividend/watch/{i}.webp' for i in range(1,7)]]
zipname='红利指数观察-展示素材.zip'
assets=items+extra
assert len(set(assets))==len(assets)
assert all((base/f).stat().st_size for f in assets)
assert not {str(x.relative_to(base)) for x in base.rglob('*') if x.is_file()}-set(assets)-{zipname,'.DS_Store'}
for a1,b in [('高清','高清'),('网页','预览')]:
 assert sha(base/film/f'红利观察-20秒-{a1}.mp4')==sha(Path(f'../../展示素材/02-宣传片/红利观察-20秒-{a1}.mp4'))
for i,(f,_) in enumerate(gallery,1):assert sha(base/f)==sha(base/kit/f'dividend/watch/{i}.webp')
for i,j in [(film+'/红利观察-20秒-网页.mp4','dividend/watch/film.mp4'),(demo+'/操作实录-46秒.mp4','dividend/walkthrough.mp4'),(demo+'/操作实录-46秒.zh.vtt','dividend/walkthrough.zh.vtt')]:assert sha(base/i)==sha(base/kit/j)
for f in assets:
 if f.endswith(('.md','.svg','.json','.vtt','.html')):
  body=(base/f).read_text()
  for forbidden in ['/Users/','@gmail','@qq.com','apiKey','sharecode=','github.com/everglowwwww/','file:///']:assert forbidden not in body
z=base/zipname
with zipfile.ZipFile(z,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=4) as archive:
 for rel in items:
  info=zipfile.ZipInfo('红利指数观察/'+rel,(2026,12,20,18,0,0))
  info.external_attr=0o100644<<16
  archive.writestr(info,(base/rel).read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
temp=Path(tempfile.mkdtemp(prefix='dw-unzip-',dir='build'))
with zipfile.ZipFile(z) as archive:
 assert archive.testzip() is None and len(archive.namelist())==len(items)
 archive.extractall(temp)
 for rel in items:assert sha(temp/'红利指数观察'/rel)==sha(base/rel)
Path('build/unzip.txt').write_text(str(temp/'红利指数观察'))
report={'archive':zipname,'size':z.stat().st_size,'sha256':sha(z),'count':len(items),'localCount':len(assets)+1}
print(report)
report['files']={n:dict(size=(base/n).stat().st_size,sha256=sha(base/n),inZip=n in items) for n in assets}
Path('build/report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
