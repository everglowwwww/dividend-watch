"""Preserve real-time browser frame timestamps, with separate cuts at page changes."""
from pathlib import Path
from bisect import bisect_right
from subprocess import Popen,run
import os,json,sys,shutil
B=Path('build')
F=[os.getenv('FFMPEG','ffmpeg'),'-loglevel','error','-y']
out=B/'deliver'/'03-操作实录'
out.mkdir(parents=True,exist_ok=True)
def clip(key):
 d=B/key
 info=json.loads((d/'info.json').read_text())
 pts=info['pts']
 order=sorted(range(len(pts)),key=pts.__getitem__)
 ts=sorted(pts)
 with (d/'screen.mjpg').open('wb') as v:
  for i in range(info['duration']*30):
   ix=order[max(0,bisect_right(ts,1000*i/30)-1)]
   v.write((d/f'{ix}.jpg').read_bytes())
 src=['-framerate','30','-f','mjpeg','-i',str(d/'screen.mjpg')]
 vf=['-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,pad=1600:1000:80:0:color=0x0b0b0c']
 if key=='m':
  src+=['-i','build/mob.png']
  vf=['-filter_complex','[1:v]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[bg];[0:v]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[sc];[bg][sc]overlay=970:30:eof_action=pass:shortest=0','-frames:v','270']
  src[-2:-2]=['-loop','1','-framerate','30']
 run(F+src+vf+['-c:v','libx264','-crf','13','-threads','6','-preset','veryfast','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',str(d/'segment.mp4')],check=True)
 (d/'screen.mjpg').unlink()
def stamp(t):
 h,m,s=t.split(':')
 return int(h)*3600+int(m)*60+float(s)
def burn():
 base='操作实录-46秒'
 shutil.copy2('captions.zh.vtt',out/(base+'.zh.vtt'))
 file=out/(base+'.mp4')
 (B/'segments.txt').write_text(''.join(f"file '{k}/segment.mp4'\n" for k in 'abcm'))
 run(F+['-f','concat','-safe','0','-i','build/segments.txt','-c','copy','-movflags','+faststart',str(file)],check=True)
 captions=Path('captions.zh.vtt').read_text().strip().split('\n\n')[1:]
 data=[(B/f'cap{i}.png').read_bytes() for i in range(len(captions))]
 blank=(B/'cap-1.png').read_bytes()
 bars=[blank]*1380
 last=0
 for i,section in enumerate(captions):
  start,stop=map(stamp,section.splitlines()[0].split(' --> '))
  assert last<=start<stop<=46
  last=stop
  for k in range(round(start*30),round(stop*30)):bars[k]=data[i]
 with (B/'bar.bin').open('wb') as f:
  for row in bars:f.write(row)
 run(F+['-i',str(file),'-framerate','30','-f','image2pipe','-vcodec','png','-i','build/bar.bin','-filter_complex','[0:v][1:v]overlay=0:900:shortest=1,format=yuv420p','-c:v','libx264','-preset','fast','-crf','15','-threads','7','-movflags','+faststart',str(out/(base+'-内嵌字幕.mp4'))],check=True)
 (B/'bar.bin').unlink()
 run(F+['-ss','1.8','-i',str(out/(base+'-内嵌字幕.mp4')),'-frames:v','1','-pix_fmt','yuvj444p','-q:v','2',str(out/'实录封面.jpg')],check=True)
if __name__=='__main__':
 if 'burn' not in sys.argv:
  for k in 'abcm':clip(k)
 burn()
