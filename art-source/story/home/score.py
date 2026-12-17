"""Elina's window. Original 24-bar waltz, C major, quarter = 75.
Render the piano, harp, woodwind, room response, birds and fire from scratch.
Requires Python 3, numpy, scipy and ffmpeg with libvorbis. Run at repo root.
"""
import subprocess
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

sr = 32000
dt = .8
span = 72*dt
rand = np.random.default_rng(198605)
pi = np.pi
def filt(x, f, kind='lowpass'):
    return sosfilt(butter(2, f, fs=sr, btype=kind, output='sos'),x)
def noise(n):
    return rand.standard_normal(n)
def put(track,x,start,pan):
    n=len(track)
    pos=round(start*sr)%n
    y=x[:,None]*np.sqrt([1-pan,1+pan])*.72
    size=min(n-pos,len(y))
    track[pos:pos+size]+=y[:size]
    if size<len(y): track[:len(y)-size]+=y[size:]
def export(track,file,target,q):
    track-=np.mean(track,0)
    track*=target/np.sqrt(np.mean(track**2))
    track=.81*np.tanh(track/.81)
    path=Path('story-dev/dist/assets')/file
    path.parent.mkdir(parents=True,exist_ok=True)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-',
                    '-c:a','libvorbis','-q:a',str(q),str(path)],input=track.astype('<f4').tobytes(),check=True)

# Offsets are in quarter notes. Give the two hands independent timing.
song=np.zeros((round(span*sr),2))
def play(beat,midi,duration,gain,voice='felt',pan=0):
    f=440*2**((midi-69+rand.normal(0,.018))/12)
    delay=.014 if voice=='felt' else .023
    t=np.arange(int(sr*(duration*dt+1.25)))/sr
    phase=2*pi*f*t
    if voice=='wind':
        vib=.5*np.sin(2*pi*4.65*t)*np.minimum(t,1)
        y=np.sin(phase+vib)+.12*np.sin(phase*2+vib*2)+.058*np.sin(phase*3+vib*3)
        y+=.061*filt(noise(len(t)),[850,3700],'bandpass')
        y*=np.minimum(1,t/.15)**1.3*(1+.036*np.sin(30*t))*np.exp(-t*.28)
        release=.105
    elif voice=='pad':
        y=sum(np.sin(phase*r+rand.uniform(0,6)) for r in [.996,1.004,1,2.002])*.32
        y*=(1-np.exp(-t*3))*np.exp(-t*.38)
        release=.35
    else:
        string=voice=='harp'
        bell=voice=='glass'
        release=.28 if bell else .17
        partials=[1,.39,.23,.058,.042,.03] if string else [1,.4,.128,.067,.035,.012]
        if bell: partials=[1,.12,.17,.09,.03]
        y=np.zeros_like(t)
        # Paired piano strings, with slightly detuned upper partials.
        for k,a in enumerate(partials,1):
            if k*f>.43*sr: break
            ratio=([1,2.006,3.016,4.19,5.37][k-1] if bell else k*(1+.00009*k*k))
            rate=(1.26 if string else .76)*(f/320)**.28*(1+.66*(k-1))
            voice_phase=phase*ratio+rand.uniform(-.18,.18)
            y+=a*np.exp(-t*rate)*(.7*np.sin(voice_phase)+.3*np.sin(voice_phase*1.0019))
        y+=.13*filt(noise(len(t)),1700)*np.exp(-t*53)
        y*=1-np.exp(-t*(410 if string else 230))
    y*=np.exp(-np.maximum(0,t-duration*dt)/release)*np.minimum(1,(t[-1]-t)/.06)
    put(song,y*gain*rand.uniform(.93,1.04),beat*dt+rand.normal(0,.008)+delay,pan)

