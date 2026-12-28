"""The other five who sit in the dark, each with its own eyes; the shard; the shots."""
import math
import random
import numpy as np
import bpy
from mathutils import Vector, Matrix, noise
from kit import *
from world import two_tone, rocky, many, spike, dome, glow_disc, around


class Eyes:
    """Two flat glowing eyes on a round face. shape: 2 is round, 1 a diamond, 4 nearly square."""

    def __init__(self, name, parent, r, centre, eyes, col, power=1.3):
        self.r, self.c, self.eyes = r, centre, eyes
        self.glow = emission(name + ".eyeglow", col, power)
        black = principled(name + ".pupil", (0.006, 0.004, 0.006), 0.8, spec=0.1)
        self.na, self.nr = 44, 7
        na, nr = self.na, self.nr
        faces = [(0, 1 + j, 1 + (j + 1) % na) for j in range(na)]
        faces += [(1 + i * na + j, 1 + (i + 1) * na + j, 1 + (i + 1) * na + (j + 1) % na, 1 + i * na + (j + 1) % na) for i in range(nr - 1) for j in range(na)]
        zero = [(0, 0, 0)] * (1 + nr * na)
        self.m = [(e, ghost(mesh(name + ".eye", zero, faces, self.glow, parent=parent)), ghost(mesh(name + ".pup", zero, faces, black, parent=parent))) for e in eyes]
        self.set(1)

    def on(self, x, y, off):
        x, y = np.asarray(x) / self.r, np.asarray(y) / self.r
        d = np.stack([x, -np.sqrt(np.clip(1 - x * x - y * y, 0.02, 1)), y], -1)
        return d * (self.r + off) + np.array(self.c)

    def set(self, open_=1.0, look=(0.0, 0.0), narrow=0.0):
        na, nr = self.na, self.nr
        ring = np.concatenate([[0], np.repeat((np.arange(nr) + 1) / nr, na)])
        ang = np.concatenate([[0], np.tile(np.arange(na) * TAU / na, nr)])
        ca, sa = np.cos(ang), np.sin(ang)
        for e, eye, pup in self.m:
            for o in (eye, pup):
                hide(o, open_ < 0.03)
            if open_ < 0.03:
                continue
            p = 2 / e.get("shape", 2)
            ux, uy = np.sign(ca) * np.abs(ca) ** p, np.sign(sa) * np.abs(sa) ** p
            rx, ry, tl = e["rx"], e["ry"], e.get("tilt", 0)
            top = ry * (e.get("lid", 1.0) - 0.45 * narrow)
            slope = e.get("slope", 0.0)

            def put(o, ex, ey, off):
                ey = np.minimum(ey, top + slope * ex) * open_
                o.data.vertices.foreach_set("co", self.on(e["x"] + ex * math.cos(tl) + ey * math.sin(tl), e["y"] - ex * math.sin(tl) + ey * math.cos(tl), off).ravel())
                o.data.update()
            put(eye, rx * ring * ux, ry * ring * uy, 0.03 * self.r)
            q = e.get("pupil", 0.42) * min(rx, ry)
            lx, ly = look[0] * (rx - q) * 0.92, look[1] * (ry - q) * 0.92
            put(pup, lx + q * ring * ca, min(ly, top - q * 0.6) + q * 1.1 * ring * sa, 0.045 * self.r)


