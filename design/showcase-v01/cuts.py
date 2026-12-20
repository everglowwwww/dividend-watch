import json,os,subprocess,sys
from pathlib import Path
from bisect import bisect_right
def get(n,t):
 d=Path('build')/n
 a=json.loads((d/'info.json').read_text())['pts']
 order=sorted(range(len(a)),key=a.__getitem__);a=sorted(a)
 return (d/('%d.jpg'%order[max(0,bisect_right(a,t*1000)-1)])).read_bytes()
for n in sys.argv[1:]:
 tm={'a':[.2,3,5,8.6,10.27,10.96],'b':[0,.8,2.5,3.95,6,8],'c':[0,1.5,4.6,6.2,9.6,11.4,12.5,14,16.7],'m':[.1,2.47,6.12,8.4]}[n]
 rows=1 if n=='m' else len(tm)//3
 img=b''.join(get(n,t) for t in tm)
 subprocess.run([os.environ['FFMPEG'],'-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-i','-','-vf','scale=%d:-2,tile=%dx%d'%(318 if n=='m' else 450,len(tm)//rows,rows),'-frames:v','1','-pix_fmt','yuvj444p','-q:v','2','/tmp/dw-reel/'+n+'.jpg'],input=img,check=True)
