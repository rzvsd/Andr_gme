"""Time tools for the film: keys that ease, springs that overshoot, noise that breathes."""
import math
import numpy as np


def smooth(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


def glide(x):
    x = min(1.0, max(0.0, x))
    return x * x * x * (x * (6 * x - 15) + 10)


def soft_out(x):
    x = min(1.0, max(0.0, x))
    return 1 - (1 - x) ** 3


def pop(x):
    """Goes to 1 with a small overshoot, as cartoons move."""
    if x <= 0:
        return 0.0
    if x >= 1:
        return 1.0
    return 1 - math.exp(-6.5 * x) * math.cos(8.5 * x) * (1 - x)


def ramp(t, a, b, ease=smooth):
    return ease((t - a) / (b - a))


def bump(t, a, b):
    """0 to 1 and back between a and b."""
    x = (t - a) / (b - a)
    return math.sin(math.pi * x) ** 2 if 0 < x < 1 else 0.0


def keys(t, ks, ease=smooth):
    """ks: (time, value[, ease]) in order. Values: numbers, tuples or shapes (dicts)."""
    if t <= ks[0][0]:
        return ks[0][1]
    for a, b in zip(ks, ks[1:]):
        if t < b[0]:
            e = b[2] if len(b) > 2 else ease
            x = e((t - a[0]) / (b[0] - a[0]))
            return mix(a[1], b[1], x)
    return ks[-1][1]


def mix(a, b, x):
    if isinstance(a, dict):
        return {k: a[k] + (b[k] - a[k]) * x for k in a}
    if isinstance(a, (tuple, list)):
        return tuple(p + (q - p) * x for p, q in zip(a, b))
    return a + (b - a) * x


def path(t, ks):
    """A smooth way through points: (time, point...). Catmull-Rom in time, so the speed never jumps."""
    ts = [k[0] for k in ks]
    ps = [np.array(k[1], float) for k in ks]
    if t <= ts[0]:
        return tuple(ps[0])
    if t >= ts[-1]:
        return tuple(ps[-1])
    i = max(j for j in range(len(ts)) if ts[j] <= t)

    def tan(j):
        if j == 0 or j == len(ts) - 1:
            return np.zeros_like(ps[0])
        return (ps[j + 1] - ps[j - 1]) / (ts[j + 1] - ts[j - 1])
    h = ts[i + 1] - ts[i]
    x = (t - ts[i]) / h
    a, b, m, n = ps[i], ps[i + 1], tan(i) * h, tan(i + 1) * h
    x2, x3 = x * x, x * x * x
    return tuple((2 * x3 - 3 * x2 + 1) * a + (x3 - 2 * x2 + x) * m + (-2 * x3 + 3 * x2) * b + (x3 - x2) * n)


def drift(t, seed=0.0, speed=1.0):
    """Slow noise around 0, about -1..1: nobody stands perfectly still."""
    t = t * speed + seed * 13.7
    return (math.sin(t * 1.31 + seed) + math.sin(t * 2.17 + seed * 2.1) * 0.55 + math.sin(t * 0.53 + seed * 0.7) * 0.9) / 2.2
