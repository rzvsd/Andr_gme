"""The lamp room: the great lens with its brass ribs, the gallery floor, the rail, the night."""
import math
import numpy as np
import bpy
from kit import *

LENS = (3.25, 1.15)  # where the lens stands
FRONT = (math.radians(196), math.radians(335))  # no rail here: the camera comes and goes this way


def bell(k=1.0, top=5.0):
    """The profile of the lens: straight at the foot, round at the top."""
    out = []
    for t in np.linspace(0, 1, 40):
        out.append((2.25 * k * (1 - max(0, (t - 0.45) / 0.55) ** 2.6 * 0.9) * (0.96 + 0.07 * math.sin(t * math.pi)), 0.62 + top * t))
    return out


def light_in_glass(name, power, fac, seed, grain=(1.0, 1.0, 1.0), gloss=0.0):
    """Lamp light caught in ribbed glass: long bright streaks that bend with the rings. fac: how much it hides what is behind."""
    def b(n, link):
        g = n("ShaderNodeTexCoord")
        m = n("ShaderNodeMapping")
        m.inputs["Scale"].default_value = grain
        m.inputs["Location"].default_value = (seed, 0, seed * 0.7)
        link(g.outputs["Object"], m.inputs[0])
        # streaks that run up the glass, and wide rings round the lamp
        streak = n("ShaderNodeTexNoise")
        streak.inputs["Scale"].default_value = 1.0
        streak.inputs["Detail"].default_value = 3.0
        streak.inputs["Distortion"].default_value = 0.9
        link(m.outputs[0], streak.inputs["Vector"])
        rm = n("ShaderNodeMapping")
        rm.inputs["Location"].default_value = (0.6, 0, -2.0)
        link(g.outputs["Object"], rm.inputs[0])
        wave = n("ShaderNodeTexWave", wave_type="RINGS", rings_direction="SPHERICAL")
        wave.inputs["Scale"].default_value = 0.85
        wave.inputs["Distortion"].default_value = 1.6
        wave.inputs["Detail"].default_value = 1.0
        wave.inputs["Detail Scale"].default_value = 0.5
        link(rm.outputs[0], wave.inputs["Vector"])
        spot = n("ShaderNodeTexNoise")
        spot.inputs["Scale"].default_value = 0.75
        spot.inputs["Detail"].default_value = 1.0
        link(g.outputs["Object"], spot.inputs["Vector"])
        a1 = n("ShaderNodeMath", operation="MULTIPLY_ADD")
        a1.inputs[1].default_value = 0.30
        link(wave.outputs[1], a1.inputs[0])
        link(streak.outputs[0], a1.inputs[2])
        mul = n("ShaderNodeMath", operation="MULTIPLY")
        link(a1.outputs[0], mul.inputs[0])
        link(spot.outputs[0], mul.inputs[1])
        ramp = n("ShaderNodeValToRGB")
        r = ramp.color_ramp
        r.elements[0].position, r.elements[0].color = 0.16, (0.17, 0.042, 0.005, 1)
        r.elements[1].position, r.elements[1].color = 0.52, (1.0, 0.70, 0.28, 1)
        e = r.elements.new(0.34)
        e.color = (0.66, 0.27, 0.04, 1)
        link(mul.outputs[0], ramp.inputs[0])
        em = n("ShaderNodeEmission")
        em.name = "lamp"
        em.inputs[1].default_value = power
        link(ramp.outputs[0], em.inputs[0])
        if fac >= 1:
            return em
        tr = n("ShaderNodeBsdfTransparent")
        mix = n("ShaderNodeMixShader")
        mix.inputs[0].default_value = fac
        mix.name = "veil"
        link(tr.outputs[0], mix.inputs[1])
        link(em.outputs[0], mix.inputs[2])
        if not gloss:
            return mix
        gl = n("ShaderNodeBsdfGlossy")
        gl.inputs["Roughness"].default_value = 0.08
        gl.inputs["Color"].default_value = (1, 0.85, 0.6, 1)
        fr = n("ShaderNodeFresnel")
        fr.inputs[0].default_value = 1.25
        m2 = n("ShaderNodeMixShader")
        link(fr.outputs[0], m2.inputs[0])
        link(mix.outputs[0], m2.inputs[1])
        link(gl.outputs[0], m2.inputs[2])
        return m2
    return mat(name, b)


def night():
    w = bpy.data.worlds.new("night")
    bpy.context.scene.world = w
    w.cycles.sampling_method = "NONE"  # no light map of the sky: building it costs 1.5 s whenever the sky changes
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    v = nt.nodes.new("ShaderNodeTexVoronoi")
    v.inputs["Scale"].default_value = 95
    star = nt.nodes.new("ShaderNodeMapRange")
    star.inputs["From Min"].default_value = 0.075
    star.inputs["From Max"].default_value = 0.02
    n1 = nt.nodes.new("ShaderNodeTexNoise")
    n1.inputs["Scale"].default_value = 2.3
    n1.inputs["Detail"].default_value = 6
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    r = ramp.color_ramp
    r.elements[0].position, r.elements[0].color = 0.38, (0.0035, 0.0035, 0.030, 1)
    r.elements[1].position, r.elements[1].color = 0.75, (0.075, 0.014, 0.17, 1)
    pick = nt.nodes.new("ShaderNodeMath")
    pick.operation = "MULTIPLY"
    seps = nt.nodes.new("ShaderNodeSeparateColor")
    pw = nt.nodes.new("ShaderNodeMath")
    pw.operation = "POWER"
    pw.inputs[1].default_value = 5
    add = nt.nodes.new("ShaderNodeMix")
    add.data_type = "RGBA"
    add.blend_type = "ADD"
    add.inputs[0].default_value = 1
    L = nt.links.new
    L(tc.outputs["Generated"], v.inputs["Vector"])
    L(tc.outputs["Generated"], n1.inputs["Vector"])
    L(n1.outputs[0], ramp.inputs[0])
    L(v.outputs["Distance"], star.inputs[0])
    L(v.outputs["Color"], seps.inputs[0])
    L(seps.outputs[0], pw.inputs[0])
    L(star.outputs[0], pick.inputs[0])
    L(pw.outputs[0], pick.inputs[1])
    L(ramp.outputs[0], add.inputs[6])
    L(pick.outputs[0], add.inputs[7])
    L(add.outputs[2], bg.inputs[0])
    bg.inputs[1].default_value = 1.0
    L(bg.outputs[0], out.inputs[0])
    return bg


