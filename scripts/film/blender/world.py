"""Everything outside the lamp room: the tower on its island, six worlds, the small blue light, the beam."""
import math
import random
import numpy as np
import bpy
from mathutils import Vector, Matrix, noise
from kit import *
from room import LENS, _stone

C = Vector((LENS[0], LENS[1], 0))  # the lamp, seen from far away
LAMP = C + Vector((0, 0, 3.0))
BLUE = C + Vector((0, 40, 38.5))  # the one light that never goes out
# place (from the lamp), size, name, its light
WORLDS = [
    (Vector((-65, -14, 19)), 11.5, "gulp", (0.62, 0.32, 1.0)),
    (Vector((-34, 36, 29.5)), 9.5, "nap", (1.0, 0.90, 0.55)),
    (Vector((37, 12, 28)), 10.0, "lava", (1.0, 0.40, 0.14)),
    (Vector((66, -18, 10)), 11.5, "leaf", (0.45, 1.0, 0.35)),
    (Vector((55, 16, -27)), 11.0, "ice", (0.45, 0.85, 1.0)),
    (Vector((-52, 4, -26)), 11.5, "cap", (0.95, 0.40, 0.95)),
]


def glow_disc(name, col, power, r, parent=None):
    """A soft round glow that always looks at the camera (turned by hand every picture)."""
    def b(n, link):
        g = n("ShaderNodeTexCoord")
        ln = n("ShaderNodeVectorMath", operation="LENGTH")
        link(g.outputs["Object"], ln.inputs[0])
        m = n("ShaderNodeMapRange")
        m.inputs["From Min"].default_value, m.inputs["From Max"].default_value = 1.0, 0.0
        link(ln.outputs["Value"], m.inputs[0])
        p = n("ShaderNodeMath", operation="POWER")
        p.inputs[1].default_value = 2.6
        link(m.outputs[0], p.inputs[0])
        k = n("ShaderNodeMath", operation="MULTIPLY")
        k.name = "glow"
        k.inputs[1].default_value = power
        link(p.outputs[0], k.inputs[0])
        e = n("ShaderNodeEmission")
        e.inputs[0].default_value = (*col, 1)
        link(k.outputs[0], e.inputs[1])
        a = n("ShaderNodeAddShader")
        link(n("ShaderNodeBsdfTransparent").outputs[0], a.inputs[0])
        link(e.outputs[0], a.inputs[1])
        return a
    n = 48
    o = mesh(name, [(0, 0, 0)] + [(math.cos(TAU * i / n), math.sin(TAU * i / n), 0) for i in range(n)], [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)], mat(name, b), parent=parent)
    o.scale = (r, r, r)
    return ghost(o)


def set_glow(o, k):
    o.data.materials[0].node_tree.nodes["glow"].inputs[1].default_value = k
    hide(o, k <= 0.0005)


def face_to(o, cam, scale=None):
    o.rotation_euler = (Vector(cam.location) - o.location).to_track_quat("Z", "Y").to_euler()
    if scale:
        o.scale = (scale,) * 3


def beam_mat():
    def b(n, link):
        g = n("ShaderNodeTexCoord")
        s = n("ShaderNodeSeparateXYZ")
        link(g.outputs["Object"], s.inputs[0])
        far = n("ShaderNodeMapRange")  # along the beam: strong at the lamp
        far.inputs["From Min"].default_value, far.inputs["From Max"].default_value = 1.0, 0.0
        link(s.outputs["Y"], far.inputs[0])
        p = n("ShaderNodeMath", operation="POWER")
        p.inputs[1].default_value = 1.5
        link(far.outputs[0], p.inputs[0])
        lw = n("ShaderNodeLayerWeight")
        lw.inputs[0].default_value = 0.5
        inv = n("ShaderNodeMath", operation="SUBTRACT")
        inv.inputs[0].default_value = 1.0
        link(lw.outputs["Facing"], inv.inputs[1])
        e2 = n("ShaderNodeMath", operation="POWER")
        e2.inputs[1].default_value = 1.8
        link(inv.outputs[0], e2.inputs[0])
        m = n("ShaderNodeMath", operation="MULTIPLY")
        link(p.outputs[0], m.inputs[0])
        link(e2.outputs[0], m.inputs[1])
        k = n("ShaderNodeMath", operation="MULTIPLY")
        k.name = "beam"
        k.inputs[1].default_value = 1.0
        link(m.outputs[0], k.inputs[0])
        e = n("ShaderNodeEmission")
        e.inputs[0].default_value = (1.0, 0.70, 0.32, 1)
        link(k.outputs[0], e.inputs[1])
        a = n("ShaderNodeAddShader")
        link(n("ShaderNodeBsdfTransparent").outputs[0], a.inputs[0])
        link(e.outputs[0], a.inputs[1])
        return a
    return mat("beam", b)