class Hero:
    def __init__(self, kind, at):
        self.kind = kind
        self.root = empty("h." + kind, loc=at)
        self.at = Vector(at)
        rt, rnd = self.root, random.Random(5)
        E = lambda **k: k
        if kind == "cap":  # a mushroom child
            lathe("h.stem", [(0, 0.0), (0.50, 0.02), (0.62, 0.25), (0.60, 0.8), (0.55, 1.25), (0.50, 1.5)], two_tone("h.stem", (0.42, 0.30, 0.32), (0.72, 0.60, 0.56), 1.4), 48, parent=rt)
            lathe("h.cap", [(0.0, 1.12), (0.55, 1.14), (1.12, 1.18), (1.22, 1.32), (1.10, 1.70), (0.75, 2.05), (0.35, 2.22), (0, 2.27)], two_tone("h.cap", (0.17, 0.03, 0.26), (0.36, 0.08, 0.44), 1.2, rough=0.45), 64, parent=rt)
            many("h.dots", [dome(Vector((1.17 * math.sin(a) * math.sqrt(1 - z * z), -1.17 * math.cos(a) * math.sqrt(1 - z * z), 1.24 + 1.0 * z)), Vector((math.sin(a), -math.cos(a), 0.7 + z)), s, 0.3, 14, 4) for a, z, s in ((-0.7, 0.35, 0.17), (0.1, 0.5, 0.2), (0.8, 0.3, 0.15), (-0.2, 0.86, 0.13), (1.6, 0.4, 0.2), (-1.6, 0.35, 0.18))], principled("h.dot", (0.85, 0.75, 0.9), 0.5, emit=(0.9, 0.5, 1.0), power=0.15), rt)
            self.eyes = Eyes(kind, rt, 0.60, (0, 0, 0.70), [E(x=-0.23, y=0.06, rx=0.13, ry=0.23), E(x=0.23, y=0.06, rx=0.13, ry=0.23)], (1.0, 0.45, 0.95))
        elif kind == "ice":
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.78)
            o = bpy.context.object
            for v in o.data.vertices:
                v.co *= 1 + 0.10 * noise.noise(v.co * 3)
                v.co.z *= 1.12
            o.data.materials.append(principled("h.ice", (0.30, 0.62, 0.90), 0.10, coat=0.6, emit=(0.10, 0.45, 0.9), power=0.02))
            o.parent, o.location = rt, (0, 0, 0.95)
            many("h.icespikes", [spike(Vector((0, 0, 0.95)) + d * 0.6, d, rnd.uniform(0.16, 0.26), rnd.uniform(0.55, 0.95), 5) for d in (Vector((0, 0.1, 1)), Vector((-0.55, 0.1, 0.85)), Vector((0.6, 0.15, 0.8)), Vector((-1, 0.2, 0.25)), Vector((1, 0.2, 0.2)), Vector((-0.6, 0.2, -0.8)), Vector((0.6, 0.2, -0.8)), Vector((0.2, 0.6, 0.9)))], bpy.data.materials["h.ice"], rt)
            self.eyes = Eyes(kind, rt, 0.80, (0, 0, 0.98), [E(x=-0.27, y=0.10, rx=0.20, ry=0.19, shape=1.15), E(x=0.27, y=0.10, rx=0.20, ry=0.19, shape=1.15)], (0.40, 0.90, 1.0))
        elif kind == "leaf":
            g = two_tone("h.leaf", (0.05, 0.20, 0.04), (0.16, 0.42, 0.07), 1.5)
            b = ball("h.sprout", 0.80, g, (0, 0, 0.86), parent=rt)
            i = np.arange(9000) + 0.5
            z = 1 - 2 * i / 9000
            a = i * math.pi * (3 - math.sqrt(5))
            d = np.stack([np.sqrt(1 - z * z) * np.cos(a), np.sqrt(1 - z * z) * np.sin(a), z], 1)
            grow(d * 0.79, d, 0.07, (0, 0.2, -0.6), fur_mat("h.moss", (0.03, 0.12, 0.02), (0.16, 0.42, 0.07)), "h.coat", b, 0.006)
            for sx in (-1, 1):
                vs, fs = [], []
                for q in range(15):
                    s = q / 14
                    w = 0.23 * math.sin(math.pi * s ** 0.8)
                    c = Vector((sx * (0.05 + 0.62 * s), 0.02, 1.62 + 0.62 * s - 0.30 * s * s))
                    n = Vector((-sx * 0.5, 0, 0.8))
                    vs += [c + n * w * k + Vector((0, 0.05 * abs(k), 0)) for k in (-1, 0, 1)]
                    if q:
                        fs += [(3 * q - 3 + k, 3 * q + k, 3 * q + k + 1, 3 * q - 2 + k) for k in range(2)]
                mesh("h.blade", vs, fs, principled("h.blade", (0.14, 0.50, 0.08), 0.5, coat=0.2), parent=rt)
            self.eyes = Eyes(kind, rt, 0.86, (0, 0, 0.90), [E(x=-0.27, y=0.10, rx=0.19, ry=0.20), E(x=0.27, y=0.10, rx=0.19, ry=0.20)], (0.62, 1.0, 0.40))
        elif kind == "lava":
            m = two_tone("h.lava", (0.030, 0.016, 0.014), (0.50, 0.08, 0.01), 1.7, (0.52, 0.66), bump=0.9, glow=((1.0, 0.22, 0.02), 3.0))
            o = lathe("h.volcano", [(0, 0), (0.80, 0.0), (1.02, 0.16), (0.98, 0.5), (0.86, 1.0), (0.62, 1.55), (0.44, 1.92), (0.36, 1.96), (0.28, 1.80), (0, 1.72)], m, 64, parent=rt)
            for v in o.data.vertices:
                v.co *= 1 + 0.07 * noise.fractal(v.co * 1.7, 1, 2, 4)
            ghost(ball("h.fire", 0.30, emission("h.fire", (1, 0.34, 0.05), 2.0), (0, 0, 1.80), (1, 1, 0.35), parent=rt))
            self.eyes = Eyes(kind, rt, 0.98, (0, 0, 0.78), [E(x=-0.30, y=0.10, rx=0.23, ry=0.20, lid=0.55, slope=-0.55), E(x=0.30, y=0.10, rx=0.23, ry=0.20, lid=0.55, slope=0.55)], (1.0, 0.45, 0.10))
        else:  # nap, the sleepy moon, hangs in the air
            m = two_tone("h.moon", (0.50, 0.40, 0.20), (0.90, 0.78, 0.48), 1.6, bump=0.6)
            ball("h.moonball", 0.84, m, (0, 0, 0.9), parent=rt)
            many("h.craters", [dome(Vector((0, 0, 0.9)) + d * 0.825, d, rnd.uniform(0.07, 0.17), 0.14, 14, 3) for d in around(rnd, 14) if d.z < 0.3], principled("h.crater", (0.40, 0.30, 0.14), 0.9), rt)
            pts = [Vector((0.02, 0, 1.35)), Vector((0.10, 0, 2.15)), Vector((0.85, -0.05, 2.35)), Vector((1.12, -0.15, 1.35))]
            q = [pts[0].lerp(pts[1], s).lerp(pts[1].lerp(pts[2], s), s).lerp(pts[1].lerp(pts[2], s).lerp(pts[2].lerp(pts[3], s), s), s) for s in np.linspace(0, 1, 26).tolist()]
            tube("h.nightcap", q, [0.72 * (1 - s) ** 0.75 + 0.05 for s in np.linspace(0, 1, 26).tolist()], principled("h.nightcap", (0.05, 0.10, 0.42), 0.85), 32, rt)
            tube("h.brim", [(0.73 * math.cos(TAU * s / 48), 0.73 * math.sin(TAU * s / 48), 1.34) for s in range(49)], [0.10] * 49, principled("h.brim", (0.80, 0.80, 0.9), 0.9), 12, rt, caps=False)
            ball("h.pom", 0.17, bpy.data.materials["h.brim"], tuple(q[-1]), parent=rt)
            self.eyes = Eyes(kind, rt, 0.86, (0, 0, 0.92), [E(x=-0.28, y=0.06, rx=0.21, ry=0.17, lid=0.15, slope=0.12), E(x=0.28, y=0.06, rx=0.21, ry=0.17, lid=0.15, slope=-0.12)], (1.0, 0.92, 0.55))

    def show(self, on):
        for o in self.root.children_recursive:
            if ".eye" not in o.name and ".pup" not in o.name:
                hide(o, not on)


