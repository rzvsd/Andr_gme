"""Building blocks of the intro film in Blender (bpy): materials, shapes, fur, Gulp and his face, light, the finished
look of a picture. The front of everybody is -y, up is z; Gulp is about 2.7 high."""
import bpy, math, os
import numpy as np
from mathutils import Vector, Matrix

R = np.random.default_rng(7)
TAU = math.tau


def reset(w=1280, h=592, samples=48):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    c = s.cycles
    c.device = "CPU"
    c.samples = samples
    c.use_adaptive_sampling = True
    c.adaptive_threshold = 0.06
    c.use_denoising = True
    c.denoiser = "OPENIMAGEDENOISE"
    c.max_bounces = 3
    c.diffuse_bounces = 1
    c.glossy_bounces = 1
    c.denoising_quality = "BALANCED"
    c.transmission_bounces = 2
    c.transparent_max_bounces = 10
    c.volume_bounces = 0
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 3
    s.cycles_curves.shape = "RIBBONS"
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.resolution_percentage = 100
    s.render.use_persistent_data = True
    s.render.image_settings.file_format = "OPEN_EXR"
    s.render.image_settings.color_depth = "16"
    s.view_settings.view_transform = "Standard"
    return s


# ---------- materials ----------
def mat(name, build):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")

    def n(kind, **props):
        node = nt.nodes.new(kind)
        for k, v in props.items():
            if k in node.bl_rna.properties and not node.bl_rna.properties[k].is_readonly:
                setattr(node, k, v)
            else:
                node.inputs[k.replace("_", " ")].default_value = v
        return node
    link = lambda a, b: nt.links.new(a, b)
    sh = build(n, link)
    link(sh.outputs[0], out.inputs["Surface"])
    m.cycles.emission_sampling = "NONE"  # the lamps light the scene; glowing shapes only glow
    return m


def principled(name, col, rough=0.5, metal=0.0, coat=0.0, emit=None, power=0.0, spec=0.5):
    def b(n, link):
        p = n("ShaderNodeBsdfPrincipled")
        p.inputs["Base Color"].default_value = (*col, 1)
        p.inputs["Roughness"].default_value = rough
        p.inputs["Metallic"].default_value = metal
        p.inputs["Coat Weight"].default_value = coat
        p.inputs["Specular IOR Level"].default_value = spec
        if emit:
            p.inputs["Emission Color"].default_value = (*emit, 1)
            p.inputs["Emission Strength"].default_value = power
        return p
    return mat(name, b)


def emission(name, col, power=1.0):
    def b(n, link):
        e = n("ShaderNodeEmission")
        e.inputs[0].default_value = (*col, 1)
        e.inputs[1].default_value = power
        return e
    return mat(name, b)


def veil(name, col, power=1.0):
    """Light laid over what is behind it; nodes["veil"].inputs[0] says how much."""
    def b(n, link):
        e = n("ShaderNodeEmission")
        e.inputs[0].default_value = (*col, 1)
        e.inputs[1].default_value = power
        x = n("ShaderNodeMixShader")
        x.name = "veil"
        link(n("ShaderNodeBsdfTransparent").outputs[0], x.inputs[1])
        link(e.outputs[0], x.inputs[2])
        return x
    return mat(name, b)


def fur_mat(name, col, tip, rough=0.45):
    """Hair, dark at the root and `tip` coloured at its end."""
    def b(n, link):
        info = n("ShaderNodeHairInfo")
        ramp = n("ShaderNodeMix", data_type="RGBA")
        ramp.inputs[6].default_value = (*col, 1)
        ramp.inputs[7].default_value = (*tip, 1)
        link(info.outputs["Intercept"], ramp.inputs[0])
        h = n("ShaderNodeBsdfHairPrincipled")
        h.parametrization = "COLOR"
        h.inputs["Roughness"].default_value = rough
        h.inputs["Radial Roughness"].default_value = 0.6
        h.inputs["Random Roughness"].default_value = 0.2
        link(ramp.outputs[2], h.inputs["Color"])
        return h
    return mat(name, b)


