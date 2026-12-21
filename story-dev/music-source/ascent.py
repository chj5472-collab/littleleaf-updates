"""Six original field scores. Run from story-dev with numpy, scipy and ffmpeg."""
import numpy as np, subprocess as sp
from scipy.signal import butter,sosfilt,fftconvolve
from pathlib import Path
from functools import lru_cache
R=32000
# root, scale, tempo, beats/bar, harmonic sections, lead phrases in eighths.
# A/B/C/A' form. 0 is a rest, - sustains, 8 starts the second octave.
scores=[
('silver-ripples',62,[0,2,4,6,7,9,11],96,4,'1564 2515 6425 1561',
'3-5-608- 9--865-- 6-3-2-3- 5---0-32 2-36-532 5--232-- 8-9-658- 5---0-56 8-6-539- 8--653-- 2-3-5-69 5---0-32 3-568-9- 5--236-- 8-6-53-2 1-----00'),
('coals-and-stars',55,[0,2,4,5,7,9,11],72,4,'1465 1425 6345 1451',
'5--38-7- 6---50-3 3-56-8-6 5-----02 3-5-8-9- 8--65-3- 4-3-2-6- 5---0-23 6-8-9--8 7-5-3--- 4-68-653 2-----02 3--58-7- 6-5-4-3- 2--352-- 1-----00'),
('amber-antlers',57,[0,2,3,5,7,8,10],120,3,'1637 4615 3674 1671',
'3-582- 1--034 5-73-- 4--025 6--895 6-431- 3-251- 2---05 7-95-- 8--065 4-724- 6---04 3-58-7 6-43-- 2-4572 1---00'),
('roots-below',52,[0,2,3,5,7,9,10],80,4,'1143 6171 4347 1411',
'0-5--032 1-----00 4--65-02 3----0-5 6-0-8-6- 5-----03 2--47-02 1------- 4---6-58 7--530-- 9-8-60-4 2---0-32 5--8-532 4--602-- 3---2-05 1-----00'),
('ashen-vow',50,[0,1,3,5,7,8,10],100,4,'1264 1267 4612 7621',
'5---3-2- 2--436-- 8---6503 4-----06 5-8--532 4--62--- 3-68-653 2-----07 9---8-64 6-8-3--- 5--83-51 2-----04 7--429-- 8--63-0- 4--32--- 1-------'),
('blackleaf-siege',50,[0,1,3,5,7,8,10],144,4,'1162 1742 6347 1621',
'1-015-32 1-58--05 6--38-65 4-2-02-4 5--815-3 4-72--04 6-046-89 9--420-2 8-68--03 7--53-05 6-49-864 7--42-04 5-128-05 6-38--06 4-324-02 1---0512')]
# Harmonic amplitudes, attack, release, damping.
voices={
'harp':([1,.49,.24,.11,.07,.04],.004,.48,3.3),
'lute':([1,.45,.14,.26,.12,.08,.03],.006,.29,2.3),
'drop':([1,.04,.19,.06],.006,.66,3.8),
'flute':([1,.19,.085,.03],.09,.16,.21),
'reed':([1,.13,.54,.08,.18,.02,.06],.055,.16,.3),
'bow':([1,.62,.42,.26,.17,.13,.09,.07,.047,.03],.095,.22,.12),
'veil':([1,.36,.16,.08,.04],.47,.8,.09),
'horn':([1,.84,.55,.35,.21,.11,.08,.04],.055,.2,.42),
'bass':([1,.47,.26,.11],.021,.2,.49),
'pluck':([1,.72,.4,.22,.1],.008,.105,5.8),
'bell':([1,.33,.16,.06],.008,1.45,1.7)}
@lru_cache(400)
def synth(v,n,d):
    rng=np.random.default_rng(113*n+int(d*1000))
    if v in ('drum','brush','rim'):
        t=np.arange(R)/R
        noise=sosfilt(butter(2,180 if v=='drum' else 4200,'low' if v=='drum' else 'high',fs=R,output='sos'),rng.normal(size=len(t)))
        x=np.sin(2*np.pi*((56 if v=='drum' else 183)*t+.88*(1-np.exp(-65*t))))*np.exp(-t*(8 if v=='drum' else 29))
        return ((x if v!='brush' else 0)+noise*np.exp(-t*(12 if v=='drum' else 21))*.5).astype('f')
    h,a,r,decay=voices[v];a=min(a,d*.58)
    t=np.arange(int((d+r)*R))/R; f=440*2**((n-69)/12)
    wide=v in ['veil','bow','horn']
    phase=2*np.pi*f*t
    if wide or v in ['flute','reed']:
        phase+=f*.00075*np.sin(2*np.pi*(4.5+n%7*.14)*t)*(1-np.exp(-4*t))
    x=0
    for i,w in enumerate(h):
        k=[1,2.006,3.98,6.13][i] if v=='bell' else i+1
        if f*k>R*.43:break
        ph=phase*k+rng.uniform(0,6)
        y=np.sin(ph)
        if wide:y=.5*y+.32*np.sin(ph*1.0031)+.32*np.sin(ph*.9967)
        x+=w*y*np.exp(-t*i*decay*.25)
    if v=='flute':x+=rng.normal(size=len(t))*.018
    env=np.sin(np.minimum(1,t/a)*np.pi/2)**2*np.exp(-t*decay)*np.minimum(1,(d+r-t)/r)**2
    return (env*x/np.linalg.norm(h)).astype('f')
