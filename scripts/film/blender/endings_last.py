"""The films at the end of chapters 9 and 10, and the true ending after level 110. They use sets that already exist: the great door of chapter 7 and the lamp room
of the opening film, so a player knows both places again.
python endings_last.py open|lit|dawn <outdir> <width> <height> <samples> <fps> [from to, in seconds]"""
import math
import sys
from endings import *
from endings import Door, render
from story import Story
from film import WIDE, SMILE, FROWN, SMIRK, FLAT, TOUCH, on_glass
from heroes import Eyes
from kit import BODY, on_body
from acting import soft_out, path, drift
from story import G
from world import WORLDS

BLUE = (0.34, 0.74, 1.0)


class Open(Door):
    """Chapter 9 (after the Keeper): the same door, thousands of years later. The Keeper has nobody left to guard it against.
    The key turns, blue light falls out, and Glim, who led us here, turns round to us. He is blue. He smiles from one side to
    the other, as the glass did in the opening film. "Thank you for playing with me." Then he goes in."""
    LEN = 16.0
    TURN, OPEN = 7.9, 8.7

    def __init__(self, w, h, spp):
        super().__init__(w, h, spp)
        for _, _, e, _ in self.six:
            for o in e.children_recursive:
                hide(o, True)
        for o in self.small.children_recursive:
            hide(o, True)
        # the Keeper: old, round, white beard, a captain's cap that has seen better days, a lantern beside him
        k = self.keeper = empty("keeper", None, (-1.72, -1.15, 0))
        coat = principled("keeper.coat", (0.035, 0.055, 0.13), 0.7)
        skin = principled("keeper.skin", (0.62, 0.50, 0.42), 0.6)
        white = principled("keeper.beard", (0.72, 0.72, 0.74), 0.9)
        brass = bpy.data.materials["brass"]
        ball("keeper.body", 0.46, coat, (0, 0, 0.5), (1, 0.95, 1.05), 40, k)
        self.head = empty("keeper.head", k, (0, -0.02, 0.82))
        ball("keeper.face", 0.36, skin, (0, -0.03, 0.08), (1.05, 0.95, 0.95), 40, self.head)
        for x, z, r in ((0, -0.26, 0.24), (-0.2, -0.13, 0.17), (0.2, -0.13, 0.17), (0, -0.44, 0.13), (-0.12, -0.34, 0.15), (0.12, -0.34, 0.15)):
            ball("keeper.beard", r, white, (x, -0.25, z + 0.08), (1, 0.65, 1.1), 24, self.head)
        for s in (-1, 1):
            tube("keeper.moustache", [(0, -0.40, 0.02), (0.13 * s, -0.40, 0.03), (0.27 * s, -0.34, -0.05)], [0.045, 0.06, 0.012], white, 12, self.head)
            tube("keeper.arm", [(0.38 * s, -0.05, 0.66), (0.5 * s, -0.16, 0.46), (0.44 * s, -0.3, 0.32)], [0.1, 0.085, 0.09], coat, 14, k)
            ball("keeper.hand", 0.09, skin, (0.43 * s, -0.33, 0.29), seg=20, parent=k)
            ball("keeper.foot", 0.13, principled("keeper.boot", (0.03, 0.02, 0.02), 0.5), (0.18 * s, -0.08, 0.08), (0.9, 1.35, 0.7), 20, k)
        ball("keeper.nose", 0.07, skin, (0, -0.41, 0.09), seg=20, parent=self.head)
        dark = principled("keeper.eye", (0.015, 0.012, 0.012), 0.2)
        self.keeper_eyes = [ball("keeper.eye", 0.042, dark, (0.13 * s, -0.355, 0.155), (1, 0.55, 1.25), 18, self.head) for s in (-1, 1)]
        lathe("keeper.cap", [(0.0, 0.32), (0.34, 0.29), (0.44, 0.2), (0.33, 0.1), (0.335, 0.02), (0.30, 0.02)], coat, 48, parent=self.head).location = (0, -0.02, 0.24)
        lathe("keeper.band", [(0.338, 0.03), (0.35, 0.03), (0.35, 0.09), (0.338, 0.09)], brass, 48, parent=self.head).location = (0, -0.02, 0.24)
        ball("keeper.visor", 0.24, dark, (0, -0.33, 0.26), (1.05, 0.75, 0.12), 28, self.head)
        ball("keeper.badge", 0.055, brass, (0, -0.42, 0.40), (1, 0.4, 1), 18, self.head)
        lamp = empty("keeper.lamp", None, (-2.45, -1.75, 0.0))
        for z in (0.03, 0.42):
            ball("lamp.lid", 0.15, brass, (0, 0, z), (1, 1, 0.3), 20, lamp)
        self.lamp_core = emission("lamp.core", (1.0, 0.62, 0.24), 5.0)
        ghost(ball("lamp.core", 0.09, self.lamp_core, (0, 0, 0.22), (1, 1, 1.3), 20, lamp))
        self.lamp_l = bpy.data.lights.new("lamp.l", "POINT")
        self.lamp_l.color, self.lamp_l.shadow_soft_size = (1.0, 0.62, 0.28), 0.12
        o = bpy.data.objects.new("lamp.l", self.lamp_l)
        bpy.context.scene.collection.objects.link(o)
        o.location = (-2.45, -1.95, 0.35)
        # the key: a ring with the six lights in it, a stem, two teeth
        self.key = empty("key", None, (1.5, -2.2, 0.8))
        gold = principled("key.gold", (1.0, 0.66, 0.22), 0.2, metal=1.0, emit=(1.0, 0.6, 0.2), power=0.25)
        lathe("key.ring", [(0.19, -0.03), (0.25, -0.03), (0.265, 0), (0.25, 0.03), (0.19, 0.03), (0.175, 0), (0.19, -0.03)], gold, 60, parent=self.key).rotation_euler = (math.pi / 2, 0, 0)
        for i, col in enumerate(FAMILY_COLS):
            a = math.pi / 2 - TAU * i / 6
            ghost(ball("key.gem", 0.042, emission(f"key.gem{i}", col, 3.0), (0.22 * math.cos(a), -0.045, 0.22 * math.sin(a)), seg=16, parent=self.key))
        tube("key.stem", [(0, 0.0, 0), (0, 0.42, 0)], [0.035, 0.03], gold, 14, self.key)
        box("key.tooth", (0.075, 0.03, 0.03), gold, (0.08, 0.36, 0), self.key)
        self.key_l = bpy.data.lights.new("key.l", "POINT")
        self.key_l.color, self.key_l.shadow_soft_size = (1.0, 0.78, 0.42), 0.2
        o = bpy.data.objects.new("key.l", self.key_l)
        bpy.context.scene.collection.objects.link(o)
        o.parent, o.location = self.key, (0, -0.5, 0)
        # Glim: gold first, blue at the end; his smile grows from a small one to the wide one of the glass
        self.glim = empty("glim", None, (0.9, -1.7, 1.05))
        self.gold_m, self.gold_p = molten("glim.gold", (1.0, 0.70, 0.22), (1.0, 0.36, 0.05), 0.7)
        self.blue_m, self.blue_p = molten("glim.blue", (0.20, 0.55, 1.0), (0.03, 0.20, 0.72), 0.9)
        self.balls = [ball("glim.body", 0.24, m, seg=48, parent=self.glim) for m in (self.gold_m, self.blue_m)]
        dark = principled("glim.dark", (0.03, 0.015, 0.004), 0.6)
        self.lit = emission("glim.lit", (0.80, 0.94, 1.0), 6.0)
        self.faces = []
        for m in (dark, self.lit):
            eyes = [ghost(ball("glim.eye", 0.032, m, (0.085 * s, -0.226, 0.055), (1, 0.6, 1.35), 18, self.glim)) for s in (-1, 1)]
            pts = [(0.155 * math.sin(a), -0.236 + 0.05 * abs(math.sin(a)) ** 3, -0.03 - 0.062 * math.cos(a)) for a in np.linspace(-1.35, 1.35, 21)]
            smile = ghost(tube("glim.smile", pts, [0.004 + 0.012 * math.cos(q) for q in np.linspace(-1.35, 1.35, 21)], m, 10, self.glim))
            self.faces.append((eyes, smile))
        self.gl = bpy.data.lights.new("glim.l", "POINT")
        self.gl.shadow_soft_size = 0.2
        o = bpy.data.objects.new("glim.l", self.gl)
        bpy.context.scene.collection.objects.link(o)
        o.parent, o.location = self.glim, (0, -0.5, 0.05)
        self.halo = glow_disc("glim.halo", BLUE, 0.0, 1.0)
        for o in bpy.data.objects:
            if o.type == "LIGHT":
                o.visible_camera = o.visible_glossy = False
        self.cam = camera((0.3, -6.9, 1.7), (0, 0, 1.2), 34, 4.5, 6.0)

    def pose(self, t):
        a = math.radians(72) * ramp(t, self.OPEN, 11.4, glide)
        for sx, e in self.leaves:
            e.rotation_euler = (0, 0, sx * a)
            e.location.y = -0.02 - 0.012 * bump(t, self.TURN + 0.45, self.TURN + 0.75)
        for o, x, z in self.dust:
            k = max(0.0, t - self.OPEN)
            o.location = (x * 0.5, -0.2 - 0.12 * abs(math.sin(x * 5)), max(0.0, 3.2 * z - 0.45 * k * (1 + 0.5 * math.sin(3 * x))))
            hide(o, k <= 0)
        gap = math.sin(a) ** 0.6
        self.inside.data.energy = 330 * gap
        self.crack_l.data.energy = 46 * gap
        # the Keeper: looks at Glim, says it, lets his head sink, and steps aside when the key comes
        sad = ramp(t, 4.6, 5.8)
        aside = ramp(t, 6.4, 7.6, glide)
        self.keeper.location = (-1.72 - 0.28 * aside, -1.15 - 0.15 * aside, 0.02 * abs(math.sin(9 * aside)))
        self.keeper.rotation_euler = (0, 0, 0.55 - 0.15 * aside)
        talk = env_talk(t, 3.1, 4.4)
        self.head.rotation_euler = (0.20 * sad + 0.05 * talk, 0.03 * math.sin(0.9 * t), 0.28 * (1 - sad))
        blink = max(bump(t, 1.4, 1.62), bump(t, 4.3, 4.5), 0.75 * ramp(t, 5.2, 5.8))
        for e in self.keeper_eyes:
            e.scale = (1, 0.55, 1.25 * (1 - 0.88 * blink))
        flick = 1 + 0.08 * drift(t, 4, 3.0)
        self.lamp_core.node_tree.nodes["Emission"].inputs[1].default_value = 5.0 * flick * (1 - 0.8 * ramp(t, 9.5, 12.5))
        self.lamp_l.energy = 34 * flick * (1 - 0.85 * ramp(t, 9.5, 12.5))
        # the key flies in, turns, and is gone in a flash
        fly = ramp(t, 5.9, 7.5, glide)
        away = ramp(t, self.TURN + 0.5, self.TURN + 0.8)
        self.key.location = Vector((1.7, -2.6, 0.75)).lerp(Vector((0, -0.34, 1.12)), fly) + Vector((0, 0, 0.45 * math.sin(math.pi * fly)))
        self.key.rotation_euler = (0, math.pi / 2 * ramp(t, self.TURN, self.TURN + 0.45, pop), 1.1 * (1 - fly))
        on = ramp(t, 5.7, 6.1) * (1 - away)
        self.key.scale = (max(0.001, on),) * 3
        for o in self.key.children:
            if o.type == "MESH":
                hide(o, on <= 0.01)
        self.key_l.energy = 20 * on + 190 * bump(t, self.TURN + 0.3, self.TURN + 0.95)
        # Glim: he looks at the door with us; then he turns, and the gold runs out of him
        blue = ramp(t, 9.8, 11.3)
        goes = ramp(t, 12.6, 15.9, glide)
        front = ramp(t, 8.8, 10.8, glide)
        at = Vector((1.05, -1.75, 1.0)).lerp(Vector((0.0, -1.9, 1.12)), front).lerp(Vector((0.0, 0.5, 1.05)), goes)
        self.glim.location = at + Vector((0, 0, 0.05 * math.sin(2.0 * t)))
        # at the Keeper first, then away from him when he says it, then at the door
        yaw = math.radians(keys(t, [(0.0, -48), (4.3, -48), (4.9, 14), (6.2, 14), (7.4, -150), (9.5, -150), (10.9, 0)]))
        self.glim.rotation_euler = (0.05 * math.sin(1.3 * t), 0, yaw)
        self.glim.scale = (1 + 0.25 * front,) * 3
        hide(self.balls[0], blue >= 0.5)
        hide(self.balls[1], blue < 0.5)
        swap = 1 - 0.75 * bump(t, 10.25, 10.85)  # the moment between the two colours is a dim one
        self.gold_p.default_value = 0.7 * swap
        self.blue_p.default_value = 0.9 * swap * (1 - 0.75 * ramp(t, 13.6, 15.4))
        wide = ramp(t, 11.0, 12.3, glide)
        for k, (eyes, smile) in enumerate(self.faces):
            off = (blue >= 0.5) != (k == 1)
            for o in (*eyes, smile):
                hide(o, off)
            smile.scale = (0.5 + 0.75 * wide, 1, 0.4 + 0.8 * wide)
        self.lit.node_tree.nodes["Emission"].inputs[1].default_value = 3 + 3.5 * wide
        self.gl.color = tuple(mix(GOLD, BLUE, blue))
        self.gl.energy = (17 + 10 * blue) * swap * (1 - 0.8 * ramp(t, 13.4, 15.4))
        self.halo.location = self.glim.location + Vector((0, 0.35, 0))
        set_glow(self.halo, 0.4 * blue * (1 - ramp(t, 13.4, 15.2)))
        face_to(self.halo, self.cam)
        for l, power in self.lights:
            l.data.energy = power * (1 - 0.72 * ramp(t, 8.8, 11.0)) * (1 - 0.9 * ramp(t, 13.2, 15.4))
        self.inside.data.energy *= 1 - 0.9 * ramp(t, 13.6, 15.6)
        self.crack_l.data.energy *= 1 - 0.9 * ramp(t, 13.6, 15.6)
        near = ramp(t, 0.0, 6.0, glide)
        close = ramp(t, 9.2, 12.4, glide)
        shake = 0.012 * bump(t, self.OPEN, self.OPEN + 0.3)
        aim(self.cam, (0.35 - 0.35 * near, -6.9 + 0.7 * near + 0.75 * close, 1.7 - 0.25 * near + shake), (-0.15 + 0.15 * close, 0, 1.12 + 0.02 * close + shake))
        self.cam.data.dof.focus_distance = 5.2 - 0.6 * close

    def exposure(self, t):
        return 1.25 * ramp(t, 0.1, 1.0) * (1 - ramp(t, 15.35, 15.95))

    treat = None


