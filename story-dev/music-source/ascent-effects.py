"""Run from story-dev. Each mono bank uses 1.5 s slots: attack, hurt, death, then vine and burst."""
import numpy as np, subprocess as sp
from scipy.signal import butter,sosfilt,fftconvolve
from pathlib import Path
sr=32000
rng=np.random.default_rng(4741)
def put(at,x):
    i=round(at*sr);bus[i:i+len(x)]+=x
def layer(at,d,a,b,v,dec=3,rise=.005,band=False,h=0,shake=0):
    t=np.arange(round(d*sr))/sr
    env=np.minimum(1,t/rise)**1.6*np.exp(-dec*t/d)*np.minimum(1,(d-t)/.024)
    if band:
        x=sosfilt(butter(2,[a,b],'bandpass',fs=sr,output='sos'),rng.normal(size=len(t)))
        x/=x.std()*1.8
    else:
        f=b+(a-b)*(1-t/d)**2
        phase=2*np.pi*np.cumsum(f*(1+.052*np.sin(85*t)))/sr
        x=np.sin(phase)+h*(.74*np.sin(phase*2)+.48*np.sin(phase*3)+.28*np.sin(phase*5))
    put(at,x*env*v*(1-shake*np.sin(2*np.pi*t*17)**2))
def air(t,d,a,b,v,dec=4,rise=.002):layer(t,d,a,b,v,dec,rise,True)
def chips(t,n,d,f):
    for i in range(n):
        q=t+d*(i/n)**1.5;z=f*rng.uniform(.7,1.9)
        layer(q,.075,z,z*.78,.33*(1-i/n),5,.001,h=.55)
        air(q,.043,760,5800,.31*(1-i/n))
def water(t,n,d):
    air(t,d,900,5800,.26,2,.034)
    for u in np.sort(rng.uniform(0,d,n)):
        f=rng.uniform(490,1320);layer(t+u,.08,f,f*1.6,.24,3,.004)
def hoof(t,k):
    layer(t,.12,370*k,117*k,.7,5,.001,h=.76)
    air(t,.113,220,1560,.52)
def rock(t,p):
    layer(t,.32,p*2,p,.78,4,.002,h=.7)
    air(t,.26,120,1450,.63)
    for q in [3.1,4.65,7.2]:layer(t,.28,p*q,p*q*.96,.23,6,.001)