def render(j):
    name,key,scale,bpm,meter,changes,mel=scores[j]
    beat=60/bpm; bar=beat*meter; size=round(32*bar*R)
    bus=np.zeros((2,size),'f');rng=np.random.default_rng(902+j)
    def note(i):return key+12*((i-1)//7)+scale[(i-1)%7]
    def hit(v,n,pos,d,vol,pan=0):
        z=synth(v,n,round(d*beat,4));start=round((b*bar+pos*beat+rng.uniform(-.007,.007))*R)%size
        y=z*vol*rng.uniform(.9,1.05)*np.sqrt([[1-pan],[1+pan]])
        m=min(len(z),size-start);bus[:,start:start+m]+=y[:,:m]
        if m<len(z):bus[:,:len(z)-m]+=y[:,m:]
    for b in range(32):
        q=b%16;section=b//8;root=int(changes.replace(' ','')[q])
        chord=[note(root+i) for i in (0,2,4,7)]
        low=chord[0]-12
        if low>48:low-=12
        while chord[0]>key+5:chord=[chord[2]-12,*chord[:3]]
        line=mel.split()[q];assert len(line)==meter*2
        for i,c in enumerate(line):
            if c in '-0':continue
            length=1
            while i+length<len(line) and line[i+length]=='-':length+=1
            pitch=note(int(c))+(12 if j in [1,2,3,4] else 0)
            voice=[['flute','drop','flute','flute'],['lute','flute','lute','lute'],['reed','bow','reed','bow'],['bell','reed','flute','bell'],['bow','bell','horn','bow'],['horn','bow','horn','horn']][j][section]
            if j==2 and voice=='reed':pitch-=12
            hit(voice,pitch,i/2,length*.46,.34 if voice!='bell' else .25,-.09)
            if section>=2 and (length>1 or i==0):
                hit(['drop','harp','pluck','drop','bell','bow'][j],pitch+(12 if j in (0,5) else -12),i/2+.025,length*.42,.15,.32)
        hit('bass',low,0,meter*.9 if j<4 else 1.4,.25)
        for k,n in enumerate(chord[:3]):
            if j!=2 or section>0:hit('veil' if j!=5 else 'bow',n-(12 if j==0 else 0),0,meter-.15,.127 if j!=5 else .11,(k-1)*.55)
        if j<2:
            for i,k in enumerate(([0,2,3,1,2,1,3,2] if j==0 else [0,2,1,2,3,2,1,2])):
                if (i+b)%8==5:continue
                hit('harp' if not j else 'lute',chord[k]-(12 if not j else 0),i*.5,1.2,.165 if i%2==0 else .115,(-1)**i*.42)
            if b%2==1:hit('drop' if not j else 'bell',chord[2]+12,3.25,1,.095,.6)
            if j==1 and section in (1,2):hit('brush',0,2,.2,.095,.4)
        elif j==2:
            for t in [1,2]:
                for k in range(3):hit('pluck',chord[k],t+k*.022,.6,.17 if t==1 else .12,.35)
            if b%2:hit('lute',chord[2],2.5,.45,.19,-.5)
            if section!=0:hit('brush',0,1,.2,.19,-.45)
        elif j==3:
            for i,k in enumerate([0,2,1,3]):
                if (b+i)%4!=1:hit('harp',chord[k]+12,i+.5,.75,.12,(-1)**b*.6)
            if b%4==2:hit('reed',chord[2],2,2.5,.12,.52)
            if section in (1,2):hit('drum',0,0,.5,.15)
        else:
            for i in range(8):
                if j==4 and i in (1,4,7):continue
                hit('pluck',low+[0,12,7,0,12,7,0,12][i] if root!=5 else low+12,i*.5,.45,.22 if i in (0,3,6) else .14,-.34)
            for t in ([0,2.75] if j==4 else [0,1.5,3]):
                hit('drum',0,t,.5,.35 if j==4 else .55)
                if j==5:hit('bass',low+12,t,.45,.2)
            if j==5:
                for t in [1,3]:hit('rim',0,t,.3,.22,.22)
                for i in range(8):hit('brush',0,i/2,.2,.16 if i%2 else .085,.52)
                if b%4==3:
                    for i in range(3):hit('rim',0,3.25+.25*i,.2,.11+i*.04,-.3)
            if b%2==0:hit('bell',chord[2]+12,0,2,.13,.45)
    # Circular stereo reflections: the final measure rings into the first.
    dry=bus.mean(0)
    for ch in range(2):
        t=np.arange(R*3)/R
        ir=sosfilt(butter(2,4400,fs=R,output='sos'),rng.normal(size=len(t))*np.exp(-t*[2.8,3.7,3,1.65,1.9,3.1][j]))
        ir[:850]=0;ir*=([.32,.24,.26,.46,.4,.29][j]/np.linalg.norm(ir))
        wet=fftconvolve(dry,ir.astype('f'));bus[ch]+=wet[:size];bus[ch,:len(wet)-size]+=wet[size:]
    bus=np.tanh(bus/bus.std()*[.122,.116,.125,.112,.134,.16][j])*.91
    target=Path('dist/assets/music')/(name+'.ogg')
    sp.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-','-c:a','libvorbis','-q:a','3',str(target)],input=bus.T.astype('<f').tobytes(),check=True)
    print(name,size/R,target.stat().st_size,flush=True)
if __name__=='__main__':
    for j in range(6):render(j)