# bass, fifth, third, color, top
C=(36,43,52,55,62); G=(35,43,50,55,59); A=(33,45,52,55,60)
E=(40,47,55,59,64); F=(41,48,52,57,60); D=(38,45,53,57,60)
Cs=(40,48,55,60,64); Gs=(31,43,50,55,60); G7=(31,43,53,55,59)
chords=[C,G,A,E,F,Cs,D,Gs, F,G,A,Cs,F,E,D,G7, C,G,A,E,F,Cs,D,Gs]
# Each group fills one measure. None is a rest.
phrase=[
[(None,.5),(64,.5),(67,1),(72,1)],[(71,1.5),(67,.5),(62,1)],
[(64,1),(69,1.5),(67,.5)],[(64,2),(None,1)],
[(65,.5),(67,.5),(69,1),(72,1)],[(67,1.5),(64,.5),(60,1)],
[(62,1),(65,.5),(64,.5),(62,1)],[(67,2),(None,1)],
[(69,1),(72,1),(76,1)],[(74,1.5),(71,.5),(67,1)],
[(72,1),(71,.5),(69,.5),(67,.5),(69,.5)],[(64,2.5),(None,.5)],
[(65,1),(69,.5),(72,1.5)],[(71,1),(67,1),(64,1)],
[(62,.5),(64,.5),(65,1),(69,1)],[(67,1.5),(65,.5),(62,.5),(None,.5)],
[(64,.5),(67,.5),(72,1.5),(76,.5)],[(74,1),(71,1),(67,1)],
[(69,.5),(72,.5),(71,.5),(69,1),(67,.5)],[(64,2),(None,.5),(62,.5)],
[(60,1),(65,.5),(67,.5),(69,1)],[(67,1.5),(64,.5),(60,1)],
[(62,.5),(65,.5),(64,1),(62,1)],[(60,2.25),(None,.75)]]
for bar,(ch,line) in enumerate(zip(chords,phrase)):
    b=bar*3
    play(b,ch[0],2.35,.44,pan=-.09)
    for j,k in enumerate([1,2,3,4,2] if bar%2==0 else [1,3,2,4,3]):
        if j==4 and bar%4==3: continue
        play(b+.51+j*.5,ch[k],1.03,.23 if j in (0,2) else .16,'harp',-.29)
    if 4<=bar<22:
        for k in (1,2,3): play(b,ch[k],2.52,.105,'pad',.2)
    t=b
    for note,dur in line:
        if note is not None:
            flute=8<=bar<16
            play(t,note,dur*.91,.42 if flute else .56,'wind' if flute else 'felt',.14)
            if dur>=1 and (flute or bar in (2,6,17,19,23)):
                play(t+.013,note+12,.88,.096,'glass',-.18)
            if 16<=bar<22 and dur>1:
                play(t,ch[3],dur*.93,.15,pan=.16)
        t+=dur
    assert abs(t-b-3)<1e-6
for b,notes in [(10.6,[67,71,76]),(22.6,[62,67,71]),(34.6,[72,67,64]),(58.6,[67,64,62])]:
    for j,key in enumerate(notes): play(b+j*.42,key,.86,.22,'glass',-.34)
# Small wooden room, wrap the reverb tail into the next downbeat.
for channel in range(2):
    t=np.arange(int(sr*1.85))/sr
    ir=filt(noise(len(t)),4300)*np.exp(-4*t)*np.minimum(t*33,1)
    ir*=.25/np.linalg.norm(ir)
    for delay,gain in [(.037,.09),(.076,.075),(.138,.046),(.282,.03)]:
        ir[int(sr*(delay+.005*channel))]+=gain
    wet=fftconvolve(song[:,channel],ir)
    song[:,channel]+=wet[:len(song)]
    song[:len(wet)-len(song),channel]+=wet[len(song):]
export(song,'music/elina-morning.ogg',.087,3.7)

# The fire sits to the right and the birds outside the window to the left.
env=np.zeros((sr*22,2))
for i in range(2):
    t=np.arange(len(env))/sr
    hiss=filt(noise(len(t)),[75,670],'bandpass')
    hiss+=.09*filt(noise(len(t)),[900,4200],'bandpass')
    env[:,i]=hiss*(.31+.06*np.sin(2*pi*5*t/22)+.04*np.sin(2*pi*13*t/22))
    env[:,i]*=np.minimum(1,np.minimum(t,22-t)*10)
for start in rand.uniform(0,22,195):
    t=np.arange(round(.12*sr))/sr
    y=filt(noise(len(t)),rand.uniform(1400,5500))*np.exp(-t*rand.uniform(65,320))
    y+=.42*np.sin(2*pi*t*rand.uniform(190,780))*np.exp(-t*65)
    put(env,y*rand.uniform(.045,.38),start,rand.uniform(.22,.64))
for pos,ratio in [(1.35,1),(2.05,.94),(6.21,.72),(11.28,1.09),(12.12,1.03),(18.47,.81)]:
    for index,(offset,d,f0,f1,f2) in enumerate([(0,.148,2030,2670,2320),(.175,.11,2390,2620,2880),(.33,.20,2620,1960,1690)]):
        if ratio<.9 and index==1: continue
        t=np.arange(int(d*sr))/sr; u=t/d
        freq=ratio*(f0*(1-u)**2+2*f1*(1-u)*u+f2*u**2+57*np.sin(2*pi*18*t))
        phase=np.cumsum(freq)*2*pi/sr
        y=(np.sin(phase)+.104*np.sin(phase*2))*np.sin(pi*u)**1.8
        put(env,y*(.115 if ratio<1 else .166),pos+offset,-.53)
        put(env,y*.023,pos+offset+.087,.38)
export(env,'story/home/hearth.ogg',.009,3.4)
