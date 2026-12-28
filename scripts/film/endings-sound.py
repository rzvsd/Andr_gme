"""The sound of the chapter-end films (scripts/film/blender/endings.py and endings_last.py), made from numbers: python3 endings-sound.py glass|jar|latch|heart|screen|roots|door|key|open|lit|dawn out.wav
Creepy for ages 8-12 as the intro: soft, then wrong; no scream, no sudden bang. Nobody speaks: a line is drawn by the game."""
import sys
import wave
import numpy as np

RATE = 48000
LEN_DAWN = 39.6
LEN = {"door": 7.0, "key": 16.0, "open": 16.0, "lit": 17.0, "dawn": 39.6}.get(sys.argv[1] if len(sys.argv) > 1 else "", 6.0)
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


def latch():
    s = drone((61.7, 92.5), 0.035) * env(0, 6, 0.8, 1.0)  # Maw's kitchen hums in the dark
    s += hiss(0.004) * env(0, 6, 0.5, 1.0)
    s += bell(0.5, 880.0, 2.6, 0.05, (1, 2.4, 4.1))  # the brass, touched
    # the memory: a swell, then the glass goes, slow and soft: many small bells falling out of tune
    x = np.clip((t - 1.1) / 0.9, 0, 1)
    s += 0.06 * x ** 2 * np.sin(2 * np.pi * 220 * t) * env(1.1, 2.1, 0.3, 0.1)
    for k in range(14):
        s += bell(2.0 + 0.09 * k + 0.05 * rng.random(), 1700 + 900 * rng.random(), 2.4, 0.035)
    s += bell(2.0, 73.4, 0.8, 0.18, (1, 2.0, 3.0))  # a soft low thump, no bang
    s += 0.03 * np.sin(2 * np.pi * np.cumsum(1250 + 500 * np.clip(t - 2.1, 0, 3)) / RATE) * env(2.15, 4.6, 0.3, 0.9)  # the spark flies away, rising
    s += drone((46.2, 69.3), 0.07) * env(2.9, 6, 0.6, 1.0)  # Maw's eyes open: lower
    return s * env(0, 6, 0.3, 0.6)


def heart():
    s = drone((43.7, 65.4), 0.04) * env(0, 6, 0.8, 1.0)  # the mountain, cooling
    s += hiss(0.003) * env(0, 6, 0.5, 1.0)
    # the heartbeat: lub-dub, a soft low pair, about one a second; it goes on alone when it leaves her
    for k in range(7):
        at = k / 1.15
        s += bell(at, 55.0, 7.0, 0.28, (1, 1.5)) + bell(at + 0.2 / 1.15, 52.0, 8.0, 0.18, (1, 1.5))
    s += 0.02 * np.sin(2 * np.pi * np.cumsum(300 + 80 * np.clip(t - 1.1, 0, 1.8)) / RATE) * env(1.1, 3.0, 0.2, 0.5)  # stone sliding
    s += bell(3.0, 1396.9, 1.6, 0.05) + bell(3.02, 1479.98, 1.6, 0.04)  # she sees it beat alone: two notes rubbing
    return s * env(0, 6, 0.3, 0.6)


def blip(at, freq, dur=0.05, loud=0.05):
    """A short square note of an old machine."""
    x = np.clip(t - at, 0, dur)
    return loud * np.tanh(4 * np.sin(2 * np.pi * freq * x)) * ((t > at) & (t < at + dur)) * (1 - x / dur)


def screen():
    s = drone((60.0, 120.0), 0.03) * env(0.2, 6, 0.4, 1.0)  # the tube hums
    s += hiss(0.005) * env(0.2, 6, 0.3, 1.0)
    for k in range(19):
        s += blip(0.58 + 0.038 * k, 1480, 0.02, 0.03)  # the words are typed
    for i, f in enumerate((523, 587, 659, 784, 880, 1047, 1175)):
        s += blip(0.75 + 0.14 * i, f, 0.12, 0.06)  # a player joins, a note up: seven
    for i, f in enumerate((1175, 830, 1109, 740, 987, 622)):
        s += blip(2.35 + 0.11 * i, f, 0.09, 0.045)  # the picture breaks: the last note stumbles down
    s += 0.25 * hiss(0.10, 0.004) * env(2.3, 3.2, 0.1, 0.4)
    s += bell(3.0, 69.3, 0.9, 0.20, (1, 2.0, 3.0))  # REMOVED: a soft low note
    s += drone((51.9, 77.8), 0.05) * env(3.0, 6, 0.5, 1.0)
    s += bell(4.35, 1480.0, 1.8, 0.04) + bell(4.37, 1567.98, 1.8, 0.035)  # two eyes in the gap
    return s * env(0, 6, 0.3, 0.6)


