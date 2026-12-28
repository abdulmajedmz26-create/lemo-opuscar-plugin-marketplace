"""Score, foley and voice for the film -> out/mix.wav. Everything but the voice is synthesised here."""
import os, sys, subprocess, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ['LIB']
sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
from sfx import SR, t_, bp, lp, hp, noise, norm, compress, limit, whoosh, creak
from scipy.signal import fftconvolve
DUR = 30.0; N = int(DUR * SR)
rng = np.random.default_rng(7)
bus = {k: np.zeros((N, 2)) for k in ('music', 'foley', 'amb', 'voice', 'send')}

def put(b, x, at, g=1., pan=0., send=0.):
    i = int(at * SR); x = x[:max(0, N - i)]; l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    st = np.stack([x * l, x * r], 1) * g; bus[b][i:i + len(x)] += st
    if send: bus['send'][i:i + len(x)] += st * send
def fade(x, a, b):
    x = x.copy(); a, b = int(a * SR), int(b * SR)
    if a: x[:a] *= np.linspace(0, 1, a) ** 1.5
    if b: x[-b:] *= np.linspace(1, 0, b) ** 1.5
    return x
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def kalimba(m, d=2.6):
    t = t_(d); f = hz(m); tau = .75 * (72 / m) ** 2
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / tau) + .22 * np.sin(2 * np.pi * 2.0 * f * t) * np.exp(-t / (tau * .4)) + .12 * np.sin(2 * np.pi * 5.43 * f * t) * np.exp(-t / .07)
    x += .05 * bp(noise(d), 1500, 5000) * np.exp(-t / .012)
    return fade(x, .002, .3) * .5
def flute(m, d):
    t = t_(d); f = hz(m); vib = 1 + .0045 * np.sin(2 * np.pi * 4.9 * t) * np.clip((t - .35) / .5, 0, 1); ph = 2 * np.pi * np.cumsum(f * vib) / SR
    x = np.sin(ph) + .26 * np.sin(2 * ph) + .09 * np.sin(3 * ph) + .07 * bp(noise(d), f * .9, min(f * 3, 9000))
    return fade(x, .16, .4) * .35
def pad(m, d):
    t = t_(d); x = sum(np.sin(2 * np.pi * hz(m) * k * det * t + rng.uniform(0, 6)) / k ** 1.8 for k in (1, 2, 3) for det in (.9985, 1.0015))
    return fade(x, 1.2, 1.4) * .14
def drip(v=1.):
    d = .32; t = t_(d); f = rng.uniform(.95, 1.05); fr = 620 * f + 1150 * f * np.clip((t - .018) / .06, 0, 1) ** .8
    x = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / .045) * np.clip(t / .003, 0, 1)
    return (x + .35 * bp(noise(d), 1800, 7000) * np.exp(-t / .01)) * v
def rustle(d):
    t = t_(d); return fade(bp(noise(d), 1300, 6500) * (.55 + .45 * np.sin(2 * np.pi * 8 * t + rng.uniform(0, 6))), d * .3, d * .5) * .09
def pencil(d):
    t = t_(d); return fade(bp(noise(d), 2500, 8500) * np.clip(np.sin(2 * np.pi * 5.5 * t) + .35, 0, 1) * (.7 + .3 * rng.random(len(t))), .03, .12) * .13
def bird(f0, n=3):
    o = np.zeros(int(1.2 * SR))
    for k in range(n):
        d = rng.uniform(.06, .12); t = t_(d); fr = f0 * (1 + rng.uniform(-.08, .16) + .22 * np.sin(np.pi * t / d) * rng.choice([-1, 1]))
        x = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.sin(np.pi * t / d) ** 1.4; i = int((k * .15 + rng.uniform(0, .03)) * SR); o[i:i + len(x)] += x
    return o * .3

# --- drips: near, then far and echoing while we are underground, then none -----
for k in range(1, 19):
    at = k + .42; deep = 12.6 < at < 17.2
    put('foley', drip() if not deep else lp(drip(), 1500), at, .34 if not deep else .4, .15, .35 if not deep else 1.5)
