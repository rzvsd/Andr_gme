"""The chapter-end films of LIGHTS OUT! (Razvan, 2026-12-28: one per chapter end, 5 to 7 seconds), in the look of the
intro film. The game only gets the finished videos (public/film/); the words over them are drawn by the game.

    python endings.py glass out 1280 592 8 24 [from to]    chapter 1: Gulp and the puddle of black glass (6 s)
    python endings.py jar out 1280 592 8 24 [from to]      chapter 2: the dark bubble from Boo's broken jar (6 s)
    python endings.py latch out 1280 592 8 24 [from to]    chapter 3: the Brass Latch, the glass flies out, a golden spark (6 s)
    python endings.py heart out 1280 592 8 24 [from to]    chapter 4: Ruby lifts the Ember Heart, it beats on its own (6 s)

Pictures already in `out` are left out, so a stopped run goes on where it stopped."""
import math
import os
import sys
import time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from acting import *

HUSH = (0.42, 0.80, 1.0)  # the cold blue of the smile (src/theme/storyTokens.js hush)


def sky(col=(0.002, 0.002, 0.004)):
    w = bpy.data.worlds.new("dark")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (*col, 1)
    bpy.context.scene.world = w


def blob(theta, r=1.0, seed=0.0):
    """The edge of a puddle: a round shape that is not quite round."""
    return r * (1 + 0.13 * np.sin(3 * theta + seed) + 0.07 * np.sin(5 * theta + 2 * seed) + 0.04 * np.sin(9 * theta + 1))


def floor_with_hole(name, size, step, centre, r, material):
    """A floor of planks with a hole the shape of the puddle: below it is the other side of the glass."""
    n = int(size * 2 / step)
    xs = np.linspace(-size, size, n + 1)
    verts = [(x, y, 0.0) for y in xs for x in xs]
    faces = []
    for j in range(n):
        for i in range(n):
            cx, cy = (xs[i] + xs[i + 1]) / 2 - centre[0], (xs[j] + xs[j + 1]) / 2 - centre[1]
            if math.hypot(cx, cy) < blob(math.atan2(cy, cx), r):
                continue
            a = j * (n + 1) + i
            faces.append((a, a + 1, a + n + 2, a + n + 1))
    return mesh(name, verts, faces, material, smooth=False)


def planks():
    def b(n, link):
        g = n("ShaderNodeTexCoord")
        m = n("ShaderNodeMapping")
        m.inputs["Scale"].default_value = (1.0, 3.2, 1.0)
        link(g.outputs["Object"], m.inputs[0])
        wave = n("ShaderNodeTexWave", wave_type="BANDS", bands_direction="X")
        wave.inputs["Scale"].default_value = 1.6
        wave.inputs["Distortion"].default_value = 1.5
        link(m.outputs[0], wave.inputs["Vector"])
        c = n("ShaderNodeMix", data_type="RGBA")
        c.inputs[6].default_value = (0.022, 0.014, 0.012, 1)
        c.inputs[7].default_value = (0.040, 0.025, 0.019, 1)
        link(wave.outputs[1], c.inputs[0])
        p = n("ShaderNodeBsdfPrincipled")
        link(c.outputs[2], p.inputs["Base Color"])
        p.inputs["Roughness"].default_value = 0.55
        return p
    return mat("planks", b)


def black_glass():
    """The puddle: a little shine on top, and through it, darker, the other side."""
    def b(n, link):
        fres = n("ShaderNodeLayerWeight")
        fres.inputs["Blend"].default_value = 0.35
        gloss = n("ShaderNodeBsdfGlossy")
        gloss.inputs["Color"].default_value = (0.5, 0.6, 0.75, 1)
        gloss.inputs["Roughness"].default_value = 0.04
        tr = n("ShaderNodeBsdfTransparent")
        tr.inputs["Color"].default_value = (0.42, 0.50, 0.62, 1)
        x = n("ShaderNodeMixShader")
        link(fres.outputs["Fresnel"], x.inputs[0])
        link(tr.outputs[0], x.inputs[1])
        link(gloss.outputs[0], x.inputs[2])
        return x
    return mat("black.glass", b)


def upside(m):
    """A mouth shape turned over, so that the upside-down copy wears it the right way up."""
    return dict(m, yl=-m["yl"], yr=-m["yr"], up=-m["up"], low=-m["low"])


