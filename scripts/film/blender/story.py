"""The whole film on one clock. Story(...).pose(t) sets the world for second t of the film (0 to 59; the title after it
is drawn, not built). pose_memory(t) is the night inside the shard: it runs from 43.5, first seen in the shard."""
import math
from film import *
from world import *
from heroes import *

G = Vector((3.0, -222.0, -5.9))  # the stone where the six sit in the dark
CRUNCH = 32.0
ORDER = (5, 0, 1, 2, 3, 4)  # the beam goes round like the hand of a clock
WAKE = {w: 2.15 + 0.52 * i for i, w in enumerate(ORDER)}
SLEEP = {w: s for w, s in zip((4, 2, 0, 5, 3, 1), (35.2, 35.7, 36.15, 36.55, 36.95, 37.35))}
OPEN = {"cap": 38.55, "ice": 38.95, "leaf": 39.3, "lava": 39.65, "nap": 40.0, "gulp": 40.75}
COME, ROUND = 40.2, 40.45  # the eyes leave their dark worlds; from ROUND on the six are together
GATHER = {"cap": (-4.45, 2.2, 0), "ice": (-0.95, 3.1, 0), "nap": (1.05, 3.6, 2.05), "leaf": (1.45, 2.6, 0), "lava": (2.95, 0.5, 0)}
PLACES = {"cap": (-3.9, 1.6, 0), "ice": (-2.1, 2.8, 0), "nap": (1.45, 3.7, 2.15), "leaf": (2.2, 2.8, 0), "lava": (3.9, 1.6, 0)}
SHOTS, FLASH = 45.75, 46.62
SHARD_AT = G + Vector((0.0, -2.2, 1.95))
SEEN2 = (56.2, 56.95, 57.7)  # the knocks on your screen
IN = 49.0  # from here we are inside the shard
END = 58.75


