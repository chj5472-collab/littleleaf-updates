"""Original story scores. From story-dev run python music-source/ashes.py
with NumPy, SciPy and ffmpeg. No samples or soundfonts required."""
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from functools import lru_cache
from pathlib import Path
import subprocess
R=32000
rng=np.random.default_rng(7041)
pi=np.pi
@lru_cache(320)
def voice(k,n,ms):
    t=np.arange(round(ms*R/1000))/R
    f=440*2**((n-69)/12)
    w=2*pi*t*f
    end=ms/1000-t
    if k in ('bow','viola'):
        # Independently tuned desks with staggered vibrato.
        x=0
        for det in [-.004,-.001,.0016,.0045]:
            v=rng.uniform(0,6)
            a=w*(1+det)+rng.uniform(0,6)+f*.00047*np.sin(2*pi*(4.6+det*70)*t+v)
            x=x+(np.sin(a)+.43*np.sin(2*a)+.24*np.sin(3*a)+.14*np.sin(4*a)+.09*np.sin(5*a))*.45
        x*=np.minimum(1,t/(.29 if k=='bow' else .11))*np.minimum(1,end/.34)*(.83+.17*np.sin(3*t))
    elif k=='drum':
        x=(np.sin(w+14*(1-np.exp(-t*27)))+.21*np.sin(w*1.53))*np.exp(-4*t)
        x+=rng.normal(0,.5,len(t))*np.exp(-t*25)
    else:
        bell=k=='bell'
        x=0
        for j,amp in enumerate([1,.5,.22,.11,.06,.025],1):
            ratio=([1,2,2.99,4.12,5.41,6.79][j-1] if bell else j*(1+.00013*j*j))
            x=x+amp*np.exp(-t*(.52 if bell else 1.14)*j**.72)*(np.sin(w*ratio)+.42*np.sin(w*ratio*1.0013))
        x*=np.minimum(1,t/.009)*np.minimum(1,end/.22)
    return (x*np.minimum(1,t/.004)*np.minimum(1,end/.025)).astype('f')
chords={
 'd':[38,57,62,65,76],'b':[34,53,62,69,74],'g':[31,55,62,65,70],
 'a':[33,52,61,67,76],'f':[41,57,60,65,72],'c':[36,55,60,64,74],
 'e':[40,55,62,67,70],'s':[33,52,62,67,74],'m':[33,53,60,65,69],
 'h':[37,57,61,64,69],'j':[35,55,62,67,74],'t':[36,53,60,65,69]}
# Melodic phrases in D minor. Dashes leave rests or let the previous tone ring.
fire_lines=[
 '74 - 69 70|69 65 - -|67 - 62 65|64 - - 61|62 - 65 69|70 - 74 -|72 69 67 65|64 - - -',
 '65 67 69 -|72 - 76 74|69 - 70 72|74 - - 77|76 74 72 69|70 69 67 -|65 64 62 -|61 - 64 69',
 '74 - 77 76|74 72 69 65|67 70 74 -|76 - 73 -|77 - 76 74|79 76 72 -|70 74 77 79|81 - - -',
 '82 - 81 77|79 - 76 72|81 77 76 74|73 - - -|74 69 65 62|65 - 67 69|70 - 67 64|61 - - -',
 '62 - - 65|67 69 - 72|74 - - 77|76 - 74 72|70 69 67 65|64 - 65 67|69 - 67 65|64 - - 61',
 '74 - 69 70|69 - 65 -|67 - 62 -|64 - - -|65 - 64 62|57 - - -|55 - 58 -|57 - - -']
ash_lines=[
 '74 - - -|69 - 70 -|65 - - -|- - 64 -|62 - 65 -|69 - - -|67 - 64 -|- - - -',
 '65 - 69 72|74 - - -|72 - 69 -|67 - - 64|65 - - -|62 - 65 -|64 - - 62|61 - - -',
 '62 - 65 -|69 - 74 -|70 - - 69|67 - 65 -|72 - - -|76 74 - 72|69 - 67 -|65 - - -',
 '77 - 76 74|72 - - -|69 - 70 -|74 - - 76|77 - - -|74 - 69 65|67 - - 70|69 - - -',
 '65 - - 67|69 - 72 -|74 - - 72|70 - - -|67 - 69 70|74 - - -|76 - 74 -|73 - - -',
 '74 - - -|69 - 70 -|65 - - -|64 - - -|62 - - 65|57 - - -|55 - 57 -|- - - -']