class Glass:
    """Chapter 1 (after Dark Gulp): Gulp leans over the puddle of black glass that was Dark Gulp. His reflection
    smiles; he does not."""
    LEN = 6.0
    POOL, R = (0.0, -2.75), 1.65

    def __init__(self, w, h, spp):
        reset(w, h, spp)
        sky()
        floor_with_hole("floor", 9, 0.06, self.POOL, self.R, planks())
        rim = np.linspace(0, TAU, 160, endpoint=False)
        edge = [(self.POOL[0] + blob(a, self.R + 0.09) * math.cos(a), self.POOL[1] + blob(a, self.R + 0.09) * math.sin(a), 0.004) for a in rim]
        self.pool = mesh("pool", [(self.POOL[0], self.POOL[1], 0.004)] + edge, [(0, 1 + i, 1 + (i + 1) % 160) for i in range(160)], black_glass(), smooth=False)
        # Gulp, and below the glass the other one: the same shape upside down, the copy Hush made of him.
        self.gulp = Gulp("gulp", hairs=42000)
        self.copy = Gulp("copy", hairs=24000)
        # Its face reads the right way up from where we stand, as no true reflection would: it looks up at us.
        self.copy.eyes = [(dict(e, c=(e["c"][0], -e["c"][1]), tilt=-e["tilt"]), *parts) for e, *parts in self.copy.eyes]
        self.copy.root.scale = (1, 1, -1)
        cold = self.copy.glow.node_tree.nodes["Emission"]
        cold.inputs[0].default_value = (*HUSH, 1)
        self.cold = cold
        for o in self.gulp.root.children_recursive:
            o.visible_glossy = False  # the glass shows the copy, never Gulp himself
        # light: a soft warm one from his front left, a cold one from behind; the same again below, for the copy
        self.lights = []
        for name, loc, at, size, col, power in (
            ("key", (-3.2, -4.6, 4.4), (0, -0.6, 1.3), 3.0, (1.0, 0.78, 0.55), 330),
            ("rim", (2.6, 3.6, 3.8), (0, 0, 1.5), 3.5, (0.45, 0.55, 1.0), 330),
            ("fill", (3.5, -3.5, 1.2), (0, -0.6, 1.0), 4.0, (0.30, 0.35, 0.55), 18),
        ):
            up = area(name, loc, at, size, col, power)
            down = area(name + ".below", (loc[0], loc[1], -loc[2]), (at[0], at[1], -at[2]), size, col, power)
            for l in (up, down):
                l.visible_camera = l.visible_glossy = False
            self.lights.append((up, down, power))
        self.glint = area("glint", (0.0, -2.75, 2.5), (0.0, -2.75, 0.0), 2.0, HUSH, 0)  # the blue that rises from the glass
        self.glint.visible_camera = False
        self.cam = camera((0.9, -7.6, 2.4), (0.0, -1.9, 0.75), 26, 4.5, 6.6)

    def pose(self, t):
        g, c = self.gulp, self.copy
        breathe = 0.012 * math.sin(t * 2.4)
        # he leans in, and when the smile comes he pulls back a little
        back = ramp(t, 3.55, 4.25, pop)
        lean = keys(t, [(0.0, 0.50), (2.0, 0.58), (3.5, 0.62)]) - 0.30 * back
        for who in (g, c):
            who.body_at(nod=lean, tilt=-0.05 + 0.03 * math.sin(t * 0.9), squash=breathe, shift=(0.0, -0.34 + 0.18 * back))
            who.reach(0, (-0.95, -0.62 + 0.12 * back, 0.95), (0.4, 0, 0.3))
            who.reach(1, (0.95, -0.62 + 0.12 * back, 0.95), (0.4, 0, -0.3))
        blink = bump(t, 0.85, 1.1) + bump(t, 2.6, 2.85)
        # Gulp: tired, sad, looking down; then he sees it
        sees = ramp(t, 3.45, 3.9)
        mouth = keys(t, [(0, FROWN), (3.4, FROWN), (3.95, LITTLE_O)])
        g.face(mouth=mouth, look=(0.05, -0.75 + 0.2 * sees), blink=blink * (1 - sees), wide=sees, pup_size=1 - 0.35 * sees)
        # the copy: the same face, until it is not; it keeps looking at him
        grin = ramp(t, 2.15, 3.35, glide)
        cmouth = upside(keys(t, [(0, FROWN), (2.15, FROWN), (3.35, SMILE), (4.2, blend(SMILE, WIDE, 0.4))]))
        c.face(mouth=cmouth, look=(0.05, 0.75), blink=blink * (1 - grin), pup_size=1 - 0.25 * grin)
        self.cold.inputs[1].default_value = 1.0 + 0.9 * grin
        self.glint.data.energy = 35 * grin
        # the end: the light goes; the blue grin in the glass goes last
        dark = ramp(t, 4.5, 5.6)
        for up, down, power in self.lights:
            up.data.energy = down.data.energy = power * (1 - dark)
        g.glow.node_tree.nodes["Emission"].inputs[1].default_value = 1.25 * (1 - dark)
        self.glint.data.energy *= 1 - 0.6 * dark
        aim(self.cam, (0.9 - 0.15 * t / self.LEN, -7.6 + 0.6 * glide(t / self.LEN), 2.4 - 0.1 * glide(t / self.LEN)), (0.0, -1.9, 0.75 - 0.08 * glide(t / self.LEN)))

    def exposure(self, t):
        return ramp(t, 0.0, 0.7) * (1 - ramp(t, 5.55, 6.0))


def bubble_mat(name, tint):
    """A dream bubble: clear, a rainbow skin, a little of its colour."""
    def b(n, link):
        p = n("ShaderNodeBsdfPrincipled")
        p.inputs["Base Color"].default_value = (*tint, 1)
        p.inputs["Roughness"].default_value = 0.0
        p.inputs["Transmission Weight"].default_value = 1.0
        p.inputs["IOR"].default_value = 1.05
        p.inputs["Thin Film Thickness"].default_value = 520.0
        p.inputs["Thin Film IOR"].default_value = 1.33
        p.inputs["Emission Color"].default_value = (*tint, 1)
        p.inputs["Emission Strength"].default_value = 0.06
        return p
    return mat(name, b)


def smoke_glass(name):
    """The dark bubble: smoky black glass."""
    def b(n, link):
        p = n("ShaderNodeBsdfPrincipled")
        p.inputs["Base Color"].default_value = (0.02, 0.02, 0.035, 1)
        p.inputs["Roughness"].default_value = 0.05
        p.inputs["Transmission Weight"].default_value = 0.55
        p.inputs["IOR"].default_value = 1.1
        p.inputs["Thin Film Thickness"].default_value = 300.0
        return p
    return mat(name, b)


def cloth(name, col):
    def b(n, link):
        p = n("ShaderNodeBsdfPrincipled")
        p.inputs["Base Color"].default_value = (*col, 1)
        p.inputs["Roughness"].default_value = 0.85
        p.inputs["Sheen Weight"].default_value = 0.8
        p.inputs["Sheen Tint"].default_value = (0.8, 0.85, 1.0, 1)
        return p
    return mat(name, b)


