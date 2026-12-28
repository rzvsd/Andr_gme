"""The lamp room and what happens in it, 7.5 to 31.7 seconds: Gulp and his glass, the grin that stays, the knocks, the
crack, the dark. story.py puts it into the rest of the film."""
import math
import random
import numpy as np
import bpy
from mathutils import Vector, Matrix
from kit import *
from room import *
from acting import *

GULP_AT, GULP_TURN = Vector((-0.62, -0.60, 0)), 0.42
ECHO_AT, ECHO_TURN = Vector((3.52, 0.30, 0.25)), -0.42
TOUCH = math.radians(229)  # where on the glass the knocks come from
POLISH = math.radians(224)
KNOCKS = (25.9, 26.65, 27.4)
PALM = 28.9
DIES = 30.75


def lens_r(z):
    p = bell()
    zs = [q[1] for q in p]
    return float(np.interp(z, zs, [q[0] for q in p]))


def on_glass(a, z, off=0.0):
    r = lens_r(z) + off
    return Vector((LENS[0] + r * math.cos(a), LENS[1] + r * math.sin(a), z))


class Crack:
    """Runs over the glass from one point, as real glass breaks: a few long crooked cracks that fork, short ones between
    them near the middle. Your own screen breaks the same way at the end (src/film/smile.js)."""

    def __init__(self, a, z, size=1.45, seed=11):
        rnd = random.Random(seed)
        rays = 9
        self.seg = []  # (a0, z0, a1, z1, birth0, birth1, width)

        def spot(w, r):
            return a + r * math.cos(w) / lens_r(z), min(5.3, max(0.70, z + r * math.sin(w)))

        def run(w, r0, r1, wide, bends):
            """One crack from r0 to r1: it bends at every joint, gets thinner, and may fork."""
            pts, birth = [spot(w, r0)], [r0 / size]
            for i in range(1, bends + 1):
                w += rnd.uniform(-0.20, 0.20)
                r = r0 + (r1 - r0) * (i + rnd.uniform(-0.2, 0.2) * (i < bends)) / bends
                pts.append(spot(w, r))
                birth.append(r / size)
                if wide > 0.6 and i in (1, 2) and rnd.random() < 0.62:
                    run(w + rnd.choice((-1, 1)) * rnd.uniform(0.28, 0.55), r, r + (r1 - r) * rnd.uniform(0.35, 0.7), wide * 0.55, 2)
            for i in range(bends):
                self.seg.append((*pts[i], *pts[i + 1], birth[i], birth[i + 1], wide * (1 - 0.75 * i / bends)))
        ways = [TAU * (i + rnd.uniform(-0.30, 0.30)) / rays for i in range(rays)]
        for i, w in enumerate(ways):
            run(w, 0.0, size * (rnd.uniform(0.72, 1.0) if i % 2 else rnd.uniform(0.30, 0.62)), 1.0, 5)
        for i, w in enumerate(ways):  # pieces that nearly fall out
            w2 = ways[(i + 1) % rays] + (TAU if i == rays - 1 else 0)
            for r, chance in ((0.10, 0.75), (0.24, 0.35)):
                if rnd.random() < chance:
                    r *= size
                    self.seg.append((*spot(w, r * rnd.uniform(0.6, 1.4)), *spot(w2, r * rnd.uniform(0.6, 1.4)), r / size, r / size + 0.1, 0.5))
        n = len(self.seg)
        self.mat = emission("crack", (1.0, 0.86, 0.60), 3.0)
        self.o = ghost(mesh("crack", [(0, 0, 0)] * (4 * n), [(4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 3) for i in range(n)], self.mat, smooth=False))

    def grow(self, p):
        hide(self.o, p <= 0)
        if p <= 0:
            return
        co = []
        for a0, z0, a1, z1, b0, b1, w in self.seg:
            x = min(1, max(0, (p - b0) / (b1 - b0)))
            P, Q = on_glass(a0, z0, 0.02), on_glass(a0 + (a1 - a0) * x, z0 + (z1 - z0) * x, 0.02)
            d = Q - P
            out = Vector((math.cos(a0), math.sin(a0), 0))
            side = d.cross(out)
            side = side.normalized() * 0.0075 * w * min(1, (p - b0) * 9 + 0.2) if side.length > 1e-6 and x > 0 else Vector((0, 0, 0))
            for q in (P - side, P + side, Q + side * 0.75, Q - side * 0.75):
                co += list(q)
        self.o.data.vertices.foreach_set("co", co)
        self.o.data.update()


