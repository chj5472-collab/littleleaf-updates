"""Under the oak. Deterministic stereo cue, no external samples. 10.75 seconds."""
from pathlib import Path
import sys
import numpy as np
from scipy import signal
from scipy.io import wavfile

rate = 48000
length = round(rate * 10.75)
rng = np.random.default_rng(333)
mix = np.zeros((length,2))
sin,exp,tau = np.sin,np.exp,2*np.pi

def voice(at,dur,pan,f):
    n = round(dur*rate)
    t = np.arange(n) / rate
    samples = f(t)*np.clip((dur-t)/.055,0,1)*np.clip(t/.003,0,1)
    offset = round(at*rate)
    count = min(length-offset,n)
    mix[offset:offset+count] += samples[:count,None] * np.sqrt([(1-pan)/2,(1+pan)/2])

def hz(key): return 440*2**((key-69)/12)
def air(t,low,high):
    s = signal.sosfilt(signal.butter(2,[low,high],'bandpass',fs=rate,output='sos'),rng.normal(size=len(t)))
    return s/(np.std(s)+1e-9)

def felt(at,pitch,amp,pan,life=1,glass=False):
    def sound(t):
        p = hz(pitch)
        tone = 0
        # Stretched strings with progressively shorter upper partials.
        for k,a in enumerate([1,.44,.23,.15,.08,.035,.017,.02,.006,.004],1):
            h = k*np.sqrt(1+.00048*k*k)
            if glass and k>1: h = [0,1,2.005,3.018,4.184,5.41,7.9,8.21,12,13,17][k]
            phase = tau*h*p*t
            tone += a*(sin(phase)+.38*sin(phase*1.0013)+.21*sin(phase*.9984))*exp(-t*(1.25+.5*k)*np.sqrt(p/400)/life)
        return amp*((1-exp(-t*230))*tone+.051*air(t,310,2900)*exp(-t*55))
    voice(at,4.7*life,pan,sound)

def bow(at,pitch,dur,amp,pan,rise=.34):
    for j in [-1,1]:
        def sound(t):
            phase = tau*hz(pitch)*(t*(1+j*.0011)+.00014*sin(5*t)+.000058*sin(tau*4.6*t+j))
            wave = sum(a*sin(phase*k+k*j*.78) for k,a in enumerate([1,.57,.26,.23,.18,.099,.062,.045,.035,.016,.012],1))
            swell = np.minimum(1,t/(dur*rise))**1.25*np.minimum(1,(dur-t)/(dur*(1-rise)))**.8
            return amp*(wave+.06*air(t,1300,3000))*np.sin(swell*np.pi*.5)**2*(1+.08*sin(12*t+j))
        voice(at,dur,pan+.17*j,sound)

# A Dadd9 arpeggio left unfinished. One last plucked harmonic on contact (4.25 s).
for i,(at,n,vol) in enumerate([
    (.18,62,.088),(.55,69,.10),(.99,76,.117),(1.84,78,.078),
    (2.48,73,.071),(3.16,69,.064),(3.72,66,.061),(4.25,81,.101),(4.285,88,.037)]):
    felt(at,n,vol,(i%3-1)*.22,1.32,i in (2,7,8))
for a,n,d,v,p in [(0,50,4.7,.031,-.3),(.1,57,5,.024,.28),(.68,64,4.2,.018,-.07),
                   (3.6,54,2.64,.018,.1),(4.42,45,5.16,.037,-.33),(4.7,52,4.82,.021,.14),
                   (5.1,65,4.52,.019,.45),(5.63,58,4,.022,-.53),(6.05,50,4.24,.037,.08),
                   (6.26,39,4.45,.048,.24),(6.43,38,4.09,.058,-.11),(7.9,57,2.31,.019,-.22)]:
    bow(a,n,d,v,p)
# A breeze, dry blade on turf, then the sound of the breeze being drawn inward.
for at,life,pan,v,lo,hi in [(.3,3.8,-.4,.006,310,2500),(1.1,3,.34,.004,600,3500),
    (4.218,.25,.06,.018,2100,6700),(4.31,.31,-.13,.007,900,4200),
    (5.05,2.31,.38,.009,200,1150),(6.2,2.5,-.32,.008,310,1350),
    (7.7,1.93,.18,.009,840,4300)]:
    voice(at,life,pan,lambda t: v*air(t,lo,hi)*sin(t*np.pi/life)**2*(.73+.21*sin(41*t)+.1*sin(90*t)))
for i,(at,n,amp) in enumerate([(4.89,62,.051),(5.72,61,.062),(6.55,38,.107),(6.61,45,.066),
                              (7.3,53,.047),(8.04,58,.049),(8.73,64,.045),(9.22,75,.067)]):
    felt(at,n,amp,(-1)**i*.27,1.15,n>60)
for at,v in [(6.57,.148),(8.98,.113)]:
    voice(at,1.58,0,lambda t: v*sin(tau*(43*t+2.6*(1-exp(-18*t))))*(1-exp(-t*32))*exp(-3.5*t))
    voice(at,1.5,.07,lambda t: v*.42*air(t,52,158)*sin(np.pi*t/1.5)**2)
# Short early reflections and a diffuse, dark stereo tail.
for k in range(2):
    t=np.arange(rate*3)/rate
    room=air(t,180,4700)*exp(-t*2.7)*np.clip((t-.027)*21,0,1)
    room*=.31/np.linalg.norm(room)
    for delay,strong in [(.039,.13),(.081,.096),(.137,.07),(.241,.042)]:
        room[round(rate*delay*(1+.13*k))]+=strong
    mix[:,k]+=signal.fftconvolve(mix[:,k],room)[:length]
t=np.arange(length)/rate
mix*=np.clip((10.68-t)/.75,0,1)[:,None]**1.7
mix=signal.sosfilt(signal.butter(2,38,'highpass',fs=rate,output='sos'),mix,axis=0)
mix=.89*np.tanh(mix*(.129/np.std(mix))/.89)
print('Peak / RMS', np.max(abs(mix)), np.std(mix))
wavfile.write(Path(sys.argv[1]),rate,(mix*32767).astype(np.int16))
