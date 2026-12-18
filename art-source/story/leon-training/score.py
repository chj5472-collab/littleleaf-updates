"""Two Steps to the Pennant. Original 16 bars at 96 bpm. Python, NumPy, SciPy and ffmpeg."""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt

out = Path(__file__).resolve().parents[3] / 'story-dev' / 'dist' / 'assets'
sr = 32000
tau = 2 * np.pi
rng = np.random.default_rng(911)
song, falls = (np.zeros((sr * n, 2)) for n in (40, 12))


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


def voice(beat, pitch, beats, timbre, vol, pan):
    dur = beats * .625
    t = np.arange(int(dur * sr)) / sr
    a = tau * 440 * 2**((pitch-69)/12) * t
    gate = np.minimum(1, (dur-t)/.08)
    if timbre == 'whistle':
        a += .18*np.sin(tau*5.3*t)*np.minimum(1, t*2) + .58*np.exp(-45*t)
        v = np.sin(a)+.146*np.sin(2*a)+.09*np.sin(3*a)+.023*hiss(len(t), 950, 3100)
        gate *= (1-np.exp(-30*t))*np.minimum(1, (dur-t)/.145)
    elif timbre == 'lute':
        v = sum(np.sin(a*k*(1+.000059*k*k)+.31*k)*np.exp(-1.32*k*t)/k**1.2 for k in range(1, 7))
        v += .06*hiss(len(t), 800, 5600)*np.exp(-52*t)
        gate *= (1-np.exp(-420*t))*np.exp(-1.1*t)
    elif timbre == 'viola':
        a += .22*np.sin(tau*4*t)
        v = sum((np.sin(a*k*.998)+np.sin(a*k*1.002+.17*k))/k**1.6 for k in range(1, 6))
        gate *= np.sin(np.pi*t/dur)**1.18
    elif timbre == 'bass':
        v = np.sin(a) + .48*np.sin(2*a+.32)+.15*np.sin(3*a)
        gate *= (1-np.exp(-42*t))*np.exp(-2.85*t)
    elif timbre == 'block':
        v = np.sin(a) + .39*np.sin(2.47*a) + .15*hiss(len(t), 700, 3300)
        gate *= (1-np.exp(-460*t))*np.exp(-31*t)
    else:
        v = np.sin(a-5*np.exp(-52*t)) + .32*hiss(len(t), 220, 2200)*np.exp(-21*t)
        gate *= (1-np.exp(-220*t))*np.exp(-11*t)
    layer(song, beat*.625 + rng.uniform(-.006, .006), v*vol*gate, pan)


# Keep the forest's D–A–F# gesture, then answer in a four-beat walking rhythm.
chords = [
    (38,57,62,66),(35,54,59,62),(31,55,59,62),(33,57,61,64),
    (38,54,57,62),(40,55,59,64),(31,55,59,62),(33,52,57,61),
    (35,54,59,62),(30,54,57,61),(31,55,59,62),(38,54,57,62),
    (40,55,59,64),(33,57,61,64),(38,54,57,62),(33,52,57,62)]
# Pairs of MIDI pitch and number of eighth notes. Zero is a breath.
lead = [
    [(74,3),(69,1),(66,2),(69,2)],[(71,2),(74,2),(78,3),(0,1)],
    [(79,2),(78,1),(76,1),(74,2),(71,2)],[(69,3),(73,1),(76,2),(0,2)],
    [(78,2),(76,1),(74,1),(69,2),(66,2)],[(67,3),(71,1),(76,2),(74,2)],
    [(71,2),(74,2),(79,2),(78,1),(76,1)],[(73,2),(69,3),(0,2),(66,1)],
    [(71,3),(73,1),(74,2),(78,2)],[(76,2),(73,2),(69,3),(0,1)],
    [(67,1),(69,1),(71,2),(74,3),(76,1)],[(78,4),(74,3),(0,1)],
    [(76,3),(79,1),(78,2),(76,2)],[(73,1),(74,1),(76,2),(81,2),(79,2)],
    [(78,2),(74,2),(69,2),(66,2)],[(64,2),(69,3),(0,2),(73,1)]]
for i, ((root, a, b, c), phrase) in enumerate(zip(chords, lead)):
    bar = i * 4
    assert sum(d for _, d in phrase) == 8
    soft = 8 <= i < 12
    for j, key in enumerate([a-12, a, b, c, b-12, c, b, a]):
        if soft and j in (1, 5):
            continue
        voice(bar+j/2, key, 1.7, 'lute', .096 if j%4 == 0 else .067, -.39)
    for j in [0, 2]:
        voice(bar+j, root+(7 if j and not soft else 0), 1.6, 'bass', .132, -.04)
        voice(bar+j, 36 if not j else 41, .7, 'drum', .063 if soft else .125, 0)
    if not soft:
        for j in [1, 3, 3.5] if i%4 == 3 else [1, 3]:
            voice(bar+j, 69 if j == 1 else 74, .38, 'block', .056, .42)
    voice(bar-.7, b-12, 5.15, 'viola', .043, .38)
    pos = bar
    for key, n in phrase:
        if key:
            voice(pos, key, .5*n+.042, 'whistle', .132, .09)
            if soft or i >= 12:
                voice(pos-.08, key-12, .5*n+.38, 'viola', .064, -.2)
        pos += n/2
for at, level in [(.085,.108),(.156,.078),(.3125,.081),(.625,.044)]:
    song += np.roll(song[:, ::-1], round(sr*at), axis=0)*level
render(song, 'music/two-steps.ogg', .74)

# Distant waterfall through oak leaves. Two brief calls answer across the clearing.
for i in range(12):
    t = np.arange(4*sr)/sr
    v = (.31*hiss(len(t), 180, 750)+.092*hiss(len(t), 1050, 4100))*np.sin(np.pi*t/4)**2
    layer(falls, i, v*(.74+.16*np.sin(i)), -.1+.68*np.cos(i*2.4))
for start, pan, f in [(1.3,-.64,2160),(7.55,.68,2560)]:
    for j, d in enumerate([.128, .081, .18]):
        t = np.arange(int(sr*d))/sr
        a = tau*f*(t*(1-j*.055)+.32*t*t/d-.21*t*t*t/(d*d))
        layer(falls, start+.24*j, .092*np.sin(a)*np.sin(np.pi*t/d)**2, pan)
render(falls, 'story/leon-training/stream.ogg', .58)
