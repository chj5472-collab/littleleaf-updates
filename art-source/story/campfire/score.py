"""Lantern Lake. 20 bars, 4/4, 80 bpm. Run with Python, NumPy, SciPy and ffmpeg."""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt

out = Path(__file__).resolve().parents[3] / 'story-dev' / 'dist' / 'assets'
sr = 32000
tau = 2 * np.pi
rng = np.random.default_rng(307)
song, fire = (np.zeros((sr * n, 2)) for n in (60, 20))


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


def note(beat, key, length, level, pan, voice='guitar'):
    start = beat * .75 + rng.uniform(-.009, .009)
    t = np.arange(round(sr * length * .75)) / sr
    f = 440 * 2**((key-69)/12)
    theta = tau*f*t
    if voice == 'guitar':
        # The higher overtones of the plucked nylon string die first.
        pos = rng.uniform(.178, .248)
        a = theta + .06*np.sin(tau*4.75*t)
        s = sum(np.sin(h*a*(1+.000053*h*h)) * np.sin(np.pi*h*pos) / h**1.34 *
                np.exp(-t*(1.25+.51*h)) for h in range(1, 10))
        s += .046*hiss(len(t), 480, 4200)*np.exp(-t*95)
        s *= 1-np.exp(-440*t)
    elif voice == 'whistle':
        a = theta + .22*np.sin(tau*4.82*t)*np.minimum(t*3, 1) + .41*np.exp(-t*45)
        s = np.sin(a) + .133*np.sin(a*2) + .067*np.sin(a*3) + .035*hiss(len(t), 970, 4200)
        s *= np.sin(np.pi*t/(length*.75))**.66 * (.95+.05*np.sin(tau*4.73*t))
    elif voice == 'strings':
        s = sum(np.sin(theta*d + .1*np.sin(tau*4*t)) for d in (.997, 1, 1.004))/3
        s *= np.sin(np.pi*t/(length*.75))**1.6
    else:
        s = (np.sin(theta)+.3*np.sin(2.009*theta)+.056*np.sin(3.78*theta)) * np.exp(-t*1.87)
        s *= 1-np.exp(-165*t)
    s *= level*np.minimum(1, (t[-1]-t)*9)
    layer(song, start, s, pan)
    for delay, gain, side in [(.058, .117, -pan), (.287, .091, .48), (.571, .062, -.62), (.845, .035, .34)]:
        layer(song, start+delay, gain*s, side)


# D – A/C# – Bm7 – Gmaj7. The four-bar guitar intro returns at the loop.
D = [38, 45, 54, 57, 62, 64]
A = [37, 45, 52, 57, 61, 64]
Bm = [35, 42, 50, 57, 62, 66]
G = [31, 43, 50, 55, 59, 66]
Em = [40, 47, 52, 55, 59, 62]
Fsm = [42, 49, 52, 57, 61, 66]
Asus = [33, 45, 52, 57, 62, 64]
A7 = [33, 45, 52, 55, 61, 64]
chords = [D, A, Bm, G, D, A, Bm, G, Em, Fsm, G, A7, Bm, Fsm, G, D, Em, Asus, D, Asus]
patterns = [[0,2,3,4,1,3,5,4],[0,2,4,3,1,4,3,2],[0,3,4,5,1,2,3,4],[0,2,4,3,1,2,4,None]]
for bar, chord in enumerate(chords):
    for i, index in enumerate(patterns[bar%4]):
        if index is None:
            continue
        amp = [.46, .19, .26, .20, .34, .176, .235, .18][i]
        note(4*bar+i/2 + .028*(i%2), chord[index], 2.36, amp, -.25+.072*index)
    if 3 <= bar <= 18:
        for i in [1, 2, 3]:
            note(bar*4-.62, chord[i], 5.79, .049, .48*(-1)**i, 'strings')
    if bar in [0, 2, 3, 7, 9, 13, 15, 18]:
        note(4*bar+1, chord[4]+12, 3, .085, .47, 'chime')
        note(4*bar+2.5, chord[3]+12, 3, .054, -.51, 'chime')

# Leave space for conversation and the rustle and pop of the fire.
for bar, phrase in [
    (4, [(0,66,1.48),(1.5,69,.5),(2,71,1.82),(4,69,2.5),(7,64,.89)]),
    (6, [(0,66,1.95),(2,62,.98),(3,61,.82),(4,59,2.45),(6.5,62,1.27)]),
    (8, [(0,64,1.48),(1.5,66,.5),(2,67,1.96),(4,69,2.57),(7,66,.99)]),
    (10,[(0,67,1.5),(1.5,71,.5),(2,69,1),(3,67,.96),(4,64,2.95)]),
    (12,[(0,71,1.4),(1.5,73,.5),(2,74,1.96),(4,73,1.9),(6,69,1.86)]),
    (14,[(0,71,2.49),(2.5,69,.5),(3,67,.95),(4,66,2.82)]),
    (16,[(0,64,1.94),(2,67,1.9),(4,64,1.3),(5.5,61,1.3),(7,64,.9),(8,62,3.35)])]:
    for at, key, length in phrase:
        note(4*bar+at, key, length, .12, .18, 'whistle')
render(song, 'music/lantern-lake.ogg', .71)

for i in range(20):
    t = np.arange(4*sr)/sr
    flame = .058*hiss(len(t), 72, 408)+.014*hiss(len(t), 750, 3130)
    flame *= (.82+.18*np.cos(tau*(.41*t+i*.72))) * np.sin(np.pi*t/4)**2
    layer(fire, i, flame, .51*np.sin(1.43*i))
    for j in range(6):
        # A bright snap and a hollow, falling resonance, in loose clusters.
        at, pan = i+rng.random(), rng.uniform(-.52, .52)
        for k in range(rng.integers(1, 4)):
            u = np.arange(round(sr*.148))/sr
            pitch = rng.uniform(430, 1520)
            snap = hiss(len(u), 1500, 6800)*np.exp(-u*rng.uniform(122, 580))
            snap += .83*np.sin(tau*pitch*(u-1.72*u*u))*np.exp(-u*87)
            snap *= (1-np.exp(-u*2270))*rng.uniform(.026, .213)/(1+k)
            layer(fire, at+k*rng.uniform(.017, .069), snap, pan)
for at, side in [(.47, -.76),(5.59, .57),(12.22, -.42),(16.76, .78)]:
    for j in range(4):
        t = np.arange(round(sr*.163))/sr
        chirp = hiss(len(t), 3840, 4200) * (.55+.45*np.cos(tau*29*t))
        layer(fire, at+j*.237, .014*chirp*np.sin(np.pi*t/.163)**2, side)
render(fire, 'story/campfire/hearth.ogg', .61)
