"""Sunlit Spores. 32 bars in 6/8 at 80 dotted quarters per minute. Python, NumPy, SciPy and ffmpeg."""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt

out = Path(__file__).resolve().parents[3] / 'story-dev' / 'dist' / 'assets'
sr = 32000
tau = 2 * np.pi
rng = np.random.default_rng(1867)
song, brook = (np.zeros((sr * n, 2)) for n in (48, 16))


def render(buf, name, peak):
    f = out / name
    f.parent.mkdir(parents=True, exist_ok=True)
    samples = np.tanh(buf * 1.6)
    samples *= peak / np.abs(samples).max()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '2',
                    '-i', '-', '-c:a', 'libvorbis', '-q:a', '5', str(f)],
                   input=samples.astype('<f4').tobytes(), check=True)


def layer(buf, at, sound, pan):
    # The tail of every voice wraps cleanly to the opening beat.
    xy = sound[:, None] * np.sqrt([(1-pan)/2, (1+pan)/2])
    a = round(at * sr) % len(buf)
    n = min(len(xy), len(buf)-a)
    buf[a:a+n] += xy[:n]
    buf[:len(xy)-n] += xy[n:]


def hiss(n, low, high):
    b = butter(2, (low, high), btype='bandpass', fs=sr, output='sos')
    x = sosfilt(b, rng.normal(size=n))
    return x / x.std()


def play(start, key, beats, part, amp, pan):
    # Time in eighth notes. A little separation between repeated notes gives
    # the pitched percussion a rounded attack while keeping the tune legato.
    length = beats/4
    t = np.arange(round(length*sr))/sr
    a = tau*440*2**((key-69)/12)*t
    tail = np.minimum(1, (length-t)/.065)
    if part == 'reed':
        a += .1*np.sin(tau*t*5.15)*np.minimum(1,t*3) + .35*np.exp(-38*t)
        v = np.sin(a)+.096*np.sin(2*a)+.125*np.sin(3*a)+.03*np.sin(5*a)+.022*hiss(len(t),900,4700)
        v *= (1-np.exp(-38*t))*np.minimum(1, (length-t)/.12)
    elif part == 'marimba':
        v = np.sin(a)*np.exp(-3.9*t)+.31*np.sin(a*3.99)*np.exp(-16*t)+.12*np.sin(9.1*a)*np.exp(-38*t)
        v += .075*hiss(len(t),550,3300)*np.exp(-75*t)
        v *= 1-np.exp(-670*t)
    elif part == 'pizz':
        v = sum(np.sin(a*k*(1+.00004*k*k)+.13*k)*np.exp(-(3.2+k)*t)/k**1.26 for k in range(1,7))
        v *= 1-np.exp(-290*t)
    elif part == 'strings':
        v = sum((np.sin(.998*a*k)+np.sin(1.002*a*k+.41*k))/k**1.66 for k in range(1,6))
        v *= np.sin(np.pi*t/length)**1.35
    elif part == 'chime':
        v = (np.sin(a)+.21*np.sin(2.004*a)+.17*np.sin(3.046*a))*np.exp(-3.3*t)*(1-np.exp(-134*t))
    elif part == 'brush':
        v = hiss(len(t),4800,9500)*np.exp(-37*t)*(1-np.exp(-205*t))
    else:
        v = np.sin(a-6*np.exp(-55*t))*np.exp(-14*t)*(1-np.exp(-410*t))
    layer(song, start/4+rng.uniform(-.008,.008), amp*v*tail, pan)


