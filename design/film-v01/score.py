"""Twenty seconds, 8 measures at 96 bpm. Original synthesis only."""
import numpy as np, wave
from scipy.signal import butter,sosfilt,oaconvolve
from pathlib import Path
R=48000; N=R*20; beat=.625
T=np.arange(N)/R
rng=np.random.default_rng(502)
bass,keys,space,percussion,fx=[np.zeros((N,2)) for i in range(5)]
tau=2*np.pi
def time(d):return np.arange(round(R*d))/R
def hz(n):return 440*2**((n-69)/12)
def ramp(t,d):return .5-.5*np.cos(np.clip(t/d,0,1)*np.pi)
def end(t,d=.02):return ramp(t[-1]-t,d)
def sine(phase):return np.sin(tau*phase)
def send(stem,start,x,gain,pan=0):
 k=round(start*R);m=min(len(x),N-k)
 if m<1:return
 stem[k:k+m]+=gain*x[:m,None]*np.sqrt([1-pan,1+pan])
def noise(t,lo,hi):
 n=sosfilt(butter(3,[lo,hi],fs=R,btype='bandpass',output='sos'),rng.normal(size=len(t)))
 return n/np.std(n)
def pluck(start,n,amp=.1,pan=0,decay=.52,glass=False):
 f=hz(n);t=time(4.6*decay)
 q=f*t+.0026*sine(4.75*t)+.009*(1.-np.exp(-32*t))
 x=sine(q+.026*np.exp(-14*t)*sine(2*q))+.29*sine(q*2.001)*np.exp(-5*t)+.12*sine(q*3.008)*np.exp(-8*t)
 x+=.065*sine(q*5.03)*np.exp(-18*t)+.039*noise(t,1100,4900)*np.exp(-160*t)
 if glass:x=.74*x+.265*sine(q*2.012)*np.exp(-2.3*t)+.085*sine(q*4.16)*np.exp(-6*t)
 env=np.exp(-t/decay)*ramp(t,.0035 if glass else .009)*end(t,.11)
 send(keys,start,env*x,amp,pan)
def cloud(start,ch):
 t=time(3.45)
 env=ramp(t,.69)*end(t,1.45)*(.89+.11*sine(t*.42))
 for i,n in enumerate(ch):
  f=hz(n);q=t*f
  for side in [-1,1]:
   x=0
   for j in range(3):
    phase=q*(1+side*.002*(j+1)/2)+rng.uniform()+.016*sine(t*(j+2)*.43)
    x+=sine(phase)+.21*sine(phase*2)+.08*sine(phase*3)
   send(space,start,env*x,.009 if i<3 else .005,side*.61)
def sub(start,n,d,amp):
 t=time(d);q=t*hz(n)+.027*(1.-np.exp(-21*t))
 x=sine(q+.043*sine(q))+.27*sine(2*q)+.145*sine(q*3)*np.exp(-3*t)
 send(bass,start,x*ramp(t,.028)*end(t,min(.34,d*.4))*np.exp(-.67*t),amp)
def kick(start,amp):
 t=time(.51);x=sine(t*49+1.89*(1-np.exp(-t*48))+.12*(1-np.exp(-t*430)))
 x+=.11*noise(t,1300,6500)*np.exp(-188*t)
 send(percussion,start,x*np.exp(-t*11.4)*end(t)*ramp(t,.0015),amp)
def snap(start,amp):
 t=time(.2)
 x=sine(191*t+.22*(1-np.exp(-120*t)))*np.exp(-35*t)+.64*noise(t,930,5300)*np.exp(-32*t)+.28*noise(t,3900,10500)*np.exp(-50*t)
 for off in [0,.009,.021]:send(percussion,start+off,x*ramp(t,.0008)*end(t),amp*(1-off*32),off*16)
def tick(stem,start,amp,pan,f,decay=.022,wood=False):
 t=time(.16)
 x=sine(t*f)*np.exp(-t/decay)+.72*sine(t*f*1.87)*np.exp(-2*t/decay)+.27*sine(t*f*3.31)*np.exp(-2.6*t/decay)
 x+=noise(t,1300,7200)*np.exp(-t/.006)*.55
 if wood:x+=1.2*sine(t*f*.37)*np.exp(-t/.024)
 send(stem,start,x*ramp(t,.0007)*end(t),amp,pan)
def sweep(start,length,vol,left,right,bright=1):
 t=time(length);pos=t/length
 env=np.sin(np.pi*pos)**2.4
 x=.75*noise(t,95,310)+.33*noise(t,330,900)+.14*bright*noise(t,1200,7900)
 x+=.35*sine((210*pos+70)*t)
 k=round(start*R); pan=left+(right-left)*pos
 fx[k:k+len(t)]+=vol*(x*env)[:,None]*np.sqrt(np.stack([1-pan,1+pan],1))
