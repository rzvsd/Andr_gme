"""The chapter-end films of LIGHTS OUT! (Razvan, 2026-12-28: one per chapter end, 5 to 7 seconds), in the look of the
intro film. The game only gets the finished videos (public/film/); the words over them are drawn by the game.

    python endings.py glass out 1280 592 8 24 [from to]    chapter 1: Gulp and the puddle of black glass (6 s)
    python endings.py jar out 1280 592 8 24 [from to]      chapter 2: the dark bubble from Boo's broken jar (6 s)
    python endings.py latch out 1280 592 8 24 [from to]    chapter 3: the Brass Latch, the glass flies out, a golden spark (6 s)
    python endings.py heart out 1280 592 8 24 [from to]    chapter 4: Ruby lifts the Ember Heart, it beats on its own (6 s)
    python endings.py screen out 1280 592 8 24 [from to]   chapter 5: the old screen, 7 PLAYERS CONNECTED, PLAYER 7 REMOVED (6 s)
    python endings.py roots out 1280 592 8 24 [from to]    chapter 6: gold runs down the roots; in the lamp someone dims (6 s)
    python endings.py door out 1280 592 8 24 [from to]     chapter 7: the six shut the door on one who still waves; three knocks (7 s)
    python endings.py key out 1280 592 8 24 [from to]      chapter 8: the six relics become a key; Glim (16 s)

Pictures already in `out` are left out, so a stopped run goes on where it stopped."""
import math
import os
import sys
import time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from acting import *
from world import glow_disc, set_glow, face_to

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


def picture_mat(name, image, power):
    """A screen that shows `image`, pixel by pixel, over x -1..1 and z -1..1 of its object, under a little shine."""
    def b(n, link):
        g = n("ShaderNodeTexCoord")
        sep = n("ShaderNodeSeparateXYZ")  # x and z of the screen are u and v
        link(g.outputs["Generated"], sep.inputs[0])
        com = n("ShaderNodeCombineXYZ")
        link(sep.outputs[0], com.inputs[0])
        link(sep.outputs[2], com.inputs[1])
        tex = n("ShaderNodeTexImage", interpolation="Closest", extension="EXTEND")
        tex.image = image
        link(com.outputs[0], tex.inputs[0])
        p = n("ShaderNodeBsdfPrincipled")
        p.inputs["Base Color"].default_value = (0.004, 0.004, 0.008, 1)
        p.inputs["Roughness"].default_value = 0.12
        p.inputs["Coat Weight"].default_value = 0.6
        link(tex.outputs[0], p.inputs["Emission Color"])
        p.inputs["Emission Strength"].default_value = power
        return p
    return mat(name, b)


# The seven players of the old screen, 11 x 11 pixels each: one for every family, and the seventh, plain and round.
PLAYERS = (
    ("9be36a", "....##.....|...####....|.....#.....|..#######..|.#########.|.##o###o##.|.#########.|.#########.|..#######..|...##.##...|...##.##..."),  # Sprouts: a leaf
    ("b48cff", "...........|..#######..|.#########.|.##o###o##.|.#########.|.#.......#.|.#.......#.|.##.....##.|..#######..|...##.##...|...##.##..."),  # Voids: a big mouth
    ("f3ead6", "......###..|....#####.#|...######..|..#######..|.#########.|.#ooo#ooo#.|.#########.|.#########.|..#######..|...##.##...|...##.##..."),  # Dreamers: a nightcap
    ("ff9a4a", "....#......|...##..#...|..###.##...|..#######..|.#########.|.##o###o##.|.#########.|.#########.|..#######..|...##.##...|...##.##..."),  # Embers: flames
    ("7fd8ff", "#.........#|##.......##|.##.....##.|..#######..|.#########.|.##o###o##.|.#########.|.#########.|..#######..|...##.##...|...##.##..."),  # Bolts: two sparks
    ("ffd23f", ".#...#...#.|.##.###.##.|.#########.|...........|.#########.|.##o###o##.|.#########.|.#########.|..#######..|...##.##...|...##.##..."),  # Royals: a crown
    ("7fd0ff", "...........|...........|...#####...|..#######..|.#########.|.##o###o##.|.#########.|.#o#####o#.|.##ooooo##.|..#######..|...##.##..."),  # the seventh: only a smile
)