def roots():
    s = drone((65.4, 98.0, 146.8), 0.035) * env(0, 6, 0.8, 1.0)
    s += hiss(0.003) * env(0, 6, 0.5, 1.0)
    for k in range(10):  # the light runs down: soft drops, warm at first
        f = (784.0, 659.3, 587.3, 523.3)[k % 4] * (1 if k < 5 else 0.944)  # and from the middle on a little out of tune
        s += bell(0.25 + 0.55 * k, f, 2.4, 0.06 * (1 - 0.05 * k))
    s += drone((46.2, 69.3), 0.06) * env(2.8, 6, 0.8, 1.0)
    x = np.clip(t - 3.0, 0, 3)
    s += 0.03 * np.sin(2 * np.pi * np.cumsum(880 * (1 - 0.08 * x)) / RATE) * env(3.0, 5.6, 0.5, 1.4)  # someone small, fading
    return s * env(0, 6, 0.3, 0.6)


def thud(at, freq=62.0, loud=0.3, decay=9.0):
    x = np.clip(t - at, 0, None)
    return (t >= at) * loud * (np.sin(2 * np.pi * freq * x * (1 - 0.6 * np.clip(x, 0, 0.5))) * np.exp(-x * decay) + 0.35 * np.sin(2 * np.pi * freq * 3.1 * x) * np.exp(-x * decay * 4))


def door():
    s = hiss(0.010) * env(0, 7, 0.3, 0.6)  # an old recording: air and crackle
    for at in rng.uniform(0.2, 6.8, 34):
        x = np.clip(t - at, 0, 0.004)
        s += 0.05 * rng.uniform(0.3, 1) * np.sin(2 * np.pi * 1900 * x) * ((t > at) & (t < at + 0.004))
    for i, f in enumerate((1046.5, 1318.5, 1568.0, 1318.5, 1046.5, 1318.5)):  # he hums: he thinks it is a game
        s += bell(0.45 + 0.42 * i, f, 2.6, 0.05 * (1 - 0.13 * i))
    for a, b, f in ((0.5, 2.7, 92.0), (3.3, 4.1, 78.0)):  # the hinges: low and slow, a stop between them
        wob = f * (1 + 0.10 * np.sin(2 * np.pi * 1.7 * t) + 0.05 * np.sin(2 * np.pi * 5.3 * t))
        ph = 2 * np.pi * np.cumsum(wob) / RATE
        s += 0.05 * (np.sin(ph) + 0.5 * np.sin(2.02 * ph) + 0.35 * np.sin(5.1 * ph) * np.abs(np.sin(2 * np.pi * 11 * t))) * env(a, b, 0.4, 0.3)
    s += thud(4.1, 48.0, 0.34, 4.0)
    for at in (4.95, 5.4, 5.85):  # three knocks, from the inside, small
        s += thud(at, 128.0, 0.22, 20.0)
    return s * env(0, 7, 0.3, 0.5)


def key():
    s = drone((49.0, 73.4, 98.0), 0.035) * env(0, 9, 1.5, 2.0) + hiss(0.003) * env(0, 16, 1.0, 1.5)
    notes = (523.3, 587.3, 659.3, 784.0, 880.0, 1046.5)
    for i, f in enumerate(notes):
        s += bell(0.9 + 0.28 * i, f, 1.6, 0.045)  # one voice for each relic as it rises
        c = 6.0 + 0.55 * i
        s += bell(c, f * 2, 1.4, 0.08) + thud(c, 210.0, 0.09, 28.0)  # and the same voice when it clicks in
    for f in (261.6, 392.0, 523.3, 659.3, 1046.5):
        s += bell(8.95, f, 0.5, 0.06, (1, 2.0, 3.0))  # the key is whole
    s += thud(10.55, 90.0, 0.12, 9.0)
    s += drone((130.8, 196.0, 261.6), 0.022) * env(9.0, 16, 1.5, 2.0)
    for at, f in ((11.3, 784.0), (11.9, 659.3), (12.5, 523.3)):  # the lullaby, slow: nearly home
        s += bell(at, f, 1.2, 0.05)
    s += bell(13.1, 1244.5, 1.1, 0.045) + bell(13.14, 1318.5, 1.1, 0.03)  # the one in the glass smiles first: two notes rub
    s += drone((51.9, 77.8), 0.03) * env(13.0, 16, 0.8, 1.2)
    return s * env(0, 16, 0.4, 0.8)


