import * as T from 'three'
import { group, ball, drum, box, rock, bark, wood, metal, gem, leafy, bakeStatic, ring, light, put } from '../graphics/models.js'
import { SEA } from '../world/terrain.js'
import { supplies, tints } from '../inventory/survival.js'
export function provisions(scene, map) {
  const nodes = supplies.map(({ x, y, z, type }) => {
    const p = group(scene, x, y, z),
      m = light(tints[type])
    ring(p, m, 0, 0.07, 0, 0.545, 0.025).rotation.x = Math.PI / 2
    if (type === 0) {
      for (const a of [-1, 0, 1])
        ball(p, leafy(tints[type]), a * 0.19, a ? 0.44 : 0.62, 0, 0.15, 0.43, 0.18, 12).rotation.z = -a * 0.72
      ball(p, 0xffdd54, 0, 1.05, 0, 0.16, 0.16, 0.16)
    } else if (type === 1) {
      drum(p, gem(tints[type]), 0, 0.805, 0, 0.001, 0.35, 0.52, 5)
      drum(p, gem(0x539cff), 0, 0.285, 0, 0.35, 0.001, 0.52, 5)
      ring(p, 0xfdfaff, 0, 0.55, 0, 0.427, 0.026).rotation.x = 1.05
    } else if (type === 2) {
      ball(p, gem(tints[type]), 0, 0.395, 0, 0.38, 0.365, 0.38)
      drum(p, 0xffe4ef, 0, 0.75, 0, 0.16, 0.15, 0.27)
      drum(p, wood(0xd98a3a), 0, 0.93, 0, 0.18, 0.17, 0.14)
      for (const s of [-1, 1])
        for (const w of [true, false])
          box(p, 0xffffff, 0, 0.395, s * 0.37, w ? 0.34 : 0.095, w ? 0.095 : 0.34, 0.037)
    } else if (type === 5) {
      for (const [x, y] of [[-0.18, 0.24], [0.18, 0.24], [0, 0.54]]) {
        drum(p, bark(0x9a5a30), x, y, 0, 0.18, 0.18, 0.98, 10).rotation.x = Math.PI / 2
        for (const s of [-1, 1]) {
          drum(p, wood(0xf0b878), x, y, s * 0.492, 0.145, 0.145, 0.02, 10).rotation.x = Math.PI / 2
          drum(p, bark(0xb87440), x, y, s * 0.503, 0.07, 0.07, 0.012, 10).rotation.x = Math.PI / 2
        }
      }
    } else if (type === 7) {
      rock(p, 0x7d5a63, 0, 0.32, 0, 0.5, 0.4, 0.45).rotation.y = 0.4
      for (const [x, y, z, r] of [[0.17, 0.58, 0.18, 0.2], [-0.24, 0.52, 0.16, 0.16], [0.03, 0.62, -0.2, 0.17], [0.36, 0.3, 0.2, 0.14]]) {
        const nugget = rock(p, 0, x, y, z, r)
        nugget.material = metal(0xf08a48)
        nugget.rotation.set(x * 5, z * 6, y)
      }
    } else {
      rock(p, 0x8f8cb4, -0.06, 0.32, 0, 0.48, 0.39, 0.43).rotation.y = 0.5
      rock(p, 0xb4b1d0, 0.27, 0.26, 0.21, 0.26, 0.24, 0.25).rotation.y = 1.3
      rock(p, 0x77749c, 0.13, 0.57, -0.08, 0.22, 0.17, 0.2).rotation.y = 2.2
    }
    bakeStatic(p)
    map.visibility.track(p, 1.5, 65)
    map.pickupSites.push({x, z, r: .42})
    return p
  })
  return (s) => nodes.forEach((o, i) => (o.visible = !(s.bag.timers['p' + i] > s.time)))
}
export function wake(scene) {
  const pool = Array.from({ length: 38 }, () => {
    const o = ring(
      scene,
      new T.MeshBasicMaterial({ color: 0xe2ffff, transparent: true, depthWrite: false }),
      0,
      0,
      0,
      1,
      0.047,
    )
    o.rotation.x = -Math.PI / 2
    o.visible = false
    return { o, born: -20 }
  })
  const bubbles = group(scene),
    foam = light(0xe3ffff)
  for (let j = 0; j < 18; j++) ball(bubbles, foam, 0, 0, 0, 0.054, 0.052, 0.047, 6)
  let last = -20,
    index = 0
  return (s, swim, speed, phase) => {
    if (s.time < last) {
      pool.forEach((w) => (w.born = -20))
      last = -20
    }
    if (swim && s.time - last > (speed > 0.1 ? 0.095 : 0.72)) {
      last = s.time
      for (const sign of [-1, 1]) {
        const w = pool[index++ % pool.length]
        w.born = s.time
        w.dx = sign * Math.cos(s.dir)
        w.dz = -sign * Math.sin(s.dir)
        w.x = s.x - 0.24 * Math.sin(s.dir)
        w.z = s.z - 0.24 * Math.cos(s.dir)
      }
    }
    for (const w of pool) {
      const t = (s.time - w.born) / 1.22
      w.o.visible = t >= 0 && t < 1
      if (!w.o.visible) continue
      w.o.position.set(w.x + w.dx * (0.51 + t * 0.64), SEA + 0.024, w.z + w.dz * (0.51 + t * 0.64))
      w.o.scale.setScalar(0.13 + t * 0.56)
      w.o.material.opacity = 0.88 * (1 - t)
    }
    bubbles.visible = swim && speed > 0.13
    if (!bubbles.visible) return
    bubbles.position.set(s.x, SEA, s.z)
    bubbles.rotation.y = s.dir
    bubbles.children.forEach((p, j) => {
      const a = (phase / Math.PI + 2 + j * 0.31) % 1,
        side = j % 2 ? 1 : -1
      p.position.set(
        side * (0.56 + 0.49 * a),
        0.035 + Math.sin(a * Math.PI) * 0.34 * speed,
        -a * (1.46 + j * 0.043),
      )
      p.scale.setScalar(0.077 * (1 - a))
    })
  }
}
