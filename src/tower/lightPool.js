// Light pool: a fixed set of point lights that shots, flares, lamps and surprises borrow (DD 3).
// The lights are made once, stay direct children of `scene` and are never hidden: a free light has
// intensity 0. So the number of lights never changes and no material program is rebuilt mid-match.
// Imports nothing from towerWorld.js.

// shot: the light a shot carries through the dark, the first one to give way.
export const PRIORITY = Object.freeze({ shot: 0, flash: 1, surprise: 2, lamp: 3, flare: 4 });

// Which slot a claim of `priority` takes: a free one, else the lowest lower priority (least time left first),
// else the same priority with the least time left. -1 when every slot holds a higher priority.
// claims: one entry per slot, null or { priority, life }. Pure, for the tests.
export function chooseSlot(claims, priority) {
  let best = -1;
  for (let i = 0; i < claims.length; i += 1) {
    const c = claims[i];
    if (!c) return i;
    if (c.priority > priority) continue;
    const b = claims[best];
    if (best < 0 || c.priority < b.priority || (c.priority === b.priority && c.life < b.life)) best = i;
  }
  return best;
}

// opts of claim: { x, y, z, color, intensity, range, decay, life (s, default endless), fade (s at the end of life),
// priority, follow (an Object3D whose world position the light copies each update), flicker }.
// Returns a handle { move(x, y), release(), alive } or null when no light can be taken.
// A handle whose light was taken by a higher claim is dead: move and release do nothing.
export function createLightPool(THREE, scene, size = 4) {
  const slots = Array.from({ length: size }, () => {
    const light = new THREE.PointLight("#ffffff", 0, 1, 1);
    scene.add(light);
    return { light, claim: null };
  });
  const at = new THREE.Vector3();

  function free(slot) {
    if (slot.claim) slot.claim.alive = false;
    slot.claim = null;
    slot.light.intensity = 0;
  }
  function apply(slot) {
    const c = slot.claim;
    const left = c.fade > 0 ? Math.min(1, c.life / c.fade) : 1;
    const fade = left * left * (3 - 2 * left);
    slot.light.intensity = c.intensity * fade * (c.flicker ? 0.85 + Math.random() * 0.3 : 1);
    if (c.follow) {
      c.follow.getWorldPosition(at);
      slot.light.position.set(at.x, at.y, c.z);
    }
  }

  function claim(opts = {}) {
    const priority = opts.priority ?? PRIORITY.flash;
    const index = chooseSlot(slots.map((s) => s.claim), priority);
    if (index < 0) return null;
    const slot = slots[index];
    free(slot);
    const c = {
      alive: true, priority, life: opts.life ?? Infinity, fade: opts.fade ?? 0, intensity: opts.intensity ?? 1,
      follow: opts.follow ?? null, z: opts.z ?? 1.5, flicker: Boolean(opts.flicker),
    };
    const { light } = slot;
    light.color.set(opts.color ?? "#ffffff");
    light.distance = opts.range ?? 0;
    light.decay = opts.decay ?? 2;
    light.position.set(opts.x ?? 0, opts.y ?? 0, c.z);
    slot.claim = c;
    apply(slot);
    return {
      move(x, y) {
        if (c.alive) light.position.set(x, y, c.z);
      },
      release() {
        if (c.alive) free(slot);
      },
      get alive() {
        return c.alive;
      },
    };
  }

  function update(dt) {
    for (const slot of slots) {
      if (!slot.claim) continue;
      slot.claim.life -= dt;
      if (slot.claim.life <= 0) free(slot);
      else apply(slot);
    }
  }

  return {
    claim,
    update,
    // True where one of the lights shines well: what stands there can be seen.
    shinesOn: (x, y) => slots.some(({ light, claim: c }) => c && light.intensity > 5 && Math.hypot(light.position.x - x, light.position.y - y) < light.distance * 0.6),
    releaseAll: () => slots.forEach(free),
    used: () => slots.filter((s) => s.claim).length,
    size,
  };
}
