# Synthesise this video's sound effects. The chime and the "wah-wah" play the source video's own notes on warmer
# instruments. Run: uv run --with numpy --with scipy python make-sfx.py   (writes the .mp3 files beside it)
import subprocess, numpy as np
from pathlib import Path
from scipy.signal import butter, sosfilt, fftconvolve
SR, HERE = 48000, Path(__file__).parent
rng = np.random.default_rng(7)
T = lambda s: np.arange(int(s * SR)) / SR
band = lambda x, lo, hi: sosfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), x)
low = lambda x, f: sosfilt(butter(2, f, "low", fs=SR, output="sos"), x)

def room(x, wet=.12, size=.35):
    """A small room, so nothing sounds like a bare oscillator."""
    t = T(size); ir = low(rng.standard_normal(len(t)) * np.exp(-t * 14), 4200); ir /= np.sqrt((ir ** 2).sum())
    return np.pad(x, (0, len(ir) - 1)) + wet * fftconvolve(x, ir)
def save(name, x, peak):
    x = np.asarray(x, float); fade = min(len(x) // 4, int(.012 * SR)); x[-fade:] *= np.linspace(1, 0, fade)
    x = x / np.abs(x).max() * peak
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-b:a", "192k", str(HERE / f"{name}.mp3")], input=x.astype("f4").tobytes(), check=True)
def mix(*layers):
    out = np.zeros(max(int(at * SR) + len(x) for at, x in layers))
    for at, x in layers: i = int(at * SR); out[i:i + len(x)] += x
    return out

def bar(f, d=.9, hard=.5):   # a glockenspiel bar
    t = T(d); return sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * r) for k, a, r in ((1, 1, 6), (2.76, .35 * hard, 12), (5.4, .16 * hard, 22)))
save("chime", room(mix((0, bar(523.25)), (.1, bar(659.25)), (.2, 1.15 * bar(783.99, 1.2))), .2), .55)

def wah(f, d, drop=0.):   # a muted trombone note: "wah"
    t = T(d); glide = f * (1 - drop * np.clip((t - d * .35) / (d * .65), 0, 1) ** 1.5) * (1 + (.012 if d > .4 else .004) * np.sin(2 * np.pi * 5.6 * t) * np.clip(t / .25, 0, 1))
    ph = 2 * np.pi * np.cumsum(glide) / SR; buzz = sum(np.sin(k * ph) / k ** .9 for k in range(1, 15))
    cup = np.sin(np.pi * np.clip(t / (d * .95), 0, 1)) ** .7   # the hand opens and closes over the bell
    tone = low(buzz, 700) * (1 - cup) * .7 + band(buzz, 500, 2100) * cup
    return tone * np.clip(t / .03, 0, 1) * np.clip((d - t) / .06, 0, 1)
WAH = [(0, 392.0, .34, 0), (.35, 349.23, .33, 0), (.7, 329.63, .33, 0), (1.05, 261.63, .6, .1)]
save("wah-wah", room(mix(*[(at, wah(f, d, dr)) for at, f, d, dr in WAH]), .18), .6)

t = T(.55); n = rng.standard_normal(len(t)); env = np.exp(-((t - .24) / .105) ** 2)   # a scene sliding past
save("whoosh", (band(n, 260, 1100) * env + .8 * band(n, 900, 3600) * np.exp(-((t - .27) / .07) ** 2)), .6)
t = T(.16); n = rng.standard_normal(len(t))   # two palms
save("clap", room(sum(np.where(t > d, band(n, 750, 3200) * np.exp(-np.clip(t - d, 0, 1) * r) * a, 0) for d, r, a in ((0, 260, .6), (.007, 300, .8), (.013, 62, 1))) + .5 * np.sin(2 * np.pi * 190 * t) * np.exp(-t * 55), .16, .25), .8)
t = T(.14); f = 330 + 520 * (1 - np.exp(-t * 30))   # a bubble popping up
save("pop", np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 34) * np.clip(t / .004, 0, 1), .6)
save("chat-open", room(mix((0, .7 * bar(659.25, .3, .2)), (.075, bar(987.77, .5, .2))), .12), .45)   # the chat window
for i, (f, r) in enumerate(((2100, 190), (1750, 170), (2450, 210)), 1):   # a word landing in the chat
    t = T(.05); save(f"tick-{i}", (band(rng.standard_normal(len(t)), f * .7, f * 1.3) + .5 * np.sin(2 * np.pi * f * .5 * t)) * np.exp(-t * r), .5)
t = T(.34); f = 300 + 420 * (t / .34) ** .6 + 46 * np.sin(2 * np.pi * 26 * t) * np.exp(-t * 6)   # his jump: a spring
save("boing", sum(np.sin(2 * np.pi * k * np.cumsum(f) / SR) / k ** 1.6 for k in (1, 2, 3)) * np.exp(-t * 8) * np.clip(t / .008, 0, 1), .55)
t = T(.2); n = rng.standard_normal(len(t))   # paper and leaves: the roses swing up
save("rustle", band(n, 1900, 6500) * np.exp(-((t - .08) / .045) ** 2) * (.6 + .4 * np.sin(2 * np.pi * 38 * t)), .4)
t = T(.46); n = band(rng.standard_normal(len(t)), 1400, 4200)   # a marker circling the date
save("marker", n * np.sin(np.pi * t / .46) ** .5 * (.55 + .45 * np.sin(2 * np.pi * 7.5 * t - .8)), .3)
def knock(f, d=.12): t = T(d); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.3 * t)) * np.exp(-t * 48) + .25 * band(rng.standard_normal(len(t)), 500, 2400) * np.exp(-t * 160)
t = T(.2); creak = np.sign(np.sin(2 * np.pi * np.cumsum(70 + 90 * t / .2) / SR))   # the photo slips on its nail
save("slip", room(mix((0, .35 * band(creak, 500, 1900) * np.sin(np.pi * t / .2)), (.2, knock(250)), (.46, .5 * knock(290)), (.72, .25 * knock(270))), .12), .6)
save("step", knock(150, .1), .5)
t = T(.16); f = 520 + 900 * (t / .16) ** 2   # a tear in the puddle
save("drip", room(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 26) * np.clip(t / .003, 0, 1), .2, .3), .45)
save("twinkle", room(mix(*[(i * .07, .8 ** i * bar(f, .5, .3)) for i, f in enumerate((1318.5, 1568, 2093))]), .2), .3)