def env_talk(t, a, b):
    return abs(math.sin((t - a) * 9)) if a < t < b else 0.0


class Lit(Story):
    """Chapter 10, the first ending: the lamp burns again, the beam goes round, the six worlds wake and jump. Then the lamp room
    of the opening film: Gulp stands before the glass and smiles at it, and waves. Nothing smiles back."""
    LEN = 17.0
    RIDE = 7.0  # the camera is in the lamp room

    def __init__(self, w, h, spp):
        super().__init__(w, h, spp)
        self.clock = 0.0

    def lamp_scene(self, _):
        super().lamp_scene(10.3)
        t = self.clock
        same = self.gulp_plays(10.3)
        hope = keys(t, [(7.6, 0.0), (8.1, 1.0, pop), (12.6, 1.0), (13.6, 0.0)])
        wave = bump(t, 8.7, 11.0) ** 0.5 if 8.7 < t < 11.0 else 0.0
        waits = ramp(t, 11.0, 11.5)
        palm = ramp(t, 13.4, 14.4, glide)
        hang = ((1.14, -0.30, 1.00), (0.2, -2.7, -0.3))
        side = (Vector((1.30, -0.40, 1.80)) + Vector((0, 0, 0.12 * wave)), (0.10, 0.55 * wave * math.sin((t - 8.7) * 10.5), 0.75))
        touch = (self.local(*self.gulp_now, on_glass(TOUCH, 1.62, 0.13)), (0.05, 0.05, TOUCH + math.pi / 2 - TAU / 2 - self.gulp_now[1]))
        near = min(1.0, wave * 1.2)
        hand, rot = mix(hang[0], tuple(side[0]), near), mix(hang[1], side[1], near)
        reach = 0.75 * palm
        hand, rot = mix(hand, tuple(touch[0]), reach), mix(rot, touch[1], reach)
        mouth = keys(t, [(7.6, SMIRK), (8.1, WIDE, pop), (11.4, WIDE), (12.2, SMILE), (13.0, SMILE), (13.9, FROWN)])
        look = keys(t, [(0, (0.62, 0.05)), (11.5, (0.62, 0.05)), (12.0, (0.80, 0.22)), (12.7, (0.78, -0.15)), (13.4, (0.62, 0.0)), (15.0, (0.45, -0.30))])
        same.update(hand=hand, rot=rot, right=(-1.14, -0.30, 1.00), rrot=(0.2, 2.7, 0.3), mouth=mouth, look=look, cross=0, wide=0.25 * hope, squint=0.3 * hope, rag=False, fist=False,
                    blink=max(bump(t, 7.2, 7.42), bump(t, 11.6, 11.8), bump(t, 13.1, 13.35), 0.35 * ramp(t, 14.4, 15.2)),
                    tilt=0.10 * wave - 0.10 * bump(t, 11.6, 13.2), nod=-0.04 * hope + 0.14 * ramp(t, 13.4, 14.6), squash=0.012 * math.sin(t * 2.6) + 0.05 * ramp(t, 13.4, 14.4), lift=0.14 * bump(t, 8.0, 8.4),
                    bead=-2.2 + 0.35 * math.sin(t * 0.8), pup=1.0)
        self.act(self.gulp, same)
        hide(self.rag, True)
        hide(self.rag2, True)
        for o, _, _ in self.waves:
            hide(o, True)

    def pose(self, t):
        self.clock = t
        s = min(0.95 + t, 7.95)
        super().pose(s)
        if getattr(self.echo, "on", False):  # the glass is only glass
            self.echo.show(False)
        self.glows("echo", 0)
        for o in (self.out["blue"], self.out["blue.halo"]):
            hide(o, True)  # nobody is at the window
        if s < 6.6:  # everybody cheers: a hop for a world once its light is on
            for w in self.worlds.w:
                since = s - WAKE_AT[w["i"]] - 0.3
                w["e"].location.z = self.home(w) + (2.4 * abs(math.sin(4.2 * since)) if since > 0 else 0)
        if t >= self.RIDE:
            self.look_from(7.95 + 0.85 * (t - self.RIDE))
            dim = ramp(t, 13.0, 16.0)
            self.lamp(1.0 + 0.04 * drift(t, 3, 2.0) - 0.35 * dim)

    def home(self, w):
        self.homes = getattr(self, "homes", {})
        return self.homes.setdefault(w["i"], w["e"].location.z)

    def exposure(self, t):
        return ramp(t, 0.0, 0.8) * (1 - ramp(t, 16.0, 16.9))