SHAPE = [(-0.10, 1.0), (0.30, 0.62), (0.46, 0.10), (0.22, -0.62), (-0.06, -1.0), (-0.36, -0.46), (-0.44, 0.22)]


class Shard:
    """A piece of the lamp. Its face is a window: it shows the pictures of that night exactly as large as the screen,
    so flying into it needs no cut."""

    def __init__(self):
        self.root = empty("shard")
        n = len(SHAPE)

        def portal(n_, link):
            tc = n_("ShaderNodeTexCoord")
            self.tex = n_("ShaderNodeTexImage")
            self.tex.interpolation = "Linear"
            link(tc.outputs["Window"], self.tex.inputs[0])
            e = n_("ShaderNodeEmission")
            e.name = "memory"
            link(self.tex.outputs[0], e.inputs[0])
            # the old lamp light still sits in its rim
            add = n_("ShaderNodeAddShader")
            g = n_("ShaderNodeBsdfGlossy")
            g.inputs["Roughness"].default_value = 0.12
            g.inputs["Color"].default_value = (0.10, 0.09, 0.08, 1)
            link(e.outputs[0], add.inputs[0])
            link(g.outputs[0], add.inputs[1])
            return add
        self.face = mesh("shard.face", [(x, -0.05, y) for x, y in SHAPE], [tuple(range(n))[::-1]], mat("portal", portal), smooth=False, parent=self.root)
        rim = [(x * k, y_, z * k) for k, y_ in ((1.0, -0.05), (1.09, 0.0), (1.0, 0.07)) for x, z in SHAPE]
        self.edge = emission("shard.edge", (1.0, 0.66, 0.26), 1.0)
        fs = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(2) for i in range(n)] + [tuple(2 * n + i for i in range(n))]
        self.rim = ghost(mesh("shard.rim", rim, fs, self.edge, smooth=False, parent=self.root))
        self.halo = glow_disc("shard.halo", (1.0, 0.62, 0.26), 0.0, 2.6)
        l = bpy.data.lights.new("shard.light", "POINT")
        l.shadow_soft_size = 0.35
        l.color = (1.0, 0.72, 0.38)
        self.light = bpy.data.objects.new("shard.light", l)
        bpy.context.scene.collection.objects.link(self.light)
        self.img = None

    def picture(self, path):
        if self.img is None:
            self.img = bpy.data.images.load(path)
            self.tex.image = self.img
        elif self.img.filepath != path:
            self.img.filepath = path
            self.img.reload()

    def show(self, on):
        for o in (self.face, self.rim, self.halo, self.light):
            hide(o, not on)