class Jar:
    """Chapter 2 (after Boo): his jar of dreams lies broken. The dreams float out and away; then one dark bubble, with a
    round window in it, and in the window two small eyes. A tiny voice (drawn by the game): "Is it morning yet?"."""
    LEN = 6.0
    MOUTH = Vector((0.55, 0.0, 0.62))  # where the dreams come out

    def __init__(self, w, h, spp):
        reset(w, h, spp)
        sky((0.004, 0.004, 0.010))
        R = np.random.default_rng(3)
        # pillows in the snow of feathers
        snow = cloth("snow", (0.55, 0.60, 0.75))
        floor = mesh("floor", [(-12, -12, 0), (12, -12, 0), (12, 12, 0), (-12, 12, 0)], [(0, 1, 2, 3)], snow, smooth=False)
        for i, (x, y, sx, sy, sz, rot, col) in enumerate((
            (-0.4, 0.5, 1.6, 1.1, 0.42, 0.3, (0.62, 0.55, 0.85)), (1.9, 1.6, 1.3, 1.0, 0.38, -0.5, (0.45, 0.55, 0.85)),
            (-2.4, 2.2, 1.5, 1.2, 0.45, 0.9, (0.70, 0.62, 0.80)), (2.8, -0.6, 1.0, 0.8, 0.30, 0.2, (0.55, 0.50, 0.78)),
        )):
            o = ball(f"pillow{i}", 1.0, cloth(f"pillow{i}", col), (x, y, sz * 0.7), (sx, sy, sz))
            o.rotation_euler = (0, 0, rot)
        # the jar on its side, its glass broken open at the mouth; the lid rolled away
        glass = principled("jar.glass", (0.85, 0.90, 1.0), 0.02)
        glass.node_tree.nodes["Principled BSDF"].inputs["Transmission Weight"].default_value = 1.0
        prof = [(0.0, 0.0), (0.42, 0.0), (0.48, 0.08), (0.50, 0.70), (0.44, 0.86), (0.36, 0.92), (0.36, 1.02)]
        self.jar = empty("jar", None, (-0.05, 0.05, 0.92))
        self.jar.rotation_euler = (0, math.radians(84), math.radians(-12))
        body = lathe("jar.body", prof, glass, 72, 0.0, TAU * 0.86, self.jar)
        for k in range(5):  # shards beside it
            sh = ball(f"shard{k}", 0.14, glass, (0.75 + 0.5 * R.random(), -0.7 + 0.35 * k, 0.88), (1.3, 0.6, 0.06), 6)
            sh.rotation_euler = tuple(R.random(3) * 3)
        lid = lathe("jar.lid", [(0, 0.05), (0.38, 0.05), (0.40, 0.0), (0.40, -0.08), (0, -0.08)], principled("brass", (0.8, 0.55, 0.22), 0.3, metal=1.0), 48)
        lid.location, lid.rotation_euler = (-1.3, 0.6, 1.02), (0.25, 0.15, 0.0)
        self.inside = ball("jar.dream", 0.22, emission("jar.dream", (0.85, 0.72, 1.0), 0.5), (0, 0, 0.45), parent=self.jar)
        ghost(self.inside)
        # the dreams: bright bubbles that float out, up and away
        tints = [(1.0, 0.75, 0.85), (0.75, 0.9, 1.0), (1.0, 0.92, 0.65), (0.8, 1.0, 0.8), (0.9, 0.8, 1.0), (1.0, 0.8, 0.7), (0.7, 0.85, 1.0)]
        self.dreams = []
        for i, tint in enumerate(tints):
            o = ball(f"dream{i}", 1.0, bubble_mat(f"dream{i}", tint), seg=40)
            self.dreams.append((o, 0.15 + 0.33 * i, 0.10 + 0.07 * R.random(), R.random(3) * 2 - 1))
        # the dark one, and its window
        self.dark = empty("dark")
        ball("dark.skin", 0.36, smoke_glass("dark.skin"), parent=self.dark, seg=64)
        self.win = empty("dark.window", self.dark, (0, 0, 0))
        frame = principled("window.frame", (0.55, 0.38, 0.18), 0.35, metal=1.0, emit=(1.0, 0.6, 0.25), power=0.6)
        pts = [(0.15 * math.cos(TAU * k / 48), 0, 0.15 * math.sin(TAU * k / 48)) for k in range(49)]
        tube("window.ring", pts, [0.024] * 49, frame, 10, self.win, caps=False, across=(0, 1, 0))  # a round lighthouse window
        self.pane = ball("window.pane", 0.145, emission("window.pane", (0.45, 0.28, 0.14), 0.9), (0, 0.004, 0), (1, 0.05, 1), 32, self.win)
        cold = emission("window.eyes", HUSH, 7.0)
        self.eyes = [ball(f"window.eye{k}", 0.026, cold, (x, -0.012, 0.035), (1, 0.4, 1.25), 20, self.win) for k, x in enumerate((-0.055, 0.055))]
        for o in self.dark.children_recursive:
            ghost(o)
        # feathers drifting up: Boo is beaten, the frozen dreams thaw
        fm = cloth("feather", (0.92, 0.94, 1.0))
        self.feathers = []
        for i in range(26):
            f = ball(f"feather{i}", 1.0, fm, scale=(0.09, 0.03, 0.006), seg=12)
            self.feathers.append((f, R.uniform(-4, 4), R.uniform(-1.5, 4.0), R.uniform(0, 3), R.uniform(0.3, 0.6), R.random() * TAU))
        self.lights = [
            (area("moon", (-3, 4, 6), (0, 0, 0.6), 4.0, (0.55, 0.62, 1.0), 260), 260),
            (area("rim", (3, 5, 2.5), (0.4, 0, 0.9), 3.0, (0.85, 0.65, 1.0), 180), 180),
            (area("front", (0.6, -5, 2.2), (0.4, 0, 1.0), 4.0, (0.40, 0.42, 0.65), 40), 40),
        ]
        for l, _ in self.lights:
            l.visible_camera = l.visible_glossy = False
        self.glow = bpy.data.lights.new("jar.light", "POINT")
        self.glow.color, self.glow.shadow_soft_size, self.glow.energy = (0.85, 0.7, 1.0), 0.3, 4
        gl = bpy.data.objects.new("jar.light", self.glow)
        bpy.context.scene.collection.objects.link(gl)
        gl.location = (0.3, 0.0, 0.95)
        self.cam = camera((1.6, -4.6, 1.25), (0.6, 0.0, 1.25), 34, 3.2, 4.6)

    def pose(self, t):
        # the dreams come out of the mouth one after another and float up and away, turning a little
        for i, (o, at, r, d) in enumerate(self.dreams):
            k = max(0.0, t - at)
            out = soft_out(k / 0.6)
            o.scale = (r * out,) * 3
            o.location = self.MOUTH + Vector((0.5 * k + 0.25 * d[0] * k, 0.35 * d[1] * k, 0.48 * k * k + 0.2 * k + 0.04 * math.sin(3 * k + i)))
            hide(o, k <= 0)
        self.glow.energy = 4 * (1 - ramp(t, 2.2, 3.4)) + 1.5
        # the dark one: out at 2.1, slowly to the middle of the picture, close to us; it stops and waits
        k = ramp(t, 2.05, 3.5, glide)
        self.dark.location = self.MOUTH.lerp(Vector((1.05, -1.75, 1.32)), k) + Vector((0, 0, 0.035 * math.sin(t * 2.2)))
        self.dark.scale = (0.35 + 0.65 * soft_out(ramp(t, 2.05, 2.7, smooth)),) * 3
        hide(self.dark, t < 2.05)
        for o in self.dark.children_recursive:
            hide(o, t < 2.05)
        self.dark.rotation_euler = (0, 0, math.radians(-18) + 0.08 * math.sin(t * 1.3))
        # the eyes in its window open at 3.0, look about, blink once
        open_ = ramp(t, 3.0, 3.35) * (1 - bump(t, 4.35, 4.6))
        look = 0.025 * math.sin(max(0, t - 3.4) * 2.0)
        for e, x in zip(self.eyes, (-0.055, 0.055)):
            e.scale = (1, 0.4, max(0.02, 1.25 * open_))
            e.location = (x + look, -0.012, 0.035)
        for f, x, y, z0, speed, ph in self.feathers:
            z = (z0 + speed * t) % 3.4
            f.location = (x + 0.15 * math.sin(t * 1.4 + ph), y, z)
            f.rotation_euler = (0.6 * math.sin(t + ph), 0.4 * math.cos(1.3 * t + ph), ph + 0.3 * t)
        dark = ramp(t, 5.0, 5.8)
        for l, power in self.lights:
            l.data.energy = power * (1 - dark)
        self.glow.energy *= 1 - dark
        aim(self.cam, (1.6 - 0.25 * glide(t / self.LEN), -4.6 + 0.45 * glide(t / self.LEN), 1.25), (0.6 + 0.35 * ramp(t, 1.8, 3.6), 0.0 - 1.0 * ramp(t, 1.8, 3.6), 1.25))
        self.cam.data.dof.focus_distance = 4.6 - 2.3 * ramp(t, 2.0, 3.4)

    def exposure(self, t):
        return ramp(t, 0.0, 0.6) * (1 - ramp(t, 5.6, 6.0))


