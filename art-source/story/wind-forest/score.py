"""After the Pass. Original 24 bars in 3/4 at 90 bpm. Requires numpy, scipy, ffmpeg."""
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt
import subprocess
assets=Path(__file__).resolve().parents[3]/'story-dev/dist/assets'
sr=32000
rng=np.random.default_rng(1807)
tau=2*np.pi
eighth=1/3
def write(name, v, peak):
    out=assets/name
    out.parent.mkdir(parents=True,exist_ok=True)
    v=v*peak/np.max(abs(v))
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-',
                    '-c:a','libvorbis','-q:a','5',str(out)],input=v.astype('<f4').tobytes(),check=True)
def mix(dest,v,sec,pan):
    # All tails and echoes wrap around the loop.
    stereo=v[:,None]*np.sqrt([(1-pan)*.5,(1+pan)*.5])
    a=round(sec*sr)%len(dest)
    n=min(len(dest)-a,len(v))
    dest[a:a+n]+=stereo[:n]
    dest[:len(v)-n]+=stereo[n:]
def band(n,low,high):
    b=butter(2,[low,high],btype='bandpass',fs=sr,output='sos')
    v=sosfilt(b,rng.normal(size=n))
    return v/v.std()

score=np.zeros((48*sr,2))
def note(pos,midi,voice,dur,vol,pan):
    length=dur*eighth
    t=np.arange(round(length*sr))/sr
    f=440*2**((midi-69)/12)
    p=tau*f*t
    fade=np.minimum(1,(length-t)/min(.1,length/3))
    if voice=='reed':
        # Short breath attack and a small downward pitch release.
        p+=.32*np.sin(5.2*tau*t)*np.minimum(1,t*1.6)-.6*(1-np.exp(-24*t))
        v=np.sin(p)+.18*np.sin(2*p)+.08*np.sin(3*p)+.034*band(len(t),900,3400)
        env=(1-np.exp(-19*t))*np.minimum(1,(length-t)/.21)**1.55
    elif voice=='bow':
        p+=.19*np.sin(4.57*tau*t)
        v=sum((np.sin(p*k*.998)+np.sin(p*k*1.002+.22*k))/(2*k**1.55) for k in range(1,6))
        env=np.sin(np.pi*t/length)**1.15
    elif voice=='bell':
        v=np.sin(p)+.30*np.sin(p*2.005)*np.exp(-2*t)+.085*np.sin(p*4.05)*np.exp(-4*t)
        env=(1-np.exp(-125*t))*np.exp(-1.8*t)
    elif voice=='drum':
        v=np.sin(p+3.8*(1-np.exp(-t*65)))+.29*band(len(t),170,1300)*np.exp(-41*t)
        env=(1-np.exp(-310*t))*np.exp(-12*t)
    else:
        v=sum(np.sin(p*k*(1+.000071*k*k)+.33*k)*np.exp(-t*.89*k)/k**1.41 for k in range(1,8))
        v+=.1*band(len(t),700,4700)*np.exp(-65*t)
        env=(1-np.exp(-220*t))*np.exp(-.82*t)
    mix(score,vol*v*env*fade,pos*eighth+rng.uniform(-.009,.009),pan)

# Low B minor, with the octave D of the black leaf, then a lifted middle phrase in D.
chords=[
 (35,54,59,62,69),(31,50,59,62,66),(38,57,62,66,76),(33,52,57,61,71),
 (35,54,57,62,66),(31,50,55,59,69),(28,52,59,64,67),(30,54,58,61,69),
 (38,57,62,66,69),(37,52,57,61,76),(35,54,59,62,73),(31,50,55,59,69),
 (40,55,59,64,71),(38,54,57,62,69),(31,55,59,62,69),(33,52,57,61,71),
 (35,54,59,62,69),(30,52,57,62,66),(31,50,59,62,69),(38,57,62,66,76),
 (28,52,59,64,67),(31,50,55,59,69),(33,52,57,61,71),(30,54,59,61,66)]
tune=[
 [(2,74,2),(4,69,1),(5,66,1)],[(0,67,3),(3,66,1),(4,62,2)],
 [(0,64,1),(1,66,2),(3,69,2)],[(2,64,2),(4,61,1)],
 [(0,62,3),(3,66,1),(4,69,2)],[(0,71,3),(4,69,1),(5,66,1)],
 [(0,67,2),(2,64,2),(4,59,2)],[(0,61,4)],
 [(0,69,2),(2,74,1),(3,76,1),(4,78,2)],[(0,76,3),(3,73,1),(4,69,2)],
 [(0,71,2),(2,73,1),(3,74,3)],[(0,71,2),(3,67,2),(5,69,1)],
 [(0,71,1),(1,74,2),(3,76,2),(5,74,1)],[(0,69,3),(3,66,1),(4,64,2)],
 [(0,67,2),(2,69,1),(3,71,2)],[(0,69,4),(5,73,1)],
 [(0,74,3),(3,69,2),(5,66,1)],[(0,64,2),(2,66,1),(3,62,2)],
 [(0,59,2),(2,62,1),(3,67,2),(5,66,1)],[(0,64,2),(2,66,2)],
 [(0,59,2),(2,64,2),(4,67,2)],[(0,66,1),(1,62,3)],
 [(0,61,2),(2,64,1),(3,69,2)],[(0,66,3)]]
for i,(root,a,b,c,d) in enumerate(chords):
    start=6*i
    wide=8<=i<16
    note(start-.7,root,'bow',8,.13,-.17)
    note(start-1,b,'bow',8,.052,.4)
    if i>=4:note(start+.35,c,'bow',6.7,.047,-.39)
    for j,n in enumerate([root+12,a,c,b,d,c] if i%2==0 else [root+12,b,a,d,c,a]):
        if j==5 and not wide:continue
        note(start+j,n,'harp',5,.12 if not j else (.067 if j%2 else .082),-.4+j*.11)
    for beat,key,duration in tune[i]:
        note(start+beat,key,'reed' if i<16 else 'bow',duration+.14,.117 if wide else .093,-.06)
    if 4<=i<20:
        note(start,36,'drum',1.4,.1,.03)
        note(start+3,43,'drum',1,.052,.13)
        if wide:note(start+5,48,'drum',.68,.034,-.2)
    if i%4 in [0,3]:note(start+(4 if i%4 else 0),d+12,'bell',5,.044,.43)
for dt,amp in [(.081,.115),(.233,.096),(.453,.073),(.799,.045)]:
    score+=np.roll(score[:,::-1],round(sr*dt),axis=0)*amp
write('music/after-the-pass.ogg',np.tanh(score*1.7),.76)

# One 16s period of interleaved gusts with low branches and bright grass rustle.
length=16*sr
wind=np.zeros((length,2))
for k in range(16):
    t=np.arange(4*sr)/sr
    noise=band(len(t),105+k%5*33,430+k%3*80)*.74+band(len(t),1100,5300)*.17
    v=(np.sin(np.pi*t/4)**2)*noise*(.63+.31*np.sin(k*1.17))
    mix(wind,v,k,.68*np.cos(k*1.46))
for k in range(90):
    t=np.arange(round(sr*rng.uniform(.14,.6)))/sr
    mix(wind,np.sin(t*np.pi/t[-1])**2*band(len(t),2900,7000)*.075,rng.uniform(0,16),rng.uniform(-.9,.9))
write('story/wind-forest/reeds.ogg',wind,.62)
