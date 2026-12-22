import * as T from 'three'
import { SEA, regionAt, ground } from '../world/terrain.js'

// Uma única malha instanciada por emissor. As partículas expiram no tempo
// da simulação e as suas transformações não participam da física.
export function particles(parent, count, geometry) {
  const material = new T.MeshBasicMaterial({ toneMapped: false })
  const batch = new T.InstancedMesh(geometry, material, count)
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  batch.frustumCulled = false
  batch.count = 0
  batch.visible = false
  parent.add(batch)
  const dummy = new T.Object3D()
  const pool = Array.from({ length: count }, () => ({
    position: new T.Vector3(), velocity: new T.Vector3(), color: new T.Color(), life: 0,
  }))
  let index = 0
  function spawn(x, y, z, vx, vy, vz, color, radius, seconds, gravity, flat = 1) {
    const p = pool[index]
    index = (index + 1) % count
    p.position.set(x, y, z)
    p.velocity.set(vx, vy, vz)
    p.color.set(color)
    p.life = p.max = seconds
    p.radius = radius
    p.gravity = gravity
    p.flat = flat
  }
  function update(dt) {
    let n = 0
    for (const p of pool) {
      if (p.life <= 0 || (p.life -= dt) <= 0) continue
      p.velocity.y -= p.gravity * dt
      p.position.addScaledVector(p.velocity, dt)
      const r = p.radius * Math.sqrt(p.life / p.max)
      dummy.position.copy(p.position)
      dummy.rotation.set(p.life * 7, p.life * 9, p.position.x * 2)
      dummy.scale.set(r, r * p.flat, r)
      dummy.updateMatrix()
      batch.setMatrixAt(n, dummy.matrix)
      batch.setColorAt(n++, p.color)
    }
    batch.count = n
    batch.visible = n > 0
    if (n) {
      batch.instanceMatrix.needsUpdate = true
      batch.instanceColor.needsUpdate = true
    }
  }
  function reset() {
    for (const p of pool) p.life = 0
    batch.visible = false
  }
  return { spawn, update, reset }
}

const trail = [
  [0xffb4fa, 0xc58cff, 0xffe9ff],
  [0xffffff, 0xbcefff, 0x96dfff],
  [0xffcb7d, 0xff9866, 0xffd3a0],
  [0xff5d25, 0xffb024, 0xffeb83],
  [0x64ffb0, 0xb3ff64, 0x62ffee],
  [0xcaefff, 0x63dbff, 0xffffff],
]
export function footsteps(scene) {
  const dust = particles(scene, 48, new T.OctahedronGeometry(1))
  let previous = 0
  function update(s, motion, floor, dt, reduced) {
    const beat = Math.floor(motion.step / Math.PI + .5)
    const step = beat !== previous && motion.moving > 0.28
    previous = beat
    const landing = motion.justLanded
    if (motion.grounded && (step || landing) && floor >= SEA) {
      const region = regionAt(s.x, s.z)
      const hard = Math.abs(ground(s.x, s.z) - floor) > 0.13
      const colors = hard ? [0xe1f4ff, 0xa4bacc, 0xc0edff] : trail[region]
      const count = (landing ? 14 : 5) * (reduced ? 0.6 : 1)
      for (let i = 0; i < count; i++) {
        const side = ((landing ? i : beat) % 2 ? 1 : -1) * .224
        const lead = landing ? 0 : motion.moving * (motion.sprinting ? .29 : .22)
        const x = s.x + side * Math.cos(s.dir) + lead * Math.sin(s.dir)
        const z = s.z - side * Math.sin(s.dir) + lead * Math.cos(s.dir)
        const angle = Math.random() * Math.PI * 2
        const spread = Math.random() * (landing ? 2.4 : 1.1)
        const drift = landing ? 0 : 1.1
        const hot = !hard && (region === 3 || region === 4)
        dust.spawn(x, floor + 0.06, z,
          Math.cos(angle) * spread - drift * Math.sin(s.dir),
          0.65 + Math.random() * 1.05,
          Math.sin(angle) * spread - drift * Math.cos(s.dir),
          colors[i % 3], (0.04 + Math.random() * 0.055) * (hard ? 0.65 : 1),
          0.25 + Math.random() * (hot ? 0.43 : 0.18), hot ? 1.2 : 6.4,
          region === 4 ? 0.25 : region === 3 ? 1.8 : 0.78)
      }
    }
    motion.justLanded = false
    dust.update(dt)
  }
  return { update, reset() { previous = 0; dust.reset() } }
}

// Cada linha contém a cor do dia, da noite e a densidade local.
const haze = [
  [0xf6a6dc, 0x42346e, 0.0118],
  [0xbde8ff, 0x344e83, 0.0152],
  [0xffbe84, 0x684165, 0.0138],
  [0xfd9176, 0x642844, 0.016],
  [0x78efce, 0x144b60, 0.0146],
  [0x88dfff, 0x213765, 0.0122],
].map(([day, night, density]) => ({ day: new T.Color(day), night: new T.Color(night), density }))

export function biomeFog(fog) {
  const target = new T.Color()
  const dusk = new T.Color(0xff8b9c)
  const storm = new T.Color(0x8991ce)
  let previousTime
  return (s, sky, dt) => {
    const palette = haze[regionAt(s.x, s.z)]
    const { sun, weather } = sky
    const twilight = 4 * sun * (1 - sun)
    target.copy(palette.night).lerp(palette.day, sun)
      .lerp(dusk, twilight * 0.24).lerp(storm, weather ? 0.18 : 0)
    const snap = previousTime == null || s.time < previousTime || dt === null
    previousTime = s.time
    const alpha = snap ? 1 : 1 - Math.exp(-1.45 * dt)
    fog.color.lerp(target, alpha)
    const density = palette.density + (weather ? 0.005 : 0) + (1 - sun) * 0.0015
    fog.density = T.MathUtils.lerp(fog.density, density, alpha)
  }
}