def cloth():
    """A checked cloth, held flat under a palm; what the hand does not hold hangs and swings (flutter)."""
    n = 18
    light, dark = principled("rag.light", (0.80, 0.86, 0.90), 0.95, spec=0.1), principled("rag.dark", (0.03, 0.30, 0.42), 0.95, spec=0.1)
    o = mesh("rag", [(0, 0, 0)] * (n + 1) ** 2, [(i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j) for i in range(n) for j in range(n)], light)
    o.data.materials.append(dark)
    o.data.polygons.foreach_set("material_index", [1 if (i // 3 + j // 3) % 2 else 0 for i in range(n) for j in range(n)])
    flutter(o, 0)
    return o


def flutter(o, w):
    """w: how far the hand is in its circle."""
    n = 18
    u, v = (q.ravel() for q in np.meshgrid(np.linspace(-1, 1, n + 1), np.linspace(-1, 1, n + 1), indexing="ij"))
    free = np.clip(np.hypot(u, v) - 0.45, 0, 1)
    x = 0.42 * u * (1 - 0.22 * np.maximum(0, v)) + free * (0.16 * math.sin(w - 0.9) - 0.05 * u)
    # what stands above the hand falls over; the hem hangs in points
    z = 0.42 * v - free * (0.16 + 0.50 * np.maximum(0, v) + 0.10 * math.cos(w - 0.9) + 0.16 * np.abs(u) * (v < 0))
    # the side that hangs towards us turns away from the glass, so that we see what he holds
    y = -0.02 + free * (0.09 * np.sin(7.0 * u + 2.2 * v + 0.6 * math.sin(w)) + 0.12) + 0.42 * np.clip(-u - 0.15, 0, 1) - 0.10 * np.maximum(0, v) * free
    o.data.vertices.foreach_set("co", np.stack([x, y, z], 1).ravel())
    o.data.update()


class Film:
    def __init__(self, w=1280, h=592, samples=12):
        self.scene = reset(w, h, samples)
        self.bg = night()
        self.room = lamp_room()
        self.base = {k: self.room[k].data.energy for k in ("key", "in", "moon", "fill")}
        self.lens_mats = [bpy.data.materials["lens.light"], bpy.data.materials["lens.haze"]]
        self.lens_base = [m.node_tree.nodes["lamp"].inputs[1].default_value for m in self.lens_mats]
        self.gulp = Gulp("gulp", hairs=44000)
        self.echo = Gulp("echo", hairs=44000, mirror=True)
        self.crack = Crack(TOUCH, 1.78)
        # the cloth he polishes with
        self.rag = cloth()
        self.rag2 = self.rag.copy()
        bpy.context.scene.collection.objects.link(self.rag2)
        self.rag.parent, self.rag2.parent = self.gulp.hands[1], self.echo.hands[1]
        for r in (self.rag, self.rag2):
            r.location = (0, -0.13, 0.0)
        # a knock: short bows of light to both sides of the fist, ((o)), three that run out one after the other
        self.waves = []
        for _ in KNOCKS:
            for late in (0.0, 0.07, 0.14):
                m = veil("wave", (1.0, 0.95, 0.80), 2.4)
                for side in (0, math.pi):
                    pts = [(math.cos(side + a), 0, math.sin(side + a)) for a in np.linspace(-0.62, 0.62, 22).tolist()]
                    self.waves.append((ghost(tube("wave", pts, [0.006 + 0.036 * math.sin(math.pi * i / 21) for i in range(22)], m, 6, across=(0, 1, 0))), m, late))
        self.cam = camera((0, -9, 2), (1, 0, 1.7), 44)

    # ----- the lamp: 1 is as bright as on every night -----
    def lamp(self, k):
        for m, b in zip(self.lens_mats, self.lens_base):
            m.node_tree.nodes["lamp"].inputs[1].default_value = b * k
        for n in ("key", "in"):
            self.room[n].data.energy = self.base[n] * k

    @staticmethod
    def local(at, turn, world):
        return Matrix.Rotation(-turn, 3, "Z") @ (Vector(world) - at)

    # ----- the lamp room: 7.5 to 31 -----
    def gulp_plays(self, t):
        """What Gulp does. Returns the same pose for his reflection, as long as it still obeys."""
        g = {}
        polish = 1 - ramp(t, 9.7, 10.2)
        w = t * 5.2
        spot = (POLISH + 0.30 * math.cos(w) / lens_r(1.72), 1.72 + 0.26 * math.sin(w))
        glass = self.local(GULP_AT, GULP_TURN, on_glass(*spot, 0.17))
        inside = self.local(ECHO_AT, ECHO_TURN, on_glass(*spot, -0.17))  # the same spot, from the other side
        inside.x *= -1
        side = Vector((1.30, -0.40, 1.80))
        wave = bump(t, 9.9, 12.0) ** 0.5 if 9.9 < t < 12.0 else 0
        # his left hand (at the glass)
        hand = mix(tuple(glass), tuple(side + Vector((0, 0, 0.12 * wave))), 1 - polish)
        rot = mix((0.1, 0.0, 1.15), (0.10, 0.55 * wave * math.sin((t - 9.9) * 10.5), 0.75), 1 - polish)
        down = ((1.14, -0.30, 1.00), (0.2, -2.7, -0.3))
        g["rag"], g["inside"] = polish > 0.5, tuple((inside - glass) * polish)
        flutter(self.rag, w)
        rest = ramp(t, 11.9, 12.4)
        hand, rot = mix(hand, down[0], rest), mix(rot, down[1], rest)
        # the silly face: both hands wiggle beside the head
        silly = keys(t, [(12.1, 0.0), (12.5, 1.0, pop), (13.55, 1.0), (13.85, 0.0)])
        wig = 0.30 * math.sin(t * 17) * silly
        hand = mix(hand, (1.22, -0.22, 2.12), silly)
        rot = mix(rot, (0.0, 0.35 + wig, 0.1), silly)
        right = mix((-1.14, -0.30, 1.00), (-1.22, -0.22, 2.12), silly)
        rrot = mix((0.2, 2.7, 0.3), (0.0, -0.35 - wig, -0.1), silly)
        grin = keys(t, [(13.75, 0.0), (14.15, 1.0, pop)])
        mouth = keys(t, [(9.6, SMIRK), (10.0, SMILE, pop), (12.1, SMILE), (12.4, POUT, pop), (13.6, POUT), (14.0, WIDE, pop)])
        look = keys(t, [(7.0, (0.62, 0.05)), (12.1, (0.62, 0.05)), (12.4, (0.45, 0.25)), (13.6, (0.45, 0.25)), (13.9, (0.62, 0.05))])
        hop = 0.16 * max(0, math.sin((t - 13.85) / 0.42 * math.pi)) if 13.85 < t < 14.27 else 0
        g.update(hand=hand, rot=rot, right=right, rrot=rrot, mouth=mouth, look=look, cross=0.75 * silly, wide=0.6 * silly + 0.3 * grin, squint=0.35 * grin,
                 blink=max(bump(t, 8.6, 8.85), bump(t, 11.3, 11.52), bump(t, 13.6, 13.8)),
                 tilt=0.05 * math.sin(w) * polish + 0.12 * wave + 0.10 * silly * math.sin(t * 8.5), nod=0.03 * math.cos(w) * polish - 0.05 * grin,
                 squash=0.012 * math.sin(t * 2.6) + 0.07 * silly - 0.05 * hop / 0.16 + 0.10 * bump(t, 14.22, 14.5), lift=hop, bead=-2.2 + 0.35 * math.sin(t * 0.8), pup=1.0)
        return g

    def gulp_alone(self, t, g):
        """From 15.5 on he does what the reflection no longer does."""
        left = 1 - ramp(t, 15.5, 15.95)  # what is left of the big grin
        yawn = keys(t, [(15.55, 0.0), (16.1, 1.0), (16.95, 1.0), (17.35, 0.0)])
        m = keys(t, [(15.5, WIDE), (15.95, YAWN), (16.95, YAWN), (17.4, TIRED), (19.7, TIRED), (19.95, LITTLE_O, pop), (24.4, LITTLE_O), (25.0, FROWN), (25.85, FROWN), (26.0, LITTLE_O, pop), (28.0, LITTLE_O), (28.6, FROWN), (29.3, FROWN), (29.45, YAWN, pop)])
        tired = keys(t, [(16.8, 0.0), (17.5, 1.0), (19.55, 1.0), (19.8, 0.0)])
        shock = keys(t, [(19.72, 0.0), (19.98, 1.0, pop), (20.7, 0.45), (25.85, 0.45), (26.0, 1.0, pop), (28.0, 0.8), (28.8, 0.5), (29.3, 0.5), (29.45, 1.2, pop)])
        lean = keys(t, [(20.55, 0.0), (21.35, 1.0), (22.1, 1.0), (22.75, 0.35), (25.8, 0.35), (28.0, 0.1), (28.7, -0.35), (29.25, -0.35), (29.45, 0.35, soft_out)])
        jolt = sum(math.exp(-(t - k) * 7) * math.sin((t - k) * 26) for k in KNOCKS if t > k)
        back = keys(t, [(19.72, 0.0), (20.0, 0.10, pop), (25.85, 0.10), (26.1, 0.20, pop), (27.5, 0.24), (28.7, -0.10), (29.3, -0.10), (29.6, 0.22, soft_out)])
        look = keys(t, [(15.5, (0.62, 0.05)), (15.95, (0.1, 0.5)), (17.3, (0.0, -0.25)), (19.3, (0.0, -0.3)), (19.62, (0.78, 0.0)), (20.9, (0.85, 0.05)), (28.0, (0.85, -0.05)), (28.7, (0.92, 0.05))])
        # his left hand: covers the yawn, hangs, then the palm goes to the glass
        mouth_at, hang = ((0.42, -1.20, 1.38), (0.35, -0.35, -0.25)), ((1.12, -0.32, 0.98), (0.2, -2.7, -0.3))
        touch = (tuple(self.local(*self.gulp_now, on_glass(TOUCH, 1.78, 0.11))), (0.05, 0.05, TOUCH + math.pi / 2 - TAU / 2 - self.gulp_now[1]))
        near = (tuple(Vector(touch[0]) + Vector((-0.30, -0.16, -0.05))), (0.15, -0.1, 1.1))
        scared = ((0.92, -0.95, 1.12), (0.4, -0.5, -0.2))
        ks = [(15.5, hang), (16.05, mouth_at), (16.95, mouth_at), (17.6, hang), (25.85, hang), (26.05, scared), (27.8, scared), (28.45, near), (PALM, touch), (29.35, touch), (29.55, scared)]
        hand, rot = keys(t, [(a, b[0]) for a, b in ks]), keys(t, [(a, b[1]) for a, b in ks])
        ks = [(25.85, hang), (26.05, scared), (27.9, scared), (28.6, hang), (29.35, hang), (29.55, scared)]
        flip = lambda b: ((-b[0][0], b[0][1], b[0][2]), (b[1][0], -b[1][1], -b[1][2]))
        right, rrot = keys(t, [(a, flip(b)[0]) for a, b in ks]), keys(t, [(a, flip(b)[1]) for a, b in ks])
        g.update(mouth=m, look=look, cross=0, wide=0.9 * shock + 0.3 * left, squint=0.35 * left, hand=hand, rot=rot, right=right, rrot=rrot, rag=False,
                 blink=max(0.85 * yawn, 0.42 * tired, bump(t, 18.4, 18.75), bump(t, 19.6, 19.76), bump(t, 20.35, 20.5), bump(t, 23.4, 23.6), bump(t, 28.1, 28.3), ramp(t, 31.05, 31.14)),
                 tilt=-0.34 * lean + 0.05 * jolt + 0.02 * drift(t, 1), nod=-0.05 * left - 0.16 * yawn + 0.10 * tired - 0.03 * shock,
                 squash=-0.07 * yawn + 0.06 * tired + 0.012 * math.sin(t * 2.6) - 0.05 * bump(t, 19.72, 20.1) - 0.03 * shock,
                 lift=0.12 * bump(t, 19.74, 20.05) + 0.06 * sum(bump(t, k, k + 0.25) for k in KNOCKS), shift=(-0.42 * lean - back, 0.0), bead=-2.2 + 0.35 * math.sin(t * 0.8), pup=1.0 - 0.28 * min(1, shock))
        return g

    def echo_alone(self, t, e):
        """The reflection keeps the grin of 15.5 and does not even breathe. Then it moves on its own."""
        head = keys(t, [(22.2, 0.0), (24.5, 1.0, glide), (25.1, 1.0), (25.7, 0.55), (28.6, 0.55), (30.2, 0.9)])
        eyes = keys(t, [(20.9, (0.62, 0.05)), (21.7, (0.98, 0.0), glide), (24.6, (0.98, 0.0)), (25.2, (0.70, -0.05)), (30.0, (0.70, 0.0)), (30.35, (-0.18, 0.05), glide)])
        lift = keys(t, [(24.7, 0.0), (25.55, 1.0, glide)])
        at = Vector(self.local(ECHO_AT, ECHO_TURN, on_glass(TOUCH, 1.78, -0.30)))
        at.x *= -1  # its own space is mirrored
        tap = max((max(0, 1 - abs(t - k) / 0.13) for k in KNOCKS), default=0)
        away = Vector((0.26, 0.10, 0.02)) * (1 - tap)
        hang = Vector((1.14, -0.30, 1.00))
        hand = hang.lerp(at + Vector((-away.x, away.y, away.z)), lift)
        rot = mix((0.2, -2.7, -0.3), (-0.55 * (1 - tap) + 0.1, 0.0, 1.05), lift)
        e.update(mouth=mix(WIDE, dict(WIDE, xl=-0.76, xr=0.84, yl=0.27, yr=0.38, low=-0.82), smooth((t - 22) / 3)), look=eyes, cross=0, squint=0.35, wide=0.3 + 0.35 * head, blink=0,
                 tilt=0.46 * head, nod=0.05 * head, squash=0, lift=0, shift=(0.10 * head, -0.10 * head), hand=tuple(hand), rot=rot, right=(-1.14, -0.30, 1.00), rrot=(0.2, 2.7, 0.3), rag=False,
                 pup=1 - 0.45 * smooth((t - 21) / 3), bead=-2.2 + 0.35 * math.sin(15.5 * 0.8), fist=lift > 0.35)
        return e

    def glows(self, who, k):
        """How much a character's own light (eyes, smile, ring, bead) shows."""
        for part, base in ((".glow", 1.25), (".shine", 1.6), (".teal", 1.5)):
            bpy.data.materials[who + part].node_tree.nodes["Emission"].inputs[1].default_value = base * k
        bpy.data.materials[who + ".orange"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.25 * k

    @staticmethod
    def act(c, g):
        c.body_at(g["tilt"], g["nod"], 0, g["squash"], g["lift"], g.get("shift", (0, 0)))
        c.face(g["mouth"], g["look"], g["blink"], g["squint"], g["wide"], g["pup"], g["cross"])
        c.reach(1, g["hand"], g["rot"])
        c.reach(0, g["right"], g["rrot"])
        c.fists(1, g.get("fist", False))
        c.bead_at(g["bead"])

    def lamp_scene(self, t):
        near = keys(t, [(18.9, 0.0), (19.6, 0.25), (22.6, 0.25), (24.6, 0.75), (28.0, 0.75), (28.7, 1.0)])
        turn = GULP_TURN + 0.22 * near
        at = GULP_AT + Vector((0.92, -0.42, 0)) * near
        step = abs(math.sin(near * math.pi * 3)) * 0.07 if 0 < near < 1 else 0
        self.gulp.root.location, self.gulp.root.rotation_euler = at, (0, 0, turn)
        self.gulp_now = (at, turn)
        for i, b in enumerate(self.gulp.boots):
            b.location.z = step * (1 if (int(near * 3) + i) % 2 else 0)
        self.echo.root.location, self.echo.root.rotation_euler, self.echo.root.scale = ECHO_AT, (0, 0, ECHO_TURN), (-1, 1, 1)
        same = self.gulp_plays(min(t, 15.5))
        self.act(self.gulp, dict(same) if t <= 15.5 else self.gulp_alone(t, dict(same)))
        there = dict(same, hand=tuple(p + q for p, q in zip(same["hand"], same["inside"])))
        self.act(self.echo, there if t <= 15.5 else self.echo_alone(t, there))
        hide(self.rag, not same["rag"])
        hide(self.rag2, not same["rag"])
        for i, (o, m, late) in enumerate(self.waves):
            x = (t - KNOCKS[i // 6] - late) / 0.42
            hide(o, not 0 < x < 1)
            if 0 < x < 1:
                n = Vector((math.cos(TOUCH), math.sin(TOUCH), 0))
                o.location = on_glass(TOUCH, 1.78, 0.03)
                o.rotation_euler = (0, 0, TOUCH + math.pi / 2)
                o.scale = [0.24 + 0.42 * soft_out(x)] * 3
                m.node_tree.nodes["veil"].inputs[0].default_value = 0.95 * (1 - x) ** 1.2
        own = smooth((t - 16.5) / 8)
        self.lens_mats[1].node_tree.nodes["veil"].inputs[0].default_value = 0.30 - 0.17 * own
        e = self.echo.glow.node_tree.nodes["Emission"]
        e.inputs[0].default_value = (*mix((1.0, 0.80, 0.50), (0.74, 0.90, 1.0), own), 1)
        self.crack.grow(keys(t, [(29.0, 0.0), (29.12, 0.30, soft_out), (29.5, 0.34), (29.62, 0.62, soft_out), (30.0, 0.68), (30.2, 1.0, soft_out)]))
        k = 1 + 0.05 * drift(t, 3, 2.0) + sum(0.35 * math.exp(-(t - q) * 6) for q in KNOCKS if t > q)
        # the lamp gives up: two dips, then it is gone
        k *= keys(t, [(29.0, 1.0), (29.15, 0.72), (29.45, 0.95), (30.0, 0.85), (30.2, 0.45), (30.4, 0.75), (DIES, 0.0)])
        self.lamp(k)
        dark = ramp(t, DIES - 0.1, DIES)
        self.room["moon"].data.energy = self.base["moon"] * (1 - 0.93 * dark)
        self.room["fill"].data.energy = self.base["fill"] * (1 - 0.95 * dark)
        self.bg.inputs[1].default_value = 1 - 0.8 * dark
        self.glows("gulp", 1 - ramp(t, 31.12, 31.2))
        self.glows("echo", 1 - ramp(t, 31.45, 31.62))
        self.crack.mat.node_tree.nodes["Emission"].inputs[1].default_value = 3.0 * (1 - ramp(t, DIES, DIES + 0.45))