def lamp_room():
    brass = principled("brass", (0.42, 0.20, 0.045), 0.30, 1.0)
    iron = principled("iron", (0.055, 0.045, 0.06), 0.55, 0.7)
    stone = mat("stone", lambda n, link: _stone(n, link))
    at = empty("lens", loc=(*LENS, 0))
    out = {}
    out["back"] = lathe("lens.back", [(r * 0.97, z) for r, z in bell()], light_in_glass("lens.light", 1.5, 1.0, 3.0, (2.6, 2.6, 0.35)), 96, math.radians(5), math.radians(175), at)
    ghost(out["back"])
    out["haze"] = lathe("lens.haze", [(r * 0.985, z) for r, z in bell()], light_in_glass("lens.haze", 1.0, 0.30, 1.0, (3.4, 3.4, 0.3), gloss=1.0), 96, math.radians(180), math.radians(360), at)
    ghost(out["haze"])
    for a in (-171, -151, -72 + 40, 12):  # brass ribs, two by two
        for da in (-2.3, 2.3):
            c, s = math.cos(math.radians(a + da)), math.sin(math.radians(a + da))
            pr = bell(1.012)
            tube("rib", [(r * c, r * s, z) for r, z in pr], [0.045] * len(pr), brass, 12, at, across=(-s, c, 0))
    lathe("foot", [(2.20, 0.66), (2.46, 0.66), (2.50, 0.60), (2.50, 0.30), (2.56, 0.24), (2.56, 0.0)], iron, 128, parent=at)
    tube("foot.ring", [(2.48 * math.cos(TAU * i / 128), 2.48 * math.sin(TAU * i / 128), 0.63) for i in range(129)], [0.05] * 129, brass, 12, at, caps=False)
    for a in range(-170, 10, 20):
        ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        ball("bolt", 0.085, brass, (2.51 * ca, 2.51 * sa, 0.44), parent=at)
    floor = lathe("floor", [(0.0, 0.0), (6.6, 0.0), (6.6, -0.25), (6.3, -0.5)], stone, 160)
    floor.location = (*LENS, 0)
    arc = [FRONT[1] - TAU + (TAU - (FRONT[1] - FRONT[0])) * i / 140 for i in range(141)]
    for z, r in ((1.25, 0.075), (0.66, 0.05)):
        tube("rail", [(LENS[0] + 6.2 * math.cos(a), LENS[1] + 6.2 * math.sin(a), z) for a in arc], [r] * 141, iron, 12)
    for i in range(20):
        a = TAU * i / 20 + 0.09
        if FRONT[0] < a < FRONT[1]:
            continue
        tube("post", [(LENS[0] + 6.2 * math.cos(a), LENS[1] + 6.2 * math.sin(a), z) for z in (0, 0.7, 1.3)], [0.065] * 3, iron, 12)
    out["key"] = area("lamp.key", (2.0, -0.7, 2.6), (-0.2, 0, 1.4), 1.8, (1.0, 0.60, 0.22), 330)
    out["in"] = area("lamp.in", (3.2, 2.2, 3.4), (3.1, 0.5, 1.3), 1.5, (1.0, 0.66, 0.30), 120)
    out["moon"] = area("moon", (-5, 3.5, 5.5), (0, 0, 1.5), 2.0, (0.42, 0.24, 1.0), 420)
    out["fill"] = area("fill", (-2.5, -7, 3.0), (0.5, 0, 1.2), 5, (0.30, 0.26, 0.85), 60)
    return out


def _stone(n, link):
    g = n("ShaderNodeTexCoord")
    v = n("ShaderNodeTexVoronoi", feature="DISTANCE_TO_EDGE")
    v.inputs["Scale"].default_value = 1.15
    no = n("ShaderNodeTexNoise")
    no.inputs["Scale"].default_value = 9
    no.inputs["Detail"].default_value = 6
    link(g.outputs["Object"], v.inputs["Vector"])
    link(g.outputs["Object"], no.inputs["Vector"])
    crack = n("ShaderNodeMapRange")
    crack.inputs["From Max"].default_value = 0.035
    link(v.outputs[0], crack.inputs[0])
    c = n("ShaderNodeMix", data_type="RGBA")
    c.inputs[6].default_value = (0.05, 0.04, 0.045, 1)
    c.inputs[7].default_value = (0.21, 0.165, 0.15, 1)
    m = n("ShaderNodeMath", operation="MULTIPLY")
    link(crack.outputs[0], m.inputs[0])
    link(no.outputs[0], m.inputs[1])
    link(m.outputs[0], c.inputs[0])
    b = n("ShaderNodeBump")
    b.inputs["Strength"].default_value = 0.5
    b.inputs["Distance"].default_value = 0.04
    link(m.outputs[0], b.inputs["Height"])
    p = n("ShaderNodeBsdfPrincipled")
    link(c.outputs[2], p.inputs["Base Color"])
    link(b.outputs[0], p.inputs["Normal"])
    p.inputs["Roughness"].default_value = 0.55
    return p