def score(j,k):
    global bus
    bus=np.zeros(sr*2)
    if j==0:
        if k==0:
            water(.03,26,.46);layer(0,.32,480,160,.39,2,.09,h=.35);layer(.09,.14,660,1170,.23,2)
        elif k==1:
            air(0,.11,410,2300,.41);layer(0,.155,1150,516,.47,2,h=.32);water(.015,4,.09)
        else:
            layer(0,.14,890,1100,.3);layer(.105,.36,1030,283,.48,2,h=.28);water(.26,13,.31)
    elif j==1:
        if k==0:
            for i,t in enumerate([0,.12,.2,.33,.39,.48]):hoof(t,[.87,1.1][i%2])
            air(.03,.59,1300,7400,.26,1.6,.26)
        elif k==1:
            hoof(0,1.47);layer(.012,.2,595,366,.56,2,h=.7)
        else:
            layer(0,.48,630,212,.5,2.4,h=.47,shake=.32);air(.19,.54,1600,6800,.2,2,.17)
            for i,n in enumerate([1568,1175,784]):layer(.17+i*.087,.45,n,n,.17,4)
    elif j==2:
        if k==0:
            layer(0,.35,165,79,.51,2,h=1,shake=.73)
            for i in range(3):
                t=.06+i*.075;air(t,.25,480,4300,.45,3,.025);layer(t,.19,900-i*65,190,.32,4,h=.6)
        elif k==1:
            hoof(0,.73);layer(.01,.22,284,105,.72,2,h=1,shake=.68)
        else:
            layer(0,.51,221,49,.61,2,h=1,shake=.62);hoof(.336,.64);chips(.36,8,.21,430)
    elif j==3:
        if k==0:
            air(0,.38,210,1800,.51,2,.056);layer(0,.37,204,69,.6,2,.04,h=.8)
            rock(.126,85);layer(.123,.45,833,481,.25,4)
        elif k==1:
            rock(0,173);chips(.01,6,.116,1240)
        else:
            for t,f in [(0,174),(.115,125),(.256,80),(.39,67)]:rock(t,f)
            chips(.06,27,.57,877)
    elif j==5:  # springy jelly, a compressed squeak, three diminishing pops
        if k==0:
            layer(0,.123,132,418,.66,1.55,h=.33)
            air(.013,.16,620,3400,.24,3,.015)
            layer(.085,.18,370,117,.66,3,h=.27)
        elif k==1:
            layer(0,.116,591,155,.6,2,h=.45)
            air(0,.091,310,1850,.31)
            layer(.052,.088,245,369,.29,3)
        else:
            layer(0,.205,326,84,.58,2,h=.34)
            for t,f,v in [(.115,473,.53),(.193,660,.39),(.299,942,.26)]:
                layer(t,.112,f*.57,f,v,2.6,h=.15)
                air(t,.067,1040,4300,.23)
            air(.14,.27,520,2700,.23,3,.035)
    elif j==6:  # hollow cap and dry spore puffs
        if k==0:
            for t,f in [(0,209),(.079,157)]:
                layer(t,.166,f*1.42,f,.67,4,.002,h=.71)
                air(t,.09,160,860,.44)
            air(.06,.262,740,4120,.4,3,.053)
        elif k==1:
            layer(0,.134,416,246,.5,3,.002,h=.65)
            layer(.008,.094,683,517,.27,4)
            air(0,.124,680,3700,.47,4)
        else:
            layer(0,.216,184,85,.56,3,h=.77)
            air(.045,.42,300,1810,.58,3,.046)
            air(.093,.38,1820,6660,.31,3,.078)
            for i,t in enumerate([.109,.143,.224,.269,.334]):
                layer(t,.086,476+i*94,366+i*98,.25-i*.03,4,h=.56)
    elif j==7:  # glass attack, short struck facets, cascading shards
        if k==0:
            air(0,.226,920,4650,.46,3,.026)
            layer(0,.164,442,972,.34,2,h=.24)
            for n,v in [(932,.53),(1401,.26),(2404,.12)]:
                layer(.068,.323,n,n*.996,v,5,.001)
        elif k==1:
            air(0,.077,1340,6650,.47)
            for n,v in [(741,.59),(1535,.31),(2116,.17)]:
                layer(0,.231,n,n,v,5,.001)
        else:
            air(0,.143,830,5410,.57)
            chips(.021,15,.328,1358)
            for i,n in enumerate([1760,1319,1109,880,659]):
                layer(.045+i*.061,.38,n,n*.998,.39-.033*i,4,.002)
    else:
        if k==0:
            rock(0,63);layer(0,.66,151,37,1.22,4,h=.64);air(.04,.57,55,610,.89);chips(.04,17,.36,480)
        elif k==1:
            rock(0,97);layer(.01,.31,380,200,.54,3,h=.55);layer(.012,.36,121,71,.57,3,h=.9,shake=.5)
        elif k==2:
            layer(0,.79,156,37,.9,2.7,h=1,shake=.39);rock(.26,71);chips(.17,22,.58,726)
            for i,n in enumerate([588,440,294]):layer(.32+i*.121,.65,n,n,.23,3)
        elif k==3:
            for i in range(4):
                t=i*.066;air(t,.205,560,5700,.44,3,.014);layer(t,.24,173+i*26,803,.38,3,h=.56)
            chips(.006,14,.35,550);layer(.01,.39,143,64,.7,2,h=.8)
        else:
            layer(0,1.13,136,34,1,3,h=.8);air(0,1.075,45,860,1,4);air(.018,.86,970,6200,.53,5)
            for i,n in enumerate([148,221,311,440]):layer(.018*i,.96,3*n,n,.32,3,h=.4)
            rock(.147,56);rock(.34,45);chips(.075,32,.82,680)
    ir=rng.normal(size=int(sr*.39))*np.exp(-np.arange(int(sr*.39))/sr*14);ir[:560]=0
    bus+=fftconvolve(bus,ir/np.linalg.norm(ir)*(.19 if j>=3 else .09))[:len(bus)]
    clip=bus[:sr*3//2];clip[-1800:]=0;clip[-2400:-1800]*=np.linspace(1,0,600)
    clip=np.tanh(clip/np.percentile(abs(clip),99.7)*.81)*.83
    return clip
for j,name in enumerate(['dewOtter','mapleFawn','thornBoar','blightGuard','mossback','grass_slime','mushroom_slime','crystal_slime']):
    music=np.concatenate([score(j,k) for k in range(5 if j==4 else 3)])
    target=Path('dist/assets/story/ascent')/(name+'.ogg')
    sp.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-c:a','libvorbis','-q:a','5',str(target)],input=music.astype('<f').tobytes(),check=True)
