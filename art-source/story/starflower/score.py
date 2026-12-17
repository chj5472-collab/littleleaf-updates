"""Original score 'Five white stars' and brook. Python 3, numpy, scipy, ffmpeg."""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt

root = Path(__file__).resolve().parents[3] / 'story-dev/dist/assets'
sr = 32000
rng = np.random.default_rng(507)
tau = np.pi * 2

def write(relative, track, peak, quality):
    dest = root / relative
    dest.parent.mkdir(exist_ok=True, parents=True)
    track *= peak / np.max(np.abs(track))
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le',
                    '-ar', str(sr), '-ac', '2', '-i', '-', '-c:a', 'libvorbis',
                    '-q:a', str(quality), str(dest)], input=track.astype('<f4').tobytes(), check=True)

def mix(track, t, v, pan):
    # Wrap the tails of the last measure into the first.
    a = round(sr*t) % len(track)
    n = min(len(v), len(track)-a)
    stereo = v[:, None] * np.sqrt([.5-pan/2, .5+pan/2])
    track[a:a+n] += stereo[:n]
    track[:len(v)-n] += stereo[n:]

score = np.zeros((48*sr, 2))
def play(beat, midi, voice, strength, length, pan):
    t = np.arange(round(length*sr))/sr
    f = 440 * 2**((midi-69)/12)
    p = tau*f*t
    soft = np.minimum(1, (length-t)/.09)
    if voice == 'flute':
        p += .28*np.sin(tau*4.85*t)*np.minimum(t*2, 1) - .55*(1-np.exp(-t*40))
        v = (np.sin(p)+.15*np.sin(2*p)+.04*np.sin(3*p))
        env = (1-np.exp(-t*15))*np.minimum(1, (length-t)/.28)**1.5
    elif voice == 'glass':
        v = np.sin(p)+.34*np.sin(2.006*p)*np.exp(-t*3)+.16*np.sin(4.13*p)*np.exp(-t*6)
        env = (1-np.exp(-t*190))*np.exp(-t*2.2)
    elif voice == 'strings':
        v = (np.sin(p*.9984)+np.sin(p*1.0016))*.48+.19*np.sin(p*2.002)
        env = np.sin(np.pi*t/length)**1.4
    else:
        v = sum(np.sin(p*h*(1+.000045*h*h)+.2*h)*np.exp(-t*h*1.12)/h**1.4 for h in range(1,7))
        env = (1-np.exp(-t*95))*np.exp(-t*.48)
    mix(score, beat*.5+rng.uniform(-.009,.009), strength*v*env*soft, pan)

# 16 bars of 6/8. The five-note pickup chimes share the tune's D major scale.
chords = [(38,57,62,66,76),(37,57,61,64,71),(35,54,59,62,69),(31,55,59,62,69),
          (40,55,59,64,71),(38,54,57,62,69),(31,55,59,62,71),(33,57,61,64,71),
          (35,54,59,62,69),(30,54,57,61,69),(31,55,59,62,69),(38,57,62,66,73),
          (40,55,59,64,71),(35,54,59,62,69),(31,55,59,62,69),(33,52,57,62,69)]
phrases = [
 [(0,74,2),(2,76,1),(3,78,2),(5,81,1)],[(0,76,3),(4,73,1),(5,74,1)],
 [(0,71,3),(3,69,2)],[(0,67,2),(2,69,1),(3,71,2)],
 [(0,76,2),(2,78,1),(3,79,2),(5,76,1)],[(0,74,4)],
 [(0,71,1),(1,74,2),(3,76,2)],[(0,73,3),(4,69,1),(5,73,1)],
 [(0,74,2),(2,76,1),(3,78,2),(5,81,1)],[(0,85,1),(1,81,2),(3,76,2)],
 [(0,79,3),(3,78,1),(4,76,1),(5,74,1)],[(0,78,4)],
 [(0,76,2),(2,74,1),(3,71,3)],[(0,69,2),(2,71,1),(3,74,2)],
 [(0,71,2),(2,74,1),(3,76,2)],[(0,74,2),(2,73,2)]]
for i, chord in enumerate(chords):
    b = i*6
    play(b, chord[0], 'harp', .65, 2.85, -.06)
    for k in range(1,4):
        play(b-.65, chord[k], 'strings', .118, 3.95, (k-2)*.6)
    for j, k in enumerate([1,2,3,4,3,2] if i%2==0 else [2,3,4,1,3,4]):
        if j==5 and i%4==3:
            continue
        play(b+j+.034, chord[k], 'harp', .25 if j%3==0 else .175, 2.28, -.42)
    for at,m,d in phrases[i]:
        play(b+at, m, 'flute' if 4<=i<12 else 'glass', .32 if 4<=i<12 else .47,
             d*.5+.14 if 4<=i<12 else 3.6, .16)
    if i in (1,3,5,7,9,11,13,15):
        for k in range(3):
            play(b+3.5+k*.66, chord[4-k]+12, 'glass', .115, 2.7, .54)
dry = score.copy()
for lag, amp in [(.036,.16),(.073,.12),(.178,.11),(.375,.14),(.75,.08),(1.125,.035)]:
    score += np.roll(dry[:,::-1], round(lag*sr), axis=0)*amp
write('music/five-white-stars.ogg', score, .49, 5)

brook = np.zeros((12*sr,2))
for k in range(2):
    for lo, hi, gain in [(140,710,.44),(700,1800,.32),(2300,6400,.13)]:
        bed = sosfilt(butter(3,[lo,hi],btype='bandpass',fs=sr,output='sos'), rng.normal(size=len(brook)))
        t = np.arange(len(brook))/len(brook)
        brook[:,k] += bed*gain*(1+.07*np.sin(t*tau*(k+3))+.05*np.cos(t*tau*13))
for _ in range(690):
    t = np.arange(round(.115*sr))/sr
    f = np.exp(rng.uniform(np.log(310), np.log(2010)))
    splash = np.sin(tau*f*t*(1+t*1.8))*np.exp(-t*54)*(1-np.exp(-t*530))
    mix(brook, rng.uniform(0,12), splash*rng.uniform(.03,.21), rng.uniform(-.8,.8))
write('story/starflower/brook.ogg', brook, .37, 3)
