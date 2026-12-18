"""Pulse Below / 심연의 박동. 32 bars at 128 bpm, D minor.
Build the game Ogg files with Python, NumPy, SciPy and ffmpeg.
"""
import subprocess
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

out = Path(__file__).resolve().parents[3] / 'story-dev' / 'dist' / 'assets'
sr, beat, tau = 32000, 60/128, 2*np.pi
rng = np.random.default_rng(16623)
music = np.zeros((60*sr, 2))
cave = np.zeros((18*sr, 2))


def mix(buf, at, data, pan):
    # Write the tail through the loop boundary, including the downbeat pickup.
    start = round(at*sr) % len(buf)
    stereo = data[:, None]*np.sqrt([(1-pan)/2, (1+pan)/2])
    n = min(len(buf)-start, len(data))
    buf[start:start+n] += stereo[:n]
    buf[:len(data)-n] += stereo[n:]


def noise(n, lo, hi):
    x = sosfilt(butter(2, [lo, hi], btype='band', fs=sr, output='sos'), rng.normal(size=n))
    return x / x.std()


def note(buf, at, key, secs, amp, pan, instrument):
    t = np.arange(round(sr*secs))/sr
    u = t/secs
    a = t*tau*440*2**((key-69)/12)
    phase = rng.uniform(0, tau)
    if instrument == 'crystal':
        # Tine fundamental and inharmonic partials with much shorter decays.
        x = np.sin(a)+.27*np.sin(a*1.005)+.4*np.sin(a*2.009)*np.exp(-5*t)+.11*np.sin(a*4.11)*np.exp(-9*t)
        env = (1-np.exp(-220*t))*np.exp(-5*u)
    elif instrument == 'bow':
        a += .16*np.sin(31*t+phase)*(1-np.exp(-3*t))
        x = np.sin(a)+.4*np.sin(1.995*a)+.23*np.sin(3*a)+.07*np.sin(4.01*a)+.06*np.sin(5.006*a)
        env = (1-np.exp(-16*t))*np.minimum(1, (1-u)*3)**1.65
    elif instrument == 'water':
        x = np.sin(a*(1-.11*np.exp(-52*t)))+.26*np.sin(a*1.93)
        env = (1-np.exp(-450*t))*np.exp(-9*u)
    elif instrument == 'pluck':
        x = np.sin(a)+.63*np.sin(2*a)*np.exp(-7*t)+.28*np.sin(3*a)*np.exp(-15*t)
        env = (1-np.exp(-280*t))*np.exp(-5*u)
    elif instrument == 'drum':
        x = np.sin(a+11*(1-np.exp(-35*t)))+.32*np.sin(1.53*a)+.15*noise(len(t),124,2700)*np.exp(-80*t)
        env = (1-np.exp(-600*t))*np.exp(-7*u)
    else:
        x = np.sin(a+phase)+.64*np.sin(a*1.004)+.22*np.sin(2.003*a)
        env = np.sin(np.pi*u)**1.6
    mix(buf, at, x*env*amp*np.minimum(1, (1-u)*25), pan)


# The glass motif from the lake returns over an uneven 3+3+2 ostinato.
harmony = [
    (38, 53, 57, 62), (34, 53, 58, 62), (31, 50, 58, 65), (33, 52, 55, 61),
    (38, 52, 57, 65), (36, 55, 60, 64), (34, 53, 57, 62), (33, 52, 58, 61),
    (31, 50, 58, 65), (34, 53, 57, 62), (38, 53, 57, 64), (36, 52, 55, 60),
    (34, 50, 53, 62), (31, 53, 58, 62), (33, 52, 55, 62), (33, 52, 58, 61)]
melody = [
    (74,76,81), (77,74), (70,72,77), (76,73),
    (74,81,86), (84,79), (81,77,74), (76,73,69),
    (70,74,77), (81,82), (81,77,76), (72,76),
    (77,74,69), (70,74,79), (76,74,71), (73,69),
    (62,69), (65,62), (67,70), (69,73),
    (74,77,81), (79,76,72), (74,77,81), (82,81,73),
    (79,82,86), (81,77,74), (76,77,81), (84,79,76),
    (77,74,70), (67,70,74), (76,74,69), (73,76,81)]
for bar, phrase in enumerate(melody):
    start = bar*beat*4
    quiet = 16 <= bar < 20
    root, *upper = harmony[bar%16]
    for i, key in enumerate(upper):
        note(music, start-.32+i*.033, key, 2.64, .081, (-.57,.57,.14)[i], 'veil')
    for i,key in enumerate(phrase):
        pos = (0,1.5,2.5)[i] if len(phrase)==3 else (0,2)[i]
        if bar<8 or quiet or i==0:
            note(music, start+pos*beat, key, 2.25, .13, .3-i*.25, 'crystal')
        if bar>=4 and not quiet:
            note(music, start+pos*beat, key-12, (.96 if i==1 and len(phrase)==3 else 1.55)*beat, .13, -.07, 'bow')
    bass = (root,upper[1],upper[2],root+12,upper[0],upper[2],root+7,upper[1])
    for j,key in enumerate(bass):
        x = start+j*beat/2
        if not quiet or j in (0,3,6):
            strong = j in (0,3,6)
            note(music,x,key,.62 if strong else .38,.21 if strong else .083,.06 if strong else (-1)**j*.43,'pluck')
        if (not quiet and j in (0,6)) or (bar%4==3 and j==7) or (bar>=24 and j==3):
            note(music,x,35 if j==0 else 42,.56,.235 if j==0 else .14,0,'drum')
        if not quiet and bar>=4 and j in (1,4,7):
            t = np.arange(round(sr*.16))/sr
            mix(music,x,noise(len(t),2800,7600)*np.exp(-38*t)*(.02 if j!=4 else .037),.24)
    if bar%4==3:
        t = np.arange(sr//2)/sr
        mix(music,start+4*beat-.5,noise(len(t),750,4100)*np.sin(np.pi*(2*t)**3)**2*.03,-.4)
    if bar>=20:
        note(music,start+3.5*beat,upper[2]+12,1,.073,.58,'crystal')

# Diffuse water along opposite rock faces with irregular pitched drops.
for i in range(12):
    t = np.arange(3*sr)/sr
    water = noise(len(t),100,630)*.024+noise(len(t),1100,4100)*.009
    mix(cave,1.5*i,water*np.sin(np.pi*t/3)**2,.7*(-1)**i)
for pos,pitch,pan in [(.4,78,-.72),(1.2,71,.28),(4.1,79,.54),(4.44,76,.55),(8.15,73,-.61),
                      (10.46,82,-.2),(12.2,74,.69),(13.1,77,-.51),(16.1,69,.62)]:
    note(cave,pos,pitch,.47,.116,pan,'water')
    note(cave,pos+.03,pitch-24,2.44,.039,-pan,'veil')
for buf, path, peak in [(music, 'music/pulse-below.ogg',.68), (cave, 'story/crystal-heart/echoes.ogg',.48)]:
    dry = buf.copy()
    for i,(sec,vol) in enumerate([(.079,.19),(.162,.08),(.3515625,.21),(.703125,.14),(1.0546875,.07)]):
        buf += vol*np.roll(dry[:,::-1] if i%2==0 else dry, round(sr*sec),axis=0)
    signal = np.tanh(buf*1.28)
    signal *= peak/np.abs(signal).max()
    dest = out/path
    dest.parent.mkdir(parents=True,exist_ok=True)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-',
                    '-c:a','libvorbis','-q:a','5',str(dest)],input=signal.astype('<f4').tobytes(),check=True)
