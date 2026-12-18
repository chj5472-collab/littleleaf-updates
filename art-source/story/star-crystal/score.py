"""Fractured Stars. 24 bars, 4/4, 96 bpm. Python, NumPy, SciPy and ffmpeg."""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt

out = Path(__file__).resolve().parents[3] / 'story-dev' / 'dist' / 'assets'
sr = 32000
tau = 2 * np.pi
rng = np.random.default_rng(9918)
song, air = (np.zeros((sr * n, 2)) for n in (60, 24))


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


beat = 60 / 96


def play(buf, at, key, length, vol, pan, voice):
    t = np.arange(round(sr*length))/sr
    w = tau * 440 * 2**((key-69)/12)
    u = t / length
    start = rng.uniform(0, tau)
    if voice == 'veil':
        a = w*t + .14*np.sin(12*t+start)
        tone = np.sin(a+start) + .55*np.sin(.995*a) + .29*np.sin(2.007*a)
        env = np.sin(np.pi*u)**1.55
    elif voice == 'reed':
        a = w*t + .19*np.sin(30*t)*(1-np.exp(-4*t))
        tone = np.sin(a) + .19*np.sin(2*a) + .075*np.sin(3*a) + .023*hiss(len(t), 950, 2400)
        env = (1-np.exp(-19*t)) * np.minimum(1,(1-u)*3)**1.6
    elif voice == 'glass':
        a = w*t
        tone = np.sin(a) + .31*np.sin(2.008*a)*np.exp(-3*t) + .14*np.sin(3.97*a)*np.exp(-6*t)
        tone += .27*np.sin(1.004*a)
        env = (1-np.exp(-105*t))*np.exp(-5*u)
    else:
        a = w*t + .05*np.sin(4*t)
        tone = np.sin(a) + .47*np.sin(2*a)*np.exp(-2*t) + .18*np.sin(3*a)*np.exp(-4*t)
        env = (1-np.exp(-200*t))*np.exp(-5.5*u)
    layer(buf, at, tone*env*vol*np.minimum(1,(1-u)*16), pan)


# Inverted voicings leave space for a three-note rising call and its answer.
chords = [(38, 57, 62, 65, 76), (34, 53, 60, 62, 69), (41, 57, 60, 65, 67), (36, 55, 60, 64, 74),
          (31, 53, 58, 62, 69), (38, 53, 57, 64, 69), (34, 57, 62, 65, 72), (33, 52, 55, 61, 69),
          (34, 53, 57, 62, 72), (36, 55, 58, 64, 72), (38, 57, 62, 65, 76), (41, 52, 57, 60, 67),
          (31, 53, 58, 62, 69), (34, 53, 57, 62, 69), (36, 55, 60, 62, 67), (33, 52, 55, 61, 70),
          (38, 53, 57, 62, 76), (39, 55, 58, 62, 70), (34, 53, 58, 62, 69), (33, 52, 55, 61, 70),
          (31, 53, 58, 62, 69), (34, 57, 62, 65, 72), (33, 52, 55, 62, 69), (33, 52, 55, 61, 69)]
line = [
    (74, 76, 81), (77, 74), (72, 74, 79), (76,), (70, 72, 77), (76, 74), (69, 72, 77), (76, 73),
    (77, 79, 81), (82, 79), (81, 77, 76), (72,), (74, 77, 81), (77, 74), (72, 74, 79), (76, 73),
    (74, 76, 81), (79, 75), (77, 74, 72), (73,), (70, 72, 74), (77, 74), (76, 74), (73, 69)]
for bar, chord in enumerate(chords):
    x = bar * 4 * beat
    for j, k in enumerate(chord):
        play(song, x-.52+.04*j, k, 3.9, .105 if not j else .048, (0, -.6, .52, -.34, .39)[j], 'veil')
    for j, idx in enumerate((0, 1, 2, 3, 4, 2, 3, 1)):
        if j == 5 or (bar % 4 == 3 and j > 3) or (16 <= bar <= 19 and j%2):
            continue
        play(song, x+j*beat/2, chord[idx], 1.8, .155 if not j else .071, -.5+.14*j, 'harp')
    for j, k in enumerate(line[bar]):
        offset = (0, 1.5, 2.5)[j] if len(line[bar]) == 3 else (0, 2)[j]
        if 8 <= bar < 16 or 20 <= bar < 23:
            play(song, x+offset*beat, k-12, (1.45 if j==1 else 1.94)*beat, .126, .1, 'reed')
        if bar < 8 or 16 <= bar < 20 or j == 0:
            play(song, x+offset*beat, k, 2.55, .104, .25-j*.24, 'glass')
    if bar % 4 in (0, 2):
        play(song, x+3.5*beat, chord[2]+24, 2.8, .041, .54, 'glass')

# A stream under the falls, with moving, spatially separated quartz overtones.
for i in range(12):
    window = np.sin(np.linspace(0, np.pi, 4*sr))**2
    water = .025*hiss(len(window), 240, 1380)+.011*hiss(len(window), 1550, 4900)
    layer(air, 2*i, window*water, (-1)**i*.62)
for t, k, pan in [(1.2, 86, -.68), (1.65, 93, -.37), (5.4, 81, .51), (8.55, 77, .76),
                  (9.35, 88, .31), (14.7, 74, -.33), (15.52, 81, -.52), (19.6, 89, .62), (22.1, 76, -.5)]:
    play(air, t, k, 3.5, .119, pan, 'glass')
    play(air, t-.35, k-24, 4.8, .042, pan*.58, 'veil')
for track in (song, air):
    dry = track.copy()
    for i, delay in enumerate((.087, .234375, .46875, .9375, 1.40625)):
        track += np.roll(dry[:, ::-1] if i % 2 == 0 else dry, round(delay*sr), axis=0)*(.12, .105, .24, .113, .064)[i]
render(song, 'music/fractured-stars.ogg', .70)
render(air, 'story/star-crystal/resonance.ogg', .48)
