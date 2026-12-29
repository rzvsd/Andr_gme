"""The films at the end of chapters 9 and 10. They use sets that already exist: the great door of chapter 7 and the lamp room
of the opening film, so a player knows both places again.
python endings_last.py open|lit <outdir> <width> <height> <samples> <fps> [from to, in seconds]"""
import math
import sys
from endings import *
from endings import Door, render
from story import Story
from film import WIDE, SMILE, FROWN, SMIRK, TOUCH, on_glass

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


from story import WAKE as WAKE_AT  # noqa: E402

if __name__ == "__main__":
    render({"open": Open, "lit": Lit})