def rocky(name, r, material, amp, freq, seed, squash=(1, 1, 1), sub=5, parent=None):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1)
    o = bpy.context.object
    o.name = name
    off = Vector((seed * 3.1, seed * 1.7, seed * 0.9))
    for v in o.data.vertices:
        d = v.co.normalized()
        h = noise.fractal(d * freq + off, 0.9, 2.1, 5)
        v.co = Vector((d.x * squash[0], d.y * squash[1], d.z * squash[2])) * r * (1 + amp * h)
    o.data.shade_smooth()
    o.data.materials.append(material)
    if parent:
        o.parent = parent
    return o


def two_tone(name, a, b, scale, cut=(0.42, 0.6), rough=0.8, bump=0.4, glow=None):
    """Two colours in noise patches; glow: (colour, power) lights the second one (node "lit")."""
    def f(n, link):
        g = n("ShaderNodeTexCoord")
        t = n("ShaderNodeTexNoise")
        t.inputs["Scale"].default_value = scale
        t.inputs["Detail"].default_value = 6
        link(g.outputs["Object"], t.inputs["Vector"])
        r = n("ShaderNodeValToRGB")
        r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = cut
        r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (*a, 1), (*b, 1)
        link(t.outputs[0], r.inputs[0])
        p = n("ShaderNodeBsdfPrincipled")
        p.inputs["Roughness"].default_value = rough
        link(r.outputs[0], p.inputs["Base Color"])
        bp = n("ShaderNodeBump")
        bp.inputs["Strength"].default_value = bump
        bp.inputs["Distance"].default_value = 0.6
        link(t.outputs[0], bp.inputs["Height"])
        link(bp.outputs[0], p.inputs["Normal"])
        if glow:
            m = n("ShaderNodeMapRange")
            m.inputs["From Min"].default_value, m.inputs["From Max"].default_value = cut
            link(t.outputs[0], m.inputs[0])
            q = n("ShaderNodeMath", operation="POWER")
            q.inputs[1].default_value = 2.0
            link(m.outputs[0], q.inputs[0])
            k = n("ShaderNodeMath", operation="MULTIPLY")
            k.name = "lit"
            k.inputs[1].default_value = glow[1]
            link(q.outputs[0], k.inputs[0])
            p.inputs["Emission Color"].default_value = (*glow[0], 1)
            link(k.outputs[0], p.inputs["Emission Strength"])
        return p
    return mat(name, f)


def many(name, make, material, parent):
    """Joins many small shapes (lists of verts, faces) into one mesh."""
    vs, fs = [], []
    for v, f in make:
        b = len(vs)
        vs += v
        fs += [tuple(i + b for i in q) for q in f]
    return mesh(name, vs, fs, material, parent=parent, smooth=False)


def spike(base, d, r, h, n=6, twist=0.0):
    d = d.normalized()
    s = d.orthogonal().normalized()
    u = d.cross(s)
    v = [base + (s * math.cos(TAU * i / n + twist) + u * math.sin(TAU * i / n + twist)) * r for i in range(n)] + [base + d * h]
    return v, [(i, (i + 1) % n, n) for i in range(n)]


def dome(base, d, r, k=0.7, n=10, m=5):
    d = d.normalized()
    s = d.orthogonal().normalized()
    u = d.cross(s)
    v, f = [], []
    for j in range(m):
        a = math.pi / 2 * j / (m - 1)
        for i in range(n):
            q = TAU * i / n
            v.append(base + (s * math.cos(q) + u * math.sin(q)) * r * math.cos(a) + d * r * k * math.sin(a))
    for j in range(m - 1):
        for i in range(n):
            f.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    return v, f


