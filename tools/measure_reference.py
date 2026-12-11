import json,subprocess,os,sys
import numpy as np
from PIL import Image, ImageDraw
W=240;H=426;FPS=6;AR=22050
def decode(f):
    p=subprocess.run(['ffmpeg','-v','error','-i',f,'-vf',f'fps={FPS},scale={W}:{H}','-pix_fmt','rgb24','-f','rawvideo','-'],capture_output=True)
    a=np.frombuffer(p.stdout,dtype=np.uint8); n=len(a)//(W*H*3)
    return a[:n*W*H*3].reshape(n,H,W,3),n
def audio(f):
    p=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(AR),'-f','f32le','-'],capture_output=True)
    return np.frombuffer(p.stdout,dtype=np.float32)
def onsets(a,hop=512):
    n=1+(len(a)-1024)//hop
    if n<4: return np.array([]),np.array([])
    win=np.hanning(1024).astype(np.float32)
    S=np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(a,1024)[::hop]*win,axis=1))
    flux=np.maximum(0,np.diff(S,axis=0)).sum(1)
    flux=(flux-flux.mean())/(flux.std()+1e-9)
    t=np.arange(len(flux))*hop/AR
    thr=max(1.5,float(np.percentile(flux,92)))
    peaks=[i for i in range(1,len(flux)-1) if flux[i]>thr and flux[i]>=flux[i-1] and flux[i]>=flux[i+1]]
    keep=[]
    for i in peaks:
        if not keep or t[i]-t[keep[-1]]>0.12: keep.append(i)
    return t[np.array(keep)] if keep else np.array([]), flux
def bpm(a):
    env,_=onsets(a); 
    if len(env)<4: return None,None
    # inter-onset histogram
    d=np.diff(env); d=d[(d>0.2)&(d<2.0)]
    if len(d)<3: return None,None
    cand={}
    for b in np.arange(60,180,1.0):
        period=60/b
        err=np.abs(((d/period)%1.0+0.5)%1.0-0.5).mean()
        cand[b]=err
    best=sorted(cand.items(),key=lambda x:x[1])[:3]
    return [(round(float(b),1),round(float(e),3)) for b,e in best], round(float(np.median(d)),3)
def loud(a):
    win=AR//4
    n=len(a)//win
    rms=[float(np.sqrt((a[i*win:(i+1)*win]**2).mean())) for i in range(n)]
    db=[20*np.log10(max(r,1e-6)) for r in rms]
    sil=[i*0.25 for i,d in enumerate(db) if d<-45]
    gaps=[]
    if sil:
        s=sil[0];prev=sil[0]
        for t in sil[1:]:
            if t-prev>0.26: gaps.append((round(s,2),round(prev+0.25,2))); s=t
            prev=t
        gaps.append((round(s,2),round(prev+0.25,2)))
    gaps=[g for g in gaps if g[1]-g[0]>=0.3]
    return {'rms_db':[round(d,1) for d in db],'silence_gaps':gaps,'peak_db':round(float(20*np.log10(max(np.abs(a).max(),1e-6))),1)}
def spectrum(a):
    win=np.hanning(len(a))[:min(len(a),AR*60)]
    S=np.abs(np.fft.rfft(a[:len(win)]*win)); fr=np.fft.rfftfreq(len(win),1/AR)
    tot=S.sum()+1e-9
    cent=float((S*fr).sum()/tot)
    lo=float(S[fr<200].sum()/tot); mid=float(S[(fr>=200)&(fr<2000)].sum()/tot); hi=float(S[fr>=2000].sum()/tot)
    return {'centroid_hz':round(cent),'band_low':round(lo,3),'band_mid':round(mid,3),'band_high':round(hi,3)}
def lum_sat(fr):
    f=fr.astype(np.float32)/255
    l=(0.2126*f[...,0]+0.7152*f[...,1]+0.0722*f[...,2]); mx=f.max(-1);mn=f.min(-1)
    s=np.where(mx>0,(mx-mn)/np.maximum(mx,1e-6),0)
    return l,s
def palette(fr,k=5):
    small=fr[::4,::4].reshape(-1,3).astype(np.float32)
    rng=np.random.default_rng(0); C=small[rng.choice(len(small),k,replace=False)].copy()
    for _ in range(12):
        d=((small[:,None,:]-C[None,:,:])**2).sum(-1); lab=d.argmin(1)
        for j in range(k):
            m=lab==j
            if m.any(): C[j]=small[m].mean(0)
    cnt=np.bincount(lab,minlength=k)/len(small); order=np.argsort(-cnt)
    return [{'hex':'#%02x%02x%02x'%tuple(int(x) for x in C[j]),'share':round(float(cnt[j]),3)} for j in order]