# Rhodes voicings and a two-note response answered by glass, D minor.
chords=[(38,[53,57,60,64]),(34,[53,57,60,62]),(29,[52,55,57,60]),(36,[52,55,62,65]),(31,[53,57,58,62]),(34,[53,57,60,62]),(36,[52,55,57,62]),(38,[53,57,60,64])]
for b,(root,ch) in enumerate(chords):
 s=2.5*b
 cloud(max(0,s-.37),ch)
 for i,n in enumerate(ch):
  pluck(s+.016*i,n,.064-.003*i,(-.28,.21,-.19,.24)[i],.91 if b!=7 else 1.3)
 sub(s+.025,root,1.71 if b!=7 else 2.45,.142)
 if b in (1,2,3,4,5,6):
  sub(s+1.857,root+7 if b%2 else root+12,.47,.083)
 if b in (1,2,3,4,6):
  for j in range(4):
   pluck(s+1.25+j*.012,ch[j],.028,.16,.34)
 kick(s,.19 if b in (5,6) else .28)
 if b in (1,2,3,4,6):
  kick(s+1.56,.133)
  snap(s+1.265,.054)
  for k in range(1,8):
   t=time(.108);x=noise(t,6800,13500)*np.exp(-t*(36 if k%2 else 73))*ramp(t,.002)
   send(percussion,s+k*.3125+.012*(k%2),x,.013 if k%2 else .006,.33*(-1)**k)
# Call and answer. Keep air around the decision panel and the price marker.
for b,phrase in enumerate([
 [(0,74,.096),(.97,76,.071),(2,69,.101),(3.50,65,.059)],
 [(0,69,.089),(1.5,72,.058),(2.51,74,.087),(3,77,.047)],
 [(0,76,.069),(1,72,.083),(2.52,69,.07),(3.56,67,.044)],
 [(0,67,.076),(.52,69,.047),(1.5,72,.055),(3.,79,.074)],
 [(0,77,.103),(1.5,74,.056),(2.52,69,.065)],
 [(0,69,.059),(1,65,.047),(2,62,.066)],
 [(.5,67,.049),(1.5,72,.062),(2.98,76,.051),(3.5,77,.056)],
 [(0,74,.108),(1.,69,.066),(1.53,76,.032),(2.,74,.055)]
]):
 for i,(at,n,amp) in enumerate(phrase):
  pluck(b*2.5+at*beat+.019,n,amp,(-.15,.25,-.23,.07)[i],.49 if b!=7 else .87,True)
# Material accents. Short brass and cork strokes alternate with filtered air.
sweep(0,.93,.041,.55,-.36,.65)
tick(fx,.089,.08,.25,838,.05,True)
for i in range(8):tick(fx,.12+.026*i+.0058*i*i,.034*(1-i/11),.48-i*.047,1480-39*i,.009)
tick(fx,.92,.088,-.22,644,.021,True)
tick(fx,1.387,.061,-.32,990,.027)
sweep(3.07,1.22,.052,-.18,.68,.7)
for i in range(3):tick(fx,3.39+i*.126,.084-i*.012,.16+i*.15,677+i*200,.022,True)
tick(fx,4.325,.068,.45,1320,.043)
for i in range(15):
 x=i/14
 tick(fx,4.41+.96*(.72*x+.28*(x**3)),.026+.012*np.sin(x*np.pi),.4-.8*x,1820-590*x,.0075)
tick(fx,5.52,.1,-.34,590,.029,True)
tick(fx,5.665,.056,.26,880,.056)
sweep(6.86,1.07,.052,.67,-.56)
for i in range(23):
 tick(fx,7.56+i*.039,.009+i*.00061,-.14+i*.033,810+i*52,.011)
sweep(8.55,.94,.026,-.1,.52,1.7)
tick(fx,9.374,.085,.35,1174.66,.094)
tick(fx,9.396,.056,.35,1760,.083)
tick(fx,9.91,.041,-.19,734,.02,True)
sweep(11.29,.92,.049,.51,-.27,.7)
tick(fx,12.044,.061,.09,680,.028,True)
tick(fx,13.35,.136,-.38,824,.012,True)
tick(fx,13.423,.087,-.38,1333,.012,True)
sweep(13.46,.82,.026,-.25,.18,.55)
tick(fx,14.42,.045,-.07,881,.026)
sweep(16.105,1.05,.055,.77,-.29,.65)
tick(fx,17.121,.063,.19,771,.023,True)
tick(fx,17.49,.06,-.28,1174.66,.047)
# Reverb reflections, stereo width from detuned pad and cross-fed dotted echoes.
dry=keys+.72*space+.46*fx+.18*percussion
wet=np.zeros_like(keys)
for i in range(2):
 t=time(2.15)
 impulse=noise(t,245,5900)*np.exp(-t*3.16)*ramp(t,.055)
 impulse=impulse/np.sqrt(impulse@impulse)
 wet[:,i]=oaconvolve(dry[:,i],impulse)[:N]*.215
 for s,p in [(.044,.091),(.46875,.108),(.9375,.046)]:
  k=int(s*R)+381*i
  wet[k:,i]+=dry[:-k,1-i]*p
duck=1-.32*np.exp(-((T-9.375)/.235)**2)-.17*np.exp(-((T-13.4)/.24)**2)
score=(bass+keys+space+percussion)*duck[:,None]
out=score+fx+wet
out=sosfilt(butter(2,32,btype='highpass',fs=R,output='sos'),out,axis=0)
out=np.tanh(1.75*out)*.924
out*= (ramp(T,.012)*end(T,.84))[:,None]
def save(name,x):
 with wave.open('build/'+name+'.wav','wb') as w:
  w.setparams((2,2,R,0,'NONE','NONE'));w.writeframes((np.clip(x,-1,1)*32766).astype('<i2').tobytes())
for name,x in [('music',score),('foley',fx),('verb',wet),('mix',out)]:save(name,x)
print('peak, rms, stereo correlation',np.max(abs(out)),np.sqrt(np.mean(out**2)),np.corrcoef(out.T)[0,1])