class Hush:
    """Hush as he becomes a hero: a drop of night with feet, two eyes and the smile. The front is -y, as with Gulp."""

    def __init__(self):
        self.root = empty("hush")
        self.body = empty("hush.body", self.root, (0, 0, 1.30))
        night_ = principled("hush.skin", (0.020, 0.022, 0.060), 0.38, coat=0.35)
        ball("hush.core", 1.0, night_, scale=tuple(BODY), seg=64, parent=self.body)
        tip = [Vector((0.0, 0.02, 0.38)), Vector((0.02, 0.04, 1.10)), Vector((0.34, 0.10, 1.42)), Vector((0.62, 0.10, 1.40))]
        q = [tip[0].lerp(tip[1], s).lerp(tip[1].lerp(tip[2], s), s).lerp(tip[1].lerp(tip[2], s).lerp(tip[2].lerp(tip[3], s), s), s) for s in np.linspace(0, 1, 24).tolist()]
        tube("hush.tip", q, [0.84 * (1 - s) ** 1.15 + 0.03 for s in np.linspace(0, 1, 24).tolist()], night_, 28, self.body)
        self.feet = [ball("hush.foot", 0.26, night_, (0.40 * s, -0.05, 0.16), (1, 1.35, 0.72), 28, self.root) for s in (-1, 1)]
        self.arms = [empty("hush.arm", self.body, (0.90 * s, -0.10, -0.12)) for s in (-1, 1)]
        for s, a in zip((-1, 1), self.arms):
            tube("hush.limb", [(0, 0, 0), (0.16 * s, -0.06, -0.24), (0.20 * s, -0.16, -0.46)], [0.15, 0.13, 0.16], night_, 18, a)
            ball("hush.hand", 0.18, night_, (0.20 * s, -0.17, -0.50), seg=24, parent=a)
        self.glow = emission("hush.glow", (0.62, 0.84, 1.0), 2.2)
        self.power = self.glow.node_tree.nodes["Emission"].inputs[1]
        self.na, self.nr, self.nx, self.ny = 44, 8, 48, 8
        faces = [(0, 1 + j, 1 + (j + 1) % self.na) for j in range(self.na)]
        faces += [(1 + i * self.na + j, 1 + (i + 1) * self.na + j, 1 + (i + 1) * self.na + (j + 1) % self.na, 1 + i * self.na + (j + 1) % self.na) for i in range(self.nr - 1) for j in range(self.na)]
        zero = [(0, 0, 0)] * (1 + self.nr * self.na)
        self.eyes = [ghost(mesh("hush.eye", zero, faces, self.glow, parent=self.body)) for _ in (0, 1)]
        f = [(i * self.ny + j, (i + 1) * self.ny + j, (i + 1) * self.ny + j + 1, i * self.ny + j + 1) for i in range(self.nx - 1) for j in range(self.ny - 1)]
        self.mouth = ghost(mesh("hush.mouth", [(0, 0, 0)] * (self.nx * self.ny), f, self.glow, parent=self.body))

    def show(self, on):
        for o in self.root.children_recursive:
            hide(o, not on)

    def face(self, w, up, low, end, blink=0.0, soft=0.0, look=(0.0, 0.0)):
        """w: half the width of the mouth; up, low: how far its two edges hang in the middle; end: how high its corners are.
        soft: the lower lids rise, as in a real smile."""
        ring = np.concatenate([[0], np.repeat((np.arange(self.nr) + 1) / self.nr, self.na)])
        ang = np.concatenate([[0], np.tile(np.arange(self.na) * TAU / self.na, self.nr)])
        for s, o in zip((-1, 1), self.eyes):
            ex, ey = 0.150 * ring * np.cos(ang), 0.215 * ring * np.sin(ang)
            low_ = -0.215 * (1 - 1.15 * soft) + 0.16 * soft * (1 - (ex / 0.15) ** 2)
            shut = 0.02 + 0.07 * (1 - (ex / 0.15) ** 2)  # a closed eye is a little bow, as when one is happy
            low_ = low_ + (shut - 0.018 - low_) * blink
            ey = np.minimum(np.maximum(ey, low_), 0.215 + (shut + 0.018 - 0.215) * blink)
            ey = np.maximum(ey, low_)
            o.data.vertices.foreach_set("co", on_body(0.29 * s + 0.07 * look[0] + ex, 0.30 + 0.06 * look[1] + ey, 0.02).ravel())
            o.data.update()
        s = np.linspace(0, 1, self.nx)
        x = -w + 2 * w * s + 0.05 * look[0]
        base, bow = end * (2 * s - 1) ** 2 - 0.12, 4 * s * (1 - s)
        a, b = base + up * bow, base + low * bow ** 0.75
        q = np.linspace(0, 1, self.ny)
        self.mouth.data.vertices.foreach_set("co", on_body(np.repeat(x[:, None], self.ny, 1), a[:, None] + (b - a)[:, None] * q[None], 0.02).ravel())
        self.mouth.data.update()


