import numpy as np, wave, sys
SR=48000; DUR=31.0
n=int(SR*DUR); t=np.arange(n)/SR
rng=np.random.default_rng(7)
bed=np.zeros(n)
# 88 BPM bed: low pad + pulse
bpm=88.0; beat=60/bpm
def env(t0,dur,atk=0.02,rel=0.4):
    e=np.zeros(n); i0=int(t0*SR); i1=min(n,int((t0+dur)*SR))
    if i1<=i0: return e
    seg=np.linspace(0,1,i1-i0); a=int(atk*SR/(0.01) ) 
    e[i0:i1]=np.minimum(1,seg/0.08)*np.exp(-seg/ (dur*0.6))
    return e
# pad: A2 + E3 sine stack with slow tremolo
for f,a in [(110,0.10),(164.8,0.06),(220,0.045),(329.6,0.02)]:
    bed+=a*np.sin(2*np.pi*f*t+0.3)*(0.7+0.3*np.sin(2*np.pi*0.09*t))
# heartbeat pulse on beats
k=0
while k*beat<DUR:
    bed+=0.16*env(k*beat,0.35)*np.sin(2*np.pi*55*t)
    k+=2
# hats: filtered noise on offbeats
k=0
while k*beat+beat/2<DUR:
    e=env(k*beat+beat/2,0.09,atk=0.004)
    noise=rng.standard_normal(n)
    # cheap highpass
    hp=np.convolve(noise,[1,-0.85],mode='same')
    bed+=0.05*e*hp
    k+=1
bed=bed/ (np.abs(bed).max()+1e-9) *0.32
# silence drop at the turn 17.4-18.1
i0,i1=int(17.4*SR),int(18.1*SR)
ramp=int(0.06*SR)
bed[i0:i1]*=0.0
bed[i0-ramp:i0]*=np.linspace(1,0,ramp); bed[i1:i1+ramp]*=np.linspace(0,1,ramp)
# sfx: whoosh on cuts, impact on payoff
def whoosh(t0,dur=0.45,amp=0.5):
    i0=int(t0*SR); m=int(dur*SR)
    if i0+m>n: m=n-i0
    seg=rng.standard_normal(m)
    out=np.zeros(m); acc=0.0
    for j in range(m):
        # rising bandpass via one-pole
        acc=acc+0.35*(seg[j]-acc)
        out[j]=acc*(j/m)**1.6
    e=np.hanning(m)
    return t0, amp*out*e
def impact(t0,amp=0.75):
    i0=int(t0*SR); m=int(0.5*SR)
    if i0+m>n: m=n-i0
    tt=np.arange(m)/SR
    s=np.sin(2*np.pi*(70*np.exp(-tt*6))*tt)*np.exp(-tt*9)
    s+=0.4*rng.standard_normal(m)*np.exp(-tt*40)
    return t0, amp*s
fx=np.zeros(n)
for tc in [2.5,8.3,14.0,17.5,22.0,26.3]:
    t0,s=whoosh(tc-0.28)
    i=int(t0*SR); fx[i:i+len(s)]+=s[:max(0,min(len(s),n-i))]
for t0,amp in [(17.5,0.5),(22.2,0.8)]:
    _,s=impact(t0,amp); i=int(t0*SR); fx[i:i+len(s)]+=s[:max(0,min(len(s),n-i))]
fx=np.clip(fx,-1,1)
mix=np.clip(bed+fx,-1,1)
w=wave.open('audio_bed.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((mix*32767).astype(np.int16).tobytes()); w.close()
print('bed+fx written', DUR, 's')
