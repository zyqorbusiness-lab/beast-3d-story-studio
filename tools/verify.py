#!/usr/bin/env python3
"""Check a rendered short against docs/STANDARDS.md.

Usage: python3 tools/verify.py out/sample.mp4
Prints PASS/FAIL/NOT RUN per rule. Exit code 1 if any measured rule fails.
"""
import subprocess, sys, statistics as st
import numpy as np

W, H, FPS = 240, 426, 6
LIMITS = {
    'shots': (24, 40), 'med_shot': (1.0, 1.8), 'p10_shot': (0.0, 0.5), 'p90_shot': (3.0, 99),
    'lum': (0.35, 0.55), 'sat': (0.35, 0.50), 'cuts_min': (20, 45),
}

def decode(path):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vf', f'fps={FPS},scale={W}:{H}',
                        '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], capture_output=True)
    a = np.frombuffer(p.stdout, dtype=np.uint8)
    n = len(a) // (W * H * 3)
    if n == 0:
        raise SystemExit('could not decode any frames from ' + path)
    return a[:n * W * H * 3].reshape(n, H, W, 3)

def lum_sat(fr):
    f = fr.astype(np.float32) / 255
    l = 0.2126 * f[..., 0] + 0.7152 * f[..., 1] + 0.0722 * f[..., 2]
    mx, mn = f.max(-1), f.min(-1)
    s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    return l, s

def palette(fr, k=5):
    small = fr[::4, ::4].reshape(-1, 3).astype(np.float32)
    rng = np.random.default_rng(0)
    C = small[rng.choice(len(small), k, replace=False)].copy()
    for _ in range(10):
        lab = ((small[:, None, :] - C[None, :, :]) ** 2).sum(-1).argmin(1)
        for j in range(k):
            m = lab == j
            if m.any(): C[j] = small[m].mean(0)
    cnt = np.bincount(lab, minlength=k) / len(small)
    o = np.argsort(-cnt)
    return [(f'#%02x%02x%02x' % tuple(int(x) for x in C[j]), float(cnt[j])) for j in o]

def main(path):
    buf = decode(path); n = len(buf); dur = n / FPS
    diff = np.array([np.abs(buf[i, ::3, ::3].astype(np.int16) - buf[i-1, ::3, ::3].astype(np.int16)).mean() for i in range(1, n)])
    thr = max(float(np.median(diff)) * 3, 12)
    cuts = []
    for i in range(len(diff)):
        if diff[i] > thr:
            t = (i + 1) / FPS
            if not cuts or t - cuts[-1] > 0.25: cuts.append(t)
    bounds = [0.0] + cuts + [dur]
    shots = [b - a for a, b in zip(bounds, bounds[1:]) if b - a >= 0.2]
    L, S = [], []
    for i in range(0, n, 3):
        l, s = lum_sat(buf[i]); L.append(float(l.mean())); S.append(float(s.mean()))
    res = {'shots': len(shots), 'med_shot': st.median(shots) if shots else 0,
           'p10_shot': float(np.quantiles(shots, n=10)[0]) if len(shots) > 1 else 0,
           'p90_shot': float(np.quantiles(shots, n=10)[8]) if len(shots) > 1 else 0,
           'lum': st.mean(L), 'sat': st.mean(S), 'cuts_min': len(cuts) / dur * 60}
    fails = 0
    print(f'{path}: {dur:.1f}s, {len(shots)} shots, {len(cuts)} cuts')
    for k, (lo, hi) in LIMITS.items():
        v = res[k]; ok = lo <= v <= hi; fails += (not ok)
        print(f'  {"PASS" if ok else "FAIL"}  {k:9} {v:8.2f}   target {lo}-{hi}')
    print('  NOT RUN  audio cut sync, depth layers, material spread, easing (need a listening pass and frame review)')
    for i in range(0, n, max(1, n // 6)):
        pal = palette(buf[i]); cov = sum(c for _, c in pal[:3])
        print(f'  t={i/FPS:5.1f}s palette {pal[0][0]} {pal[1][0]} {pal[2][0]} top3 cover {cov*100:.0f}%')
    print('RESULT:', 'FAIL' if fails else 'PASS (measured rules only)')
    return 1 if fails else 0

if __name__ == '__main__':
    if len(sys.argv) < 2: raise SystemExit('usage: python3 tools/verify.py <mp4>')
    sys.exit(main(sys.argv[1]))