class Screen:
    """Chapter 5 (after Crash): the oldest machine of the arcade counts its players: 7 PLAYERS CONNECTED, seven small
    figures. The picture breaks; PLAYER 7 REMOVED, and there is a gap at the end of the row. Nobody speaks."""
    LEN = 6.0
    W, H = 176, 112

    def __init__(self, w, h, spp):
        reset(w, h, spp)
        sky((0.002, 0.001, 0.005))
        from PIL import ImageFont
        self.font = ImageFont.load_default_imagefont() if hasattr(ImageFont, "load_default_imagefont") else ImageFont.load_default()
        floor = principled("floor", (0.020, 0.012, 0.035), 0.16)
        mesh("floor", [(-12, -8, 0), (12, -8, 0), (12, 10, 0), (-12, 10, 0)], [(0, 1, 2, 3)], floor, smooth=False)
        mesh("wall", [(-12, 2.2, 0), (12, 2.2, 0), (12, 2.2, 7), (-12, 2.2, 7)], [(0, 1, 2, 3)], principled("wall", (0.020, 0.012, 0.030), 0.8), smooth=False)
        case = principled("case", (0.030, 0.012, 0.060), 0.35, coat=0.6)
        trim = principled("trim", (0.35, 0.05, 0.22), 0.3, emit=(1.0, 0.12, 0.55), power=1.6)
        self.trim = trim.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
        black = principled("black", (0.006, 0.006, 0.010), 0.5)
        self.image = bpy.data.images.new("screen", self.W, self.H, alpha=False, float_buffer=True)
        self.image.colorspace_settings.name = "Linear Rec.709"
        # three machines side by side: the middle one is the old one that wakes
        for x in (-2.55, 0.0, 2.55):
            me = x == 0
            c = empty(f"machine{x}", None, (x, 0.35 if not me else 0.0, 0))
            box("base", (0.92, 0.62, 0.72), case, (0, 0.1, 0.72), c)
            box("back", (0.92, 0.35, 1.45), case, (0, 0.62, 1.9), c)
            for s in (-1, 1):
                box("side", (0.05, 0.62, 1.05), case, (s * 0.97, 0.1, 2.25), c)
                box("edge", (0.012, 0.015, 1.05), trim if me else black, (s * 0.97, -0.53, 2.25), c)
            box("shelf", (0.92, 0.34, 0.05), case, (0, -0.32, 1.42), c).rotation_euler = (0.22, 0, 0)
            box("top", (0.98, 0.5, 0.16), case, (0, -0.02, 3.36), c)
            box("sign", (0.82, 0.03, 0.10), trim if me else black, (0, -0.54, 3.36), c)
            stick = principled("stick", (0.6, 0.04, 0.10), 0.2, coat=1.0)
            tube("rod", [(-0.45, -0.38, 1.46), (-0.42, -0.42, 1.68)], [0.022, 0.022], black, 10, c)
            ball("knob", 0.065, stick, (-0.42, -0.43, 1.72), parent=c)
            for k in range(3):
                ball("button", 0.05, principled(f"button{k}", ((0.7, 0.5, 0.05), (0.05, 0.5, 0.6), (0.6, 0.05, 0.35))[k], 0.25, coat=1.0), (0.12 + 0.2 * k, -0.42 + 0.04 * k, 1.475), (1, 1, 0.45), parent=c)
            # the screen: a bulged glass, leaning back a little
            n = 24
            vs = [((i / n * 2 - 1) * 0.86, -0.10 * (1 - (i / n * 2 - 1) ** 2) * (1 - (j / n * 2 - 1) ** 2), (j / n * 2 - 1) * 0.70) for j in range(n + 1) for i in range(n + 1)]
            fs = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]
            glass = mesh("screen", vs, fs, picture_mat("picture", self.image, 1.7) if me else principled("off", (0.006, 0.006, 0.012), 0.1, coat=1.0), parent=c)
            glass.location, glass.rotation_euler = (0, 0.02, 2.38), (-0.10, 0, 0)
            for part, loc in (((0.92, 0.06, 0.07), (0, 0.0, 1.61)), ((0.92, 0.06, 0.07), (0, 0.10, 3.14)), ((0.05, 0.06, 0.80), (-0.90, 0.05, 2.38)), ((0.05, 0.06, 0.80), (0.90, 0.05, 2.38))):
                box("bezel", part, black, loc, c)
        self.glow = area("screen.light", (0, -0.35, 2.35), (0, -3.5, 1.0), 1.4, (0.35, 0.85, 1.0), 40)
        self.lights = [
            (area("pink", (-4.5, -1.5, 4.0), (-0.5, 0.3, 1.8), 2.5, (1.0, 0.2, 0.6), 150), 150),
            (area("blue", (4.5, -1.0, 3.8), (0.5, 0.3, 1.6), 2.5, (0.25, 0.4, 1.0), 170), 170),
        ]
        for l in [self.glow] + [x for x, _ in self.lights]:
            l.visible_camera = l.visible_glossy = False
        self.cam = camera((0.9, -5.4, 2.3), (0, 0, 2.2), 36, 4.0, 5.0)

    def draw(self, t):
        """The picture on the screen at t, in linear colour: H x W x 3."""
        from PIL import Image, ImageDraw
        im = Image.new("RGB", (self.W, self.H), (3, 4, 12))
        d = ImageDraw.Draw(im)
        d.fontmode = "1"
        gone = t > 2.95
        say = lambda text, y, col: d.text(((self.W - d.textlength(text, font=self.font)) / 2, y), text, fill=col, font=self.font)
        on = t > 0.55
        if on:
            shown = "PLAYER 7 REMOVED" if gone else "7 PLAYERS CONNECTED"
            typed = shown if gone else shown[: int((t - 0.55) * 26)]
            blink = gone and (int((t - 2.95) * 2.2) % 2 == 1) and t < 4.4
            if not blink:
                say(typed, 20, (255, 70, 150) if gone else (70, 245, 225))
        for i, (col, art) in enumerate(PLAYERS):
            at = 0.75 + 0.14 * i
            if t < at:
                continue
            rgb = tuple(int(col[k:k + 2], 16) for k in (0, 2, 4))
            x0, y0 = 12 + i * 22, 56 - (2 if int(t * 3 + i) % 2 else 0)
            for y, row in enumerate(art.split("|")):
                for x, ch in enumerate(row):
                    if ch != "#":
                        continue
                    if i == 6 and t > 2.35:  # it breaks: its pixels slide away sideways and go out, one by one
                        h = ((x * 7 + y * 13) % 11) / 11
                        k = max(0.0, (t - 2.35 - 0.7 * h) / 0.5)
                        if k >= 1:
                            continue
                        d.rectangle((x0 + x + int(k * 14 * (1 if y % 2 else -1)), y0 + y, x0 + x + int(k * 14 * (1 if y % 2 else -1)), y0 + y), fill=rgb)
                    else:
                        d.point((x0 + x, y0 + y), fill=rgb)
            if i < 6 or not gone:
                d.rectangle((x0, 72, x0 + 10, 72), fill=tuple(c // 3 for c in rgb))
        if gone and 4.35 < t < 5.3:  # in the gap, for a moment, two eyes
            for x in (2, 7):
                d.rectangle((12 + 6 * 22 + x, 60, 12 + 6 * 22 + x + 1, 61), fill=(110, 200, 255))
        if on:
            for i in range(7):
                d.rectangle((44 + i * 13, 92, 52 + i * 13, 94), fill=(40, 50, 90) if (gone and i == 6) else (70, 90, 170))
        a = np.asarray(im, np.float32) / 255
        tear = bump(t, 2.3, 3.25)  # the glitch: rows slip, colours part
        if tear > 0.02:
            R = np.random.default_rng(int(t * 12))
            for _ in range(int(3 + 9 * tear)):
                y, n = R.integers(0, self.H - 8), R.integers(2, 9)
                a[y:y + n] = np.roll(a[y:y + n], int(R.integers(-26, 27) * tear), axis=1)
            a[..., 0] = np.roll(a[..., 0], int(3 * tear), axis=1)
            a[..., 2] = np.roll(a[..., 2], -int(3 * tear), axis=1)
        a = a ** 2.2
        a[::2] *= 0.72  # the lines of an old tube
        return a * ramp(t, 0.25, 0.6)

    def pose(self, t):
        a = self.draw(t)
        px = np.ones((self.H, self.W, 4), np.float32)
        px[..., :3] = a[::-1]
        # a new image each time: one whose pixels are set again stays as it was in the renderer's memory
        old, self.image = self.image, bpy.data.images.new("screen", self.W, self.H, alpha=False, float_buffer=True)
        self.image.colorspace_settings.name = "Linear Rec.709"
        self.image.pixels.foreach_set(px.ravel())
        self.image.update()
        for node in bpy.data.materials["picture"].node_tree.nodes:
            if node.type == "TEX_IMAGE":
                node.image = self.image
        bpy.data.images.remove(old)
        gone = ramp(t, 2.6, 3.1)
        self.glow.data.color = (0.35 + 0.65 * gone, 0.85 - 0.55 * gone, 1.0 - 0.3 * gone)
        self.glow.data.energy = 46 * ramp(t, 0.25, 0.8) * (1 - 0.35 * bump(t, 2.3, 3.2))
        self.trim.default_value = 1.6 * ramp(t, 0.1, 0.5) * (1 - 0.6 * gone)
        dark = ramp(t, 4.9, 5.8)
        for l, power in self.lights:
            l.data.energy = power * (1 - 0.5 * gone) * (1 - dark)
        g = glide(t / self.LEN)
        near = ramp(t, 0.4, 3.0, glide)
        aim(self.cam, (0.9 - 0.7 * near, -5.4 + 2.35 * near + 0.25 * g, 2.3 + 0.1 * near), (0.0 + 0.12 * near, 0, 2.2 + 0.16 * near))
        self.cam.data.dof.focus_distance = 5.4 - 2.3 * near - 0.25 * g

    def exposure(self, t):
        return ramp(t, 0.0, 0.5) * (1 - ramp(t, 5.6, 6.0))


class Roots:
    """Chapter 6 (after Thorn): the garden's roots hang from the great lamp and hold six small worlds. Golden light runs
    down them. We follow it up to where it comes from: in the lamp sits someone tiny, and with every wave it is dimmer.
    Dot (drawn by the game): "We've been taking its light."."""
    LEN = 6.0
    LAMP = Vector((0.0, 0.0, 4.35))

    def __init__(self, w, h, spp):
        reset(w, h, spp)
        sky((0.003, 0.004, 0.010))
        R = np.random.default_rng(11)
        bark = rough_stone("bark", (0.085, 0.045, 0.026), 14.0)
        gold = emission("sap", GOLD, 9.0)
        vein, self.vein = molten("vein", (1.0, 0.62, 0.18), (0.7, 0.25, 0.04), 0.8)
        tints = ((0.70, 0.45, 1.0), (0.95, 0.88, 0.75), (1.0, 0.42, 0.16), (0.30, 0.70, 1.0), (0.45, 0.85, 0.30), (1.0, 0.70, 0.12))
        spots = ((-3.3, 0.5, 0.75), (-2.05, -0.55, 0.35), (-0.72, -0.1, 0.72), (0.72, -0.5, 0.30), (2.0, 0.1, 0.70), (3.25, 0.6, 0.45))
        self.roots, self.worlds = [], []
        for i, ((x, y, z), tint) in enumerate(zip(spots, tints)):
            a = self.LAMP + Vector((0.16 * math.copysign(1, x) * min(1, abs(x)), 0, -0.62))
            pts = []
            for k in range(41):
                u = k / 40
                p = Vector((a.x + (x - a.x) * u ** 1.5, a.y + (y - a.y) * u, a.z + (z + 0.42 - a.z) * u ** 0.85))
                wob = math.sin(math.pi * u) * 0.12
                pts.append(p + Vector((wob * math.sin(7 * u + i), wob * math.cos(5 * u + 2 * i), 0)))
            thick = [0.13 - 0.075 * k / 40 + 0.012 * math.sin(k * 1.7 + i) for k in range(41)]
            tube(f"root{i}", pts, thick, bark, 14)
            front = [p + Vector((0, -r * 0.98, 0)) for p, r in zip(pts, thick)]
            tube(f"vein{i}", front, [0.014] * 41, vein, 8)
            for k in range(6):  # small roots that go nowhere
                j = int(R.integers(8, 36))
                d = Vector((R.uniform(-0.5, 0.5), R.uniform(-0.2, 0.3), R.uniform(-0.5, -0.1)))
                tube(f"hair{i}.{k}", [pts[j], pts[j] + d * 0.5 + Vector((0.05, 0, 0)), pts[j] + d], [0.03, 0.018, 0.004], bark, 8)
            beads = [ghost(ball(f"bead{i}.{k}", 0.05, gold, seg=16)) for k in range(4)]
            self.roots.append((front, beads, 0.09 * i))
            # the world at its end: a small round land that glows from inside
            wm, power = molten(f"world{i}", tuple(0.34 * c for c in tint), tuple(0.03 * c for c in tint), 0.4, 0.8)
            ball(f"world{i}", 0.40, wm, (x, y, z), (1, 1, 0.94), 48)
            land = rough_stone(f"land{i}", tuple(0.22 * c + 0.01 for c in tint), 6.0)
            for k in range(7):
                th, ph = R.uniform(0, TAU), R.uniform(0.2, 1.3)
                n = Vector((math.cos(th) * math.sin(ph), math.sin(th) * math.sin(ph) - 0.15, math.cos(ph)))
                h_ = ball(f"hill{i}.{k}", R.uniform(0.07, 0.13), land, tuple(Vector((x, y, z)) + n * 0.37), (1, 1, 0.8), 16)
            for k in range(16):  # the windows of the ones who live there, lit by it
                th, ph = R.uniform(math.pi * 1.1, math.pi * 1.9), R.uniform(0.7, 2.2)
                n = Vector((math.cos(th) * math.sin(ph), math.sin(th) * math.sin(ph), 0.94 * math.cos(ph)))
                ghost(ball(f"window{i}.{k}", 0.011, gold, tuple(Vector((x, y, z)) + n * 0.402), seg=8))
            l = bpy.data.lights.new(f"world.light{i}", "POINT")
            l.color, l.shadow_soft_size = tint, 0.3
            o = bpy.data.objects.new(l.name, l)
            bpy.context.scene.collection.objects.link(o)
            o.location = (x, y - 0.7, z + 0.2)
            self.worlds.append((power, l))
        # the lamp: a round glass in a brass cage, gold inside
        brass = principled("brass", (0.62, 0.40, 0.16), 0.28, metal=1.0)
        L = self.LAMP
        ghost(ball("lamp.glass", 0.60, glint_glass("lamp.glass"), tuple(L), seg=64))
        for k in range(6):
            a = TAU * k / 6  # no bar in front of the one inside
            tube(f"cage{k}", [tuple(L + Vector((0.63 * math.sin(p) * math.cos(a), 0.63 * math.sin(p) * math.sin(a), 0.63 * math.cos(p)))) for p in np.linspace(0.25, math.pi - 0.25, 24)], [0.018] * 24, brass, 8)
        for z, r in ((0.60, 0.26), (-0.60, 0.30)):
            o = lathe("lamp.cap", [(0, 0.08), (r, 0.05), (r + 0.03, 0), (r, -0.06), (0, -0.08)], brass, 40)
            o.location = L + Vector((0, 0, z))
        back, self.back = molten("lamp.gold", (1.0, 0.60, 0.18), (0.16, 0.04, 0.005), 1.6, 0.25)
        ghost(ball("lamp.back", 0.42, back, tuple(L + Vector((0, 0.16, 0))), (1, 0.5, 1), 48))  # the light behind it
        # the one inside: small, round, blue, sitting; two eyes and nothing more
        self.it = empty("it", None, tuple(L + Vector((0, -0.10, -0.13))))
        skin, self.skin = molten("it.skin", (0.03, 0.11, 0.30), (0.20, 0.62, 1.0), 1.3)
        # sitting, its arms round its knees, the head low between them
        ghost(fused("it.body", [((0, 0.02, -0.06), (0, 0.0, 0.03), 0.135, 0.115), ((0, -0.02, 0.15), (0, -0.02, 0.17), 0.125, 0.12)]
                    + [((x * 0.09, -0.06, -0.12), (x * 0.075, -0.14, 0.0), 0.048, 0.045) for x in (-1, 1)]
                    + [((x * 0.12, -0.02, 0.05), (x * 0.03, -0.17, -0.02), 0.036, 0.032) for x in (-1, 1)], skin, 0.012, self.it))
        em = emission("it.eye", (0.80, 0.95, 1.0), 6.0)
        self.eye = em.node_tree.nodes["Emission"].inputs[1]
        self.eyes = [ghost(ball(f"it.eye{k}", 0.024, em, (x, -0.150, 0.165), (1, 0.4, 1.25), 16, self.it)) for k, x in enumerate((-0.055, 0.055))]
        self.lamp = bpy.data.lights.new("lamp.light", "POINT")
        self.lamp.color, self.lamp.shadow_soft_size = (1.0, 0.75, 0.35), 0.4
        lo = bpy.data.objects.new("lamp.light", self.lamp)
        bpy.context.scene.collection.objects.link(lo)
        lo.location = L + Vector((0, -0.9, -0.2))
        lo.visible_glossy = False  # no white disc on the glass
        self.specks = []
        for i in range(36):
            o = ghost(ball(f"speck{i}", 0.010, gold, seg=8))
            self.specks.append((o, R.uniform(-3.5, 3.5), R.uniform(-1.5, 2.5), R.uniform(0, 5), R.uniform(0.1, 0.3), R.random() * TAU))
        self.lights = [
            (area("rim", (3.5, 3.0, 4.0), (0, 0, 2.0), 4.0, (0.35, 0.50, 1.0), 420), 420),
            (area("rim2", (-3.5, 2.5, 3.0), (0, 0, 1.8), 4.0, (0.30, 0.65, 0.55), 300), 300),
            (area("fill", (-1.0, -5.0, 2.5), (0, 0, 1.6), 4.0, (0.55, 0.60, 0.8), 70), 70),
        ]
        for l, _ in self.lights:
            l.visible_camera = l.visible_glossy = False
        self.cam = camera((0.4, -6.2, 1.5), (0, 0, 1.6), 32, 4.0, 6.0)

    def pose(self, t):
        for i, (path_, beads, off) in enumerate(self.roots):
            for k, o in enumerate(beads):
                u = (t * 0.42 + k / len(beads) + off) % 1.0
                j = u * (len(path_) - 1)
                a = int(j)
                o.location = path_[a].lerp(path_[min(a + 1, len(path_) - 1)], j - a) + Vector((0, -0.02, 0))
                s = min(1.0, 6 * u, 8 * (1 - u))
                o.scale = (0.7 * s, 0.7 * s, 1.5 * s)
            power, l = self.worlds[i]
            hitting = max(bump((t * 0.42 + k / len(beads) + off) % 1.0, 0.88, 1.0) for k in range(len(beads)))
            power.default_value = 0.7 + 0.12 * t + 0.5 * hitting  # the worlds grow brighter
            l.energy = 5 + 1.2 * t + 7 * hitting
        # the one in the lamp: each wave takes a little
        left = 1 - ramp(t, 2.6, 5.2)
        beat = 0.5 + 0.5 * math.cos(TAU * 0.42 * 4 * t)
        self.skin.default_value = 0.35 + 1.25 * left * (0.8 + 0.2 * beat)
        self.eye.default_value = 1.2 + 5.5 * left
        lids = 1 - bump(t, 3.0, 3.25) - 0.62 * ramp(t, 4.3, 5.0)
        for e in self.eyes:
            e.scale = (1, 0.4, max(0.05, 1.25 * lids))
        self.it.rotation_euler = (0.10 + 0.22 * (1 - left), 0, 0.06 * math.sin(t))
        self.it.scale = (1, 1, 1 - 0.06 * (1 - left))
        self.back.default_value = 0.85 + 0.2 * beat
        self.lamp.energy = 22 + 5 * beat
        for o, x, y, z0, speed, ph in self.specks:
            o.location = (x + 0.12 * math.sin(t + ph), y, (z0 - speed * t) % 5.0)
        dark = ramp(t, 5.0, 5.8)
        for l, power in self.lights:
            l.data.energy = power * (1 - dark)
        up = ramp(t, 0.9, 3.1, glide)
        g = glide(t / self.LEN)
        aim(self.cam, (0.4 - 0.25 * up, -6.2 + 3.55 * up + 0.3 * (1 - g), 1.5 + 2.65 * up), (0.72 * up, 0.0, 1.55 + 2.62 * up))  # the lamp at the left, room for the words beside it
        self.cam.data.dof.focus_distance = 6.2 - 3.6 * up

    def exposure(self, t):
        return ramp(t, 0.0, 0.6) * (1 - ramp(t, 5.6, 6.0))


FAMILY_COLS = ((0.33, 0.77, 0.14), (0.46, 0.26, 1.0), (0.90, 0.80, 0.65), (1.0, 0.32, 0.07), (0.21, 0.69, 1.0), (1.0, 0.62, 0.05))


class Door:
    """Chapter 7 (after Eclipse): an old recording. Six families, one of each, push the great door of the lighthouse shut.
    Inside, small and blue, one family still waves: it thinks this is a game. The door closes. Three knocks. Nobody speaks."""
    LEN = 7.0
    SHUT = 4.1
    KNOCKS = (4.95, 5.4, 5.85)

    def __init__(self, w, h, spp):
        reset(w, h, spp)
        sky((0.003, 0.004, 0.008))
        stone_m = rough_stone("wall.stone", (0.075, 0.070, 0.085), 5.0)
        mesh("ground", [(-10, -9, 0), (10, -9, 0), (10, 9, 0), (-10, 9, 0)], [(0, 1, 2, 3)], rough_stone("ground.stone", (0.045, 0.042, 0.050), 3.0), smooth=False)
        W, H = 1.3, 2.35  # half width of the doorway, and where its arch begins
        # the wall: blocks beside the opening and over the arch
        for sx in (-1, 1):
            box("wall", (3.2, 0.3, 3.4), stone_m, (sx * (W + 3.2), 0.3, 3.4))
            for k in range(7):
                box("block", (0.2, 0.36, 0.155), stone_m, (sx * (W + 0.16 + 0.05 * (k % 2)), 0.25, 0.17 + 0.335 * k))
        n = 24
        arch = [(W * math.cos(math.pi * k / n), H + W * 0.8 * math.sin(math.pi * k / n)) for k in range(n + 1)]
        vs = [(x, 0.0, z) for x, z in arch] + [(x, 0.0, 6.8) for x, _ in arch]
        mesh("over", vs, [(k, k + 1, n + 2 + k, n + 1 + k) for k in range(n)], stone_m, smooth=False)
        for k in range(9):
            a = math.pi * (k + 0.5) / 9
            box("arch", (0.2, 0.36, 0.2), stone_m, ((W + 0.13) * math.cos(a), 0.25, H + (W * 0.8 + 0.13) * math.sin(a))).rotation_euler = (0, math.pi / 2 - a, 0)
        # the room behind: dark, with a blue light in it
        inner = principled("inner", (0.10, 0.12, 0.18), 0.8)
        mesh("back", [(-3, 4.5, 0), (3, 4.5, 0), (3, 4.5, 5), (-3, 4.5, 5)], [(0, 1, 2, 3)], inner, smooth=False)
        self.inside = area("inside", (0, 3.6, 3.2), (0, 0.4, 0.4), 1.6, HUSH, 0)
        self.crack_l = area("crack", (0, 0.35, 1.3), (0, -4, 0.6), 0.5, HUSH, 0)
        for l in (self.inside, self.crack_l):
            l.visible_camera = False
        # two leaves of old wood with brass bands
        wood = principled("wood", (0.085, 0.040, 0.022), 0.6)
        brass = principled("brass", (0.62, 0.40, 0.16), 0.32, metal=1.0)
        self.leaves = []
        for sx in (-1, 1):
            e = empty("leaf", None, (sx * W, -0.02, 0))
            m = 14
            top = [(-sx * W * k / m, H + W * 0.8 * math.sqrt(max(0.0, 1 - (1 - k / m) ** 2))) for k in range(m + 1)]
            vs = [(x, y, z) for y in (-0.06, 0.06) for x, zt in top for z in (0.02, zt)]
            q = 2 * (m + 1)
            fs = [f for k in range(m) for f in ((2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1), (q + 2 * k, q + 2 * k + 1, q + 2 * k + 3, q + 2 * k + 2), (2 * k + 1, 2 * k + 3, q + 2 * k + 3, q + 2 * k + 1))]
            fs += [(q - 2, 2 * q - 2, 2 * q - 1, q - 1), (0, 1, q + 1, q)]
            mesh("leaf.wood", vs, fs, wood, smooth=False, parent=e)
            for y in (-0.075, 0.075):
                for z in (0.45, 1.35, 2.2):
                    box("band", (W * 0.47, 0.018, 0.055), brass, (-sx * W * 0.5, y, z), e)
                    for k in range(4):
                        ball("stud", 0.034, brass, (-sx * W * (0.14 + 0.24 * k), y * 1.3, z), seg=12, parent=e)
                tube("ring", [(-sx * W * 0.86 + 0.09 * math.cos(a), y * 1.6, 1.12 + 0.09 * math.sin(a)) for a in np.linspace(0, TAU, 25)], [0.016] * 25, brass, 8, parent=e, caps=False, across=(0, 1, 0))
            self.leaves.append((sx, e))
        self.W = W
        # the six, seen from behind: a round one of each family, told apart by its head
        self.six = []
        for i, col in enumerate(FAMILY_COLS):
            sx = -1 if i < 3 else 1
            e = empty(f"family{i}", None, (0, 0, 0))
            m = principled(f"family{i}", tuple(0.75 * c for c in col), 0.35, coat=0.5)
            d = principled(f"family.dark{i}", tuple(0.28 * c for c in col), 0.5)
            ball("body", 0.33, m, (0, 0, 0.42), (1, 0.95, 1.08), 40, e)
            for s in (-1, 1):
                ball("foot", 0.1, d, (0.14 * s, -0.02, 0.07), (0.9, 1.3, 0.7), 20, e)
                tube("arm", [(0.26 * s, 0.08, 0.5), (0.27 * s, 0.24, 0.6), (0.2 * s, 0.38, 0.66)], [0.07, 0.062, 0.075], d, 12, e)
            if i == 0:
                tube("leaf", [(0, 0, 0.74), (0.03, 0, 0.95), (0.16, 0, 1.08)], [0.03, 0.06, 0.008], m, 12, e, flat=0.5)
            elif i == 1:
                for s in (-1, 1):
                    tube("horn", [(0.14 * s, 0, 0.7), (0.24 * s, 0, 0.88), (0.2 * s, 0, 1.0)], [0.06, 0.045, 0.006], d, 12, e)
            elif i == 2:
                tube("cap", [(0, 0, 0.66), (0.02, -0.04, 0.9), (0.2, -0.08, 1.0), (0.34, -0.08, 0.84)], [0.27, 0.15, 0.08, 0.03], principled("cap", (0.3, 0.32, 0.75), 0.8), 20, e)
                ball("bobble", 0.06, m, (0.35, -0.08, 0.8), seg=16, parent=e)
            elif i == 3:
                fl = principled("flame", (1.0, 0.45, 0.1), 0.5, emit=(1.0, 0.35, 0.06), power=1.2)
                for x, z in ((-0.12, 0.92), (0.02, 1.08), (0.14, 0.9)):
                    tube("flame", [(x, 0, 0.66), (x + 0.03, 0, (0.66 + z) / 2), (x, 0, z)], [0.08, 0.06, 0.005], fl, 12, e)
            elif i == 4:
                for s in (-1, 1):
                    tube("aerial", [(0.1 * s, 0, 0.72), (0.2 * s, 0, 0.88), (0.13 * s, 0, 0.92), (0.24 * s, 0, 1.08)], [0.02] * 4, d, 8, e)
                    ball("tip", 0.04, m, (0.24 * s, 0, 1.1), seg=14, parent=e)
            else:
                gold = principled("crown", (1.0, 0.72, 0.2), 0.25, metal=0.6, emit=(1.0, 0.6, 0.1), power=0.5)
                lathe("crown", [(0.2, 0.0), (0.22, 0.1), (0.2, 0.1), (0.18, 0.0)], gold, 40, parent=e).location = (0, 0, 0.72)
                for k in range(6):
                    a = TAU * k / 6
                    tube("point", [(0.21 * math.cos(a), 0.21 * math.sin(a), 0.8), (0.23 * math.cos(a), 0.23 * math.sin(a), 0.96)], [0.045, 0.004], gold, 8, e)
            self.six.append((sx, i % 3, e, i * 1.3))
        # the one inside: plain, round, small, with a smile, and an arm that waves
        self.small = empty("small", None, (0.0, 1.5, 0.0))
        skin = principled("small.skin", (0.10, 0.22, 0.42), 0.4, emit=HUSH, power=0.12)
        ball("small.body", 0.36, skin, (0, 0, 0.45), (1, 0.95, 1.05), 40, self.small)
        lit = emission("small.face", (0.75, 0.93, 1.0), 5.0)
        for s in (-1, 1):
            ghost(ball("small.eye", 0.05, lit, (0.12 * s, -0.33, 0.54), (1, 0.5, 1.25), 20, self.small))
            ball("small.foot", 0.1, skin, (0.15 * s, -0.03, 0.07), (0.9, 1.3, 0.7), 20, self.small)
        ghost(tube("small.smile", [(0.15 * math.sin(a), -0.345 - 0.012 * math.cos(a), 0.44 - 0.09 * math.cos(a)) for a in np.linspace(-1.15, 1.15, 17)], [0.016] * 17, lit, 8, self.small))
        self.wave = empty("small.arm", self.small, (0.3, -0.05, 0.56))
        tube("small.arm", [(0, 0, 0), (0.1, -0.04, 0.16), (0.13, -0.06, 0.36)], [0.065, 0.055, 0.07], skin, 12, self.wave)
        ball("small.hand", 0.085, skin, (0.13, -0.06, 0.4), seg=20, parent=self.wave)
        tube("small.arm2", [(-0.3, -0.05, 0.52), (-0.4, -0.1, 0.4), (-0.42, -0.16, 0.28)], [0.065, 0.055, 0.07], skin, 12, self.small)
        self.lights = [
            (area("lantern", (-3.4, -4.6, 3.6), (0, -0.6, 0.8), 1.4, (1.0, 0.68, 0.36), 290), 290),
            (area("moon", (4.2, -3.0, 5.2), (0.2, -0.4, 1.0), 2.4, (0.5, 0.6, 1.0), 170), 170),
        ]
        for l, _ in self.lights:
            l.visible_camera = l.visible_glossy = False
        self.dust = [(ghost(ball(f"dust{k}", 0.012, emission(f"dust{k}", (0.7, 0.75, 0.9), 0.5), seg=8)), 2.6 * math.sin(2.4 * k), 0.4 + 0.27 * k % 1.0) for k in range(24)]
        self.cam = camera((0.55, -6.4, 1.75), (0, 0, 1.25), 34, 4.5, 6.0)

    def pose(self, t):
        # the leaves: nearly shut, a stop (somebody there is not sure), then shut
        a = math.radians(keys(t, [(0.0, 76), (0.5, 74), (2.7, 24), (3.25, 21), (self.SHUT, 0)]))
        hit = sum(bump(t, k, k + 0.16) for k in self.KNOCKS)
        for sx, e in self.leaves:
            e.rotation_euler = (0, 0, sx * a)
            e.location.y = -0.02 - 0.02 * hit
        doubt = bump(t, 2.55, 3.5)
        startled = ramp(t, self.KNOCKS[0], self.KNOCKS[0] + 0.25)
        away = ramp(t, self.SHUT + 0.15, self.SHUT + 0.6)
        for sx, j, e, ph in self.six:
            r = 0.3 + 0.4 * j
            push = 0.52 + 0.45 * away + 0.12 * startled
            x = sx * (self.W - r * math.cos(a)) + sx * math.sin(a) * push
            y = -r * math.sin(a) - math.cos(a) * push - 0.1 * (j % 2)
            step = abs(math.sin(5.5 * t + ph)) * (1 - ramp(t, self.SHUT - 0.1, self.SHUT + 0.1)) * (1 - 0.8 * doubt)
            e.location = (x, y, 0.035 * step + 0.05 * bump(t, self.KNOCKS[0], self.KNOCKS[0] + 0.3))
            e.rotation_euler = (-0.20 * (1 - away) + 0.05 * step, 0, sx * a + (sx * -0.5 * doubt if j == 2 else 0))
        # the small one waves, both feet hopping, right until the gap is gone
        self.wave.rotation_euler = (0, 0.55 * math.sin(9.5 * t), 0)
        self.small.location = (0.0, 1.45 - 0.35 * ramp(t, 1.0, 3.4), 0.05 * abs(math.sin(4.7 * t)))
        gap = math.sin(a) ** 0.5
        self.inside.data.energy = 260 * (0.25 + 0.75 * gap)
        self.crack_l.data.energy = 26 * gap
        for o, x, z in self.dust:
            k = max(0.0, t - self.KNOCKS[0])
            o.location = (x * 0.5, -0.15 - 0.1 * abs(math.sin(x * 5)), max(0.0, 3.2 * z - 0.55 * k * (1 + 0.5 * math.sin(3 * x))))
            hide(o, k <= 0)
        for l, power in self.lights:
            l.data.energy = power
        near = ramp(t, 0.0, 4.2, glide)
        shake = 0.012 * hit
        aim(self.cam, (0.55 - 0.4 * near, -6.4 + 1.0 * near, 1.75 - 0.2 * near + shake), (0, 0, 1.2 - 0.32 * near + shake))
        self.cam.data.dof.focus_distance = 6.2 - 0.6 * near

    def exposure(self, t):
        flick = 1 + 0.05 * math.sin(t * 47) * math.sin(t * 13)
        return 1.5 * flick * ramp(t, 0.1, 0.7) * (1 - ramp(t, 6.4, 6.95))

    def treat(self, a, t):
        """An old recording: the colours have faded, the edges are worn, now and then a scratch runs down."""
        h, w = a.shape[:2]
        grey = a.mean(-1, keepdims=True)
        blue = np.clip((a[..., 2:3] - a[..., 0:1]) * 3, 0, 1)  # the blue inside is the one colour that has not faded
        faded = (0.45 * a + 0.55 * grey) * np.array([1.06, 0.98, 0.84], np.float32)
        a = faded * (1 - blue) + a * blue
        R = np.random.default_rng(int(t * 12))
        a = a + R.normal(0, 0.018, (h, w, 1)).astype(np.float32)
        if R.random() < 0.45:
            x = int(R.integers(0, w - 3))
            a[:, x:x + max(1, w // 900)] += 0.07
        y, x = np.mgrid[0:h, 0:w]
        far = np.maximum(np.abs(x / w - 0.5), np.abs(y / h - 0.5)) * 2
        return np.clip(a * (1 - 0.5 * np.clip((far - 0.86) / 0.14, 0, 1))[..., None], 0, 1)


class Key:
    """Chapter 8 (after the Hollow King): his empty armour lies on black glass. The six relics rise, circle, and click one by
    one into the ring of a key. It turns by itself, and points at a far light. Glim, very quietly (drawn by the game):
    "We're almost home.". In the black glass under him his reflection smiles first."""
    LEN = 16.0
    HUB = Vector((0.0, 0.0, 1.75))
    CLICK = (6.0, 6.55, 7.1, 7.65, 8.2, 8.75)

    def __init__(self, w, h, spp):
        reset(w, h, spp)
        sky((0.002, 0.003, 0.008))
        glass = principled("black.glass", (0.006, 0.007, 0.012), 0.07, coat=0.5)
        mesh("glass", [(-40, -12, 0), (40, -12, 0), (40, 70, 0), (-40, 70, 0)], [(0, 1, 2, 3)], glass, smooth=False)
        R = np.random.default_rng(4)
        steel = principled("steel", (0.32, 0.35, 0.44), 0.34, metal=1.0)
        # the empty helmet, on its side, and his plates around it
        he = empty("helmet", None, (-1.75, 0.8, 0.36))
        he.rotation_euler = (0.5, 1.15, 0.5)
        lathe("helmet", [(0.36, -0.36), (0.42, -0.1), (0.40, 0.14), (0.28, 0.34), (0.0, 0.42)], steel, 40, 0.65, TAU - 0.65, he).rotation_euler = (0, 0, -math.pi / 2)
        for s in (-1, 1):
            tube("horn", [(0.34 * s, 0, 0.2), (0.6 * s, 0, 0.34), (0.68 * s, 0, 0.62), (0.56 * s, 0, 0.8)], [0.09, 0.07, 0.045, 0.006], steel, 14, he)
        for i, col in enumerate(FAMILY_COLS):
            a = 0.5 + i * 1.03
            m = principled(f"plate{i}", tuple(0.5 * c for c in col), 0.25, metal=0.8)
            p = Boulder(40 + i, (0, 0, 0), (0.42, 0.30, 0.09), 24).mesh(f"plate{i}", m, 40)
            p.location = (2.5 * math.cos(a) + (0.5 if i == 1 else 0), 0.9 + 1.5 * math.sin(a), 0.09)
            p.rotation_euler = (R.uniform(-0.12, 0.12), R.uniform(-0.12, 0.12), a)
        gold = principled("gold", (1.0, 0.66, 0.22), 0.18, metal=1.0, emit=(1.0, 0.6, 0.2), power=0.0)
        self.gold = gold.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
        brass = principled("brass", (0.8, 0.52, 0.2), 0.22, metal=1.0)
        self.relics = []
        for i in range(6):
            e = empty(f"relic{i}", None, (0, 0, 0))
            l = bpy.data.lights.new(f"relic.light{i}", "POINT")
            l.color, l.shadow_soft_size = FAMILY_COLS[(2, 1, 3, 4, 0, 5)[i]], 0.12
            o = bpy.data.objects.new(l.name, l)
            bpy.context.scene.collection.objects.link(o)
            o.parent, o.location = e, (0, -0.35, 0.1)
            o.visible_glossy = False
            self.relics.append((e, l))
        e = [r[0] for r in self.relics]
        # Dream Jar
        lathe("jar", [(0.0, -0.17), (0.12, -0.17), (0.15, -0.1), (0.15, 0.06), (0.09, 0.13), (0.09, 0.17)], glint_glass("jar.glass"), 40, parent=e[0])
        ball("jar.dream", 0.09, emission("jar.dream", (0.62, 0.52, 1.0), 2.4), (0, 0, -0.04), seg=24, parent=e[0])
        lathe("jar.cork", [(0, 0.15), (0.085, 0.15), (0.095, 0.24), (0, 0.24)], principled("cork", (0.35, 0.18, 0.08), 0.9), 24, parent=e[0])
        # Brass Latch
        box("latch", (0.19, 0.035, 0.11), brass, (0, 0, 0), e[1])
        tube("latch.bolt", [(-0.16, -0.06, 0), (0.12, -0.06, 0), (0.24, -0.06, 0.02), (0.27, -0.06, 0.11)], [0.032] * 4, brass, 14, e[1])
        ball("latch.eye", 0.035, emission("latch.eye", (0.6, 0.35, 1.0), 3.0), (-0.1, -0.075, 0.06), seg=14, parent=e[1])
        # Ember Heart
        hm, self.ember = molten("ember", (1.0, 0.22, 0.05), (0.4, 0.02, 0.01), 3.0)
        q = lathe("ember", [(0.0, -0.2), (0.10, -0.06), (0.13, 0.05), (0.07, 0.15), (0.0, 0.19)], hm, 7, parent=e[2])
        for f in q.data.polygons:
            f.use_smooth = False
        # Power Cartridge
        box("cart", (0.15, 0.045, 0.17), principled("cart", (0.10, 0.06, 0.32), 0.3, coat=0.8), (0, 0, 0), e[3])
        box("cart.label", (0.11, 0.008, 0.08), emission("cart.label", (0.21, 0.92, 0.80), 1.7), (0, -0.05, 0.05), e[3])
        # Root Seed
        ball("seed", 0.13, principled("seed", (0.34, 0.15, 0.05), 0.45, coat=0.5), (0, 0, -0.03), (0.85, 0.85, 1.2), 28, e[4])
        leaf = principled("seed.leaf", (0.12, 0.55, 0.08), 0.5, emit=(0.3, 0.9, 0.2), power=0.5)
        for s in (-1, 1):
            tube("seed.leaf", [(0, 0, 0.1), (0.05 * s, 0, 0.2), (0.17 * s, 0, 0.26)], [0.015, 0.05, 0.005], leaf, 12, e[4], flat=0.5)
        # Crown Lens
        lathe("lens.rim", [(0.13, -0.025), (0.17, -0.025), (0.17, 0.025), (0.13, 0.025)], gold, 40, parent=e[5]).rotation_euler = (math.pi / 2, 0, 0)
        ball("lens.glass", 0.135, emission("lens.glass", (1.0, 0.85, 0.5), 0.9), (0, 0, 0), (1, 0.2, 1), 28, e[5])
        for x in (-0.1, 0, 0.1):
            tube("lens.point", [(x, 0, 0.14), (x * 1.3, 0, 0.29 if x == 0 else 0.24)], [0.03, 0.003], gold, 8, e[5])
        # the key: a ring for the six, then a stem with teeth that grows out of it
        self.key = empty("key", None, tuple(self.HUB))
        self.bow = lathe("bow", [(0.40, -0.05), (0.52, -0.05), (0.55, 0.0), (0.52, 0.05), (0.40, 0.05), (0.37, 0.0), (0.40, -0.05)], gold, 72, parent=self.key)
        self.bow.rotation_euler = (math.pi / 2, 0, 0)
        self.stem = empty("stem", self.key, (0.5, 0, 0))
        tube("stem", [(0, 0, 0), (1.35, 0, 0)], [0.065, 0.06], gold, 24, self.stem)
        for x, z in ((0.92, 0.24), (1.1, 0.34), (1.28, 0.27)):
            box("tooth", (0.055, 0.05, z / 2), gold, (x, 0, -z / 2), self.stem)
        ball("stem.end", 0.09, gold, (1.38, 0, 0), seg=24, parent=self.stem)
        self.flash = bpy.data.lights.new("flash", "POINT")
        self.flash.color, self.flash.shadow_soft_size = (1.0, 0.78, 0.42), 0.3
        fl = bpy.data.objects.new("flash", self.flash)
        bpy.context.scene.collection.objects.link(fl)
        fl.location = self.HUB + Vector((0, -0.7, 0))
        # Glim, and the face that only the black glass shows
        gm, self.glim_core = molten("glim", (1.0, 0.74, 0.26), (1.0, 0.40, 0.06), 1.3)
        dark = principled("glim.eye", (0.03, 0.015, 0.004), 0.6)
        blue = emission("under.face", (0.7, 0.92, 1.0), 6.0)
        self.under_face = blue.node_tree.nodes["Emission"].inputs[1]
        self.glims = []
        for k in range(2):
            g = empty(f"glim{k}", None, (0, 0, 0))
            if k == 0:
                ball("glim.body", 0.17, gm, seg=40, parent=g)
            eyes = [ball("glim.eye", 0.023, dark if k == 0 else blue, (0.062 * s, -0.158, 0.03), (1, 0.6, 1.3), 16, g) for s in (-1, 1)]
            smile = tube("glim.smile", [(0.062 * math.sin(a), -0.168, -0.035 - 0.032 * math.cos(a)) for a in np.linspace(-1.2, 1.2, 15)], [0.0095] * 15, dark if k == 0 else blue, 8, g)
            for o in (*eyes, smile):
                ghost(o)
                if k == 0:
                    o.visible_glossy = False
                else:
                    o.visible_camera = False  # only the glass shows it
            self.glims.append((g, eyes, smile))
        self.gl = bpy.data.lights.new("glim.light", "POINT")
        self.gl.color, self.gl.shadow_soft_size = GOLD, 0.15
        o = bpy.data.objects.new("glim.light", self.gl)
        bpy.context.scene.collection.objects.link(o)
        o.parent, o.location = self.glims[0][0], (0, -0.4, 0.1)
        o.visible_glossy = fl.visible_glossy = False
        # far away over the glass, the lighthouse: a thin dark tower with one light
        T = empty("tower", None, (3.2, 42, 0))
        tm = principled("tower", (0.020, 0.022, 0.040), 0.9, emit=(0.10, 0.14, 0.30), power=0.12)
        lathe("tower", [(1.6, 0), (1.05, 7.0), (1.3, 7.1), (1.3, 7.3), (0.75, 7.3)], tm, 32, parent=T)
        lathe("tower.cap", [(1.0, 8.6), (0.5, 9.3), (0, 9.7)], tm, 32, parent=T)
        self.far = glow_disc("far", (0.75, 0.86, 1.0), 0.0, 3.6)
        self.far.location = (3.2, 40.5, 8.0)
        self.far_lamp = ball("far.lamp", 0.6, emission("far.lamp", (0.85, 0.93, 1.0), 6.0), (3.2, 42, 8.0), seg=24)
        star = emission("star", (0.75, 0.82, 1.0), 2.2)
        for k in range(90):
            ghost(ball(f"star{k}", R.uniform(0.02, 0.055), star, (R.uniform(-34, 34), 58, R.uniform(1.5, 26)), seg=6))
        self.lights = [
            (area("cool", (-3.6, 2.4, 3.4), (0, 0.4, 0.8), 2.5, (0.45, 0.55, 1.0), 620), 620),
            (area("warm", (3.0, -3.4, 3.0), (0, 0, 1.2), 2.2, (1.0, 0.75, 0.5), 300), 300),
        ]
        for l, _ in self.lights:
            l.visible_camera = l.visible_glossy = False
        self.cam = camera((0.0, -5.2, 1.0), (0, 0, 0.9), 34, 4.0, 5.0)

    def pose(self, t):
        turned = ramp(t, 9.4, 10.6, glide)  # the key turns to point into the distance
        done = ramp(t, 8.9, 9.4)
        gone = ramp(t, 10.4, 12.0, glide)
        base = self.HUB + Vector((-0.15 * done, 0, 0.05 * math.sin(1.3 * t)))
        # it lies on its side, then swings round toward the far light, and floats ahead a little
        self.key.location = base + Vector((0.95 * gone, 1.7 * gone, -0.35 * gone))
        self.key.rotation_euler = (0.5 * bump(t, 9.4, 10.6), 0, 1.05 * turned)
        bow = ramp(t, 5.0, 5.9, pop)
        self.bow.scale = (max(0.001, bow),) * 3
        hide(self.bow, bow <= 0.01)
        out = ramp(t, 8.95, 9.45, pop)
        self.stem.scale = (max(0.001, out), 1, 1)
        for o in self.stem.children:
            hide(o, out <= 0.01)
        for i, (e, l) in enumerate(self.relics):
            a0 = math.pi / 2 - TAU * i / 6
            rise = ramp(t, 0.8 + 0.28 * i, 2.6 + 0.28 * i, glide)
            spin = 0.75 * max(0.0, t - 1.6)
            a = a0 + spin * 0.55
            low = Vector((1.7 * math.cos(a0 + 0.3), 0.2 + 0.7 * math.sin(a0 + 0.3), 0.2))
            high = self.HUB + Vector((1.45 * math.cos(a), 0.55 * math.sin(a), 0.62 * math.sin(a) - 0.05 + 0.06 * math.sin(2 * t + i)))
            at = low.lerp(high, rise)
            c = self.CLICK[i]
            snap = max(0.0, min(1.0, (t - c + 0.5) / 0.5)) ** 3
            seat = self.key.location + self.key.rotation_euler.to_matrix() @ Vector((0.46 * math.cos(a0), -0.09, 0.46 * math.sin(a0)))
            e.location = at.lerp(seat, snap)
            loose = 1 - snap
            e.rotation_euler = (0.25 * math.sin(1.1 * t + i) * loose, 0.2 * math.sin(0.9 * t + 2 * i) * loose, 0.7 * math.sin(0.7 * t + i) * loose * rise + self.key.rotation_euler.z * snap)
            e.scale = (1.35 * (1 - 0.45 * snap),) * 3
            click = bump(t, c - 0.04, c + 0.4)
            l.energy = 3 + 9 * rise * (1 - 0.6 * snap) + 45 * click
        self.ember.default_value = 2.2 + 1.8 * abs(math.sin(3.6 * t))
        self.gold.default_value = 0.05 + 0.35 * done + 1.6 * bump(t, 8.9, 9.9)
        self.flash.energy = 260 * bump(t, 8.85, 9.8)
        # Glim comes from below the picture's edge when the key is whole, and looks where it points; then at us
        come = ramp(t, 9.9, 11.6, glide)
        g, eyes, smile = self.glims[0]
        gx = Vector((-1.5 + 0.55 * come, -1.5 + 0.35 * come, -0.06 + 0.38 * come + 0.025 * math.sin(2.1 * t)))
        hide_it = come <= 0.001
        look = 0.95 * (ramp(t, 11.0, 11.6) - ramp(t, 11.9, 12.5))
        first, late = ramp(t, 12.7, 13.4), ramp(t, 13.9, 14.7)  # the one in the glass smiles first
        for k, (gg, ee, ss) in enumerate(self.glims):
            gg.location = gx
            gg.scale = (1.35,) * 3
            gg.rotation_euler = (0, 0, look if k == 0 else look * (1 - first))
            for o in gg.children:
                if o.type == "MESH":
                    hide(o, hide_it)
            ss.scale = (0.55 + 0.6 * (late if k == 0 else first), 1, 0.25 + 0.95 * (late if k == 0 else first))
        self.gl.energy = 16 * come
        self.glim_core.default_value = 1.2 + 0.1 * math.sin(9 * t)
        set_glow(self.far, 0.55 * ramp(t, 9.2, 11.2) + 0.1)
        face_to(self.far, self.cam)
        for l, power in self.lights:
            l.data.energy = power * (1 - 0.55 * ramp(t, 9.5, 11.5))
        near = ramp(t, 0.0, 5.0, glide)
        tight = ramp(t, 5.0, 8.8, glide)
        wide = ramp(t, 9.6, 12.2, glide)
        x = -0.5 + 0.5 * near + 0.25 * tight - 0.35 * wide
        aim(self.cam, (x, -5.4 + 0.3 * near + 0.75 * tight - 1.45 * wide, 0.85 + 0.55 * near + 0.2 * tight - 0.7 * wide), (0.05 + 0.15 * tight - 0.25 * wide, 0, 0.75 + 0.75 * near + 0.15 * tight - 1.1 * wide))
        self.cam.data.dof.focus_distance = 5.3 - 0.8 * tight + 0.3 * wide

    def exposure(self, t):
        return ramp(t, 0.0, 0.9) * (1 - ramp(t, 15.2, 15.95))


FILMS = {"glass": Glass, "jar": Jar, "latch": Latch, "heart": Heart, "screen": Screen, "roots": Roots, "door": Door, "key": Key}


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


def render(films):
    which, out, w, h, spp, fps = sys.argv[1], sys.argv[2], *map(int, sys.argv[3:7])
    F = films[which]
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
        a = develop(a, exposure=film.exposure(t))
        if getattr(film, "treat", None):
            a = film.treat(a, t)
        Image.fromarray((a * 255 + 0.5).astype(np.uint8)).save(f"{out}/{i:05d}.jpg", quality=95)
    print("DONE", len(todo), "pictures", round((time.time() - start) / max(1, len(todo)), 2), "s each", flush=True)


if __name__ == "__main__":
    render(FILMS)