class Shot:
    """A bolt of light with a tail."""

    def __init__(self, name, col):
        self.o = ghost(ball(name, 0.11, emission(name, tuple(0.35 + 0.65 * c for c in col), 7), scale=(1, 1, 1), seg=20))
        self.tail = ghost(ball(name + ".tail", 0.09, emission(name + ".tail", col, 3.5), seg=20))
        l = bpy.data.lights.new(name, "POINT")
        l.color, l.shadow_soft_size = col, 0.15
        self.l = bpy.data.objects.new(name + ".l", l)
        bpy.context.scene.collection.objects.link(self.l)

    def charge(self, a, s):
        """The shot before it flies: a ball of light that grows."""
        for o in (self.o, self.l):
            hide(o, s <= 0)
        hide(self.tail, True)
        if s > 0:
            self.o.location = self.l.location = a
            self.o.scale = (1.5 * s,) * 3
            self.l.data.energy = 60 * s

    def at(self, a, b, x, power=260, bow=0.0):
        on = 0 <= x <= 1
        for o in (self.o, self.tail, self.l):
            hide(o, not on)
        if on:
            a, b = Vector(a), Vector(b)
            way = lambda q: a.lerp(b, q) + Vector((0, 0, 4 * bow * q * (1 - q)))
            p, d = way(x), (way(x + 0.02) - way(x - 0.02)).normalized()
            self.o.location = self.l.location = p
            self.o.scale = (1.5, 1.5, 1.5)
            self.l.data.energy = power
            self.tail.location = p - d * 0.42 * min(1, x * 6)
            self.tail.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
            self.tail.scale = (0.75, 0.75, 5.5 * min(1, x * 6) + 0.5)
