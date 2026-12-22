import { EDGE, surface } from './terrain.js'

const { abs, hypot, cos, sin, min, max, floor, sqrt } = Math
const HEIGHT = 2.4,
  WIDTH = 0.69,
  BOOTS = 0.43,
  STEP = 0.265,
  EPS = 1e-5
const CELL = 5
const cellKey = (ix, iz) => ix + iz * 128

// Horizontal slices preserve overhangs. Each slice has a floor and a ceiling,
// so the same object can stop a jump, be walked around or support a landing.
// Apenas cenário e construções entram na grade. A coleta usa proximidade.
export function collisionWorld({ obstacles, solids = [] }, station, islands) {
  const cells = new Map()
  function add(x, z, bottom, top, r, kind, halfX = 0, halfZ = 0) {
    const body = { x, z, bottom, top, r, kind, halfX, halfZ }
    const reach = r + max(halfX, halfZ) + 2.35
    for (let ix = floor((x - reach) / CELL); ix <= floor((x + reach) / CELL); ix++)
      for (let iz = floor((z - reach) / CELL); iz <= floor((z + reach) / CELL); iz++) {
        const id = cellKey(ix, iz)
        if (!cells.has(id)) cells.set(id, [])
        cells.get(id).push(body)
      }
  }
  for (const o of solids) add(o.x, o.z, o.bottom, o.top, o.r, 'region', o.halfX, o.halfZ)
  const empty = []
  const nearby = (s) => cells.get(cellKey(floor(s.x / CELL), floor(s.z / CELL))) || empty
  function slab(x, z, y0, y1, a, b) {
    add(x, z, y0, y1, 0, 'printer', a, b)
  }
  const { x: px, z: pz } = station
  add(px, pz, -0.15, 0.26, 2.25, 'platform')
  add(px, pz, 0.26, 0.39, 1.37, 'platform')
  slab(px, pz - 0.27, 0.39, 3.05, 1.46, 0.47)
  slab(px, pz + 0.22, 0.39, 2.45, 0.63, 0.42)
  slab(px - 1.53, pz + 0.06, 0.83, 1.55, 0.44, 0.22)
  for (const { x, y, z, scale: k, tree, yaw } of obstacles) {
    if (!tree) {
      // Small stones are automatic steps. Large rocks can be climbed by jumping.
      add(x, z, y - k * 0.76, y + k * 0.43, k * 0.94, 'rock')
      add(x, z, y + k * 0.43, y + k * 0.714, k * 0.64, 'rock')
      continue
    }
    add(x, z, y - 0.2 * k, y + 3.1 * k, k * 0.405, 'trunk')
    for (const [a, b, h, r] of [
      [0.04, 0, 3.49, 1.37],
      [1.04, 0.16, 3.05, 0.88],
      [-0.95, -0.11, 3.14, 1.011],
      [0.24, 0.69, 3, 0.901],
    ]) {
      const cx = x + k * (a * cos(yaw) + b * sin(yaw)),
        cz = z + k * (b * cos(yaw) - a * sin(yaw))
      for (const [lo, hi, size] of [
        [-0.87, -0.56, 0.74],
        [-0.56, 0.52, 1],
        [0.52, 0.82, 0.81],
        [0.82, 1, 0.49],
      ]) {
        add(cx, cz, y + k * (h + lo * r), y + k * (h + hi * r), r * k * size, 'crown')
      }
    }
  }
  islands.forEach(([x, h, z, r]) => {
    for (let j = 0; j < 9; j++) {
      const t = (j + 1) / 9
      const radius = t < 0.5 ? 0.56 + (r * 0.62 - 0.56) * t * 2 : r * (0.62 + (t - 0.5) * 0.77)
      add(x, z, h - 4.88 + j * 0.5, h - 4.88 + (j + 1) * 0.5, radius, 'island')
    }
    add(x, z, h - 0.44, h, r, 'island')
  })

  // Closest point on a circle or a rounded rectangle. Project only along
  // the contact normal, keeping the tangential part of the player's motion.
  function gap(s, o) {
    const dx = abs(s.x - o.x) - o.halfX,
      dz = abs(s.z - o.z) - o.halfZ
    return sqrt(max(0, dx) ** 2 + max(0, dz) ** 2) + min(max(dx, dz), 0) - o.r
  }
  function separate(s, o, r) {
    const dx = s.x - o.x,
      dz = s.z - o.z
    const ax = abs(dx) - o.halfX,
      az = abs(dz) - o.halfZ
    const x = max(ax, 0),
      z = max(az, 0),
      d = sqrt(x * x + z * z)
    const extent = o.r + r
    if (d >= extent - EPS) return false
    if (d > EPS) {
      s.x += (Math.sign(dx) * x * (extent - d)) / d
      s.z += (Math.sign(dz) * z * (extent - d)) / d
    } else if (ax > az) s.x = o.x + (dx < 0 ? -1 : 1) * (o.halfX + extent)
    else s.z = o.z + (dz < 0 ? -1 : 1) * (o.halfZ + extent)
    return true
  }
  function floorAt(s, step = 0) {
    let base = surface(s.x, s.z)
    for (const o of nearby(s)) {
      if (o.top > s.y + step + EPS || o.top <= base) continue
      if (gap(s, o) < BOOTS - EPS) base = o.top
    }
    return base
  }
  // Os veículos estacionados são dinâmicos e não exigem reconstruir a grade.
  let parked = null
  function park(body) { parked = body }
  function clearAt(s, radius = WIDTH, height = HEIGHT, skipCar = false) {
    if (hypot(s.x,s.z) + radius > EDGE) return false
    if (parked && !skipCar && s.y < parked.top && s.y + height > parked.bottom &&
        gap(s, parked) < radius - EPS) return false
    for (const o of nearby(s)) {
      if (o.top > s.y + EPS && o.bottom < s.y + height - EPS &&
          gap(s, o) < radius - EPS) return false
    }
    return true
  }
  function constrain(s, step) {
    for (let i = 0; i < 8; i++) {
      let changed = false
      if (parked && s.y < parked.top && s.y + HEIGHT > parked.bottom &&
          separate(s, parked, WIDTH)) changed = true
      const d = hypot(s.x, s.z)
      if (d > EDGE) {
        s.x *= EDGE / d
        s.z *= EDGE / d
      }
      for (const o of nearby(s)) {
        if (o.top <= s.y + step + EPS || o.bottom >= s.y + HEIGHT - EPS) continue
        const radius = o.top - s.y > 0.5 ? WIDTH : BOOTS
        if (separate(s, o, radius)) changed = true
      }
      if (!changed) break
    }
  }
  // Resolve an old save even if its position is inside a solid object.
  function restore(s) {
    s.y = max(s.y, surface(s.x, s.z))
    for (let i = 0; i < 3; i++) {
      constrain(s, 0)
      s.y = max(s.y, floorAt(s))
    }
    return s.y <= floorAt(s) + 0.01
  }
  function stepBody(s, dx, dz, velocity, dt, grounded) {
    const prevX = s.x,
      prevZ = s.z
    s.x += dx
    s.z += dz
    const step = grounded && velocity <= 0 ? STEP : 0
    constrain(s, step)
    let base = floorAt(s, step),
      ceiling = Infinity
    for (const o of nearby(s)) {
      if (o.bottom < s.y + HEIGHT - EPS || gap(s, o) >= WIDTH - EPS) continue
      ceiling = min(ceiling, o.bottom - HEIGHT)
    }
    // A rising slope beneath a low overhang must not push Guss through it.
    if (base > ceiling + EPS) {
      s.x = prevX
      s.z = prevZ
      base = floorAt(s)
      // O teto do trecho rejeitado não deve empurrar o personagem para
      // dentro do morro na posição para a qual acabamos de voltar.
      ceiling = Infinity
      for (const o of nearby(s)) {
        if (o.bottom >= s.y + HEIGHT - EPS && gap(s, o) < WIDTH - EPS)
          ceiling = min(ceiling, o.bottom - HEIGHT)
      }
    }
    let y = s.y + velocity * dt
    if (y > ceiling) {
      y = ceiling
      velocity = 0
    }
    const supported = y <= base + (grounded ? 0.19 : 0) + EPS && velocity <= 0
    if (supported) {
      y = base
      velocity = 0
    } else if (y < base) y = base
    s.y = y
    return { grounded: supported, vy: velocity }
  }
  function advance(s, dx, dz, velocity, dt, grounded) {
    // Não ultrapasse uma parede fina, mesmo sob um pico de tempo de quadro.
    const steps = Math.ceil(max(abs(dx), abs(dz), abs(velocity * dt)) / .2)
    if (steps <= 1) return stepBody(s, dx, dz, velocity, dt, grounded)
    let result
    for (let n = 0; n < steps; n++) {
      result = stepBody(s, dx/steps, dz/steps, velocity, dt/steps, grounded)
      grounded = result.grounded
      velocity = result.vy
    }
    return result
  }

  // Varredura curta pela grade local. A borda do oceano restringe os pés,
  // mas não a câmera. Coletáveis permanecem fora dessa grade.
  const probe = {x:0,z:0}
  function sight(origin, aim, length, radius = .19) {
    const steps = Math.ceil(length / .18)
    for (let i = 1; i <= steps; i++) {
      const f = i / steps
      probe.x = origin.x + (aim.x-origin.x)*f
      probe.z = origin.z + (aim.z-origin.z)*f
      const y = origin.y + (aim.y-origin.y)*f
      if (surface(probe.x,probe.z) + .36 > y) return (i-1)*length/steps
      for (const o of nearby(probe)) {
        if (o.top + radius < y || o.bottom - radius > y) continue
        if (gap(probe,o) < radius) return (i-1)*length/steps
      }
      if (parked && y < parked.top + radius && y > parked.bottom - radius &&
          gap(probe,parked) < radius) return (i-1)*length/steps
    }
    return length
  }
  return { floorAt, restore, advance, clearAt, park, sight }
}