class Dawn(Story):
    """After level 110, the true ending. The key turns the other way and the chains fall. The lighthouse and the six worlds go
    dark. Gulp sits down beside Hush and says nothing. A spark in Gulp, then in Nap, then in Ruby: light grows when it is
    shared. Six suns rise, and the wide smile of the opening film becomes a small, real one. Then the empty lamp room, three
    knocks, and somebody small: "Where did everybody go?"."""
    LEN = 39.6
    CUT = (4.6, 9.6, 17.8, 25.0, 29.6)  # chains | the light goes out | side by side | six suns | his smile | the empty lamp
    KNOCK = (31.4, 31.95, 32.5)
    SEAT, FRIEND = Vector((0.95, 0.0, 0.0)), Vector((-1.45, 0.05, 0.0))
    NAP, RUBY = Vector((-3.75, 1.15, 1.15)), Vector((3.55, 1.0, 0.0))
    SUNS = (18.4, 19.2, 20.0, 20.7, 21.3, 21.9)  # when each sun comes up

    def __init__(self, w, h, spp):
        super().__init__(w, h, spp)
        self.hush = Hush()
        brass, iron = bpy.data.materials["brass"], principled("chain", (0.16, 0.17, 0.22), 0.32, 0.9)
        self.links = []
        for k, side in enumerate((-1, 1)):  # two chains, from the floor on one side over his body to the other side
            pts = [Vector((-2.5 * side, 0.1, 0.05)), Vector((-1.5 * side, -0.60, 0.42)), Vector((-0.80 * side, -1.12, 0.62)), Vector((0.0, -1.24, 0.68)), Vector((0.80 * side, -1.12, 0.62)), Vector((1.5 * side, -0.60, 0.42)), Vector((2.5 * side, 0.1, 0.05))] if k else \
                  [Vector((-2.2, 0.5, 0.05)), Vector((-1.40, -0.40, 1.15)), Vector((-0.86, -0.98, 0.98)), Vector((0.0, -1.27, 0.74)), Vector((0.86, -1.05, 0.52)), Vector((1.45, -0.45, 0.30)), Vector((2.2, 0.5, 0.05))]
            ks = [(i, tuple(p)) for i, p in enumerate(pts)]
            for i in range(30):
                u = 6 * i / 29
                p, q = Vector(path(u, ks)), Vector(path(min(6, u + 0.05), ks)) - Vector(path(max(0, u - 0.05), ks))
                o = tube("link", [(0.115 * math.cos(a), 0.070 * math.sin(a), 0) for a in np.linspace(0, TAU, 17).tolist()], [0.026] * 17, iron, 8, caps=False)
                rot = q.to_track_quat("X", "Z") @ Matrix.Rotation(math.pi / 2 * (i % 2), 3, "X").to_quaternion()
                a = 2.399 * i + k
                rest = Vector((p.x * 1.1 + 0.18 * math.cos(a), min(-0.9, p.y) - 0.28 - 0.22 * math.sin(a), 0.03 + 0.03 * (i % 3)))
                self.links.append((o, p, rot, rest, 0.10 * abs(u - 3) / 3 + 0.05 * (i % 3) / 3))
        self.lock = empty("lock")
        box("lock.body", (0.27, 0.10, 0.22), brass, parent=self.lock)
        tube("lock.bow", [(0.17 * math.cos(a), 0, 0.20 + 0.22 * math.sin(a)) for a in np.linspace(0, math.pi, 16).tolist()], [0.040] * 16, iron, 10, self.lock, across=(0, 1, 0))
        self.hole = emission("lock.hole", BLUE, 3.0)
        ghost(ball("lock.hole", 0.055, self.hole, (0, -0.10, 0.0), (1, 0.2, 1), 20, self.lock))
        self.turnkey = empty("turnkey", self.lock, (0, -0.12, 0))
        gold = principled("turnkey.gold", (1.0, 0.66, 0.22), 0.2, metal=1.0, emit=(1.0, 0.6, 0.2), power=0.35)
        tube("turnkey.stem", [(0, 0.05, 0), (0, -0.34, 0)], [0.030, 0.030], gold, 12, self.turnkey)
        o = lathe("turnkey.ring", [(0.13, -0.03), (0.18, -0.03), (0.19, 0), (0.18, 0.03), (0.13, 0.03), (0.12, 0), (0.13, -0.03)], gold, 48, parent=self.turnkey)
        o.location, o.rotation_euler = (0, -0.42, 0.10), (math.pi / 2, 0, 0)
        for i, col in enumerate(FAMILY_COLS):
            a = TAU * i / 6
            ghost(ball("turnkey.gem", 0.030, emission(f"turnkey.gem{i}", col, 3.0), (0.155 * math.cos(a), -0.455, 0.10 + 0.155 * math.sin(a)), seg=14, parent=self.turnkey))
        # the sparks: Gulp's, Nap's, Ruby's
        self.sparks = []
        for i, col in enumerate(((1.0, 0.70, 0.26), (1.0, 0.86, 0.48), (1.0, 0.46, 0.16))):
            m = emission(f"spark{i}", col, 9.0)
            core = ghost(ball("spark", 0.10, m, seg=20))
            halo = glow_disc(f"spark.halo{i}", col, 0.0, 1.5)
            l = bpy.data.lights.new("spark.l", "POINT")
            l.color, l.shadow_soft_size = col, 0.35
            lo = bpy.data.objects.new("spark.l", l)
            bpy.context.scene.collection.objects.link(lo)
            self.sparks.append((core, halo, lo))
        self.stage = [
            area("st.rim", tuple(self.at((3.5, 5.0, 5.0))), tuple(self.at((0, 0, 1.2))), 5, (0.36, 0.42, 1.0), 1.0),
            area("st.fill", tuple(self.at((-3.0, -7.0, 3.5))), tuple(self.at((0, 0, 1.2))), 5, (0.34, 0.44, 1.0), 1.0),
            area("st.sun", tuple(self.at((0.0, -16.0, 6.0))), tuple(self.at((0, 0, 1.2))), 9, (1.0, 0.74, 0.44), 1.0),
        ]
        self.stage_at = [Vector(l.location) for l in self.stage]
        self.suns = []
        for w_ in self.worlds.w:
            at = Vector(w_["e"].location)
            col = tuple(0.45 * c + 0.55 * g for c, g in zip(dict((k, c) for _, _, k, c in WORLDS)[w_["kind"]], (1.0, 0.74, 0.40)))
            h_ = glow_disc("sun." + w_["kind"], col, 0.0, w_["r"] * 5.2)
            self.suns.append((h_, at, w_["r"]))
        # the last one: a pair of eyes nobody has seen before
        self.other = empty("other")
        self.other_eyes = Eyes("other", self.other, 0.42, (0, 0, 0), [dict(x=-0.125, y=0.0, rx=0.075, ry=0.105, pupil=0.5), dict(x=0.125, y=0.0, rx=0.075, ry=0.105, pupil=0.5)], (1.0, 0.82, 0.55), 1.6)
        for o in bpy.data.objects:
            if o.type == "LIGHT":
                o.visible_camera = o.visible_glossy = False
        self.gulp_parts = [o for o in self.gulp.root.children_recursive]

    drop = 0.0  # from behind, the stone lies lower: all six worlds stand over it

    def at(self, p):
        """A place on the stone. Its front looks at the six worlds."""
        return G + Vector((-p[0], -p[1], p[2] - self.drop))

    def view(self, eye, at, lens, t):
        e, a = self.at(eye), self.at(at)
        aim(self.cam, tuple(e + Vector((0.015 * drift(t, 5, 0.8), 0, 0.012 * drift(t, 6, 0.8)))), tuple(a))
        self.cam.data.lens = lens

    def nobody(self):
        self.hush.show(False)
        self.gulp.show(False)
        self.echo.show(False)
        self.gulp.on = self.echo.on = False
        for h in self.heroes.values():
            h.show(False)
            h.eyes.set(0)
        for o in (*[q[0] for q in self.links], *self.lock.children_recursive, *[o for s in self.sparks for o in s], *[s[0] for s in self.suns]):
            hide(o, True)
        for o, _, _ in self.waves:
            hide(o, True)
        for o in (*self.lantern.children_recursive, self.lantern_l, self.rag, self.rag2, self.out["beam"], self.out["blue"], self.out["blue.halo"], self.behind):
            hide(o, True)
        self.shard.show(False)
        for s in self.shots:
            s.at((0, 0, 0), (1, 0, 0), -1)
        self.crack.grow(0)
        self.rim.data.energy = 0
        for l in self.stage:
            l.data.energy = 0
        self.other_eyes.set(0)
        self.lamp(0)
        self.room["moon"].data.energy = self.room["fill"].data.energy = 0
        self.lens.location.z, self.lens.scale = 0, (1, 1, 1)

    def pose(self, t):
        a, b, c, d, e = self.CUT
        if a <= t < b:
            self.goes_out(t)
        elif t >= e:
            self.empty_lamp(t)
        else:
            self.on_the_stone(t)

    # ----- the lighthouse and the six worlds go dark -----
    def goes_out(self, t):
        s = 34.75 + (t - self.CUT[0]) * 0.68
        Story.pose(self, s)
        self.nobody()
        lamp = 1 - ramp(t, 5.3, 5.6)
        self.out["windows"].node_tree.nodes["Emission"].inputs[1].default_value = 1.6 * lamp
        set_glow(self.out["halo"], 0.75 * lamp)
        self.out["warm"].data.energy = 2500 * lamp
        self.bg.inputs[1].default_value = 0.8 - 0.55 * ramp(t, 5.4, 9.2)

    # ----- the stone in the dark -----
    def on_the_stone(self, t):
        a, b, c, d, e = self.CUT
        self.nobody()
        self.group(self.room_parts, False)
        far = c <= t < d  # from behind: the worlds are in the picture
        self.group(self.outside, far)
        for o in (self.out["beam"], self.out["blue"], self.out["blue.halo"]):
            hide(o, True)
        self.group([self.disc], True)
        self.drop = 30.0 if far else 0.0
        self.disc.location = G + Vector((0, 0, -self.drop))
        for l, p in zip(self.stage, self.stage_at):
            l.location = p + Vector((0, 0, -self.drop))
        rim, fill, sun = self.stage
        up = sum(ramp(t, s, s + 1.4) for s in self.SUNS) / 6
        h = self.hush
        h.show(True)
        sit = 0.0 if t < a else 1.0
        h.root.location, h.root.rotation_euler = self.at((0, 0, 0) if t < a else self.SEAT), (0, 0, math.pi)
        for f, s in zip(h.feet, (-1, 1)):
            f.location, f.rotation_euler = (0.40 * s, -0.05 - 0.72 * sit, 0.16 + 0.10 * sit), (-1.05 * sit, 0, 0.12 * s * sit)
        breath = 0.012 * math.sin(2.2 * t)
        if t < a:
            free = ramp(t, 1.75, 2.5, pop)
            h.body.location, h.body.rotation_euler = (0, 0, 1.30 - 0.10 * (1 - free) + 0.10 * bump(t, 2.0, 2.7)), (0.10 * (1 - free), 0.02 * math.sin(1.1 * t), 0)
            h.body.scale = (1 + breath, 1 + breath, 1 - breath + 0.03 * free - 0.03)
            for arm, s in zip(h.arms, (-1, 1)):
                arm.rotation_euler = (0, -s * (0.05 + 0.75 * ramp(t, 2.3, 3.0, pop)), 0)
            look = keys(t, [(0.0, (0, -0.9)), (1.5, (0, -0.9)), (2.6, (0, -0.4)), (3.1, (0, 0.1))])
            wide = ramp(t, 2.7, 3.6, glide)
            h.face(0.36 + 0.24 * wide, -0.16 - 0.10 * wide, -0.26 - 0.36 * wide, 0.06 + 0.10 * wide, bump(t, 2.45, 2.65), 0.0, look)
            h.power.default_value = 2.2
            fall = lambda late: max(0.0, t - 1.75 - late)
            for o, p, rot, rest, late in self.links:
                hide(o, False)
                k = min(1.0, (fall(late) / 0.55) ** 2)
                q = p.lerp(rest, k)
                q.z = p.z + (rest.z - p.z) * k
                o.location = self.at(q)
                o.rotation_mode = "QUATERNION"
                o.rotation_quaternion = Matrix.Rotation(math.pi, 3, "Z").to_quaternion() @ rot.slerp((Matrix.Rotation(late * 40, 3, "Z") @ Matrix.Rotation(1.3 * (o.name.__len__() % 2), 3, "X")).to_quaternion(), k)
            for o in self.lock.children_recursive:
                hide(o, False)
            k = min(1.0, (fall(0) / 0.5) ** 2)
            self.lock.location = self.at(Vector((0, -1.42, 0.62)).lerp(Vector((0.35, -1.9, 0.12)), k))
            self.lock.rotation_euler = (-1.35 * k, 0.15 * k, math.pi)
            self.turnkey.rotation_euler = (0, -math.pi * 0.75 * ramp(t, 0.75, 1.35, glide), 0)
            self.hole.node_tree.nodes["Emission"].inputs[1].default_value = 3 + 14 * bump(t, 1.2, 1.8)
            rim.data.energy, fill.data.energy, sun.data.energy = 620, 200, 0
            self.bg.inputs[1].default_value = 0.35
            q = ramp(t, 0.0, 3.4, glide)
            self.view((0.5 - 0.5 * q, -6.6 - 0.9 * q, 1.5), (0, 0, 1.22 + 0.10 * q), 40, t)
            return
        # Gulp comes, sits down, says nothing
        come = ramp(t, 11.0, 13.2)
        low = ramp(t, 13.3, 14.1)
        g = self.gulp
        g.show(t > 10.9)
        g.on = t > 10.9
        for o in (*self.lantern.children_recursive, self.lantern_l, self.rag, self.rag2):
            hide(o, True)
        at = Vector((-5.6, -0.3, 0)).lerp(self.FRIEND, come)
        st = 3 * TAU * come
        hd = keys(t, [(11.0, 1.15), (12.9, 1.15), (13.3, 0.0)])  # he walks sideways, then turns to the front
        g.root.location, g.root.rotation_euler = self.at(at), (0, 0, math.pi + hd)
        walking = come * (1 - come) * 4 > 0.02
        for i, bt in enumerate(g.boots):
            w = st + math.pi * i
            sx = (-1, 1)[i]
            bt.location = (0.40 * sx, 0.20 * math.cos(w) * walking * (1 - low) - 0.62 * low, 0.16 * max(0, math.sin(w)) * walking * (1 - low) + 0.16 * low)
            bt.rotation_euler = (-1.15 * low, 0, 0.14 * sx * low)
        glance = keys(t, [(9.6, 0.0), (14.2, 0.0), (14.7, 1.0, glide), (15.4, 1.0), (15.9, 0.0, glide), (26.6, 0.0), (27.1, 1.0, glide), (29.6, 1.0)])
        warm = ramp(t, 15.6, 16.4)
        g.body_at(0.05 * math.sin(st) * walking * (1 - low) + 0.10 * glance, 0.03, 0.10 * glance, 0.012 * math.sin(t * 2.4) + 0.06 * bump(t, 13.9, 14.5), -0.40 * low + 0.05 * abs(math.sin(st)) * walking)
        mouth = keys(t, [(9.6, FLAT), (15.6, FLAT), (16.4, SMIRK, glide), (24.9, SMIRK), (26.9, SMIRK), (27.6, SMILE, glide)])
        g.face(mouth, (0.85 * glance, 0.05 - 0.10 * low * (1 - glance) + 0.35 * up * (1 - glance)), max(bump(t, 12.0, 12.2), bump(t, 14.35, 14.55), bump(t, 16.9, 17.1)), 0.35 * ramp(t, 27.0, 27.6), 0)
        z = 0.62 * low
        g.reach(1, (1.10, -0.34 - 0.20 * low, 1.0 - z), (0.2, -2.7, -0.3))
        g.reach(0, (-1.12, -0.34 - 0.20 * low, 1.0 - z), (0.2, 2.7, 0.3))
        g.bead_at(-2.0 + 0.3 * math.sin(t * 0.8))
        self.glows("gulp", ramp(t, 10.9, 11.4))
        # Hush: alone at first, the smile nearly gone. He looks at Gulp, at the sparks, at the sky
        look = keys(t, [(9.6, (0, -0.7)), (11.6, (0, -0.7)), (12.0, (-1.0, 0.0)), (14.4, (-1.0, 0.0)), (14.9, (0.0, -0.4)), (15.8, (0.0, -0.4)), (16.1, (-1.0, -0.5)), (16.7, (-1.0, 0.2)), (17.2, (1.0, 0.1)), (18.0, (0.0, 0.9)), (27.0, (0.0, 0.8)), (28.6, (0.0, 0.5))])
        soft = ramp(t, 26.2, 28.2, glide)
        if t < c:
            q = ramp(t, 15.9, 16.6)
            mouth = (0.26 + 0.04 * q, -0.05 - 0.02 * q, -0.10 - 0.03 * q, 0.03)
        else:  # the old wide smile; then his own
            mouth = mix((0.56, -0.24, -0.50, 0.17), (0.27, -0.10, -0.165, 0.045), soft)
        h.face(*mouth, max(bump(t, 10.6, 10.8), bump(t, 13.6, 13.8), bump(t, 25.9, 26.15), 0.9 * bump(t, 28.5, 28.95)), 0.42 * soft, look)
        h.power.default_value = 2.0 + 0.2 * warm - 0.6 * soft
        h.body.location, h.body.rotation_euler, h.body.scale = (0, 0, 0.92), (0.10 - 0.16 * up, -0.07 * ramp(t, 16.0, 17.0), 0), (1 + breath, 1 + breath, 1 - breath)
        for arm, s in zip(h.arms, (-1, 1)):
            arm.rotation_euler = (-0.25, -0.10 * s, 0)
        # the three sparks: his own light, then Nap's, then Ruby's
        born = (15.6, 16.4, 17.0)
        nap, ruby = (Vector((-5.3, 0.6, 0.15)), Vector((4.6, 0.6, 0))) if far else (self.NAP, self.RUBY)
        for kind, home, late, i in (("nap", nap, born[1], 1), ("lava", ruby, born[2], 2)):
            w = self.heroes[kind]
            there = t > late - 0.25
            w.show(there)
            w.root.location = self.at(home + Vector((0, 0, 0.06 * math.sin(1.7 * t + i) if kind == "nap" else 0)))
            w.root.rotation_euler = (0, 0, math.pi + (0.25 if kind == "nap" else -0.25))
            w.eyes.set(ramp(t, late - 0.25, late + 0.05) * (1 - bump(t, late + 0.9, late + 1.1)), (0.5 if kind == "nap" else -0.5, 0.2 * up), 0.0)
        for m, k in (("h.lava", 3.0), ("h.fire", 2.0)):
            nt = bpy.data.materials[m].node_tree.nodes
            (nt["lit"].inputs[1] if "lit" in nt else nt["Emission"].inputs[1]).default_value = k * (0.15 + 0.85 * up) * ramp(t, born[2], born[2] + 0.4)
        chest = (self.FRIEND + Vector((0.0, -1.20, 0.52)), nap + Vector((0.12, -0.98, 0.42)), ruby + Vector((-0.12, -1.10, 0.42)))
        for i, ((core, halo, l), p, s) in enumerate(zip(self.sparks, chest, born)):
            k = ramp(t, s, s + 0.35, pop)
            for o in (core, halo, l):
                hide(o, k <= 0.01)
            core.location = self.at(p + Vector((0, 0, 0.02 * math.sin(3 * t + i))))
            core.scale = (max(0.001, k * (1 + 0.12 * math.sin(5 * t + 2 * i))),) * 3
            halo.location = self.at(p + Vector((0, 0.02, 0)))
            set_glow(halo, (0.55 * k + 0.5 * bump(t, s, s + 0.7)) * (1 - 0.7 * up))
            l.location = self.at(p + Vector((0, -0.75, 0.25)))
            l.data.energy = (46 * k + 90 * bump(t, s, s + 0.7)) * (1 - 0.75 * up)
        if far:  # from behind: six suns
            for w, (o, p, r), s in zip(self.worlds.w, self.suns, self.SUNS):
                k = ramp(t, s, s + 1.4)
                hide(o, k <= 0)
                o.location = p + Vector((0, r * 1.3, -1.6 * r * (1 - k)))
                set_glow(o, 0.75 * k)
                face_to(o, self.cam)
            self.worlds.light([ramp(t, s, s + 0.9) for s in self.SUNS], self.cam, 0.5 + 0.5 * up, t)
            self.out["windows"].node_tree.nodes["Emission"].inputs[1].default_value = 0
            set_glow(self.out["halo"], 0)
            self.out["warm"].data.energy = 0
            self.out["sky"].data.energy = 9000 + 26000 * up
            rim.data.energy, fill.data.energy, sun.data.energy = 60, 60, 2600 * up
            self.bg.inputs[1].default_value = 0.30 + 0.75 * up
            q = ramp(t, c, d, glide)
            self.view((-0.1, 11.0 + 1.5 * q, 1.9), (-0.1, 0, 2.95 + 0.15 * q), 32, t)
            for o, _, _ in self.suns:
                face_to(o, self.cam)
        elif t < c:
            rim.data.energy, fill.data.energy, sun.data.energy = 150, 26 + 40 * warm, 0
            self.bg.inputs[1].default_value = 0.22
            q = ramp(t, 14.2, 17.2, glide)
            self.view((0.4 - 0.2 * q, -6.0 - 1.9 * q, 1.35 + 0.2 * q), (0.35 - 0.35 * q, 0, 1.05 + 0.10 * q), 36, t)
        else:  # his face in the first morning
            q = ramp(t, d, e, glide)
            rim.data.energy, fill.data.energy, sun.data.energy = 260, 40, 700 + 300 * q
            self.bg.inputs[1].default_value = 0.9
            self.view((-0.05 + 0.25 * q, -6.6 + 0.9 * q, 1.35), (-0.15 + 0.35 * q, 0, 1.08), 38, t)
        for _, halo, _ in self.sparks:
            face_to(halo, self.cam)

    # ----- the last seconds: nobody is there -----
    def empty_lamp(self, t):
        self.nobody()
        self.group(self.room_parts, True)
        self.group(self.outside, True)
        for o in (self.out["beam"], self.out["blue"], self.out["blue.halo"]):
            hide(o, True)
        self.group([self.disc], False)
        self.crack.grow(1.0)
        self.crack.mat.node_tree.nodes["Emission"].inputs[1].default_value = 0.55
        jolt = sum(math.exp(-(t - q) * 9) * math.sin((t - q) * 44) for q in self.KNOCK if t > q)
        self.room["moon"].data.energy, self.room["fill"].data.energy = self.base["moon"] * 0.8, self.base["fill"] * 1.3
        self.bg.inputs[1].default_value = 0.8
        self.worlds.light([1] * 6, self.cam, 1.0, t)
        self.out["windows"].node_tree.nodes["Emission"].inputs[1].default_value = 0
        self.out["warm"].data.energy = 0
        set_glow(self.out["halo"], 0)
        for i, (o, m, late) in enumerate(self.waves):
            x = (t - self.KNOCK[i // 6] - late) / 0.42 if i // 6 < 3 else -1
            hide(o, not 0 < x < 1)
            if 0 < x < 1:
                o.location = on_glass(TOUCH, 1.78, 0.03)
                o.rotation_euler = (0, 0, TOUCH + math.pi / 2)
                o.scale = [0.24 + 0.42 * soft_out(x)] * 3
                m.node_tree.nodes["veil"].inputs[0].default_value = 0.95 * (1 - x) ** 1.2
        near = ramp(t, 29.6, 33.4, glide)
        aim(self.cam, (1.9, -9.8 + 2.4 * near, 2.0 - 0.2 * near + 0.02 * jolt), (1.7 + 0.3 * near, 0, 1.75 - 0.15 * near))
        self.cam.data.lens = 40
        # somebody small is in the lamp now
        peep = keys(t, [(33.0, 0.0), (33.5, 1.0, pop), (36.2, 1.0), (36.4, 0.0)])
        self.other.location = Vector((2.75, -3.0, 1.45 + 0.10 * peep))
        self.other.rotation_euler = (0, 0.16 * bump(t, 34.0, 35.4), 0.0)
        self.other_eyes.set(peep * (1 - bump(t, 33.75, 33.95) - bump(t, 34.1, 34.3)), keys(t, [(33.4, (0, 0)), (34.4, (0, 0)), (34.65, (-0.9, 0.2)), (35.1, (-0.9, 0.2)), (35.4, (0.9, 0.2)), (35.7, (0.9, 0.2)), (35.95, (0.0, 0.0))]))

    def exposure(self, t):
        k = ramp(t, 0.0, 0.5) * (1 - ramp(t, 36.4, 36.9))
        for q in self.CUT:  # a breath between two places
            k *= 1 - bump(t, q - 0.22, q + 0.22)
        return 1.12 * k


from story import WAKE as WAKE_AT  # noqa: E402

if __name__ == "__main__":
    render({"open": Open, "lit": Lit, "dawn": Dawn})