# ---------- meshes ----------
def mesh(name, verts, faces, material=None, smooth=True, parent=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, v)) for v in verts], [], [tuple(map(int, f)) for f in faces])
    me.update()
    if smooth:
        me.shade_smooth()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if material:
        me.materials.append(material)
    if parent:
        o.parent = parent
    return o


def hide(o, on):
    """hide_render, set only when it changes: setting it makes Blender send the whole scene again."""
    if o.hide_render != on:
        o.hide_render = on


def ghost(o):
    """Seen by the camera only: throws no shadow, sends no light."""
    o.visible_shadow = o.visible_diffuse = False
    return o


def empty(name, parent=None, loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    if parent:
        o.parent = parent
    return o


def lathe(name, profile, material, seg=96, a0=0.0, a1=TAU, parent=None):
    """Turns a profile of (radius, z) round the z axis."""
    full = abs(a1 - a0 - TAU) < 1e-6
    k = seg if full else seg + 1
    vs, fs = [], []
    for i in range(k):
        a = a0 + (a1 - a0) * i / seg
        vs += [(r * math.cos(a), r * math.sin(a), z) for r, z in profile]
    m = len(profile)
    for i in range(seg):
        j = (i + 1) % k
        fs += [(i * m + q, j * m + q, j * m + q + 1, i * m + q + 1) for q in range(m - 1)]
    return mesh(name, vs, fs, material, parent=parent)


def tube(name, pts, radii, material, seg=20, parent=None, flat=1.0, caps=True, across=None):
    """A tube along points, its radius from `radii`; flat < 1 makes it a blade."""
    pts = [Vector(p) for p in pts]
    vs, fs = [], []
    up = Vector((0, 0, 1))
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        side = t.cross(up) if across is None else Vector(across)
        side = side.normalized() if side.length > 1e-4 else Vector((1, 0, 0))
        nor = side.cross(t).normalized()
        for j in range(seg):
            a = TAU * j / seg
            vs.append(p + side * (math.cos(a) * radii[i] * flat) + nor * (math.sin(a) * radii[i]))
    for i in range(len(pts) - 1):
        for j in range(seg):
            k = (j + 1) % seg
            fs.append((i * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j))
    if caps:
        fs.append(tuple(range(seg))[::-1])
        fs.append(tuple((len(pts) - 1) * seg + j for j in range(seg)))
    return mesh(name, vs, fs, material, parent=parent)


def ball(name, r, material, loc=(0, 0, 0), scale=(1, 1, 1), seg=48, parent=None):
    prof = [(r * math.sin(math.pi * i / (seg // 2)), -r * math.cos(math.pi * i / (seg // 2))) for i in range(seg // 2 + 1)]
    o = lathe(name, prof, material, seg, parent=parent)
    o.location = loc
    o.scale = scale
    return o


def fused(name, capsules, material, voxel=0.03, parent=None):
    """One soft body out of capsules ((ax,ay,az),(bx,by,bz),ra,rb): joined by a voxel remesh and smoothed."""
    vs, fs = [], []
    for a, b, ra, rb in capsules:
        a, b = Vector(a), Vector(b)
        steps = max(1, int((b - a).length / (min(ra, rb) * 0.25)))
        for s in range(steps + 1):
            t = s / steps
            c, r = a.lerp(b, t), ra + (rb - ra) * t
            base = len(vs)
            nu, nv = 14, 8
            for i in range(nv + 1):
                ph = math.pi * i / nv
                for j in range(nu):
                    th = TAU * j / nu
                    vs.append(c + Vector((math.sin(ph) * math.cos(th), math.sin(ph) * math.sin(th), math.cos(ph))) * r)
            for i in range(nv):
                for j in range(nu):
                    k = (j + 1) % nu
                    fs.append((base + i * nu + j, base + (i + 1) * nu + j, base + (i + 1) * nu + k, base + i * nu + k))
    o = mesh(name, vs, fs, material, parent=None)
    m = o.modifiers.new("r", "REMESH")
    m.mode = "VOXEL"
    m.voxel_size = voxel
    m.use_smooth_shade = True
    s = o.modifiers.new("s", "SMOOTH")
    s.iterations = 6
    s.factor = 0.6
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear()
    o.data = me
    me.shade_smooth()
    if not me.materials:
        me.materials.append(material)
    if parent:
        o.parent = parent
    return o


# ---------- fur ----------
def curves(name, pos, radius, material, parent=None):
    """pos: (count, points, 3); radius: (count, points)"""
    n, p, _ = pos.shape
    cu = bpy.data.hair_curves.new(name)
    cu.add_curves([p] * n)
    cu.attributes["position"].data.foreach_set("vector", pos.astype(np.float32).ravel())
    ra = cu.attributes.get("radius") or cu.attributes.new("radius", "FLOAT", "POINT")
    ra.data.foreach_set("value", radius.astype(np.float32).ravel())
    cu.materials.append(material)
    o = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(o)
    if parent:
        o.parent = parent
    return o


def grow(points, normals, length, comb, material, name="fur", parent=None, thick=0.0045, wild=0.35, k=5):
    """Hairs from points along their normals, bent along `comb` (a direction per root, or one for all)."""
    n = len(points)
    L = length * (0.7 + 0.6 * R.random(n))[:, None]
    comb = np.broadcast_to(np.asarray(comb, float), points.shape)
    comb = comb - (comb * normals).sum(1, keepdims=True) * normals
    # neighbours lean the same way: a smooth field, plus a little of its own
    f = points * 9
    field = np.stack([np.sin(f[:, 1] * 1.3 + f[:, 2] * 2.1), np.sin(f[:, 2] * 1.7 + f[:, 0] * 1.9), np.sin(f[:, 0] * 1.5 + f[:, 1] * 2.3)], 1)
    lean = comb + wild * (field * 0.6 + R.normal(0, 0.5, (n, 3)))
    t = np.linspace(0, 1, k)[None, :, None]
    pos = points[:, None] + normals[:, None] * (L[:, None] * t * (1 - 0.25 * t)) + lean[:, None] * (L[:, None] * t ** 2 * 0.75)
    rad = thick * (0.75 + 0.5 * R.random(n))[:, None] * (1 - t[..., 0] ** 2 * 0.88)
    return curves(name, pos, np.broadcast_to(rad, (n, k)), material, parent)


def fur_on_mesh(o, count, length, comb, material, thick=0.004, keep=None):
    me = o.data
    me.calc_loop_triangles()
    v = np.array([x.co for x in me.vertices])
    vn = np.array([x.normal for x in me.vertices])
    tri = np.array([t.vertices for t in me.loop_triangles])
    a, b, c = v[tri[:, 0]], v[tri[:, 1]], v[tri[:, 2]]
    area = np.linalg.norm(np.cross(b - a, c - a), axis=1)
    pick = R.choice(len(tri), count, p=area / area.sum())
    u = R.random((count, 2))
    fl = u.sum(1) > 1
    u[fl] = 1 - u[fl]
    w = np.stack([1 - u.sum(1), u[:, 0], u[:, 1]], 1)[..., None]
    p = (v[tri[pick]] * w).sum(1)
    nn = (vn[tri[pick]] * w).sum(1)
    nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9
    if keep is not None:
        m = keep(p)
        p, nn = p[m], nn[m]
    return grow(p, nn, length, comb, material, o.name + ".fur", o, thick)


# ---------- Gulp ----------
BODY = np.array([1.0, 0.95, 0.94])


def on_body(x, y, off):
    """A place of the face (seen from the front, in body radii) on the body, `off` above it. The front is -y."""
    x, y = np.asarray(x, float), np.asarray(y, float)
    d = np.stack([x, -np.sqrt(np.clip(1 - x * x - y * y, 0.02, 1)), y], -1)
    d /= np.linalg.norm(d, axis=-1, keepdims=True)
    return d * BODY * (1 + off)


SMILE = dict(xl=-0.58, yl=0.10, xr=0.66, yr=0.20, up=-0.15, low=-0.52, tooth=1.0)
FROWN = dict(xl=-0.20, yl=-0.36, xr=0.36, yr=-0.24, up=0.21, low=0.13, tooth=0.0)
FLAT = dict(xl=-0.34, yl=-0.14, xr=0.44, yr=-0.08, up=-0.02, low=-0.09, tooth=0.3)
WIDE = dict(xl=-0.70, yl=0.20, xr=0.78, yr=0.30, up=-0.24, low=-0.78, tooth=1.0)
TIRED = dict(xl=-0.30, yl=-0.26, xr=0.40, yr=-0.22, up=0.02, low=-0.07, tooth=0.0)
LITTLE_O = dict(xl=-0.04, yl=-0.16, xr=0.17, yr=-0.14, up=0.10, low=-0.16, tooth=0.0)

YAWN = dict(xl=-0.17, yl=-0.17, xr=0.31, yr=-0.13, up=0.20, low=-0.52, tooth=0.0)
POUT = dict(xl=0.02, yl=-0.20, xr=0.42, yr=-0.10, up=0.09, low=-0.20, tooth=0.0)
SMIRK = dict(xl=-0.30, yl=-0.12, xr=0.60, yr=0.16, up=-0.13, low=-0.26, tooth=0.8)


def blend(a, b, t):
    return {k: a[k] + (b[k] - a[k]) * t for k in a}


class Gulp:
    EYES = (dict(c=(-0.31, 0.33), r=(0.185, 0.155), tilt=-0.12, pupil=0.074), dict(c=(0.20, 0.44), r=(0.225, 0.28), tilt=0.22, pupil=0.10))

    def __init__(self, name="gulp", hairs=52000, light=1.25, mirror=False):
        self.name = name
        self.root = empty(name)  # on the floor, between his boots
        self.body = empty(name + ".body", self.root, (0, 0, 1.36))
        if mirror:
            self.root.scale = (-1, 1, 1)
        skin = principled(name + ".skin", (0.012, 0.004, 0.018), 0.9)
        fur = fur_mat(name + ".fur", (0.010, 0.0035, 0.019), (0.062, 0.017, 0.105))
        crest = self.crest_mat()
        glow = self.glow = emission(name + ".glow", (1.0, 0.80, 0.50), light)
        black = principled(name + ".pupil", (0.006, 0.004, 0.006), 0.8, spec=0.1)
        shine = emission(name + ".shine", (1, 1, 1), 1.6)
        ball(name + ".core", 1.0, skin, scale=tuple(BODY * 0.985), parent=self.body)
        # fur: even on the body, combed down and back
        i = np.arange(hairs) + 0.5
        z = 1 - 2 * i / hairs
        a = i * math.pi * (3 - math.sqrt(5))
        d = np.stack([np.sqrt(1 - z * z) * np.cos(a), np.sqrt(1 - z * z) * np.sin(a), z], 1)
        nor = d / BODY
        nor /= np.linalg.norm(nor, axis=1, keepdims=True)
        grow(d * BODY * 0.98, nor, 0.085, (0, 0.25, -0.75), fur, name + ".coat", self.body)
        # the crest: three blades swept back
        for q, (x, lift, back, r, yaw) in enumerate([(-0.24, 0.20, 1.12, 0.125, -0.35), (-0.04, 0.46, 1.08, 0.135, 0.0), (0.16, 0.66, 0.86, 0.12, 0.30)]):
            pts, rad = [], []
            for s in np.linspace(0, 1, 18):
                side = -(back * s) * math.cos(yaw)
                pts.append((x + side, 0.05 - back * s * math.sin(yaw) * 0.5, 0.86 + lift * math.sin(s * math.pi * 0.66) - 0.42 * s ** 3))
                rad.append(max(0.004, r * (1 - s) ** 0.7 * (0.62 + 2.1 * s * (1 - s) * 1.2)))
            tube(f"{name}.crest{q}", pts, rad, crest, 24, self.body, flat=0.6)
        # the ring and its bead
        self.ring = empty(name + ".ring", self.body, (0, 0, -0.50))
        self.ring.rotation_euler = (0.10, -0.07, 0)
        ring = emission(name + ".teal", (0.05, 0.75, 0.95), 1.5)
        pts = [(1.20 * math.cos(TAU * s / 96), 1.20 * math.sin(TAU * s / 96), 0) for s in range(97)]
        tube(name + ".orbit", pts, [0.021] * 97, ring, 10, self.ring, caps=False)
        self.bead = ball(name + ".bead", 0.135, principled(name + ".orange", (0.95, 0.24, 0.02), 0.28, coat=0.6, emit=(1, 0.22, 0.02), power=0.25), parent=self.ring)
        # boots and legs
        leather = principled(name + ".leather", (0.035, 0.022, 0.028), 0.42, coat=0.15)
        sole = principled(name + ".sole", (0.10, 0.055, 0.02), 0.6)
        self.boots = []
        for sx in (-1, 1):
            b = empty(f"{name}.boot{sx}", self.root, (0.40 * sx, 0, 0))
            fused(f"{name}.shoe{sx}", [((0, 0.05, 0.17), (0, 0.05, 0.42), 0.17, 0.185), ((0, 0.02, 0.16), (0.02 * sx, -0.30, 0.155), 0.16, 0.185)], leather, 0.028, b)
            tube(f"{name}.cuff{sx}", [(0.185 * math.cos(TAU * s / 40), 0.05 + 0.185 * math.sin(TAU * s / 40), 0.47) for s in range(41)], [0.035] * 41, leather, 10, b, caps=False)
            s = ball(f"{name}.sole{sx}", 1, sole, (0.01 * sx, -0.14, 0.03), (0.215, 0.375, 0.04), parent=b)
            tube(f"{name}.leg{sx}", [(0, 0.05, 0.40), (-0.02 * sx, 0.05, 0.75)], [0.13, 0.17], skin, 16, b)
            self.boots.append(b)
        # hands
        self.fur = fur
        self.hands, self.arms, self.open, self.fist = [], [], [], []
        for sx in (-1, 1):
            h = empty(f"{name}.hand{sx}")
            h.parent = self.root
            o = fused(f"{name}.glove{sx}", self.palm(sx), skin, 0.022, h)
            fur_on_mesh(o, 7000, 0.022, (0, 0, -0.2), fur, 0.0032)
            self.hands.append(h)
            k = fused(f"{name}.fist{sx}", [((0, 0, -0.10), (0, 0, 0.04), 0.13, 0.165)] + [((x, -0.09, 0.10), (x, -0.12, -0.02), 0.075, 0.07) for x in (-0.12, 0.0, 0.12)] + [((-0.12 * sx, -0.06, -0.05), (0.02 * sx, -0.17, -0.04), 0.065, 0.06)], skin, 0.022, h)
            fur_on_mesh(k, 5000, 0.020, (0, 0, -0.2), fur, 0.0032)
            self.open.append(o)
            self.fist.append(k)
            arm = tube(f"{name}.arm{sx}", [(0, 0, 0)] * 12, [0.1] * 12, skin, 16, self.root)
            self.arms.append(arm)
        # the face
        self.eyes = []
        for e in self.EYES:
            nr, na = 9, 44
            faces = [(0, 1 + j, 1 + (j + 1) % na) for j in range(na)]
            faces += [(1 + i * na + j, 1 + (i + 1) * na + j, 1 + (i + 1) * na + (j + 1) % na, 1 + i * na + (j + 1) % na) for i in range(nr - 1) for j in range(na)]
            zero = [(0, 0, 0)] * (1 + nr * na)
            self.eyes.append((e, mesh(name + ".eye", zero, faces, glow, parent=self.body), mesh(name + ".pup", zero, faces, black, parent=self.body), mesh(name + ".hi", zero, faces, shine, parent=self.body)))
        self.nx, self.ny = 56, 9
        f = [(i * self.ny + j, (i + 1) * self.ny + j, (i + 1) * self.ny + j + 1, i * self.ny + j + 1) for i in range(self.nx - 1) for j in range(self.ny - 1)]
        self.mouth = mesh(name + ".mouth", [(0, 0, 0)] * (self.nx * self.ny), f, glow, parent=self.body)
        self.tooth = mesh(name + ".tooth", [(0, 0, 0)] * 3, [(0, 1, 2)], black, parent=self.body)
        for part in self.body.children_recursive:
            if part.name.startswith(tuple(name + q for q in (".eye", ".pup", ".hi", ".mouth", ".tooth", ".orbit"))):
                ghost(part)
        self.face()
        self.bead_at(-2.2)
        self.fists(0, False)
        self.fists(1, False)
        self.reach(0, (-1.05, -0.1, 1.0), (0, 0, 0))
        self.reach(1, (1.35, -0.25, 1.65), (0, 0, 0))

    @staticmethod
    def crest_mat():
        def b(n, link):
            g = n("ShaderNodeTexCoord")
            m = n("ShaderNodeMapping")
            m.inputs["Scale"].default_value = (1.2, 30, 16)
            w = n("ShaderNodeTexNoise")
            w.inputs["Scale"].default_value = 1.6
            link(g.outputs["Object"], m.inputs[0])
            link(m.outputs[0], w.inputs["Vector"])
            c = n("ShaderNodeMix", data_type="RGBA")
            c.inputs[6].default_value = (0.13, 0.018, 0.24, 1)
            c.inputs[7].default_value = (0.42, 0.10, 0.62, 1)
            link(w.outputs[0], c.inputs[0])
            bump = n("ShaderNodeBump")
            bump.inputs["Strength"].default_value = 0.35
            bump.inputs["Distance"].default_value = 0.03
            link(w.outputs[0], bump.inputs["Height"])
            p = n("ShaderNodeBsdfPrincipled")
            link(c.outputs[2], p.inputs["Base Color"])
            link(bump.outputs[0], p.inputs["Normal"])
            p.inputs["Roughness"].default_value = 0.42
            p.inputs["Sheen Weight"].default_value = 0.4
            return p
        return mat("crest", b)

    @staticmethod
    def palm(sx):
        """An open hand, fingers up (+z), palm towards -y."""
        c = [((0, 0, -0.10), (0, 0, 0.06), 0.13, 0.155)]
        for x, ln, sp in ((-0.13, 0.21, -0.13), (0.0, 0.27, 0.0), (0.13, 0.21, 0.13)):
            c.append(((x, 0, 0.10), (x + sp, 0, 0.12 + ln), 0.066, 0.074))
        c.append(((-0.10 * sx, 0, -0.02), (-0.33 * sx, -0.02, 0.07), 0.066, 0.072))
        return c

    # ----- acting -----
    def body_at(self, tilt=0.0, nod=0.0, turn=0.0, squash=0.0, lift=0.0, shift=(0.0, 0.0)):
        """tilt: ear to shoulder. nod: down is +. turn: like a head shake. squash: + is flat and wide."""
        self.body.location = (shift[0], shift[1], 1.36 + lift - 0.42 * squash)
        self.body.rotation_euler = (nod, tilt, turn)
        self.body.scale = (1 + 0.5 * squash, 1 + 0.5 * squash, 1 - squash)

    def reach(self, i, at, rot):
        """Puts hand i (0 his right, 1 his left) at a place of his own space; the arm follows from the shoulder."""
        h = self.hands[i]
        h.location = at
        h.rotation_euler = rot
        sx = (-1, 1)[i]
        bpy.context.view_layer.update()
        a = self.body.matrix_local @ Vector((0.80 * sx, -0.05, -0.12))
        wrist = Matrix.LocRotScale(Vector(at), h.rotation_euler, None) @ Vector((0, 0, -0.16))
        mid = (a + wrist) / 2 + Vector((0.10 * sx, 0.05, -0.20))
        pts = [a.lerp(mid, t).lerp(mid.lerp(wrist, t), t) for t in (i / 11 for i in range(12))]
        self._tube(self.arms[i], pts, [0.115 - 0.02 * t for t in np.linspace(0, 1, 12)])

    @staticmethod
    def _tube(o, pts, radii, seg=16):
        co = []
        for i, p in enumerate(pts):
            t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            side = t.cross(Vector((0, 1, 0))).normalized()
            nor = side.cross(t).normalized()
            for j in range(seg):
                a = TAU * j / seg
                co += list(p + side * (math.cos(a) * radii[i]) + nor * (math.sin(a) * radii[i]))
        o.data.vertices.foreach_set("co", co)
        o.data.update()

    def fists(self, i, on):
        for o, hidden in ((self.open[i], on), (self.fist[i], not on)):
            for q in (o, *o.children):
                hide(q, hidden)

    def show(self, on):
        for o in self.root.children_recursive:
            hide(o, not on)
        if on:
            self.fists(0, False)
            self.fists(1, False)

    def bead_at(self, a):
        self.bead.location = (1.20 * math.cos(a), 1.20 * math.sin(a), 0)

    def face(self, mouth=SMILE, look=(0.35, 0.1), blink=0.0, squint=0.0, wide=0.0, pup_size=1.0, cross=0.0):
        """mouth: one of the shapes above or a blend. look: where the pupils go, -1..1. blink 0..1. squint: the lower
        lids rise (a real smile). wide: the eyes open more."""
        nr, na = 9, 44
        ring = np.concatenate([[0], np.repeat((np.arange(nr) + 1) / nr, na)])
        ang = np.concatenate([[0], np.tile(np.arange(na) * TAU / na, nr)])
        for e, eye, pup, hi in self.eyes:
            (cx, cy), (rx, ry), tl = e["c"], e["r"], e["tilt"]
            rx, ry = rx * (1 + 0.10 * wide), ry * (1 + 0.14 * wide)
            top, bot = ry * (1 - 2.0 * blink), -ry * (1 - 1.05 * squint)
            top = max(top, bot + 0.012)

            def put(o, ex, ey, off):
                ey = np.clip(ey, bot + 0.18 * squint * (1 - (ex / rx) ** 2) * ry, top + 0.10 * blink * (ex / rx) ** 2 * ry)
                X = cx + ex * math.cos(tl) + ey * math.sin(tl)
                Y = cy - ex * math.sin(tl) + ey * math.cos(tl)
                o.data.vertices.foreach_set("co", on_body(X, Y, off).ravel())
                o.data.update()
            put(eye, rx * ring * np.cos(ang), ry * ring * np.sin(ang), 0.085)
            pr = e["pupil"] * pup_size
            lx = min(1, max(-1, look[0] + cross * (1 if cx < 0 else -1))) * (rx - pr * 0.9)
            ly = look[1] * (ry - pr * 0.9)
            put(pup, lx + pr * ring * np.cos(ang), ly + pr * 1.1 * ring * np.sin(ang), 0.096)
            put(hi, lx + pr * 0.32 + pr * 0.26 * ring * np.cos(ang), ly + pr * 0.42 + pr * 0.28 * ring * np.sin(ang), 0.104)
        m = mouth
        s = np.linspace(0, 1, self.nx)
        base = m["yl"] + (m["yr"] - m["yl"]) * s
        x = m["xl"] + (m["xr"] - m["xl"]) * s
        bow = 4 * s * (1 - s)
        top = base + m["up"] * bow
        low = base + m["low"] * bow ** 0.72
        q = np.linspace(0, 1, self.ny)
        Y = top[:, None] + (low - top)[:, None] * q[None]
        self.mouth.data.vertices.foreach_set("co", on_body(np.repeat(x[:, None], self.ny, 1), Y, 0.085).ravel())
        self.mouth.data.update()
        k = 0.76
        tx = m["xl"] + (m["xr"] - m["xl"]) * k
        ty = m["yl"] + (m["yr"] - m["yl"]) * k + m["up"] * 4 * k * (1 - k)
        w, ln = 0.055 * m["tooth"] + 1e-4, 0.15 * m["tooth"] + 1e-4
        self.tooth.data.vertices.foreach_set("co", on_body([tx - w, tx + w, tx + 0.02], [ty + 0.012, ty + 0.03, ty - ln], 0.093).ravel())
        self.tooth.data.update()


# ---------- light ----------
def area(name, loc, look_at, size, col, power):
    l = bpy.data.lights.new(name, "AREA")
    l.size = size
    l.color = col
    l.energy = power
    o = bpy.data.objects.new(name, l)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(look_at) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o


def camera(loc, look_at, lens=45, fstop=None, focus=None):
    c = bpy.data.cameras.new("cam")
    o = bpy.data.objects.new("cam", c)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.scene.camera = o
    c.lens = lens
    c.clip_start = 0.02
    c.clip_end = 2000
    aim(o, loc, look_at)
    if fstop:
        c.dof.use_dof = True
        c.dof.aperture_fstop = fstop
        c.dof.focus_distance = focus
    return o


def aim(o, loc, look_at, roll=0.0):
    o.location = loc
    q = (Vector(look_at) - Vector(loc)).to_track_quat("-Z", "Y")
    o.rotation_euler = (q.to_matrix() @ Matrix.Rotation(roll, 3, "Z")).to_euler()


# ---------- the finished picture ----------
def _down(a):
    h, w = a.shape[0] // 2 * 2, a.shape[1] // 2 * 2
    a = a[:h, :w]
    return (a[0::2, 0::2] + a[1::2, 0::2] + a[0::2, 1::2] + a[1::2, 1::2]) / 4


def _up(a, shape):
    ys = np.clip((np.arange(shape[0]) + 0.5) * a.shape[0] / shape[0] - 0.5, 0, a.shape[0] - 1)
    xs = np.clip((np.arange(shape[1]) + 0.5) * a.shape[1] / shape[1] - 0.5, 0, a.shape[1] - 1)
    y0, x0 = ys.astype(int), xs.astype(int)
    y1, x1 = np.minimum(y0 + 1, a.shape[0] - 1), np.minimum(x0 + 1, a.shape[1] - 1)
    fy, fx = (ys - y0)[:, None, None].astype(np.float32), (xs - x0)[None, :, None].astype(np.float32)
    return (a[y0][:, x0] * (1 - fx) + a[y0][:, x1] * fx) * (1 - fy) + (a[y1][:, x0] * (1 - fx) + a[y1][:, x1] * fx) * fy


def _soft(a):
    p = np.pad(a, ((2, 2), (2, 2), (0, 0)), "edge")
    p = (p[:-4] + 4 * p[1:-3] + 6 * p[2:-2] + 4 * p[3:-1] + p[4:]) / 16
    return (p[:, :-4] + 4 * p[:, 1:-3] + 6 * p[:, 2:-2] + 4 * p[:, 3:-1] + p[:, 4:]) / 16


def develop(rgb, exposure=1.0, bloom=0.16, vignette=0.32, sat=1.08):
    """Light that spills, a film curve, a little vignette. rgb: linear, float32."""
    a = rgb * exposure
    lv, stack = np.minimum(a, 12), []
    for _ in range(7):
        lv = _soft(_down(lv))
        stack.append(lv)
        if min(lv.shape[:2]) < 8:
            break
    g = stack[-1]
    for b in stack[-2::-1]:
        g = _up(g, b.shape) * 0.9 + b
    g = _up(g, a.shape) / len(stack)
    a = a * (1 - bloom * 0.5) + g * bloom * 1.6
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = ((xx / w - 0.5) ** 2 + ((yy / h - 0.5) * h / w * 1.3) ** 2)
    a *= (1 - vignette * np.clip(d * 3.2, 0, 1) ** 1.1)[..., None]
    a = np.clip((a * (2.51 * a + 0.03)) / (a * (2.43 * a + 0.59) + 0.14), 0, 1)
    lum = a @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    a = np.clip(lum[..., None] + (a - lum[..., None]) * sat, 0, 1)
    return a ** (1 / 2.2)
