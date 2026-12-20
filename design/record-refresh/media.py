import json,os,shutil,subprocess
from pathlib import Path
copy=shutil.copyfile
base=Path('build/deliver')
art,film,demo,screen,kit=[base/name for name in ('01-作品图集','02-宣传片','03-操作实录','04-界面截图','05-作品集接入')]
gallery=kit/'dividend'/'watch'
for path in (art/'PNG',art/'WebP',film,screen,gallery):
 path.mkdir(parents=True,exist_ok=True)
def ff(*args):
 subprocess.run([os.getenv('FFMPEG','ffmpeg'),'-loglevel','error','-y',*args],check=True)
def gif(file,out,start,duration,fps,width,crop=''):
 for hz,w,c in [(fps,width,200),(12,704,160),(10,640,128)]:
  ff('-ss',str(start),'-t',str(duration),'-i',file,'-filter_complex',f'{crop}fps={hz},scale={w}:-2:flags=lanczos,split[im][src];[src]palettegen=stats_mode=full:max_colors={c}[p];[im][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle','-loop','0',out)
  if out.stat().st_size<5000000:break
 print(out,out.stat().st_size)

import re
ids=['01-cover', '02-dashboard', '03-reason', '04-trend', '05-windows', '06-archive']
labels=['每日估值追踪', '查看估值', '判断依据', '历史走势', '切换区间', '自动更新']
for i,id in enumerate(ids,1):
 webp=art/'WebP'/(id+'.webp')
 copy('../../showcase/media/'+str(i)+'.webp',webp)
 copy(webp,gallery/webp.with_name(str(i)+'.webp').name)
 ff('-i',webp,'-frames:v','1',art/'PNG'/(id+'.png'))
ff('-framerate','1','-i',gallery/'%d.webp','-vf','scale=960:600:flags=lanczos,tile=2x3:padding=14:margin=14:color=0x272728','-frames:v','1','-pix_fmt','yuvj444p','-q:v','2',art/'图集总览.jpg')
for f in Path('build/screens').glob('*.png'):copy(f,screen/f.name)
for f in Path('../../展示素材/02-宣传片').glob('*'):
 if f.is_file():copy(f,film/f.name)
for ext in ['.mp4','.zh.vtt']:
 copy(demo/('操作实录-46秒'+ext),gallery.parent/('walkthrough'+ext))
copy(demo/'实录封面.jpg',gallery.parent/'walkthrough.jpg')
copy(film/'红利观察-20秒-网页.mp4',gallery/'film.mp4')
copy(film/'宣传片封面.jpg',gallery/'poster.jpg')
copy('../../web/mark.svg',kit/'dividend.svg')
meta=json.loads(Path('../../展示素材/05-作品集接入/dividend.json').read_text())
meta['name']='红利指数观察'
meta['note']='每天更新中证红利和红利低波的估值，帮你对照历史，判断当前估值是高还是低。'
meta['links'][0][0]='打开红利指数观察'
for ch,t in zip(meta['chapters'],labels):ch['title']=t
(kit/'dividend.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2))
gif(demo/'操作实录-46秒.mp4',demo/'区间切换.gif',20.03,8.12,15,768,'crop=1192:728:124:0,')