def around(rnd, count, front=0.25):
    """Directions on the side that looks at the camera (-y)."""
    out = []
    while len(out) < count:
        d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized()
        if d.y < front:
            out.append(d)
    return out


class Worlds:
    def __init__(self):
        rnd = random.Random(3)
        self.w = []
        for i, (at, r, kind, col) in enumerate(WORLDS):
            e = empty("world." + kind, loc=C + at)
            base = {
                "gulp": lambda: two_tone("w.gulp", (0.055, 0.016, 0.12), (0.26, 0.09, 0.42), 0.16, bump=0.8),
                "nap": lambda: two_tone("w.nap", (0.36, 0.28, 0.13), (0.85, 0.74, 0.44), 0.22, bump=0.9),
                "lava": lambda: two_tone("w.lava", (0.05, 0.020, 0.014), (0.55, 0.08, 0.01), 0.17, (0.50, 0.64), bump=0.9, glow=((1.0, 0.20, 0.02), 7.0)),
                "leaf": lambda: two_tone("w.leaf", (0.03, 0.12, 0.10), (0.13, 0.38, 0.07), 0.14, bump=0.5),
                "ice": lambda: two_tone("w.ice", (0.16, 0.36, 0.60), (0.72, 0.90, 1.0), 0.16, rough=0.25, bump=0.5),
                "cap": lambda: two_tone("w.cap", (0.10, 0.03, 0.16), (0.30, 0.10, 0.34), 0.18, bump=0.6),
            }[kind]()
            rocky("w." + kind, r, base, {"ice": 0.05, "lava": 0.10}.get(kind, 0.035), 1.6, i + 1, sub=5, parent=e)
            ds = around(rnd, 46)
            if kind == "gulp":
                ring = tube("w.ring", [(r * 1.55 * math.cos(TAU * q / 96), r * 1.55 * math.sin(TAU * q / 96), 0) for q in range(97)], [0.42] * 97, emission("w.teal", (0.05, 0.75, 0.95), 1.0), 8, e, caps=False)
                ring.rotation_euler = (0.42, 0.22, 0)
                b = Vector((-0.62, -0.72, 0.30)).normalized() * r * 1.55
                ball("w.bead", 1.7, principled("w.orange", (0.95, 0.24, 0.02), 0.35, emit=(1, 0.25, 0.03), power=0.5), tuple(b), parent=e)
                many("w.tufts", [spike(d * r * 0.98, d + Vector((0.4, 0, 0.3)), 0.8, 2.4, 5) for d in ds[:40]], two_tone("w.tuft", (0.16, 0.04, 0.28), (0.36, 0.12, 0.55), 0.5), e)
            elif kind == "nap":
                cap = principled("w.nightcap", (0.05, 0.09, 0.34), 0.8)
                pts = [Vector((0.5, 0, 0.80)) * r, Vector((0.75, 0, 1.25)) * r, Vector((1.25, 0, 1.42)) * r, Vector((1.65, 0, 1.02)) * r]
                q = [pts[0].lerp(pts[1], s).lerp(pts[1].lerp(pts[2], s), s).lerp(pts[1].lerp(pts[2], s).lerp(pts[2].lerp(pts[3], s), s), s) for s in np.linspace(0, 1, 24).tolist()]
                tube("w.capcone", q, [r * (0.66 * (1 - s) ** 0.8 + 0.07) for s in np.linspace(0, 1, 24).tolist()], cap, 28, e)
                ball("w.pom", r * 0.17, principled("w.pom", (0.9, 0.86, 0.75), 0.9), tuple(q[-1]), parent=e)
                many("w.craters", [dome(d * r * 0.985, d, rnd.uniform(0.5, 1.5), 0.12) for d in ds[:18] if d.z < 0.55], principled("w.crater", (0.30, 0.22, 0.10), 0.9), e)
            elif kind == "lava":
                v = Vector((0.25, -0.35, 0.90)).normalized()
                cone = [(r * 0.50, r * 0.82), (r * 0.36, r * 1.08), (r * 0.20, r * 1.34), (r * 0.13, r * 1.36), (r * 0.10, r * 1.26)]
                o = lathe("w.volcano", cone, base, 40, parent=e)
                o.rotation_euler = v.to_track_quat("Z", "Y").to_euler()
                self.mouth = ghost(ball("w.fire", r * 0.13, emission("w.fire", (1, 0.32, 0.04), 6), tuple(v * r * 1.30), parent=e))
            elif kind == "leaf":
                many("w.trees", [spike(d * r * 0.98, d, rnd.uniform(0.6, 1.1), rnd.uniform(2.0, 3.6), 7) for d in ds], two_tone("w.tree", (0.02, 0.10, 0.03), (0.12, 0.40, 0.06), 0.8), e)
            elif kind == "ice":
                many("w.spikes", [spike(d * r * 0.9, d + Vector((rnd.uniform(-.3, .3), 0, rnd.uniform(-.3, .3))), rnd.uniform(0.7, 1.7), rnd.uniform(3, 7), 5) for d in ds[:34]], principled("w.crystal", (0.50, 0.80, 1.0), 0.12, emit=(0.2, 0.6, 1.0), power=0.03), e)
            else:
                caps, stems, dots = [], [], []
                for d in ds[:22]:
                    s = rnd.uniform(1.0, 2.3)
                    stems.append((lambda b, dd, s: ([*[b + (dd.orthogonal().normalized() * math.cos(TAU * k / 8) + dd.cross(dd.orthogonal().normalized()) * math.sin(TAU * k / 8)) * s * 0.28 + dd * h for h in (0, s * 1.3) for k in range(8)]], [(k, (k + 1) % 8, 8 + (k + 1) % 8, 8 + k) for k in range(8)]))(d * r * 0.97, d, s))
                    caps.append(dome(d * (r * 0.97 + s * 1.2), d, s, 0.8, 14, 6))
                many("w.stems", stems, principled("w.stem", (0.75, 0.62, 0.55), 0.8), e)
                o = many("w.caps", caps, principled("w.mushcap", (0.50, 0.10, 0.52), 0.5), e)
                o.data.shade_smooth()
            # windows of its people: small warm lights
            win = emission(f"w.win.{kind}", (1.0, 0.72, 0.36), 1.0)
            many("w.windows", [dome(d * r * 1.03, d, rnd.uniform(0.13, 0.26), 0.8, 8, 3) for d in around(rnd, 34, 0.0)], win, e)
            toward = (LAMP - (C + at)).normalized()
            key = area("w.key." + kind, C + at + toward * (r * 2.6) + Vector((0, -r * 2.2, r * 0.8)), C + at, r * 1.2, (1.0, 0.80, 0.52), 1.0)
            rim = area("w.rim." + kind, C + at + Vector((-r * 1.2, r * 2.4, r * 2.2)), C + at, r, (0.34, 0.28, 1.0), 1.0)
            halo = glow_disc("w.halo." + kind, col, 0.0, r * 2.4)
            halo.location = C + at + Vector((0, r * 1.2, 0))
            self.w.append(dict(e=e, r=r, key=key, rim=rim, win=win, base=base, halo=halo, kind=kind, i=i))

    def light(self, k, cam, dim=1.0, t=0.0):
        """k: six numbers 0..1, how awake each world is. dim: the faint night light that shows their shapes."""
        for w, x in zip(self.w, k):
            r = w["r"]
            w["key"].data.energy = 95 * r * r * x
            w["rim"].data.energy = 16 * r * r * (0.35 * dim + 0.65 * x)
            w["win"].node_tree.nodes["Emission"].inputs[1].default_value = 7.0 * x
            if "lit" in w["base"].node_tree.nodes:
                w["base"].node_tree.nodes["lit"].inputs[1].default_value = 7.0 * x
                bpy.data.materials["w.fire"].node_tree.nodes["Emission"].inputs[1].default_value = 7.0 * x
            if w["kind"] == "gulp":
                bpy.data.materials["w.teal"].node_tree.nodes["Emission"].inputs[1].default_value = 1.4 * x
                bpy.data.materials["w.orange"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.5 * x
            if w["kind"] == "ice":
                bpy.data.materials["w.crystal"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.03 * x
            set_glow(w["halo"], 0.22 * x)
            face_to(w["halo"], cam)
            w["e"].rotation_euler = (0.02 * math.sin(t * 0.5 + w["i"]), 0.05 * math.sin(t * 0.4 + 2 * w["i"]), 0.05 * t * (1 if w["i"] % 2 else -1))

    def show(self, on):
        for w in self.w:
            for o in (*w["e"].children_recursive, w["key"], w["rim"], w["halo"]):
                hide(o, not on)


def lighthouse():
    """The tower under the lamp room, its cap, its island with the path. Returns the parts that change."""
    out = {}
    stone = bpy.data.materials["stone"]

    def stripes(n, link):
        g = n("ShaderNodeTexCoord")
        s = n("ShaderNodeSeparateXYZ")
        link(g.outputs["Object"], s.inputs[0])
        m = n("ShaderNodeMath", operation="MULTIPLY_ADD")
        m.inputs[1].default_value, m.inputs[2].default_value = 1 / 16.0, 0.12
        link(s.outputs["Z"], m.inputs[0])
        f = n("ShaderNodeMath", operation="FRACT")
        link(m.outputs[0], f.inputs[0])
        st = n("ShaderNodeMath", operation="GREATER_THAN")
        st.inputs[1].default_value = 0.5
        link(f.outputs[0], st.inputs[0])
        br = n("ShaderNodeTexBrick")
        br.inputs["Scale"].default_value = 1.0
        uv = n("ShaderNodeCombineXYZ")
        at = n("ShaderNodeMath", operation="ARCTAN2")
        link(s.outputs["Y"], at.inputs[0])
        link(s.outputs["X"], at.inputs[1])
        mu = n("ShaderNodeMath", operation="MULTIPLY")
        mu.inputs[1].default_value = 6.0
        link(at.outputs[0], mu.inputs[0])
        link(mu.outputs[0], uv.inputs[0])
        link(s.outputs["Z"], uv.inputs[1])
        link(uv.outputs[0], br.inputs["Vector"])
        br.inputs["Brick Width"].default_value, br.inputs["Row Height"].default_value = 1.9, 0.85
        br.inputs["Mortar Size"].default_value = 0.035
        c = n("ShaderNodeMix", data_type="RGBA")
        c.inputs[6].default_value, c.inputs[7].default_value = (0.50, 0.42, 0.36, 1), (0.26, 0.055, 0.13, 1)
        link(st.outputs[0], c.inputs[0])
        no = n("ShaderNodeTexNoise")
        no.inputs["Scale"].default_value = 0.9
        no.inputs["Detail"].default_value = 6
        link(g.outputs["Object"], no.inputs["Vector"])
        d = n("ShaderNodeMix", data_type="RGBA", blend_type="MULTIPLY")
        d.inputs[0].default_value = 0.75
        link(c.outputs[2], d.inputs[6])
        link(no.outputs[0], d.inputs[7])
        b = n("ShaderNodeBump")
        b.inputs["Strength"].default_value, b.inputs["Distance"].default_value = 0.7, 0.10
        b.invert = True
        link(br.outputs["Fac"], b.inputs["Height"])
        p = n("ShaderNodeBsdfPrincipled")
        p.inputs["Roughness"].default_value = 0.8
        link(d.outputs[2], p.inputs["Base Color"])
        link(b.outputs[0], p.inputs["Normal"])
        return p
    paint = mat("tower", stripes)
    t = empty("tower", loc=tuple(C))
    prof = [(4.4 + 3.3 * s ** 1.3, -2.6 - 43.4 * s) for s in np.linspace(0, 1, 30).tolist()]
    lathe("tower.wall", prof, paint, 96, parent=t)
    lathe("tower.neck", [(6.6, -0.45), (6.45, -0.9), (5.6, -1.5), (4.9, -2.1), (4.7, -2.75), (4.4, -2.8)], stone, 96, parent=t)
    brass, iron = bpy.data.materials["brass"], bpy.data.materials["iron"]
    lathe("cap", [(0.0, 7.6), (0.10, 7.4), (0.12, 6.7), (0.5, 6.35), (0.85, 5.95), (0.95, 5.55), (0.55, 5.45)], brass, 48, parent=t)
    ball("cap.ball", 0.24, brass, (0, 0, 7.7), parent=t)
    # windows, one over the other, and the door
    glow = out["windows"] = emission("tower.win", (1.0, 0.62, 0.25), 1.6)
    frame = principled("tower.frame", (0.10, 0.07, 0.08), 0.7)
    for z, a in ((-9, -96), (-17.5, -78), (-26, -100), (-34.5, -80)):
        r = float(np.interp(-z, [-p[1] for p in prof], [p[0] for p in prof]))
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
        w = [(0.55 * math.cos(q), 0.9 + 0.55 * math.sin(q)) for q in np.linspace(0, math.pi, 12).tolist()] + [(-0.55, -0.7), (0.55, -0.7)]
        P = lambda x, y, off, k=1.0: ((r + off) * c - x * k * s, (r + off) * s + x * k * c, z + y * k)
        ghost(mesh("tower.window", [P(x, y, 0.03) for x, y in w], [tuple(range(len(w)))], glow, parent=t))
        tube("tower.frame", [P(x, y, 0.05, 1.08) for x, y in w + w[:1]], [0.13] * (len(w) + 1), frame, 8, t, across=(c, s, 0))
    door = [(1.3 * math.cos(q), 2.9 + 1.3 * math.sin(q)) for q in np.linspace(0, math.pi, 14).tolist()] + [(-1.3, 0), (1.3, 0)]
    a = math.radians(-62)
    c, s = math.cos(a), math.sin(a)
    P = lambda x, y, off, k=1.0: ((7.72 + off - 0.035 * y) * c - x * k * s, (7.72 + off - 0.035 * y) * s + x * k * c, -46 + y * k)
    mesh("door", [P(x, y, 0.06) for x, y in door], [tuple(range(len(door)))], principled("door", (0.20, 0.08, 0.03), 0.6), parent=t)
    tube("door.frame", [P(x, y, 0.08, 1.05) for x, y in door + door[:1]], [0.24] * (len(door) + 1), frame, 8, t, across=(c, s, 0))
    # the island: flat on top, a long stone root below
    grass = two_tone("island", (0.022, 0.040, 0.060), (0.085, 0.125, 0.095), 0.55, (0.36, 0.66), bump=0.7)
    isl = rocky("island", 1.0, grass, 0.0, 1.0, 5, sub=6)
    for v in isl.data.vertices:
        d = v.co.normalized()
        h = noise.fractal(d * 2.2 + Vector((3, 7, 1)), 0.9, 2.1, 6)
        rr = 30 * (1 + 0.16 * h)
        if d.z > 0:
            v.co = Vector((d.x * rr, d.y * rr, 1.0 * noise.fractal(d * 5, 1, 2, 4) * (1 - d.z) + 0.6 * d.z))
        else:
            v.co = Vector((d.x * rr * (1 + 0.25 * d.z), d.y * rr * (1 + 0.25 * d.z), d.z * 26 * (1 + 0.5 * h) + 3.0 * noise.fractal(d * 7, 1, 2, 4) * -d.z))
    isl.data.update()
    isl.location = C + Vector((0, 0, -46.3))
    out["halo"] = glow_disc("lamp.halo", (1.0, 0.66, 0.28), 0.0, 26)
    out["halo"].location = LAMP + Vector((0, 3.0, 0))
    beam = out["beam"] = ghost(mesh("beam", [((0.010 + 0.034 * y) * math.cos(TAU * i / 48), y, (0.010 + 0.034 * y) * math.sin(TAU * i / 48)) for y in np.linspace(0, 1, 12).tolist() for i in range(48)], [(j * 48 + i, j * 48 + (i + 1) % 48, (j + 1) * 48 + (i + 1) % 48, (j + 1) * 48 + i) for j in range(11) for i in range(48)], beam_mat()))
    beam.location = LAMP
    beam.scale = (230, 230, 230)
    out["sky"] = area("tower.moon", tuple(C + Vector((-45, -60, 10))), tuple(C + Vector((0, 0, -25))), 30, (0.40, 0.34, 1.0), 26000)
    out["warm"] = area("tower.warm", tuple(C + Vector((0, -11, 6.5))), tuple(C + Vector((0, 0, -30))), 5, (1.0, 0.62, 0.26), 2500)
    # the blue light
    out["blue"] = ghost(ball("blue", 0.42, emission("blue", (0.35, 0.75, 1.0), 9.0), tuple(BLUE), seg=24))
    out["blue.halo"] = glow_disc("blue.halo", (0.16, 0.48, 1.0), 0.6, 6.0)
    out["blue.halo"].location = BLUE + Vector((0, 1, 0))
    return out
