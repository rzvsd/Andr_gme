"""The chapter-end films of LIGHTS OUT! (Razvan, 2026-12-28: one per chapter end, 5 to 7 seconds), in the look of the
intro film. The game only gets the finished videos (public/film/); the words over them are drawn by the game.

    python endings.py glass out 1280 592 8 24 [from to]    chapter 1: Gulp and the puddle of black glass (6 s)
    python endings.py jar out 1280 592 8 24 [from to]      chapter 2: the dark bubble from Boo's broken jar (6 s)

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


FILMS = {"glass": Glass, "jar": Jar}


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