def sweep(a, b, f0, f1, loud):
    x = np.clip((t - a) / (b - a), 0, 1)
    return loud * np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * x) / RATE) * env(a, b, 0.3 * (b - a), 0.4 * (b - a))


def open_door():
    s = drone((55.0, 82.4), 0.035) * env(0, 9, 1.0, 2.0) + hiss(0.004) * env(0, 16, 0.8, 1.5)
    for at in (1.0, 2.2, 5.0):  # the lantern swings
        s += bell(at, 1760.0, 3.0, 0.02)
    s += bell(4.35, 196.0, 0.8, 0.10, (1, 2.0, 3.0))  # he has said it
    for i, f in enumerate((523.3, 587.3, 659.3, 784.0, 880.0, 1046.5)):  # the six voices of the key, close together
        s += bell(6.0 + 0.22 * i, f * 2, 1.8, 0.035)
    s += thud(7.95, 210.0, 0.16, 26.0) + thud(8.3, 120.0, 0.20, 14.0)
    wob = 84.0 * (1 + 0.10 * np.sin(2 * np.pi * 1.3 * t) + 0.05 * np.sin(2 * np.pi * 4.7 * t))
    ph = 2 * np.pi * np.cumsum(wob) / RATE  # the same hinges as long ago, slower
    s += 0.05 * (np.sin(ph) + 0.5 * np.sin(2.02 * ph) + 0.3 * np.sin(5.1 * ph) * np.abs(np.sin(2 * np.pi * 9 * t))) * env(8.7, 11.2, 0.6, 0.7)
    s += drone((130.8, 196.0, 246.9), 0.022) * env(9.0, 16, 1.5, 2.5)  # cold light falls out
    s += sweep(9.8, 11.3, 1046.5, 784.0, 0.03)  # the gold runs out of him
    for i, f in enumerate((1046.5, 1318.5, 1568.0, 1318.5)):  # what the small one hummed behind the door: he hums it now
        s += bell(11.4 + 0.62 * i, f, 1.3, 0.055)
    s += bell(14.2, 1046.5, 0.8, 0.045) + bell(14.26, 1108.7, 0.8, 0.02)
    return s * env(0, 16, 0.4, 0.9)


def lit():
    s = hiss(0.003) * env(0, 17, 0.5, 1.5)
    s += thud(0.55, 60.0, 0.25, 5.0) + sweep(0.45, 1.6, 196.0, 392.0, 0.05)  # the lamp takes
    for i, f in enumerate((523.3, 587.3, 659.3, 784.0, 880.0, 1046.5)):  # each world wakes with the voice of its relic
        at = 1.25 + 0.52 * i
        s += bell(at, f, 1.0, 0.08) + bell(at + 0.12, f * 1.5, 1.4, 0.04)
        for k in range(5):  # and cheers: small bright chirps
            a = at + 0.35 + 0.17 * k + 0.05 * rng.random()
            x = np.clip(t - a, 0, 0.09)
            s += 0.028 * np.sin(2 * np.pi * (700 + 40 * i + 4200 * x) * x) * ((t > a) & (t < a + 0.09))
    s += drone((130.8, 164.8, 196.0, 261.6), 0.024) * env(1.2, 8.5, 1.5, 2.0)  # a warm chord: it sounds like the end
    s += bell(8.0, 784.0, 1.4, 0.05) + bell(8.12, 1046.5, 1.4, 0.05)  # he smiles
    for k in range(4):
        s += bell(9.1 + 0.3 * k, 1318.5 if k % 2 else 1174.7, 3.0, 0.025)  # he waves
    s += drone((98.0, 146.8), 0.018) * env(8.5, 17, 2.0, 2.5)  # the chord has lost its middle: nobody answers
    s += thud(14.35, 150.0, 0.09, 20.0)  # his hand on the glass
    s += bell(15.0, 523.3, 0.8, 0.035)
    return s * env(0, 17, 0.3, 1.0)