# A small skipping figure answers the D-major theme in Leon's field.
# Eight bars in the upper register alternate with lower, softer responses.
chords = {
    'D': (38,54,57,62), 'G': (31,55,59,62), 'A': (33,52,57,61),
    'b': (35,54,59,62), 'e': (40,55,59,64), 'f': (30,54,57,61),
    'B': (35,54,57,63), 'a': (33,55,57,62)
}
harmony = 'DGDbeGaA'+'DGfbGAAD'+'bfGeGbBA'+'DGeAGaAD'
line = [
    [74,0,69,78,0,76],[74,0,71,67,0,0],[69,74,78,81,0,78],[76,74,0,71,0,0],
    [67,0,71,76,0,74],[71,69,67,62,0,0],[69,71,74,76,0,74],[73,0,69,0,0,0],
    [74,0,69,78,0,76],[74,71,0,79,0,78],[76,0,73,69,0,0],[71,73,74,78,0,0],
    [79,0,78,74,0,71],[69,0,0,76,0,0],[73,76,81,79,0,76],[74,0,0,0,0,0],
    [66,0,0,71,0,73],[69,0,0,66,0,0],[67,0,71,74,0,71],[76,0,0,74,0,0],
    [71,0,0,67,0,69],[71,74,0,78,0,0],[75,0,78,81,0,78],[76,0,73,0,0,69],
    [74,0,69,78,0,76],[74,71,0,79,0,0],[76,0,74,71,0,67],[69,73,76,81,0,0],
    [79,78,76,74,0,71],[69,71,74,76,0,0],[73,0,69,76,0,73],[74,0,0,0,0,0]]
assert len(harmony) == len(line) == 32
for i, (letter, tune) in enumerate(zip(harmony,line)):
    root,a,b,c = chords[letter]
    pos, soft = i*6, 16 <= i < 24
    for j in (0,3):
        play(pos+j,root+(7 if j else 0),2.8,'pizz',.196 if not j else .147,-.06)
        if not soft:
            play(pos+j,36 if not j else 41,1.5,'thump',.107 if not j else .064,0)
            play(pos+j+2,60,.76,'brush',.033,.41)
    for j,key in enumerate([a-12,b,c,b,a,b]):
        if j!=1 or not soft:
            play(pos+j,key,2.85,'marimba',.075 if j%3 else .103,-.4)
    play(pos-1,b-12,8,'strings',.038,.44)
    if soft or i>=24:
        play(pos-.36,c,7,'strings',.028,-.23)
    for j,key in enumerate(tune):
        if not key:
            continue
        gap=next((k for k in range(j+1,6) if tune[k]),6)-j
        duration=min(gap,3 if soft or i%4==3 else 2)
        play(pos+j,key,duration+.09,'reed' if i%8<6 else 'marimba',.101 if i%8<6 else .164,.13)
        if i%4==0 and j==0 or i>=24 and j==3:
            play(pos+j,key+12,4,'chime',.036,.48)
    if i%4==3:
        for j,key in enumerate([a,b,c]):
            play(pos+3+j,key+12,3,'marimba',.076+.006*j,.36)
for delay,vol in [(.059,.107),(.136,.077),(.25,.08),(.5,.045),(.75,.022)]:
    song += np.roll(song[:,::-1], round(sr*delay),axis=0)*vol
render(song,'music/sunlit-spores.ogg',.74)

# Rippling brook, near and far drops with rising pitch, then a faint
# cicada chorus. Every voice winds around the loop including its tail.
for i in range(16):
    t = np.arange(sr*4)/sr
    wave = (.108*hiss(len(t),280,1170)+.049*hiss(len(t),1570,5250))*np.sin(np.pi*t/4)**2
    layer(brook,i,wave,.67*np.cos(1.67*i))
    for k in range(8):
        f = rng.uniform(460,1640)
        u = np.arange(int(sr*.13))/sr
        v = np.sin(tau*f*(u+.69*u*u))*np.sin(np.pi*u/.13)**2
        layer(brook,i+rng.random(),v*rng.uniform(.009,.043),rng.uniform(-.85,.85))
for start,pan in [(1.3,-.56),(7.18,.44),(12.3,-.26)]:
    for j in range(4):
        t = np.arange(round(sr*.22))/sr
        s = .022*hiss(len(t),4350,5270)*(.6+.4*np.cos(tau*38*t))
        layer(brook,start+.293*j,s*np.sin(np.pi*t/.22)**1.6,pan)
render(brook,'story/sun-mushroom/brook.ogg',.59)
