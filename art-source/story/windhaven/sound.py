"""Rebuild the stereo effects with python, numpy, scipy and ffmpeg. No samples."""
import numpy as np, subprocess as sp
from scipy.signal import butter, sosfilt, fftconvolve
from pathlib import Path
destination=Path(__file__).resolve().parents[3]/'story-dev/dist/assets/story/springs'
destination.mkdir(exist_ok=True,parents=True)
R=44100
rng=np.random.default_rng(12851)
t=lambda n:np.arange(int(R*n))/R
sin=lambda cycles:np.sin(np.pi*2*cycles)
def air(seconds,lo=350,hi=4700):
    v=sosfilt(butter(2,[lo,hi],fs=R,output='sos',btype='band'),rng.normal(size=len(t(seconds))))
    return v/(np.std(v)+1e-9)
def start(sec):
    global out
    out=np.zeros((len(t(sec)),2))
def add(a,x,p=0):
    n=int(R*a)
    cut=min(len(x),len(out)-n)
    if cut>0: out[n:n+cut]+=x[:cut,None]*np.sqrt([.5-.48*p,.5+.48*p])
def bell(a,m,v=1,tail=.53,pan=0):
    f=440*2**((m-69)/12)
    u=t(3.6*tail)
    wave=sin(f*u+.003*sin(3.4*u))+.29*sin(2.001*f*u)*np.exp(-u*3)+.16*sin(3.013*f*u)*np.exp(-u*9)+.06*sin(5.3*f*u)*np.exp(-u*18)
    add(a,v*wave*np.minimum(1,u/.006)*np.exp(-u/tail),pan)
def drop(a,f,v,p):
    u=t(.11)
    add(a,v*(sin(f*(u+.005*np.exp(-98*u)))+.09*air(.11,850,4800))*np.minimum(1,u*800)*np.exp(-44*u),p)
def wash(a,d,lo,hi,v):
    u=t(d)
    for pan in (-.82,.82):
        add(a,v*air(d,lo,hi)*np.sin(np.pi*u/d)**2,pan)
def save(k,peak,loop=False):
    global out
    if loop:
        n=R
        z=np.linspace(0,np.pi/2,n)[:,None]
        out[:n]=out[:n]*np.sin(z)+out[-n:]*np.cos(z)
        out=out[:-n]
    else:
        u=t(1.35)
        for i in range(2):
            h=air(1.35,220,4800)*np.exp(-u*4)*np.minimum(1,22*u)
            out[:,i]+=fftconvolve(out[:,i],.32*h/np.linalg.norm(h))[:len(out)]
        out[-R//6:]*=np.linspace(1,0,R//6)[:,None]
    y=peak*out/np.max(abs(out))
    sp.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac','2','-i','-','-c:a','libvorbis','-q:a','4',str(destination/(k+'.ogg'))],input=y.astype('<f4').tobytes(),check=True)
start(13)
for p in [-.85,.85]:
    u=t(13)
    add(0,(air(13,160,540)*.32+air(13,460,2560)*.34+air(13,3000,8200)*.25)*(.83+.08*sin(u*.83+p)+.09*sin(u*.46)),p)
for i in range(720):
    drop(rng.uniform(0,13),rng.uniform(380,1780),rng.uniform(.1,1.1),rng.uniform(-.92,.92))
save('idle',.175,True)
start(1.65)
drop(.02,710,.55,-.3); drop(.123,1320,.35,.3)
bell(.08,81,.5,.22,.25);bell(.23,88,.31,.3,-.25)
save('near',.34)
start(2.8)
wash(0,.92,670,5700,.074)
for i,n in enumerate([62,69,74,78,81,88,90]):
    bell(.05+.102*i,n,.68-i*.056,.54,.54*sin(i*.29))
for i in range(20):drop(.1+i*.04,rng.uniform(350,1400),.18,rng.uniform(-1,1))
bell(.66,50,.72,.7);bell(.69,86,.4,.61)
save('activate',.54)
start(2.45)
wash(.02,1.14,580,4800,.044)
for i,n in enumerate([71,74,78,83,86]):
    bell(.06+i*.128,n,.58,.38,i*.27-.54)
    drop(.05+i*.128,550+i*153,.29,.58-i*.26)
bell(.67,66,.28,.55)
save('heal',.45)
start(2.6)
wash(0,.9,130,2800,.087)
u=t(.74);add(0,.28*np.sin(np.pi*u/.74)**2*sin(890*u-500*u*u))
for i,n in enumerate([93,88,86,81,76,74,69,62]):bell(.05+i*.081,n,.27+i*.047,.33,.62-i*.17)
drop(.68,495,.78,-.2);bell(.68,86,.26,.53)
save('return',.52)
start(3.35)
wash(0,1.15,230,4500,.055)
for i,n in enumerate([47,54,59,62,66,71,74,78,83,86,90]):bell(.06+i*.091,n,.49,.43,.46*sin(i*.26))
for i,n in enumerate([50,57,62,69,78,86]):
    bell(1.0+i*.018,n,.52-i*.048,.78,.55*sin(i*.44))
save('revive',.56)
start(2.35)
for i in range(30):
    a=rng.uniform(0,.54)
    add(a,.28*air(.18,650,5400)*np.exp(-t(.18)*77),rng.uniform(-.8,.8))
for i,n in enumerate([70,63,59,47]):bell(.08+i*.19,n,.33,.27,.35-.19*i)
wash(0,1.87,160,1200,.052)
save('dry',.31)