def score(fire):
    beat=.625 if fire else .75
    size=int(48*4*beat*R)
    bus=np.zeros((2,size),dtype='f')
    def put(k,n,when,dur,gain,pan=0):
        a=voice(k,n,int(dur*beat*1000))
        start=round(when*beat*R)%size
        for i in (0,1):
            v=gain*(1+pan*(i*2-1))**.5
            count=min(len(a),size-start)
            bus[i,start:start+count]+=v*a[:count]
            if count<len(a):bus[i,:len(a)-count]+=v*a[count:]
    harmony=(['dbgasbga','bcfdbgsa','dbgadcbs','bcfhdgea','gmdcbgsa','dbgsdmga'] if fire
             else ['dbfcgmsa','fbcsgbea','dbgtfcmd','bcgdfbgs','fmdggbsa','dbfcdbgs'])
    for section,phrase in enumerate(fire_lines if fire else ash_lines):
        for bar,(symbol,mel) in enumerate(zip(harmony[section],phrase.split('|'),strict=True)):
            c=chords[symbol]
            start=section*32+bar*4
            energy=([.67,.8,1,.94,.6,.39] if fire else [.21,.41,.68,.84,.55,.24])[section]
            put('bow',c[0],start,4.66,.23*energy,-.16)
            for i,n in enumerate(c[1:4]):
                put('bow',n,start+i*.056,4.63,.103*energy,[-.53,.47,.24][i])
            put('piano',c[0]+12,start,4.5,.145,-.32)
            if fire:
                for j in ([0,1.5,2,3.5] if bar%3 else [0,.75,1.5,2.5,3]):
                    put('viola',c[0]+(7 if j==1.5 else 12),start+j,.7,.26*energy,-.35)
                if section<5:
                    put('drum',32,start,2.7,.59*energy)
                    if bar%2:put('drum',39,start+2.5,1.7,.34*energy)
                    if section in (2,3):put('drum',32,start+3.5,1,.21)
            pattern=([1,2,3,2,4,3,2,3] if bar%2 else [1,3,2,4,1,2,3,2])
            for j,ix in enumerate(pattern):
                if not fire and (j in (0,3,6) or section in [0,5] and j%2==0):continue
                if fire and section in (4,5) and j%2:continue
                put('piano',c[ix],start+j*.5+rng.uniform(.01,.044),2.4,(.061+.091*energy)*rng.uniform(.74,1),.4)
            for j,x in enumerate(mel.split()):
                if x=='-':continue
                n=int(x)
                at=start+j+rng.uniform(.002,.03)
                put('piano',n,at,3.9,.245 if fire else .206,-.08)
                if j==0 and bar%2==0:put('bell',n+12,at+.04,5,.047,.33)
                if (fire and section in (1,2,3)) or (not fire and section in (2,3,4)):
                    put('viola',n-(12 if section!=2 else 0),at,1.45 if fire else 2.23,.19*energy,.19)
    # Circular convolution carries the previous tail across the loop boundary.
    for i in range(2):
        t=np.arange(R*4)/R
        ir=rng.normal(size=len(t))*np.exp(-t*(2.35 if fire else 1.76))
        ir[:1100]=0
        ir=sosfilt(butter(2,4900,fs=R,output='sos'),ir)
        ir*=.36/np.linalg.norm(ir)
        wet=fftconvolve(bus.mean(0),ir.astype('f'))
        bus[i]+=wet[:size]
        bus[i,:len(wet)-size]+=wet[size:]
    bus=np.tanh(bus*(.15 if fire else .114)/bus.std())*.92
    target=Path('dist/assets/music')/('embers-at-dusk.ogg' if fire else 'empty-table.ogg')
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-','-c:a','libvorbis','-q:a','3',str(target)],input=bus.T.astype('<f').tobytes(),check=True)
score(True)
score(False)
