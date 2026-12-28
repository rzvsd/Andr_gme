"""The sound of the chapter-end films (scripts/film/blender/endings.py), made from numbers: python3 endings-sound.py glass|jar out.wav
Creepy for ages 8-12 as the intro: soft, then wrong; no scream, no sudden bang. Nobody speaks: a line is drawn by the game."""
import sys
import wave
import numpy as np

RATE = 48000
LEN = 6.0
t = np.arange(int(RATE * LEN)) / RATE
rng = np.random.default_rng(5)


def env(a, b, attack=0.05, release=0.4):
    """1 between a and b, with soft edges."""
    up = np.clip((t - a) / attack, 0, 1)
    down = np.clip((b - t) / release, 0, 1)
    return up * down


def bell(at, freq, decay=1.2, loud=0.2, parts=(1, 2.76, 5.4)):
    x = np.clip(t - at, 0, None)
    on = (t >= at).astype(float)
    return on * loud * sum(np.sin(2 * np.pi * freq * p * x) * np.exp(-x * decay * p) / p for p in parts)


def drone(freqs, loud):
    return loud * sum(np.sin(2 * np.pi * f * t + rng.random() * 6) * (1 + 0.2 * np.sin(2 * np.pi * 0.21 * t * (k + 1))) for k, f in enumerate(freqs))


def hiss(loud, low=0.02):
    n = rng.normal(0, 1, t.size)
    k = np.ones(int(RATE * low)) / int(RATE * low)
    return loud * (n - np.convolve(n, k, "same"))  # only the air, no rumble


def glass():
    s = drone((55.0, 82.4, 110.2), 0.05) * env(0, 6, 0.8, 1.2)
    s += hiss(0.006) * env(0, 6, 0.5, 1.0)
    s += bell(0.35, 1318.5, 3.0, 0.10) + bell(1.55, 1174.7, 3.2, 0.07)  # drips on the glass
    # the reflection begins to smile: a shimmer that rises, cold
    x = np.clip((t - 2.1) / 1.4, 0, 1)
    f = 660 + 330 * x ** 2
    s += 0.05 * np.sin(2 * np.pi * np.cumsum(f) / RATE) * np.sin(2 * np.pi * np.cumsum(f * 1.5) / RATE) * env(2.1, 4.8, 0.6, 1.0)
    # he sees it: a soft low note, and a bell out of tune with the first ones
    s += bell(3.5, 98.0, 0.9, 0.22, (1, 2.0, 3.0)) + bell(3.55, 1244.5, 1.4, 0.06)
    s += drone((51.9, 77.8), 0.04) * env(3.5, 6, 0.4, 1.0)  # the drone slips down a little: wrong
    return s * env(0, 6, 0.3, 0.6)


def jar():
    s = drone((65.4, 98.0, 130.8), 0.035) * env(0, 6, 0.8, 1.0)
    s += hiss(0.004) * env(0, 6, 0.5, 1.0)
    notes = (1046.5, 1318.5, 1568.0, 1318.5, 1760.0, 1568.0, 2093.0)  # a music box: the dreams floating out
    for i, f in enumerate(notes):
        s += bell(0.15 + 0.33 * i, f, 2.2, 0.07)
        x = np.clip(t - (0.18 + 0.33 * i), 0, 0.06)  # the small pop of a bubble leaving
        s += 0.05 * np.sin(2 * np.pi * (500 + 9000 * x) * x) * ((t > 0.18 + 0.33 * i) & (t < 0.24 + 0.33 * i))
    # the dark one: the music box stops, a low hum comes up
    s += drone((49.0, 73.4), 0.06) * env(2.1, 6, 0.9, 1.0)
    s += bell(3.0, 1480.0, 1.8, 0.05) + bell(3.02, 1567.98, 1.8, 0.04)  # the eyes open: two notes rubbing
    return s * env(0, 6, 0.3, 0.6)


if __name__ == "__main__":
    which, out = sys.argv[1], sys.argv[2]
    s = {"glass": glass, "jar": jar}[which]()
    s = s / max(1e-6, np.abs(s).max()) * 0.6
    stereo = np.stack([s, np.roll(s, 240)], 1)  # a little width
    with wave.open(out, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes((stereo * 32767).astype(np.int16).tobytes())
    print(out)
