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
labels=['5.02%，算便宜吗？','关机后的云端更新','与国债收益率比较','股息率差的低估门槛','近一年和近十年','随时查看判断依据']
files=sorted(Path('build/art').glob('*.png'))
assert len(files)==6
for i,file in enumerate(files,1):
 copy(file,art/'PNG'/file.name)
 webp=art/'WebP'/(file.stem+'.webp')
 ff('-i',file,'-c:v','libwebp','-quality','94','-compression_level','6',webp)
 copy(webp,gallery/(str(i)+'.webp'))
ff('-framerate','1','-i',gallery/'%d.webp','-vf','scale=960:600:flags=lanczos,tile=2x3:padding=14:margin=14:color=0x272728','-frames:v','1','-pix_fmt','yuvj444p','-q:v','2',art/'图集总览.jpg')
for f in Path('build/screens').glob('*.png'):copy(f,screen/f.name)
approved=Path('../../output/候选/宣传片-v01')
for suffix,target in [('高清','高清'),('预览','网页')]:
 copy(approved/('红利观察-20秒-'+suffix+'.mp4'),film/('红利观察-20秒-'+target+'.mp4'))
copy(approved/'poster.jpg',film/'宣传片封面.jpg')
copy(film/'红利观察-20秒-网页.mp4',gallery/'film.mp4')
copy(film/'宣传片封面.jpg',gallery/'poster.jpg')
for ext in ['.mp4','.zh.vtt']:
 copy(demo/('操作实录-46秒'+ext),gallery.parent/('walkthrough'+ext))
copy(demo/'实录封面.jpg',gallery.parent/'walkthrough.jpg')
copy('../../web/mark.svg',kit/'dividend.svg')
meta=dict(slug='dividend',name='红利观察',category='红利指数估值工具',en='Dividend Watch',cover='dividend/watch/1',
 note='5.02% 的股息率，算便宜吗？红利观察把中证红利和红利低波的分红、国债利率与历史分位放在一起，给出判断依据，也说明利率变化的影响。',
 films=[dict(title='看懂红利估值，再决定。',duration='00:20',file='dividend/watch/film.mp4',inline=True,sound=True),dict(title='真实操作',duration='00:46',file='dividend/walkthrough.mp4',captions='dividend/walkthrough.zh.vtt',showCaptions=True,sound=False)],
 links=[['打开红利观察','https://rapid-kernel-5n7v.here.now/']],chapters=[dict(title=t,file='dividend/watch/'+str(i),width=1920,height=1200) for i,t in enumerate(labels,1)])
(kit/'dividend.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
gif(film/'红利观察-20秒-网页.mp4',film/'项目预览.gif',1.9,9.35,16,752)
gif(demo/'操作实录-46秒.mp4',demo/'区间切换.gif',20.03,8.12,15,768,'crop=1192:728:124:0,')