# --- foley ---------------------------------------------------------------------
put('foley', rustle(1.6), 4.7, .8, -.2, .2)
for a, d in ((5.4, 1.1), (6.3, .5), (7.3, 1.), (8.1, .6), (13.2, .9)): put('foley', pencil(d), a, .55, 0, .1)
put('foley', lp(whoosh(1.5), 900), 12.2, .3, 0, .4); put('foley', whoosh(1.1), 16.9, .3, 0, .3)
sq = np.zeros(int(1.05 * SR)); t = t_(1.05); sq = np.sin(2 * np.pi * np.cumsum(760 + 240 * np.sin(np.pi * t / 1.05) + 40 * np.sin(2 * np.pi * 27 * t)) / SR)
sq = fade(bp(sq + .5 * np.sign(sq), 500, 3800) * (.55 + .45 * np.sin(2 * np.pi * 31 * t)), .12, .15)
put('foley', sq, 18.62, .085, .15, .35); put('foley', lp(noise(.09), 900) * np.exp(-t_(.09) / .02), 19.62, .9, .15, .3)   # squeak, then the valve seats
for a, p in ((21.9, -.7), (22.6, -.5), (23.2, -.2), (23.8, .1), (24.4, .4), (25., .65)): put('foley', rustle(1.2), a, .75, p, .25)
put('foley', rustle(1.4), 25.2, .7, .2, .2)
# --- ambience --------------------------------------------------------------------
put('amb', fade(lp(noise(5.5), 500), .4, 1.2), 0, .012)
w = lp(noise(9.5), 700) * (.6 + .4 * np.sin(2 * np.pi * .21 * t_(9.5))); put('amb', fade(w, 1.5, 1.2), 4.2, .035, -.2)
hum = sum(np.sin(2 * np.pi * f * t_(5.6)) * a for f, a in ((73.4, 1), (110, .6), (146.8, .35))) + .8 * lp(noise(5.6), 220); put('amb', fade(hum, 1.1, .9), 11.9, .045)
put('amb', fade(bp(noise(8.2), 400, 3200), 2.5, 1.6), 21.8, .013, .2)
for a, f, p, n in ((22.9, 3600, -.6, 3), (23.9, 4300, .55, 2), (24.9, 3300, -.3, 4), (26.4, 4100, .7, 3), (27.5, 3500, -.65, 2), (28.4, 4400, .3, 3)): put('amb', bird(f, n), a, .13, p, .5)
# --- music: the drip is the beat (60 bpm, landing at n + .42) -----------------------
B = .42
dry = {5: (62, 69), 6: (65, 72), 7: (64, 69), 8: (62, 70), 9: (65, 74), 10: (64, 72), 11: (62, 69)}         # D minor
for n, (a, b) in dry.items(): put('music', kalimba(a), n + B, .6, -.15, .4); put('music', kalimba(b), n + B + .5, .42, .2, .4)
for m, g in ((50, 1), (57, .8), (60, .5)): put('music', pad(m, 6.4), 11.6, g, 0, .3)
for a, m in ((12.42, 57), (13.92, 60), (15.42, 53), (16.42, 52)): put('music', kalimba(m, 3.), a, .5, 0, .8)
wet = [(21.92, 62), (22.42, 66), (22.92, 69), (23.42, 74), (23.92, 71), (24.42, 67), (24.92, 69), (25.42, 74), (25.92, 78), (26.42, 76), (26.92, 73), (27.42, 74)]   # D major
for k, (a, m) in enumerate(wet): put('music', kalimba(m, 3.), a, .62, (-1) ** k * .2, .45)
for a, m in ((23.42, 50), (24.42, 55), (25.42, 57), (27.42, 50), (27.42, 62)): put('music', kalimba(m, 3.), a, .5, -.1, .4)
for a, m, d in ((23.42, 78, 1.1), (24.42, 79, .65), (24.92, 81, .65), (25.42, 81, 1.1), (26.42, 79, .6), (26.92, 76, .65), (27.42, 78, 2.3)): put('music', flute(m, d), a, .34, .12, .7)
for m, g in ((50, .8), (57, .7), (62, .5), (66, .4)): put('music', pad(m, 7.6), 22.3, g, 0, .3)
# --- voice --------------------------------------------------------------------------
VO = dict(v1=.9, v2=4.9, v3=12.3, v4=18.0, v5=22.2); LEAD = .2; act = np.zeros(N)
for k, at in VO.items():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{HERE}/vo/{k}.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = compress(norm(hp(np.frombuffer(raw, np.float32).astype(float), 80), .9)); loud = np.abs(x) > .05
    x = x / np.sqrt(np.mean(x[loud] ** 2)) * .16; x = limit(x, .16 * 10 ** (11 / 20))
    put('voice', x, at - LEAD, 1.414, 0, .035); i = int((at - LEAD) * SR); e = np.where(loud)[0]; act[i + e[0]:i + e[-1]] = 1
# --- room, ducking, balance -----------------------------------------------------------
d = 1.9; ir = np.stack([lp(np.random.default_rng(s).standard_normal(int(d * SR)), 5200) * np.exp(-t_(d) / .42) for s in (1, 2)], 1); ir /= np.sqrt((ir ** 2).sum(0))
verb = np.stack([fftconvolve(bus['send'][:, c], ir[:, c])[:N] for c in (0, 1)], 1) * .42
k = int(.3 * SR); sm = np.clip(fftconvolve(act, np.hanning(k) / np.hanning(k).sum(), 'same'), 0, 1); duck = (1 - .42 * sm)[:, None]
out = (bus['music'] * .37 + verb * .5) * duck + bus['foley'] * (1 - .25 * sm)[:, None] * .62 + bus['amb'] + bus['voice']
a, b = int(19.8 * SR), int(21.7 * SR); g = np.ones(N); r = int(.7 * SR); g[a:a + r] = np.linspace(1, 0, r); g[a + r:b] = 0; out *= g[:, None]   # the held silence
room = lp(noise(DUR), 400) * .0016; out += room[:, None]
out[-int(.5 * SR):] *= np.linspace(1, 0, int(.5 * SR))[:, None]
out *= .85 / np.abs(out).max(); os.makedirs(f'{HERE}/out', exist_ok=True); sf.write(f'{HERE}/out/mix.wav', out, SR)
rms = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9); sp = act > 0
print('voice %.1f dB, music under voice %.1f dB, foley %.1f dB' % (rms(bus['voice'][sp]), rms((bus['music'] * .37 * duck)[sp]), rms(bus['foley'][sp] * .62)))
f = np.abs(np.fft.rfft(out.mean(1))) ** 2; fr = np.fft.rfftfreq(N, 1 / SR); print('20-120 Hz vs rest: %.1f dB' % (10 * np.log10(f[(fr > 20) & (fr < 120)].sum() / f[fr >= 120].sum())))
for x in range(0, 30, 2): print(x, '%.0f' % rms(out[x * SR:(x + 2) * SR]), end='  ')
print()