def dawn():
    voices = (523.3, 587.3, 659.3, 784.0, 880.0, 1046.5)
    s = hiss(0.003) * env(0, LEN_DAWN, 0.8, 3.0)
    s += drone((55.0, 82.4), 0.030) * env(0, 5.0, 0.6, 0.8)
    s += thud(0.85, 210.0, 0.12, 26.0) + thud(1.35, 110.0, 0.26, 12.0)  # the key turns the other way
    for k in range(26):  # and the chains fall
        s += bell(1.95 + 0.028 * k + 0.05 * rng.random(), 1400 + 1900 * rng.random(), 9.0, 0.020)
    s += thud(2.25, 70.0, 0.24, 9.0)
    s += sweep(5.2, 5.9, 392.0, 98.0, 0.05)  # the lamp goes out
    for at, f in zip((5.35, 5.95, 6.65, 7.25, 7.85, 8.45), reversed(voices)):  # one world after the other
        s += bell(at, f, 1.6, 0.05) + sweep(at, at + 0.5, f, f * 0.5, 0.018)
    for k in range(6):  # small steps in the dark; somebody sits down
        s += thud(11.2 + 0.33 * k, 95.0, 0.055, 24.0)
    s += thud(13.75, 62.0, 0.13, 14.0)
    for at, f in ((15.6, 523.3), (16.4, 659.3), (17.0, 784.0)):  # three sparks, a chord
        s += bell(at, f, 0.55, 0.075) + bell(at + 0.02, f * 2, 0.9, 0.035)
    for i, (at, f) in enumerate(zip((18.4, 19.2, 20.0, 20.7, 21.3, 21.9), voices)):  # six suns, each with the voice of its relic
        s += bell(at, f, 0.7, 0.075) + bell(at + 0.1, f * 1.5, 1.0, 0.035)
        s += drone((f / 4, f / 2), 0.010) * env(at, 31.0, 1.6, 2.5)
    s += drone((65.4, 130.8, 196.0, 261.6, 329.6), 0.020) * env(18.2, 31.0, 4.0, 2.5)
    for i, f in enumerate((1046.5, 1318.5, 1568.0, 1318.5, 1046.5)):  # what he hummed behind the door, at last in the right chord
        s += bell(26.2 + 0.62 * i, f, 1.0, 0.050)
    s += drone((49.0, 73.4), 0.020) * env(29.8, 37.0, 1.0, 1.0)  # the empty lamp room
    for at in (31.4, 31.95, 32.5):
        s += thud(at, 150.0, 0.24, 20.0) + bell(at, 480.0, 16.0, 0.05)
    s += bell(33.2, 880.0, 3.0, 0.030) + bell(33.3, 1174.7, 3.0, 0.030)  # two eyes open
    for i in range(6):  # it speaks: small, high, a question
        a = 34.0 + 0.19 * i
        x = np.clip(t - a, 0, 0.12)
        s += 0.030 * np.sin(2 * np.pi * ((620, 700, 660, 740, 700, 920)[i] + (0, 0, 0, 0, 0, 2600)[i] * x) * x) * np.sin(np.pi * x / 0.12) * ((t > a) & (t < a + 0.12))
    s += thud(36.7, 55.0, 0.30, 4.0) + drone((65.4, 98.0, 130.8), 0.03) * env(36.7, LEN_DAWN, 0.1, 2.2)  # the title
    return s * env(0, LEN_DAWN, 0.3, 1.2)


if __name__ == "__main__":
    which, out = sys.argv[1], sys.argv[2]
    s = {"glass": glass, "jar": jar, "latch": latch, "heart": heart, "screen": screen, "roots": roots, "door": door, "key": key, "open": open_door, "lit": lit, "dawn": dawn}[which]()
    s = s / max(1e-6, np.abs(s).max()) * 0.6
    stereo = np.stack([s, np.roll(s, 240)], 1)  # a little width
    with wave.open(out, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes((stereo * 32767).astype(np.int16).tobytes())
    print(out)