class Story(Film):
    BACK, THROWN = (-1.62, 0.20, 1.75), (-1.20, -0.95, 2.15)  # his hand before and after the throw

    def __init__(self, w, h, samples):
        super().__init__(w, h, samples)
        have = set(bpy.data.objects)
        self.worlds = Worlds()
        self.out = lighthouse()
        self.outside = [o for o in bpy.data.objects if o not in have and o.type != "EMPTY"]
        self.heroes = {k: Hero(k, tuple(G + Vector(p))) for k, p in PLACES.items()}
        self.world_of = {kind: C + at for at, _, kind, _ in WORLDS}
        self.disc = lathe("disc", [(0, 0), (11, 0), (11, -0.4)], bpy.data.materials["stone"], 96)
        self.disc.location = G
        self.shard = Shard()
        self.shard.light.visible_camera = self.shard.light.visible_glossy = False
        # where the two shots leave (six): fixed, so that every picture can be made on its own
        self.a0 = G + Vector((-1.95, 0.35, 0)) + Matrix.Rotation(0.30, 3, "Z") @ (Vector(self.THROWN) + Vector((0, -0.12, 0.34)))
        self.b0 = G + Vector(GATHER["lava"]) + Vector((-0.15, -0.55, 2.35))
        self.shots = [Shot("shot.a", (1.0, 0.42, 0.06)), Shot("shot.b", (0.15, 0.85, 1.0))]
        for s in self.shots:
            s.l.visible_camera = False
        self.rim = area("dark.rim", tuple(G + Vector((-4, 9, 7))), tuple(G + Vector((0, 0, 1))), 6, (0.35, 0.28, 1.0), 0)
        room = ("lens", "rib", "rail", "post", "foot", "bolt", "floor")
        self.room_parts = [o for o in bpy.data.objects if o.name.startswith(room) and o.type == "MESH"]
        self.out["sky"].visible_glossy = False
        self.lens = self.room["back"].parent
        for n in ("cap", "cap.ball"):  # the brass top belongs to the lens
            bpy.data.objects[n].parent = self.lens
        # the back of the lens again, wider: seen from close by, that night, it must reach past the edges of the picture
        self.behind = lathe("behind", [(q * 0.975, z) for q, z in bell()], bpy.data.materials["lens.light"], 128, math.radians(-32), math.radians(212), self.lens)
        ghost(self.behind)
        self.path_stones()
        # the lantern he carries that night
        self.lantern = empty("lantern", self.gulp.hands[1], (0, -0.05, -0.55))
        ghost(ball("lantern.light", 0.15, emission("lantern.light", (1.0, 0.62, 0.22), 7), parent=self.lantern))
        for z in (-0.20, 0.20):
            ball("lantern.lid", 0.15, bpy.data.materials["brass"], (0, 0, z), (1, 1, 0.3), 20, self.lantern)
        tube("lantern.bow", [(0.13 * math.cos(a), 0, 0.22 + 0.26 * math.sin(a)) for a in np.linspace(0, math.pi, 14).tolist()], [0.016] * 14, bpy.data.materials["brass"], 8, self.lantern, across=(0, 1, 0))
        l = bpy.data.lights.new("lantern", "POINT")
        l.color, l.shadow_soft_size = (1.0, 0.60, 0.25), 0.2
        self.lantern_l = bpy.data.objects.new("lantern.l", l)
        self.lantern_l.visible_camera = False
        bpy.context.scene.collection.objects.link(self.lantern_l)
        self.mode = None

    def ground(self, x, y):
        isl = bpy.data.objects["island"]
        o = Vector((x, y, 0)) - isl.location
        o.z = 40
        hit, p, _, _ = isl.ray_cast(o, Vector((0, 0, -1)))
        return p.z + isl.location.z if hit else -46.0

    def way(self, s):
        """The path from the edge of the island (s = 0) to the door (s = 1)."""
        a, b, c = Vector((19.0, -19.5, 0)), Vector((9.5, -19.0, 0)), Vector((7.05, -6.6, 0))
        p = a.lerp(b, s).lerp(b.lerp(c, s), s)
        return p

    def path_stones(self):
        rnd = random.Random(2)
        m = principled("path", (0.55, 0.46, 0.46), 0.85)
        for i in range(40):
            p = self.way(i / 39)
            q = self.way(min(1, i / 39 + 0.02))
            side = Vector((-(q - p).y, (q - p).x, 0))
            side = side.normalized() if side.length > 1e-5 else Vector((1, 0, 0))
            for k in (-0.62, 0.62):
                at = p + side * (k + rnd.uniform(-0.12, 0.12))
                z = self.ground(at.x, at.y)
                r = rnd.uniform(0.42, 0.62)
                o = ball("path.stone", 1, m, (at.x, at.y, z + 0.02), (r, r * rnd.uniform(0.7, 0.95), 0.10), 14)
                o.rotation_euler = (0, 0, rnd.uniform(0, 3))
                self.outside.append(o)
        # grass and stones beside it
        blades, rocks = [], []
        for _ in range(900):
            p = self.way(rnd.random())
            a, d = rnd.uniform(0, TAU), 1.25 + 9 * rnd.random() ** 1.7
            x, y = p.x + d * math.cos(a), p.y + d * math.sin(a)
            if math.hypot(x - C.x, y - C.y) < 8.2 or min((self.way(q / 24) - Vector((x, y, 0))).length for q in range(25)) < 1.15:
                continue
            z = self.ground(x, y)
            if rnd.random() < 0.06:
                rocks.append(dome(Vector((x, y, z - 0.05)), Vector((rnd.uniform(-.2, .2), rnd.uniform(-.2, .2), 1)), rnd.uniform(0.18, 0.55), 0.7, 7, 4))
            else:
                for _ in range(4):
                    blades.append(spike(Vector((x + rnd.uniform(-.14, .14), y + rnd.uniform(-.14, .14), z - 0.03)), Vector((rnd.uniform(-.5, .5), rnd.uniform(-.5, .5), 1)), 0.035, rnd.uniform(0.25, 0.65), 3))
        g = empty("green")
        for o in (many("grass", blades, two_tone("grass", (0.03, 0.09, 0.07), (0.10, 0.22, 0.10), 0.9), g), many("rocks", rocks, principled("rocks", (0.16, 0.14, 0.17), 0.9), g)):
            self.outside.append(o)

    # ----- who is on -----
    def group(self, objs, on):
        for o in objs:
            hide(o, not on)

    # ----- 0 to 49: one camera -----
    CAM = [(0.0, (3.0, -243.0, -5.0)), (3.6, (3.0, -235.0, -4.4)), (4.8, (3.0, -224.0, -3.6)), (5.6, (2.8, -180.0, -1.5)), (6.4, (2.0, -78.0, 1.4)), (7.1, (1.0, -23.0, 2.3)), (7.9, (0.35, -10.0, 2.0)),
           (12.0, (0.5, -9.1, 1.9)), (16.0, (0.6, -8.7, 1.88)), (19.6, (0.9, -8.6, 1.88)), (22.0, (1.15, -8.6, 1.9)), (24.6, (1.85, -7.5, 1.95)), (27.0, (1.80, -7.3, 1.88)), (29.0, (1.80, -6.6, 1.88)), (31.5, (1.85, -6.2, 1.88)),
           (32.1, (2.1, -7.2, 2.1)), (32.9, (2.8, -18.0, 2.6)), (33.8, (3.0, -68.0, 1.4)), (34.8, (3.0, -164.0, -1.8)), (35.9, (3.0, -217.0, -3.4)), (38.0, (3.0, -233.0, -3.9)), (39.2, (3.0, -233.6, -3.95)), (43.4, (3.0, -232.7, -3.95)), (46.7, (3.0, -232.0, -3.95)), (47.9, (3.0, -228.9, -3.95)), (49.0, (3.0, -224.45, -3.95))]
    AT = [(0.0, (3.2, 0, -3.0)), (5.2, (3.2, 0, 0.5)), (7.1, (1.6, 0, 1.9)), (7.9, (1.05, 0, 1.72)), (12.0, (1.12, 0, 1.68)), (16.0, (1.12, 0, 1.64)), (19.6, (1.12, 0, 1.64)), (22.0, (1.22, 0, 1.66)), (24.6, (1.85, 0, 1.74)), (27.0, (1.78, 0, 1.72)), (29.0, (1.82, 0, 1.74)), (31.5, (1.85, 0, 1.78)),
          (32.9, (3.2, 0, 2.6)), (35.6, (3.2, 0, -2.0)), (38.0, (3.2, 0, -3.0)), (39.2, (3.1, -200, -3.75)), (43.4, (3.0, -200, -3.75)), (49.0, (3.0, -200, -3.95))]

    def look_from(self, t):
        cam, at = path(t, self.CAM), path(t, self.AT)
        shake = sum(math.exp(-(t - q) * 8) * math.sin((t - q) * 40) for q in KNOCKS if t > q) * 0.02
        far = min(1, max(0, (-cam[1] - 12) / 100))
        w = 0.02 + 0.25 * far
        aim(self.cam, (cam[0] + w * drift(t, 5, 0.8), cam[1], cam[2] + 0.75 * w * drift(t, 6, 0.8) + shake), (at[0], at[1], at[2] + shake * 0.5))
        self.cam.data.lens = 44

    def pose(self, t):
        near = 5.2 < t < 32.1
        smile = 32.55 < t < 38.45
        meet = t >= ROUND
        # who is there
        self.group(self.room_parts, not meet)
        self.group(self.outside, not meet)
        hide(self.behind, True)
        if meet:
            hide(self.out["blue"], False)
        self.group([self.disc], meet)
        for h in self.heroes.values():
            h.show(meet and t > 43.6)
        self.lens.location.z, self.lens.scale = 0, (1, 1, 1)
        sky = keys(t, [(0.5, 0.0), (3.0, 1.0), (30.65, 1.0), (30.75, 0.2), (31.3, 0.2), (31.7, 0.0), (32.4, 0.0), (33.3, 0.62), (37.3, 0.50), (38.3, 0.36), (39.7, 0.34), (ROUND - 0.08, 0.0), (ROUND, 0.0), (41.3, 0.16), (43.0, 0.16), (46.0, 0.22)])
        # lights of the lamp room: off when nobody is in it
        if near or smile:
            self.lamp_scene(min(t, 31.75))
        if not near:
            gulp_on = meet
            for who, on in ((self.gulp, gulp_on), (self.echo, False)):
                if on != getattr(who, "on", None):
                    who.show(on)
                    who.on = on
            if not gulp_on:  # lamp_scene and its fists have shown his hand again
                for i in (0, 1):
                    self.group([q for o in (self.gulp.open[i], self.gulp.fist[i]) for q in (o, *o.children)], False)
            hide(self.rag, True)
            hide(self.rag2, True)
            for o, _, _ in self.waves:
                hide(o, True)
        else:
            for who in (self.gulp, self.echo):
                if not getattr(who, "on", False):
                    who.show(True)
                    who.on = True
            self.echo.fists(1, t > 24.95)
        lamp = keys(t, [(1.42, 0.0), (1.50, 0.55), (1.66, 0.35), (1.95, 1.0), (30.0, 1.0)])
        if t < 5.7:
            self.lamp(lamp)
            self.room["moon"].data.energy = self.room["fill"].data.energy = 0
        elif t < 8:
            k = ramp(t, 5.7, 6.4)
            self.room["moon"].data.energy, self.room["fill"].data.energy = self.base["moon"] * k, self.base["fill"] * k
        if t >= 31.75:
            self.lamp(0)
            self.room["moon"].data.energy = self.room["fill"].data.energy = 0
        self.bg.inputs[1].default_value = sky
        # the worlds
        if not meet:
            k = [ramp(t, WAKE[i], WAKE[i] + 0.35) if t < 20 else 1 - ramp(t, SLEEP[i], SLEEP[i] + 0.16) for i in range(6)]
            if 8.6 < t < 34:  # not in the picture: their light must not reach the lamp room
                k = [0.6 * (1 - ramp(t, 30.6, 30.75))] * 6
            elif 34 <= t < 34.3:
                k = [ramp(t, 34, 34.3)] * 6
            self.worlds.light(k, self.cam, dim=min(1, sky * 1.3), t=t)
            tower = lamp if t < 30 else 0
            self.out["windows"].node_tree.nodes["Emission"].inputs[1].default_value = 1.6 * tower
            self.out["warm"].data.energy = 2500 * tower * (1 - ramp(t, 6.0, 7.0))
            self.out["sky"].data.energy = 26000 * min(1, sky * 1.2) * (1 - ramp(t, 6.0, 7.0) if t < 30 else 0.8)
            set_glow(self.out["halo"], lamp * keys(t, [(5.3, 0.55), (5.9, 1.3), (6.3, 1.0), (7.0, 0.0)]) if t < 8 else 0)
            # the beam: from world to world, then it swings towards us and we ride it in
            b = self.out["beam"]
            on = keys(t, [(1.7, 0.0), (2.0, 1.0), (6.3, 1.0), (7.0, 0.0)]) if t < 8 else 0
            hide(b, on <= 0)
            if on > 0:
                stops = [(WAKE[w] + 0.10, tuple(WORLDS[w][0] - Vector((0, 0, 3)))) for w in ORDER]
                first = (1.6, (-10.0, -20.0, -60.0))
                last = (5.75, (-0.6, -70.0, -1.6))
                d = Vector(path(t, [first, *stops, last]))
                b.rotation_euler = d.to_track_quat("Y", "Z").to_euler()
                b.data.materials[0].node_tree.nodes["beam"].inputs[1].default_value = (0.85 + 0.5 * ramp(t, 5.3, 5.8)) * on
            face_to(self.out["halo"], self.cam)
        # the blue light never goes out
        self.look_from(t)
        breathe = 0.5 + 0.12 * math.sin(t * 1.9)
        hide(self.out["blue"], 6.6 < t < 32.4)
        set_glow(self.out["blue.halo"], breathe * (0 if 6.6 < t < 32.4 else 1))
        face_to(self.out["blue.halo"], self.cam)
        if not meet:
            for w in self.worlds.w:
                face_to(w["halo"], self.cam)
        self.smile_in_the_dark(t, smile)
        if t > 38.45:
            self.six(t)
        else:
            self.shard.show(False)
            for s in self.shots:
                s.at((0, 0, 0), (1, 0, 0), -1)
            for h in self.heroes.values():
                h.eyes.set(0)
            self.rim.data.energy = 0
        for o in (*self.lantern.children_recursive, self.lantern_l):
            hide(o, True)

    def smile_in_the_dark(self, t, on):
        """In the dead lamp a smile opens. The tower gets small behind us; the smile does not."""
        e = self.echo
        parts = [o for o in e.body.children if o.name.startswith(("echo.eye", "echo.pup", "echo.hi", "echo.mouth", "echo.tooth"))]
        if not on:
            if t > 38 or 31.7 < t < 32.6:
                self.group(parts, False)
            return
        self.group(parts, True)
        for i in (0, 1):
            for o in (e.open[i], e.fist[i], e.arms[i]):
                self.group((o, *o.children), False)
        d = (Vector(self.cam.location) - Vector((3.3, 0.2, 2.6))).length
        s = min(9.5, max(1.0, 0.060 * d))
        e.root.scale = (-s, s, s)
        e.root.location = Vector((3.3, 0.2 - 0.6 * s, 2.7 - 1.36 * s))
        e.root.rotation_euler = (0, 0, 0.0)
        e.body_at(0.10 * math.sin(t * 0.6), 0, 0)
        o = keys(t, [(32.65, 0.0), (33.3, 1.0, glide), (37.75, 1.0), (38.2, 0.0)])
        eyes = keys(t, [(33.2, 0.0), (33.7, 1.0, glide), (37.5, 1.0), (37.95, 0.0)])
        thin = dict(WIDE, up=-0.40, low=-0.42, tooth=0.0)
        thin.update(xl=-0.60, xr=0.66)
        m = mix(thin, dict(WIDE, xl=-0.60, xr=0.66, yl=0.27, yr=0.36), o)
        e.face(m, (0.0, -0.1), 0.985 * (1 - eyes), 0.35 * eyes, 0.5, 0.6)
        show = ramp(t, 32.6, 32.8) * (1 - ramp(t, 38.15, 38.3))
        self.glows("echo", 1.0 * show)

    # ----- 38.5 to 49: eyes in the dark, the duel, the shard -----
    def six(self, t):
        g = self.gulp
        # the eyes open one after the other; they look round; then all of them turn to him
        turn = ramp(t, 41.05, 41.22, soft_out)
        flash = math.exp(-(t - FLASH) * 1.5) if t >= FLASH else 0
        shard_z = keys(t, [(43.3, 6.0), (45.1, 0.0, soft_out)])
        sp = SHARD_AT + Vector((0.05 * drift(t, 8), 0, shard_z + 0.05 * math.sin(t * 1.3)))
        x = keys(t, [(43.7, 0.0), (44.7, -1.95)])
        hop = abs(math.sin((t - 43.7) / 1.0 * math.pi * 3)) * 0.12 if 43.7 < t < 44.7 else 0
        gulp_at = G + Vector((x, 0.35, 0))
        for i, (k, h) in enumerate(self.heroes.items()):  # they gather round the shard, each in its own time
            a = 43.75 + 0.13 * i
            q = ramp(t, a, a + 0.9)
            step = abs(math.sin(q * math.pi * 3)) * 0.10 if k != "nap" else 0.07 * math.sin(t * 1.7)
            h.root.location = G + Vector(PLACES[k]).lerp(Vector(GATHER[k]), q) + Vector((0, 0, step))
            come = ramp(t, COME + 0.05 * i, COME + 0.75 + 0.05 * i, glide)
            if come < 1:  # first its eyes are on its dark world, far away; then they come
                eyes_at = Vector(h.eyes.c)
                w = self.world_of[k] - self.cam.location
                far = self.cam.location + w * ((G.y + 1.0 - self.cam.location.y) / w.y) - eyes_at
                h.root.location = far.lerp(h.root.location, come) - Vector((0, 0, 0.5 * math.sin(math.pi * come)))
            h.root.rotation_euler = (0, 0, (-0.35 if GATHER[k][0] > 1 else 0.3 if GATHER[k][0] < -2 else 0) * q)
        wake = keys(t, [(43.3, 0.0), (45.0, 0.10), (FLASH, 0.12), (FLASH + 0.05, 1.0), (48.0, 0.75), (49.0, 0.75)])
        watch = ramp(t, 43.45, 43.8)
        for i, (k, h) in enumerate(self.heroes.items()):
            o = ramp(t, OPEN[k], OPEN[k] + 0.16)
            for q in (0.55 + 0.13 * i, 2.9 + 0.37 * i, 5.3 + 0.41 * (i * 3 % 5)):
                if not 46.0 < OPEN[k] + q < 47.4:  # nobody blinks at the flash
                    o = min(o, 1 - bump(t, OPEN[k] + q, OPEN[k] + q + 0.17))
            eye = h.root.location + Vector((0, -0.8, 0.95))
            roam = (0.75 * drift(t, i + 2, 2.2), 0.35 * drift(t, i + 9, 1.9))
            to = gulp_at + Vector((0, 0, 1.5)) - eye
            at_gulp = (max(-1, min(1, to.x / 2.2)), max(-1, min(1, to.z / 2.4 - 0.05)))
            to = sp - eye
            at_shard = (max(-1, min(1, to.x / 2.6)), max(-1, min(1, to.z / 2.6)))
            duel = ramp(t, 44.7, 45.0) * (1 - ramp(t, FLASH, FLASH + 0.15)) if k == "lava" else 0
            look = mix(mix(mix(roam, at_gulp, turn), at_shard, watch), at_gulp, duel)
            h.eyes.set(o, look, narrow=0.5 * turn * (1 - watch) + 0.6 * duel)
            h.eyes.glow.node_tree.nodes["Emission"].inputs[1].default_value = 1.15
        lava = self.heroes["lava"].root  # it swings back and throws
        lava.rotation_euler = (0, keys(t, [(45.0, 0.0), (45.55, 0.16), (45.72, 0.18), (45.85, -0.18, soft_out), (46.5, 0.0)]), lava.rotation_euler.z)
        lava.scale = (1, 1, keys(t, [(45.0, 1.0), (45.6, 0.84), (45.72, 0.84), (45.84, 1.14, soft_out), (46.4, 1.0)]))  # and it spits
        hide(g.root, False)
        talk = 0.5 + 0.5 * math.sin((t - 41.9) * 15) * math.cos((t - 41.9) * 6.1) if 41.9 < t < 43.1 else 0
        o = ramp(t, OPEN["gulp"], OPEN["gulp"] + 0.14)
        blink = max(1 - o, bump(t, 41.35, 41.5), bump(t, 43.35, 43.5), bump(t, 47.6, 47.76))
        look = keys(t, [(41.0, (0.0, 0.0)), (41.35, (0.0, 0.0)), (41.5, (-0.9, 0.0)), (41.72, (-0.9, 0.0)), (41.82, (0.9, 0.0)), (42.05, (0.9, 0.0)), (42.2, (0.0, -0.1)), (43.4, (0.0, -0.1)), (43.6, (0.0, 0.85)), (45.0, (0.55, 0.05))])
        small = dict(xl=-0.10, yl=-0.13, xr=0.24, yr=-0.10, up=0.05, low=-0.05, tooth=0.0)
        mouth = mix(small, dict(LITTLE_O, low=-0.24), talk) if t < 44 else keys(t, [(44.0, small), (45.2, FLAT), (FLASH, FLAT), (FLASH + 0.12, LITTLE_O, pop)])
        g.root.location, g.root.rotation_euler = gulp_at + Vector((0, 0, hop)), (0, 0, 0.30 * ramp(t, 44.0, 44.8))
        for b in g.boots:
            b.location.z = 0
        shrink = 0.07 * ramp(t, 41.1, 41.3) * (1 - ramp(t, 43.4, 43.8))
        throw = keys(t, [(45.0, 0.0), (45.55, -0.20), (45.68, -0.20), (45.84, 0.18, soft_out), (46.5, 0.0)])
        g.body_at(0.03 * drift(t, 1) + throw, 0.02, 0, 0.012 * math.sin(t * 2.4) + shrink)
        g.face(mouth, look, blink, 0, 0.35 * ramp(t, 41.05, 41.2) * (1 - ramp(t, 43.4, 43.8)) + 0.6 * flash, 1 - 0.25 * ramp(t, 41.05, 41.2))
        # he swings back, throws, and the hand sinks
        rest, turn_ = (-1.12, -0.35, 1.0), (0.2, 2.7, 0.3)
        g.reach(1, (1.12, -0.33, 0.98), (0.2, -2.7, -0.3))
        g.reach(0, keys(t, [(44.9, rest), (45.5, self.BACK), (45.68, self.BACK), (SHOTS + 0.06, self.THROWN, soft_out), (46.1, self.THROWN), (46.6, rest)]),
                keys(t, [(44.9, turn_), (45.5, (0.5, -0.2, -0.2)), (45.68, (0.5, -0.2, -0.2)), (SHOTS + 0.06, (-0.9, -0.3, -0.4), soft_out), (46.1, (-0.9, -0.3, -0.4)), (46.6, turn_)]))
        if t >= ROUND:
            g.fists(0, 45.2 < t < SHOTS - 0.03)
        g.bead_at(-1.9 + 0.3 * math.sin(t * 0.8))
        # in the dark only his eyes and mouth show; ring and bead come with the light of the shard
        self.glows("gulp", o)
        bpy.data.materials["gulp.teal"].node_tree.nodes["Emission"].inputs[1].default_value = 0.9 * ramp(t, 43.6, 44.6)
        bpy.data.materials["gulp.orange"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.2 * ramp(t, 43.6, 44.6)
        for m in ("h.lava", "h.fire"):
            nt = bpy.data.materials[m].node_tree.nodes
            (nt["lit"].inputs[1] if "lit" in nt else nt["Emission"].inputs[1]).default_value = (3.0 if m == "h.lava" else 2.0) * (0.10 + 0.9 * min(1, wake)) * ramp(t, 43.8, 44.8)
        # the shard
        sh = self.shard
        there = t > 43.3
        sh.show(there)
        if there:
            sway = keys(t, [(43.3, 1.0), (45.6, 0.35), (47.0, 0.0)])
            sh.root.location = sp
            sh.root.scale = (0.62,) * 3
            sh.root.rotation_euler = (0.10 * sway * math.sin(t * 1.1), 0.16 * sway * math.sin(t * 0.9 + 1), 0.45 * sway * math.sin(t * 1.25))
            sh.light.location = sp + Vector((0, -1.5, 0.25))
            sh.light.data.energy = 1300 * wake * (1 + 1.8 * flash)
            sh.edge.node_tree.nodes["Emission"].inputs[1].default_value = 0.5 + 1.6 * wake
            sh.halo.location = sp + Vector((0, 0.4, 0))
            set_glow(sh.halo, 0.05 + 0.20 * wake + 0.35 * flash)
            face_to(sh.halo, self.cam)
            bpy.data.materials["portal"].node_tree.nodes["memory"].inputs[1].default_value = keys(t, [(43.3, 0.10), (45.0, 0.22), (FLASH, 0.22), (FLASH + 0.25, 1.0)])
        self.rim.data.energy = 700 * keys(t, [(40.8, 0.0), (41.5, 0.10), (43.4, 0.10), (44.6, 0.35), (FLASH, 0.35), (FLASH + 0.05, 1.0)])
        # two shots: one from his hand, one from the fire mountain's top; they fly in a slow bow and cross in the glass
        x = (t - SHOTS) / (FLASH - SHOTS)
        for shot, a, side in ((self.shots[0], self.a0, -1), (self.shots[1], self.b0, 1)):
            if x <= 0:
                if side < 0:  # the ball lies in his hand
                    a = gulp_at + Matrix.Rotation(g.root.rotation_euler.z, 3, "Z") @ (Vector(g.hands[0].location) + Vector((0, -0.12, 0.34)))
                shot.charge(a, ramp(t, 45.3, 45.65))
            else:
                shot.at(a, sp + Vector((0.1 * side, -0.12, 0)), x, 160, bow=0.95 if side < 0 else 0.75)

    # ----- the night in the shard -----
    CAM2 = [(43.0, (7.2, -31.0, -43.2)), (49.0, (7.2, -28.8, -43.0)), (49.6, (7.6, -29.2, -43.05)), (50.9, (13.0, -33.6, -43.4)), (51.75, (13.0, -34.1, -43.4)), (52.35, (9.4, -28.0, -24.0)), (52.95, (4.5, -19.0, -3.2)), (53.9, (3.45, -12.4, 2.2)), (55.0, (3.3, -6.6, 2.05)), (55.9, (3.3, -2.9, 1.85)), (56.2, (3.3, -2.3, 1.82)), (58.8, (3.3, -2.05, 1.80))]
    AT2 = [(49.6, (12.0, -18.0, -42.0)), (50.9, (8.7, -7.4, -30.3)), (51.75, (8.6, -7.2, -29.9)), (52.35, (4.4, -2.0, -6.0)), (52.95, (3.4, 0.0, 1.6)), (53.9, (3.3, 1.0, 2.3)), (55.0, (3.35, 1.0, 1.95)), (56.2, (3.35, 1.0, 1.78)), (58.8, (3.35, 1.0, 1.76))]
    STOPS = 49.45  # he stands still and looks up, and we look where he looks

    def walker(self, t):
        """Where he is on the path at second t, and which way he goes."""
        s = 0.02 + 0.046 * (min(t, self.STOPS + 0.25 * soft_out((t - self.STOPS) / 0.5)) - 43.0)
        p, q = self.way(s), self.way(s + 0.02)
        return p, self.ground(p.x, p.y), math.atan2((q - p).y, (q - p).x) + math.pi / 2

    def pose_memory(self, t):
        self.group(self.room_parts, True)
        self.group(self.outside, True)
        hide(self.behind, False)
        self.group([self.disc], False)
        for h in self.heroes.values():
            h.show(False)
            h.eyes.set(0)
        self.shard.show(False)
        for s in self.shots:
            s.at((0, 0, 0), (1, 0, 0), -1)
        self.rim.data.energy = 0
        hide(self.out["beam"], True)
        hide(self.rag, True)
        hide(self.rag2, True)
        for o, _, _ in self.waves:
            hide(o, True)
        self.crack.grow(0)
        cam = path(t, self.CAM2)
        p, z, _ = self.walker(t)
        with_him = Vector((p.x - 1.5, p.y, z + 1.95))
        at = tuple(with_him.lerp(Vector(path(t, self.AT2)), ramp(t, 49.6, 51.0)))  # slower than the lens opens: Gulp stays in the picture
        shake = sum(math.exp(-(t - q) * 9) * math.sin((t - q) * 44) for q in SEEN2 if t > q) * 0.012
        aim(self.cam, (cam[0] + 0.03 * drift(t, 5, 0.8), cam[1], cam[2] + 0.02 * drift(t, 6, 0.8) + shake), (at[0], at[1], at[2] - shake), 0.02 * drift(t, 3, 0.7))
        self.cam.data.lens = keys(t, [(49.55, 39.0), (50.55, 11.3), (51.75, 11.3), (52.9, 30.0), (54.5, 35.0)])
        # Gulp on his way up, lantern in hand
        g = self.gulp
        low = t < 52.6
        if low != getattr(g, "on", None):
            g.show(low)
            g.on = low
        for o in (*self.lantern.children_recursive, self.lantern_l):
            hide(o, not low)
        if low:
            p, z, head = self.walker(t)
            up = ramp(t, self.STOPS + 0.1, self.STOPS + 0.55)
            st = min(t, self.STOPS + 0.1) * 6.4
            g.root.location, g.root.rotation_euler = (p.x, p.y, z + 0.05), (0, 0, head)
            for i, b in enumerate(g.boots):
                w = st + math.pi * i
                b.location.y, b.location.z = 0.22 * math.cos(w), 0.20 * max(0, math.sin(w))
            g.body_at(0.09 * math.sin(st) * (1 - up), 0.04 - 0.40 * up, 0.80 - 0.45 * up + 0.05 * math.sin(st), 0.03 * math.sin(2 * st), 0.05 * abs(math.sin(st)))
            g.face(mix(SMIRK, SMILE, 0.5), (0.0, 0.1 + 0.8 * up), max(bump(t, 48.2, 48.38), bump(t, self.STOPS + 0.12, self.STOPS + 0.3)))
            g.reach(1, (1.22, -0.42, 0.98 + 0.05 * math.sin(st)), (0.0, 0.0, 0.2))
            g.reach(0, (-1.15, -0.2 - 0.25 * math.sin(st), 0.95), (0.2, 2.8, 0.3))
            g.bead_at(1.1 + 0.4 * math.sin(t))
            self.glows("gulp", 1)
            self.lantern_l.location = Vector((p.x, p.y, z)) + Matrix.Rotation(head, 3, "Z") @ Vector((1.25, -0.95, 0.75))
            self.lantern_l.data.energy = 850 * (1 + 0.08 * drift(t, 4, 5))
        # what sits in the lamp
        e = self.echo
        if not getattr(e, "on", False):
            e.show(True)
            e.on = True
        for o in e.body.children:
            hide(o, False)
        e.root.scale = (-1, 1, 1)
        near = keys(t, [(54.75, 0.0), (55.75, 1.0, glide)])
        turn = keys(t, [(54.15, 0.0), (54.75, 1.0, glide)])
        seen = keys(t, [(53.75, 0.0), (53.9, 1.0)])
        e.root.location = Vector((3.05, 0.55, 0.25)).lerp(Vector((3.36, 1.75, 0.25)), smooth((t - 52) / 1.2)).lerp(Vector((3.36, 1.42, 0.25)), near)
        e.root.rotation_euler = (0, 0, mix(keys(t, [(51.6, 0.35), (52.8, 0.85)]), 0.0, turn))
        # Seen from the path the lamp and what sits in it are twice as big, and above the edge that would hide them: as
        # when the light went out, the smile does not get small. On the way up they come back to their size.
        far = 1 - ramp(t, 51.95, 52.95, glide)
        big, high = 1 + 1.5 * far, 5.4 * (1 - ramp(t, 52.3, 53.12))
        self.lens.location.z, self.lens.scale = high, (big,) * 3
        e.root.location = C + (e.root.location - C) * big + Vector((0.4 * far, -2.6 * far, high))
        own = big * (1 + 0.15 * far)
        e.root.scale = (-own, own, own)
        head = keys(t, [(54.3, 0.0), (55.2, 0.42, glide), (55.8, 0.18), (57.9, 0.18), (58.4, 0.34)])
        e.body_at(head, mix(keys(t, [(51.6, 0.55), (52.8, 0.16)]), 0.0, turn), 0, 0, 0, (0, 0))
        look = mix(mix((-0.4, -0.75), (-0.95, 0.1), seen), (0.0, 0.0), turn)
        grin = dict(WIDE, xl=-0.76, xr=0.84, yl=0.27, yr=0.38)
        e.face(mix(SMILE, grin, ramp(t, 54.4, 55.4)), look, bump(t, 54.2, 54.34), 0.32 - 0.14 * near, 0.3 + 0.4 * turn, 1 - 0.45 * turn)
        lift = keys(t, [(55.5, 0.0), (56.05, 1.0, glide), (57.95, 1.0), (58.3, 0.6)])
        tap = max((max(0, 1 - abs(t - k) / 0.12) for k in SEEN2), default=0)
        hang = (1.14, -0.30, 1.00)
        up = (0.63, -1.45 - 0.42 * tap, 1.52 + 0.05 * tap)
        e.reach(1, mix(hang, up, lift), mix((0.2, -2.7, -0.3), (-0.5 * (1 - tap) + 0.05, 0.0, 0.0), lift))
        e.reach(0, (-1.14, -0.30, 1.00), (0.2, 2.7, 0.3))
        e.fists(1, lift > 0.2)
        e.bead_at(-2.3 + 0.2 * math.sin(t))
        e.glow.node_tree.nodes["Emission"].inputs[0].default_value = (0.74, 0.90, 1.0, 1)
        self.glows("echo", 1.0)
        # light: the lamp burns, a little too warm and too still
        k = 0.85 - 0.45 * ramp(t, 54.6, 56.0) - sum(0.18 * math.exp(-(t - q) * 7) for q in SEEN2 if t > q)
        self.lamp(max(0.05, k))
        self.lens_mats[1].node_tree.nodes["veil"].inputs[0].default_value = 0.13 * (1 - ramp(t, 55.0, 55.8))
        self.room["key"].data.energy = 0
        self.room["in"].data.energy = self.base["in"] * k
        self.room["moon"].data.energy = self.base["moon"] * 0.5
        self.room["fill"].data.energy = self.base["fill"] * (0.4 + 1.0 * near)
        self.bg.inputs[1].default_value = 1.0
        up_there = ramp(t, 51.0, 53.0)
        self.worlds.light([1] * 6, self.cam, 1.0, t)
        for w in self.worlds.w:
            face_to(w["halo"], self.cam)
        self.out["windows"].node_tree.nodes["Emission"].inputs[1].default_value = 1.6
        self.out["warm"].data.energy = 2500 * (1 - up_there)
        self.out["sky"].data.energy = 30000 * (1 - up_there)
        set_glow(self.out["halo"], 0.4 * (1 - ramp(t, 51.5, 53.2)))
        face_to(self.out["halo"], self.cam)
        set_glow(self.out["blue.halo"], 0.5)
        face_to(self.out["blue.halo"], self.cam)
        hide(self.out["blue"], False)
