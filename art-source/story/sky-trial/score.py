"""Four Petals. 24 bars of 4/4 at 90 bpm. Python + NumPy, SciPy and ffmpeg."""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt

out = Path(__file__).resolve().parents[3] / 'story-dev' / 'dist' / 'assets'
sr = 32000
tau = 2 * np.pi
rng = np.random.default_rng(1223)
song, wind = (np.zeros((sr * n, 2)) for n in (64, 24))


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


beat = 2/3


def play(at, midi, length, voice, vol, pan):
    t = np.arange(round(length*beat*sr)) / sr
    phase = tau*440*2**((midi-69)/12)*t
    if voice == 'silk':
        # Plucked bridge zither, bright strike and a downward settling bend.
        a = phase - 1.15*np.exp(-t*38) + .13*np.sin(tau*5*t)
        s = sum(np.sin(a*i*(1+.00019*i*i))*np.exp(-(1.5+i*.51)*t)/i**1.42 for i in range(1, 8))
        s += .06*hiss(len(t), 880, 4100)*np.exp(-44*t)
        s *= 1-np.exp(-290*t)
    elif voice == 'bell':
        s = (np.sin(phase)+.3*np.sin(phase*2.01)*np.exp(-t*2)+.19*np.sin(phase*3.96)*np.exp(-t*3))
        s *= (1-np.exp(-130*t))*np.exp(-1.69*t)
    elif voice == 'bamboo':
        a = phase + .18*np.sin(tau*5.2*t)*np.minimum(1,t*3)+1.32*np.exp(-t*22)
        s = np.sin(a)+.22*np.sin(2*a)+.068*np.sin(3*a)
        s += (.057+.1*np.exp(-t*10))*hiss(len(t), 610, 3900)
        s *= np.sin(np.pi*t/(beat*length))**.49 * (.94+.06*np.cos(tau*5.2*t))
    elif voice == 'bow':
        s = sum(np.sin(phase*d+.09*np.sin(tau*4.2*t)) for d in (.995, .999, 1.004))/3
        s += .21*np.sin(phase*2.001)
        s *= np.sin(np.pi*t/(beat*length))**1.39
    else:
        s = (np.sin(tau*77*t-12*np.exp(-t*24))+.2*hiss(len(t),200,1100))
        s *= (1-np.exp(-270*t))*np.exp(-7*t)
    s *= vol*np.minimum(1,(t[-1]-t)*9)
    start = at*beat+rng.uniform(-.008,.008)
    layer(song,start,s,pan)
    for dt, gain, side in [(.081,.135,-pan),(.317,.11,.47),(.51,.09,-.73),(.68,.065,.75),(1.03,.038,-.37)]:
        layer(song,start+dt,s*gain,side)


# Four variations on the opening call. D minor pentatonic over moving roots.
D = (38,45,53,57,62,65)
B = (34,41,50,57,60,65)
F = (41,48,53,57,60,67)
C = (36,43,52,55,62,67)
G = (31,43,50,58,62,65)
A = (33,45,52,55,62,64)
bars = [D,B,F,C, D,G,B,A, B,C,D,F, G,B,C,A, D,F,G,B, C,A,D,A]
for i,chord in enumerate(bars):
    pos = 4*i
    for n in range(3):
        play(pos-.71, chord[n], 5.44, 'bow', [.127,.061,.048][n], [.08,-.5,.55][n])
    for k,j in enumerate([[1,2,3,4,5,3,4,2],[1,3,4,5,2,3,4,None],[1,2,4,3,2,4,None,5]][i%3]):
        if j is None or (i >= 21 and k>4):
            continue
        play(pos+.5*k, chord[j], 2.33, 'silk', [.18,.082,.116,.09,.145,.09,.12,.082][k], -.5+.128*j)
    if i in (0,2,5,9,11,14,17,20,22):
        for k,j in enumerate([4,3,5]):
            play(pos+.74*k, chord[j]+12, 3.3, 'bell', .057-k*.009, .52-.46*k)
    if 4 <= i < 21:
        play(pos,38,1,'drum',.097,0)
        play(pos+2.5,38,1,'drum',.061,.12)

for bar, phrase in [
    (1,[(2,69,.87),(3,72,.9),(4,74,2.51),(6.5,72,.5),(7,69,1.58)]),
    (4,[(0,65,1.43),(1.5,67,.5),(2,69,1.69),(4,67,2.74),(7,62,.85)]),
    (6,[(0,65,1.49),(1.5,69,.47),(2,72,1.82),(4,69,2.6)]),
    (8,[(0,74,2.49),(2.5,72,.5),(3,69,.95),(4,67,1.9),(6,69,1.42)]),
    (10,[(0,65,1.4),(1.5,67,.5),(2,69,2.33),(4.5,72,.5),(5,69,1.95)]),
    (12,[(0,67,1.98),(2,65,.95),(3,62,.92),(4,65,2.51),(7,69,.97)]),
    (14,[(0,72,2),(2,74,1.74),(4,76,1),(5,74,1),(6,69,1.28)]),
    (16,[(0,77,1.47),(1.5,76,.47),(2,74,2.51),(5,72,1.38),(6.5,69,1.35)]),
    (18,[(0,67,1.94),(2,69,1.33),(4,65,2.36),(6.5,62,1.46)]),
    (20,[(0,67,1.83),(2,65,1.44),(4,64,1.42),(5.5,62,.45),(6,57,1.6),(8,62,3.12)])]:
    for at,midi,d in phrase:
        play(bar*4+at,midi,d,'bamboo',.093 if midi>71 else .114,.19)
render(song,'music/four-petals.ogg',.69)

# Air over the cloud sea. Overlap four gusts with independent stereo positions.
for i in range(24):
    t = np.arange(sr*4)/sr
    s = .036*hiss(len(t),160,490)+.011*hiss(len(t),580,2130)+.005*hiss(len(t),2800,7300)
    s *= np.sin(np.pi*t/4)**2 * (.73+.26*np.sin(tau*(i+t)/8))
    layer(wind,i,s,.83*np.cos(1.96*i))
for at,side in [(1.7,-.68),(9.85,.62),(18,-.39)]:
    for j,key in enumerate(rng.permutation([86,89,93])[:2]):
        t = np.arange(sr*3)/sr
        a = tau*440*2**((key-69)/12)*t
        s = np.sin(a)+.41*np.sin(a*1.003)+.148*np.sin(a*2.72)
        s *= (1-np.exp(-t*140))*np.exp(-1.83*t)*np.minimum(1,9*(3-t))
        layer(wind,at+j*.371,s*.056/(1+j),side)
render(wind,'story/sky-trial/wind.ogg',.47)