def shift(prev,cur):
    a=lum_sat(prev)[0]; b=lum_sat(cur)[0]; a=a-a.mean(); b=b-b.mean()
    A=np.fft.rfft2(a);B=np.fft.rfft2(b);R=A*np.conj(B);R/=np.maximum(np.abs(R),1e-9)
    c=np.fft.irfft2(R,a.shape); i=np.unravel_index(np.argmax(c),c.shape); dy,dx=i
    if dy>a.shape[0]//2: dy-=a.shape[0]
    if dx>a.shape[1]//2: dx-=a.shape[1]
    return int(dx),int(dy)
def analyse(c):
    f=c; buf,n=decode(f); a=audio(f)
    L=[];S=[]
    for i in range(n):
        l,s=lum_sat(buf[i]); L.append(float(l.mean())); S.append(float(s.mean()))
    L=np.array(L);S=np.array(S)
    diff=np.array([np.abs(buf[i,::3,::3].astype(np.int16)-buf[i-1,::3,::3].astype(np.int16)).mean() for i in range(1,n)])
    thr=max(float(np.median(diff))*3,12)
    cuts=[]
    for i in range(len(diff)):
        if diff[i]>thr:
            t=(i+1)/FPS
            if not cuts or t-cuts[-1]>0.25: cuts.append(round(t,2))
    b=[0.0]+cuts+[round(n/FPS,2)]; shots=[]
    for i in range(len(b)-1):
        s0,s1=b[i],b[i+1]
        if s1-s0<0.2: continue
        i0,i1=int(s0*FPS),max(int(s0*FPS)+1,int(s1*FPS))
        seg=buf[i0:i1]; mid=seg[len(seg)//2]
        l,s=lum_sat(mid)
        mv=[]; step=max(1,(i1-i0)//8)
        for j in range(i0+1,min(i1,n),step):
            dx,dy=shift(buf[j-1],buf[j]); mv.append([dx,dy])
        tot=[sum(m[0] for m in mv),sum(m[1] for m in mv)]
        shots.append({'start':round(s0,2),'end':round(s1,2),'len':round(s1-s0,2),'lum':round(float(l.mean()),3),
            'sat':round(float(s.mean()),3),'contrast':round(float(l.std()),3),'palette':palette(mid),
            'pan':tot,'zoom':round(float(np.log((l.std()+1e-3)/(lum_sat(buf[i0])[0].std()+1e-3))),3)})
    ot,flux=onsets(a); lb=loud(a); sp=spectrum(a); bp,med= bpm(a)
    return {'code':c,'dur':round(n/FPS,2),'lum_series':[round(float(x),3) for x in L[::5]],
        'sat_series':[round(float(x),3) for x in S[::5]],'cuts':cuts,'shots':shots,
        'audio':{'onsets':[round(float(x),2) for x in ot][:200],'bpm_candidates':bp,'onset_median_gap':med,
                 'spectrum':sp,'peak_db':lb['peak_db'],'rms_db':lb['rms_db'],'silence_gaps':lb['silence_gaps']}}
def sheet(c,buf,n,path,nfr=24,cols=6,fw=180):
    fh=int(fw*H/W); rows=(nfr+cols-1)//cols
    cv=Image.new('RGB',(cols*fw,rows*fh),(15,15,15)); d=ImageDraw.Draw(cv)
    for k in range(nfr):
        idx=min(n-1,int((k+0.5)*n/nfr)); im=Image.fromarray(buf[idx]).resize((fw,fh))
        r,cc=divmod(k,cols); cv.paste(im,(cc*fw,r*fh)); d.text((cc*fw+3,r*fh+2),f'{idx/FPS:.1f}s',fill=(255,255,0))
    cv.save(path)
if __name__=='__main__':
    import argparse
    ap=argparse.ArgumentParser(description='Measure a reference video: shots, cuts, palettes, camera drift, audio onsets, tempo, spectral balance.')
    ap.add_argument('videos',nargs='+')
    ap.add_argument('--out',default='measured.json')
    ap.add_argument('--sheet-dir',default=None,help='also write a 24-frame contact sheet per video here')
    a=ap.parse_args()
    db=json.load(open(a.out)) if os.path.exists(a.out) else {}
    for c in a.videos:
        if c in db: continue
        buf,n=decode(c)
        if n<5: print('skip',c);continue
        if a.sheet_dir:
            os.makedirs(a.sheet_dir,exist_ok=True)
            sheet(c,buf,n,os.path.join(a.sheet_dir,os.path.basename(c)+'.jpg'))
        db[c]=analyse(c); json.dump(db,open(a.out,'w'))
        print(c,'shots',len(db[c]['shots']),'cuts',len(db[c]['cuts']),'onsets',len(db[c]['audio']['onsets']),flush=True)