GOLD = (1.0, 0.78, 0.32)  # the spark that got out: Glim (src/theme/storyTokens.js spark)
EMBER = (1.0, 0.30, 0.10)  # Ruby's heart (storyTokens.js ember)


def stone(name, col=(0.018, 0.013, 0.012), rough=0.75):
    return principled(name, col, rough)


def rough_stone(name, col, bump_scale=9.0):
    """Black stone that takes the light: a little sheen, and a grain."""
    def b(n, link):
        g = n("ShaderNodeTexCoord")
        noise = n("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = bump_scale, 6.0
        link(g.outputs["Object"], noise.inputs["Vector"])
        bmp = n("ShaderNodeBump")
        bmp.inputs["Strength"].default_value, bmp.inputs["Distance"].default_value = 0.55, 0.05
        link(noise.outputs[0], bmp.inputs["Height"])
        p = n("ShaderNodeBsdfPrincipled")
        p.inputs["Base Color"].default_value = (*col, 1)
        p.inputs["Roughness"].default_value = 0.42
        link(bmp.outputs[0], p.inputs["Normal"])
        return p
    return mat(name, b)


def molten(name, core, edge, power, grain=0.0):
    """Glowing from inside: bright where we look straight at it, deep red toward its edge, so it reads as round.
    Returns the material and the socket of its strength."""
    out = {}
    def b(n, link):
        face = n("ShaderNodeLayerWeight")
        face.inputs["Blend"].default_value = 0.42
        c = n("ShaderNodeMix", data_type="RGBA")
        c.inputs[6].default_value, c.inputs[7].default_value = (*core, 1), (*edge, 1)
        if grain:
            g = n("ShaderNodeTexCoord")
            noise = n("ShaderNodeTexNoise")
            noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = 7.0, 3.0
            link(g.outputs["Object"], noise.inputs["Vector"])
            m = n("ShaderNodeMath", operation="MULTIPLY_ADD")
            link(noise.outputs[0], m.inputs[0])
            m.inputs[1].default_value = grain
            link(face.outputs["Facing"], m.inputs[2])
            link(m.outputs[0], c.inputs[0])
        else:
            link(face.outputs["Facing"], c.inputs[0])
        e = n("ShaderNodeEmission")
        link(c.outputs[2], e.inputs[0])
        e.inputs[1].default_value = power
        out["e"] = e.name
        return e
    m = mat(name, b)
    return m, m.node_tree.nodes[out["e"]].inputs[1]


class Boulder:
    """A stone of many flat faces about `centre`: how far its surface is in a direction, its mesh, and lines along it."""
    def __init__(self, seed, centre, size, faces=30):
        R = np.random.default_rng(seed)
        d = R.normal(size=(faces, 3))
        self.n = d / np.linalg.norm(d, axis=1, keepdims=True)
        self.h = R.uniform(0.86, 1.0, faces)
        self.centre, self.size = np.array(centre, float), np.array(size, float)

    def at(self, d, off=0.0):
        d = np.asarray(d, float)
        d = d / np.linalg.norm(d, axis=-1, keepdims=True)
        reach = np.min(np.where(d @ self.n.T > 0.05, self.h / np.maximum(d @ self.n.T, 0.05), 9.0), axis=-1)
        return self.centre + d * (np.minimum(reach, 1.12) + off)[..., None] * self.size

    def mesh(self, name, material, seg=150):
        a, b = np.meshgrid(np.linspace(0, TAU, seg, endpoint=False), np.linspace(0.01, math.pi - 0.01, seg // 2), indexing="ij")
        d = np.stack([np.sin(b) * np.cos(a), np.sin(b) * np.sin(a), np.cos(b)], -1).reshape(-1, 3)
        m = seg // 2
        fs = [(i * m + j, i * m + j + 1, ((i + 1) % seg) * m + j + 1, ((i + 1) % seg) * m + j) for i in range(seg) for j in range(m - 1)]
        return mesh(name, self.at(d), fs, material, smooth=False)

    def line(self, pts, steps=10, off=0.0):
        """A path along the surface through directions given as (sideways, up) angles; 0, 0 faces us."""
        out = []
        for (a0, b0), (a1, b1) in zip(pts, pts[1:]):
            for k in range(steps):
                a, b = a0 + (a1 - a0) * k / steps, b0 + (b1 - b0) * k / steps
                out.append((math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b)))
        return [tuple(p) for p in self.at(np.array(out), off)]


def crack_path(R, centre, radius, n=7, wobble=0.12):
    """Points over the front of a round stone, for a glowing crack."""
    a0, b0 = R.uniform(-1.2, 1.2), R.uniform(-0.6, 0.9)
    da, db = R.uniform(-0.25, 0.25), R.uniform(-0.3, 0.3)
    pts = []
    for k in range(n):
        a, b = a0 + da * k + R.uniform(-wobble, wobble), b0 + db * k + R.uniform(-wobble, wobble)
        pts.append((centre[0] + radius * math.sin(a) * math.cos(b), centre[1] - radius * math.cos(a) * math.cos(b), centre[2] + radius * math.sin(b)))
    return pts


def box(name, half, material, loc=(0, 0, 0), parent=None):
    """A box with half sizes (x, y, z) about loc."""
    x, y, z = half
    vs = [(sx * x, sy * y, sz * z) for sz in (-1, 1) for sy in (-1, 1) for sx in (-1, 1)]
    fs = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
    o = mesh(name, vs, fs, material, smooth=False, parent=parent)
    o.location = loc
    return o


def glint_glass(name):
    """A shard of the lamp's glass: clear, with a bright edge of shine where light falls on it."""
    def b(n, link):
        fres = n("ShaderNodeLayerWeight")
        fres.inputs["Blend"].default_value = 0.55
        gloss = n("ShaderNodeBsdfGlossy")
        gloss.inputs["Color"].default_value = (1.0, 0.95, 0.85, 1)
        gloss.inputs["Roughness"].default_value = 0.08
        tr = n("ShaderNodeBsdfTransparent")
        tr.inputs["Color"].default_value = (0.75, 0.8, 0.9, 1)
        x = n("ShaderNodeMixShader")
        link(fres.outputs["Facing"], x.inputs[0])
        link(tr.outputs[0], x.inputs[1])
        link(gloss.outputs[0], x.inputs[2])
        return x
    return mat(name, b)


class Latch:
    """Chapter 3 (after Maw): the Brass Latch, the lock Gulp bit, lies on Maw's dark kitchen table. In its shine the memory
    plays: a flash in the dark behind it, the lamp's glass bursts outward, slowly, and a small golden spark flies out with
    the shards, past us. Maw, only his eyes and teeth in the dark, says (drawn by the game): "That wasn't a bite."."""
    LEN = 6.0
    BURST = 2.0  # when the glass goes
    CORE = Vector((0.0, 2.2, 1.35))  # where it breaks

    def __init__(self, w, h, spp):
        reset(w, h, spp)
        sky((0.003, 0.002, 0.004))
        R = np.random.default_rng(11)
        mesh("table", [(-8, -6, 0), (8, -6, 0), (8, 8, 0), (-8, 8, 0)], [(0, 1, 2, 3)], planks(), smooth=False)
        brass = principled("brass", (0.9, 0.62, 0.25), 0.16, metal=1.0)
        dark = principled("brass.dark", (0.12, 0.07, 0.03), 0.5, metal=1.0)
        self.latch = empty("latch", None, (-0.25, -1.45, 0.0))
        self.latch.rotation_euler = (0, 0, math.radians(-14))
        self.latch.scale = (1.5, 1.5, 1.5)
        box("latch.plate", (0.42, 0.24, 0.035), brass, (0, 0, 0.035), self.latch)
        box("latch.keeper", (0.1, 0.17, 0.07), brass, (0.3, 0, 0.1), self.latch)
        for k, (x, y) in enumerate([(-0.34, 0.17), (0.34, 0.17), (-0.34, -0.17), (0.34, -0.17)]):
            ball(f"latch.screw{k}", 0.026, dark, (x, y, 0.07), (1, 1, 0.3), 12, self.latch)
        # the bolt, bent up and outward at its end: the lock broke from the inside
        tube("latch.bolt", [(-0.3, 0, 0.12), (0.2, 0, 0.12), (0.46, 0, 0.13), (0.6, 0, 0.2), (0.68, 0, 0.36)], [0.055] * 5, brass, 24, self.latch)
        ball("latch.knob", 0.06, brass, (-0.12, 0, 0.2), (1, 1, 1), 16, self.latch)
        for k, (x, y) in enumerate([(-0.26, 0.24), (-0.12, 0.25), (0.02, 0.25), (0.16, 0.24), (-0.2, -0.24), (-0.05, -0.25), (0.1, -0.24)]):
            ball(f"latch.tooth{k}", 0.034, dark, (x, y, 0.05), (1, 0.7, 0.55), 12, self.latch)  # tooth marks on the edges
        # the lamp's glass: shards that burst outward from the flash, toward us
        g = glint_glass("lamp.glass")
        self.shards = []
        for i in range(56):
            o = mesh(f"shard{i}", [(-1, 0, -0.6), (0.7, 0, -1), (1, 0, 0.6), (-0.3, 0, 1)], [(0, 1, 2, 3)], g, smooth=False)
            size = R.uniform(0.06, 0.2)
            o.scale = (size, size, size)
            d = Vector((R.uniform(-1, 1), R.uniform(-1.0, -0.2), R.uniform(-0.5, 1))).normalized()
            self.shards.append((o, d * R.uniform(0.1, 0.5), d * R.uniform(1.6, 3.6), R.random(3) * 2 - 1))
        # the spark, and its light
        self.spark = ball("spark", 0.06, emission("spark", GOLD, 9.0), seg=24)
        ghost(self.spark)
        self.spark_l = bpy.data.lights.new("spark.light", "POINT")
        self.spark_l.color, self.spark_l.shadow_soft_size = GOLD, 0.05
        sl = bpy.data.objects.new("spark.light", self.spark_l)
        bpy.context.scene.collection.objects.link(sl)
        self.spark_o = sl
        self.flash = bpy.data.lights.new("flash", "POINT")
        self.flash.color, self.flash.shadow_soft_size = (1.0, 0.85, 0.6), 0.4
        fl = bpy.data.objects.new("flash", self.flash)
        bpy.context.scene.collection.objects.link(fl)
        fl.location = self.CORE
        # the lamp itself, far behind: only its brass rim shows in the dark, around the glass that is about to go
        rim_pts = [(self.CORE.x + 0.75 * math.cos(TAU * k / 64), self.CORE.y + 0.3, self.CORE.z + 0.75 * math.sin(TAU * k / 64)) for k in range(65)]
        tube("lamp.rim", rim_pts, [0.035] * 65, principled("lamp.rim", (0.35, 0.24, 0.1), 0.35, metal=1.0, emit=(1.0, 0.7, 0.35), power=0.06), 10, caps=False, across=(0, 1, 0))
        # Maw: at the right in the dark, two small yellow eyes and a row of teeth that light up
        self.maw = empty("maw", None, (2.2, 1.6, 0.82))  # below the SKIP button the game draws over the film
        eye = emission("maw.eyes", (1.0, 0.82, 0.2), 0.0)
        self.maw_eye = eye.node_tree.nodes["Emission"]
        for k, x in enumerate((-0.14, 0.14)):
            ghost(ball(f"maw.eye{k}", 0.045, eye, (x, 0, 0.5), (1, 0.6, 0.8), 16, self.maw))
        teeth = emission("maw.teeth", (1.0, 0.9, 0.55), 0.0)
        self.maw_teeth = teeth.node_tree.nodes["Emission"]
        for row, z in ((0, 0.12), (1, -0.06)):
            for k in range(9):
                x = -0.44 + 0.11 * k
                y = z + 0.05 * (x / 0.44) ** 2 * (1 if row == 0 else -1)
                tip = -0.08 if row == 0 else 0.08
                ghost(mesh(f"maw.tooth{row}.{k}", [(x - 0.045, 0, y), (x + 0.045, 0, y), (x, 0, y + tip)], [(0, 1, 2)], teeth, smooth=False)).parent = self.maw
        self.lights = [
            (area("key", (-1.6, -3.0, 1.8), (-0.25, -1.45, 0.1), 1.2, (1.0, 0.8, 0.55), 130), 130),
            (area("rim", (0.8, 0.4, 1.0), (-0.25, -1.45, 0.15), 1.0, (0.5, 0.55, 0.9), 45), 45),
        ]
        for l, _ in self.lights:
            l.visible_camera = l.visible_glossy = False
        self.cam = camera((0.35, -3.9, 0.85), (0.0, 0.3, 0.55), 26, 4.0, 2.5)

    def spark_at(self, t):
        k = max(0.0, t - self.BURST - 0.1)
        # out of the break, toward us and up to the left, a little wobble like a moth
        return self.CORE + Vector((-0.55 * k, -1.05 * k, 0.12 * k + 0.08 * math.sin(5 * k)))

    def pose(self, t):
        b = max(0.0, t - self.BURST)
        slow = 0.35 * b  # it breaks in slow motion
        for o, start, fly, spin in self.shards:
            o.location = self.CORE + start + fly * slow + Vector((0, 0, -0.18 * slow * slow))
            o.rotation_euler = tuple(spin * (0.4 + 2.0 * slow))
            hide(o, t < self.BURST)
        self.flash.energy = 700 * bump(t, self.BURST - 0.06, self.BURST + 0.8) + 25 * ramp(t, 1.0, self.BURST)
        sp = self.spark_at(t)
        self.spark.location = self.spark_o.location = sp
        out = ramp(t, self.BURST + 0.05, self.BURST + 0.35)
        hide(self.spark, out <= 0)
        self.spark.scale = (0.4 + 0.6 * out + 0.12 * math.sin(t * 13),) * 3
        self.spark_l.energy = 25 * out
        # Maw opens his eyes at 2.9, his teeth light up at 3.3
        self.maw_eye.inputs[1].default_value = 14 * ramp(t, 2.9, 3.2) * (1 - bump(t, 4.4, 4.6))
        self.maw_teeth.inputs[1].default_value = 5 * ramp(t, 3.3, 3.8)
        for o in self.maw.children:
            hide(o, t < (2.9 if "eye" in o.name else 3.3))
        dark = ramp(t, 5.0, 5.8)
        for l, power in self.lights:
            l.data.energy = power * (1 - dark)
        # a slow push in; the latch sharp at first, then the break behind it
        g = glide(t / self.LEN)
        up = ramp(t, 1.7, 2.6, glide)
        aim(self.cam, (0.35 - 0.1 * g, -3.9 + 0.45 * g, 0.85), (-0.1 * up, 0.3, 0.55 + 0.12 * up))
        self.cam.data.dof.focus_distance = 2.5 + 3.0 * up - 1.2 * ramp(t, 3.4, 4.6)

    def exposure(self, t):
        return ramp(t, 0.0, 0.6) * (1 - ramp(t, 5.6, 6.0))


class Heart:
    """Chapter 4 (after Ruby): Ruby, cracked black stone with a small molten face, lifts the Ember Heart out of her chest.
    Away from her it keeps beating on its own. Ruby (drawn by the game): "It's alive."."""
    LEN = 6.0
    CHEST = Vector((0.0, -0.98, 1.05))

    def __init__(self, w, h, spp):
        reset(w, h, spp)
        sky((0.006, 0.002, 0.001))
        R = np.random.default_rng(7)
        rock = rough_stone("ruby.stone", (0.050, 0.040, 0.040))
        mesh("ground", [(-10, -8, 0), (10, -8, 0), (10, 10, 0), (-10, 10, 0)], [(0, 1, 2, 3)], rough_stone("ground", (0.030, 0.022, 0.020), 3.0), smooth=False)
        st = Boulder(21, (0, 0, 1.15), (1.12, 0.98, 1.12))
        st.mesh("ruby.body", rock)
        # the cracks run out from the face and from the heart, along the stone, thinner and thinner
        crack, self.crack = molten("ruby.crack", (1.0, 0.42, 0.08), (0.9, 0.12, 0.02), 1.5)
        for k, pts in enumerate((
            [(0.30, 0.52), (0.55, 0.42), (0.62, 0.22), (0.92, 0.10), (1.02, -0.15)], [(0.62, 0.22), (0.50, 0.02), (0.58, -0.14)],
            [(-0.30, 0.50), (-0.52, 0.55), (-0.72, 0.34), (-1.00, 0.36), (-1.20, 0.12)], [(-0.72, 0.34), (-0.66, 0.12), (-0.86, -0.06)],
            [(0.0, 0.80), (0.10, 0.98), (-0.04, 1.12)], [(0.16, -0.26), (0.34, -0.42), (0.30, -0.62), (0.52, -0.78)],
            [(-0.15, -0.24), (-0.30, -0.34), (-0.52, -0.30), (-0.66, -0.50)],
        )):
            line = st.line(pts, off=0.002)
            m = len(line) - 1
            tube(f"ruby.crack{k}", line, [0.024 * (1 - 0.8 * i / m) * (1 + 0.35 * math.sin(i * 2.1)) for i in range(m + 1)], crack, 8)
        # the small sweet molten face, looking out from under the stone: a brow of rock hangs over it
        face, self.face = molten("ruby.face", (1.0, 0.50, 0.12), (0.45, 0.03, 0.01), 0.9, 0.35)
        fy = float(st.at((0, -0.86, 0.50))[1])
        ball("ruby.face", 0.27, face, (0, fy + 0.13, 1.66), (1.0, 0.72, 0.86), 48)
        lid = Boulder(5, (0, fy + 0.10, 1.93), (0.36, 0.20, 0.13), 16)
        lid.mesh("ruby.brow", rock, 60)
        eye = principled("ruby.eye", (0.02, 0.004, 0.002), 0.08, coat=1.0)
        shine = emission("ruby.shine", (1.0, 0.93, 0.8), 3.0)
        self.eyes = []
        for k, x in enumerate((-0.095, 0.095)):  # big dark eyes with a spark of light in them, on the glowing face
            e = empty(f"ruby.look{k}", None, (x, fy - 0.045, 1.69))
            ball(f"ruby.eye{k}", 0.046, eye, (0, 0, 0), (1, 0.5, 1.25), 28, e)
            ball(f"ruby.shine{k}", 0.013, shine, (0.014, -0.026, 0.022), (1, 0.5, 1), 12, e)
            self.eyes.append(e)
        self.mouth = tube("ruby.smile", [(0.05 * math.cos(a), -0.012 * math.sin(a), 0.022 * math.sin(a)) for a in np.linspace(math.pi, TAU, 13)], [0.008] * 13, eye, 8)
        self.mouth.location = (0, fy - 0.062, 1.575)
        # the hollow in her chest where the heart sat: dark inside, its edge still hot
        cy = float(st.at((0, -0.98, -0.10))[1])
        self.CHEST = Vector((0.0, cy - 0.03, 1.05))
        ghost(ball("ruby.hollow", 0.17, principled("ruby.hollow", (0.004, 0.002, 0.002), 1.0), (0, cy + 0.02, 1.05), (1, 0.35, 1.1), 32))
        hot, self.hot = molten("ruby.hot", (1.0, 0.36, 0.07), (0.8, 0.08, 0.02), 1.2)
        ring = [(0.18 * math.cos(q) * (1 + 0.08 * math.sin(5 * q)), 0, 0.20 * math.sin(q) * (1 + 0.08 * math.sin(4 * q + 1))) for q in np.linspace(0, TAU, 49)]
        tube("ruby.rim", [(x, cy - 0.015, 1.05 + z) for x, _, z in ring], [0.016 + 0.007 * math.sin(3 * i) for i in range(49)], hot, 8, caps=False, across=(0, 1, 0))
        self.hands = [Boulder(31 + k, (0, 0, 0), (0.27, 0.20, 0.16), 18).mesh(f"ruby.hand{k}", rock, 70) for k in range(2)]
        # the heart: a shard of the lamp's first spark, cut like a crystal; each face catches its own light
        hm, self.heart_core = molten("heart", (1.0, 0.20, 0.05), (0.35, 0.01, 0.01), 4.0)
        prof = [(0.0, -0.21), (0.10, -0.06), (0.125, 0.05), (0.07, 0.15), (0.0, 0.19)]
        self.heart = lathe("heart", prof, hm, 7)
        for f in self.heart.data.polygons:
            f.use_smooth = False
        self.heart_l = bpy.data.lights.new("heart.light", "POINT")
        self.heart_l.color, self.heart_l.shadow_soft_size = (1.0, 0.45, 0.18), 0.1
        hl = bpy.data.objects.new("heart.light", self.heart_l)
        bpy.context.scene.collection.objects.link(hl)
        self.heart_o = hl
        # embers drifting up from the cooled mountain
        em = emission("ember.speck", (1.0, 0.5, 0.15), 2.0)
        self.specks = []
        for i in range(40):
            o = ghost(ball(f"speck{i}", 0.012, em, seg=8))
            self.specks.append((o, R.uniform(-3, 3), R.uniform(-2.5, 3), R.uniform(0, 3), R.uniform(0.15, 0.45), R.random() * TAU))
        self.lights = [
            (area("rim", (2.5, 2.0, 2.6), (0, 0, 1.2), 3.0, (1.0, 0.45, 0.2), 900), 900),
            (area("rim2", (-2.6, 1.6, 2.2), (0, 0, 1.2), 2.5, (0.55, 0.45, 0.9), 520), 520),
            (area("fill", (-1.5, -3.5, 2.4), (0, -0.8, 1.2), 3.0, (0.75, 0.6, 0.6), 130), 130),
        ]
        for l, _ in self.lights:
            l.visible_camera = l.visible_glossy = False
        self.cam = camera((0.7, -4.6, 1.55), (0, -0.8, 1.25), 38, 3.2, 3.8)

    def beat(self, t):
        """Lub-dub: two quick swells a beat, a little more than one beat a second."""
        p = (t * 1.15) % 1.0
        return bump(p, 0.0, 0.16) + 0.6 * bump(p, 0.2, 0.34)

    def pose(self, t):
        lift = ramp(t, 1.1, 2.9, glide)
        at = self.CHEST.lerp(Vector((0.3, -1.7, 1.18)), lift)
        b = self.beat(t)
        self.heart.location = at
        self.heart.scale = (1 + 0.16 * b,) * 3
        self.heart.rotation_euler = (0.3 + 0.1 * t, 0.5 + 0.25 * t, 0.2)
        self.heart_core.default_value = 1.6 + 3.4 * b
        self.heart_o.location = at + Vector((0, -0.25, 0))
        self.heart_l.energy = 9 + 22 * b
        # her hands come to the heart and hold it up, away from her
        for k, hand in enumerate(self.hands):
            s = -1 if k == 0 else 1
            rest = Vector((s * 0.95, -0.55, 0.85))
            hold = at + Vector((s * 0.2, 0.04, -0.13))
            reach = ramp(t, 0.5, 1.2)
            hand.location = rest.lerp(hold, reach)
            hand.rotation_euler = (0, s * 0.4, 0)
        # her cracks follow the heart while it is in her, then fade a little: the mountain cools without it
        self.crack.default_value = (0.7 + 1.3 * b) * (1 - 0.75 * lift) + 0.3
        self.hot.default_value = 1.6 - 1.0 * lift
        # her face: wide eyes when it beats alone
        wide = ramp(t, 3.0, 3.5)
        for e in self.eyes:
            e.scale = (1 + 0.25 * wide, 1, max(0.08, 1 + 0.35 * wide - bump(t, 2.0, 2.2)))
            e.rotation_euler = (0.25 * (1 - wide) * lift, 0, 0)
        self.mouth.scale = (1 - 0.45 * wide, 1, 1 - 1.9 * wide)  # the little smile becomes a small round wonder
        self.face.default_value = 0.85 + 0.25 * b
        for o, x, y, z0, speed, ph in self.specks:
            z = (z0 + speed * t) % 3.2
            o.location = (x + 0.1 * math.sin(t + ph), y, z)
        dark = ramp(t, 5.1, 5.8)
        for l, power in self.lights:
            l.data.energy = power * (1 - dark)
        g = glide(t / self.LEN)
        aim(self.cam, (0.7 - 0.4 * g, -4.6 + 1.2 * g, 1.55 - 0.05 * g), (0.1 * lift, -0.8 - 0.6 * lift, 1.3 + 0.05 * lift))
        self.cam.data.dof.focus_distance = 3.8 - 1.4 * lift

    def exposure(self, t):
        return ramp(t, 0.0, 0.6) * (1 - ramp(t, 5.6, 6.0))


FILMS = {"glass": Glass, "jar": Jar, "latch": Latch, "heart": Heart}


def grab(path):
    s = bpy.context.scene
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(path)
    im.colorspace_settings.name = "Non-Color"
    w, h = im.size
    px = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(px)
    bpy.data.images.remove(im)
    os.remove(path)
    return px.reshape(h, w, 4)[::-1, :, :3].copy()


if __name__ == "__main__":
    which, out, w, h, spp, fps = sys.argv[1], sys.argv[2], *map(int, sys.argv[3:7])
    F = FILMS[which]
    t0, t1 = (float(sys.argv[7]), float(sys.argv[8])) if len(sys.argv) > 8 else (0.0, F.LEN)
    os.makedirs(out, exist_ok=True)
    film = F(w, h, spp)
    from PIL import Image
    todo = [i for i in range(round(t0 * fps), round(t1 * fps)) if not os.path.exists(f"{out}/{i:05d}.jpg")]
    start = time.time()
    for i in todo:
        t = i / fps
        film.pose(t)
        a = grab(os.path.abspath(f"{out}/{i:05d}.exr"))
        Image.fromarray((develop(a, exposure=film.exposure(t)) * 255 + 0.5).astype(np.uint8)).save(f"{out}/{i:05d}.jpg", quality=95)
    print("DONE", len(todo), "pictures", round((time.time() - start) / max(1, len(todo)), 2), "s each", flush=True)
