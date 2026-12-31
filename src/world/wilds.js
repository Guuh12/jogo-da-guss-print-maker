import { foliage, cascadeMaterial } from '../graphics/ArtDirection.js'
import { starship } from '../story/Starship.js'
import * as T from 'three'
import { group, mat, mesh, ball, drum, ring, light, put, box, bark, wood, stone as rocky, metal, gem, leafy, bakeStatic } from '../graphics/models.js'
import { ground, zone, SEA, falls, caves, ship, onPlot } from './terrain.js'
import { pickups } from './expedition.js'
const { PI, sin, cos, hypot, abs, max } = Math
export const clearSite = (x, z) =>
  hypot(x - ship.x, z - ship.z) < 7 ||
  onPlot(x, z, 1.5) ||
  pickups.some((o) => hypot(x - o.x, z - o.z) < 5.5) ||
  [...falls, ...caves].some(([a, b]) => hypot(x - a, z - b) < 9)
const ice = light(0xb5ffff),
  amber = light(0xffae39),
  jade = light(0x77ffc3)
const stoneSnow = mat(0xc4faff)
function prototype(i) {
  const p = new T.Group()
  if (i === 1) {
    drum(p, bark(0x835683), 0, 1.32, 0, 0.21, 0.37, 2.7, 8)
    for (let k = 0; k < 3; k++) {
      drum(p, leafy(0x317eaa), 0, 2.6 + k, 0, 0.05, 1.7 - 0.32 * k, 2.44, 9)
      drum(p, stoneSnow, 0, 2.86 + k, 0, 0.01, 1.48 - 0.3 * k, 2.16, 9)
    }
  } else if (i === 2) {
    drum(p, bark(0x339781), 0, 1.51, 0, 0.35, 0.44, 3.14, 8)
    ball(p, leafy(0x42bd88), 0, 3.07, 0, 0.36, 0.34, 0.36, 8)
    for (const s of [-1, 1]) {
      drum(p, bark(0x50be91), s * 0.63, 1.1 + s * 0.32, 0, 0.19, 0.24, 1.45, 7).rotation.z = -s * 0.975
      drum(p, bark(0x50be91), s * 1.16, 1.92 + s * 0.32, 0, 0.21, 0.2, 1.02, 7)
      ball(p, 0xff4e55, s * 1.16, 2.43 + s * 0.32, 0, 0.24, 0.16, 0.24, 7)
    }
  } else if (i === 3) {
    for (let a = 0; a < 5; a++) {
      const r = a === 0 ? 0 : 0.68,
        h = a === 0 ? 3.6 : 1.64 + 0.42 * sin(a * 5)
      drum(p, rocky(0x3d2e50), r * sin(a * 1.6), h / 2 - 0.22, r * cos(a * 1.6), 0.45, 0.56, h, 6)
      drum(p, amber, r * sin(a * 1.6), h - 0.22, r * cos(a * 1.6), 0.43, 0.44, 0.053, 6)
    }
  } else if (i === 4) {
    drum(p, bark(0x6b6abc), 0, 1.45, 0, 0.39, 0.52, 3.16, 9)
    ball(p, jade, 0, 2.78, 0, 1.92, 0.39, 1.92, 12)
    ball(p, leafy(0x4834ba), 0, 3.13, 0, 2, 1.05, 2, 12)
    for (let j = 0; j < 8; j++)
      ball(p, jade, 1.38 * cos((j * PI) / 4), 3.83, 1.38 * sin((j * PI) / 4), 0.21, 0.142, 0.21, 7)
    ring(p, ice, 0, 1.91, 0, 0.47, 0.067).rotation.x = PI / 2
  } else {
    drum(p, bark(0x593978), 0, 1.8, 0, 0.21, 0.37, 3.9, 7)
    for (const sign of [-1, 1])
      ball(
        p,
        leafy(sign > 0 ? 0xf056ae : 0x972ed0),
        sign * 0.54,
        3.4 + sign * 0.42,
        0,
        1.42,
        1.62,
        1.53,
        10,
      )
  }
  return bakeStatic(p)
}
export function wilderness(scene, shine, visibility, art) {
  const contacts = []
  const solids = []
  function collider(x, z, bottom, top, r, halfX = 0, halfZ = 0) {
    solids.push({ x, z, bottom, top, r, halfX, halfZ })
  }
  let seed = 68122
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const placement = [[], [], [], [], []],
    stub = new T.Object3D()
  for (let j = 0; j < 1080; j++) {
    const a = rand() * PI * 2,
      d = 38 + rand() * 53,
      x = d * cos(a),
      z = d * sin(a),
      y = ground(x, z),
      i = zone(x, z)
    if (
      y < SEA + 0.93 ||
      clearSite(x, z) ||
      abs(ground(x + 1, z) - y) > 0.58 ||
      abs(ground(x, z + 1) - y) > 0.61
    )
      continue
    const k = 0.59 + rand() * 1.08
    if (placement[i].some((m) => hypot(m.elements[12] - x, m.elements[14] - z) < 3.8)) continue
    stub.position.set(x, y - 0.16, z)
    stub.scale.setScalar(k)
    stub.updateMatrix()
    placement[i].push(stub.matrix.clone())
    contacts.push([x,z,(i===2?1.35:2.1)*k])
    const add = (h, t, r) => collider(x, z, y - 0.16 + k * h, y - 0.16 + k * t, k * r)
    if (i === 3) {
      add(0, 2.02, 1.15)
      add(2.02, 3.42, 0.5)
    } else if (i === 2) {
      add(0, 3.4, 0.45)
      for (const s of [-1, 1])
        collider(x + s * 0.94 * k, z, y + 0.58 * k, y + (2.43 + s * 0.32) * k, 0.47 * k)
    } else {
      add(0, 3, i === 4 ? 0.51 : 0.36)
      if (i === 0) {
        add(1.4, 4.8, 1.85)
        add(4.8, 5.43, 1.12)
      }
      if (i === 1) {
        add(1.4, 2.9, 1.65)
        add(2.9, 4.4, 1.19)
        add(4.4, 5.89, 0.77)
      }
      if (i === 4) {
        add(2.4, 3.64, 1.96)
        add(3.64, 4.19, 1.3)
      }
    }
  }
  placement.forEach((list, i) => {
    const p = foliage(prototype(i),i)
    const batch = []
    for (const child of p.children) {
      const obj = new T.InstancedMesh(child.geometry, child.material, list.length)
      list.forEach((m, j) => obj.setMatrixAt(j, m))
      scene.add(obj)
      batch.push(obj)
    }
    visibility?.instances(batch, list, true)
  })
  // Low vegetation and pebble clusters break up long stretches of open terrain.
  // Pedrinhas e folhas usam três formas simples, sem criar uma geometria
  // e uma cópia transformada por folha durante a abertura do mundo.
  const details = new Map()
  const leaf = new T.CylinderGeometry(0, .19, 1, 4)
  const bud = new T.SphereGeometry(1, 6, 4)
  function detail(geo, color, x, y, z, sx, sy, sz, tilt = 0) {
    stub.position.set(x, y, z)
    stub.rotation.set(0, 0, tilt)
    stub.scale.set(sx, sy, sz)
    stub.updateMatrix()
    if (!details.has(color)) details.set(color, { geo, list: [] })
    details.get(color).list.push(stub.matrix.clone())
  }
  const stone = new T.DodecahedronGeometry(1, 0)
  const pebbles = [0x644281, 0x9fb3d9, 0xc85229, 0x2d2748, 0x3a506d]
  const leaves = [0xf4a2df, 0xb8e5fc, 0xf9ca52, 0xff784a, 0x42ffab]
  for (let j = 0; j < 1550; j++) {
    const a = rand() * 2 * PI,
      r = 38 + rand() * 50,
      x = r * cos(a),
      z = r * sin(a),
      y = ground(x, z),
      b = zone(x, z)
    if (y < SEA + 0.2 || clearSite(x, z)) continue
    if (j % 4 === 0 || b === 1 || b === 3) {
      detail(stone, pebbles[b], x, y - 0.032, z, 0.13 + rand() * 0.42, 0.08 + rand() * 0.155, 0.16 + rand() * 0.31)
    } else {
      const h = 0.18 + rand() * 0.41
      for (let i = -1; i <= 1; i++) {
        detail(leaf, leaves[b], x + h*i*.24, y + h*.32, z, h, h*(1-.14*abs(i)), h, -i*.6)
      }
      if (b === 4 && j % 3 === 0) detail(bud, jade, x, y+h*.86, z, .075, .1, .075)
    }
  }
  for (const [color, {geo, list}] of details) {
    const obj = new T.InstancedMesh(geo, geo === stone ? rocky(color) : mat(color), list.length)
    list.forEach((matrix, j) => obj.setMatrixAt(j, matrix))
    obj.userData.detail = true
    scene.add(obj)
    visibility?.instances([obj], list, false, 42)
  }
  // Recessed grottos with walkable roofs and a clear southern entrance.
  for (const [x, z] of caves) {
    const shell = group(scene, x, 1.4, z)
    for (let k = -1; k <= 1; k += 2) {
      for (let n = 0; n < 4; n++) {
        const h = 4.9 + 0.9 * rand()
        drum(shell, rocky(0x49345e), k * 4.3, h * 0.5 - 0.3, n * 2.36 - 3.8, 1.64, 1.56, h, 7)
        collider(x + k * 4.3, z + n * 2.36 - 3.8, 0.97, 1.1 + h, 1.61)
      }
    }
    box(shell, rocky(0x533973), 0, 2.25, -4.7, 9, 5.35, 2.9, 0.55)
    collider(x, z - 4.7, 1, 6.3, 0, 4.5, 1.45)
    box(shell, rocky(0x62407c), 0, 5.32, 0, 10.65, 2.65, 9.74, 1.11)
    collider(x, z, 5.4, 8.05, 0, 5.25, 4.84)
    for (let i = 0; i < 13; i++)
      drum(
        shell,
        i % 3 ? gem(0x397aa7) : ice,
        rand() * 5 - 2.5,
        3.77,
        rand() * 6 - 3,
        rand() * 0.3 + 0.18,
        0.02,
        rand() + 0.61,
        5,
      )
    bakeStatic(shell)
    shine(scene, x, 4.2, z - 2, 0x4adcff, 7, 0.65)
  }
  const fountains = []
  const waterSheet = cascadeMaterial(art)
  for (const [x, z] of falls) {
    const ledge = group(scene, x, 0, z)
    // Anchor the lip in the cliff, with the lower edge submerged in the lake.
    box(ledge, rocky(0x4e5887), 0, 2.14, -0.23, 8.54, 10.47, 2.7, 0.21)
    collider(x, z, -3.4, 7.375, 0, 4.27, 1.35)
    box(ledge, 0x2bcced, 0, 7.51, -2.2, 5.8, 0.31, 7.31, 0.14)
    collider(x, z - 2.2, 7.32, 7.66, 0, 2.9, 3.61)
    // A lâmina curva sai no nível da represa e termina sob a espuma.
    // Um só material atende às duas quedas.
    const sheet = new T.PlaneGeometry(5.86,1,28,12)
    const {position,uv}=sheet.attributes
    for(let i=0;i<position.count;i++){
      const t=1-uv.getY(i), dx=position.getX(i)
      const arc=1-(1-t)**8
      position.setXYZ(i, x+dx*(1+.089*t*t), 7.684-10.3*t**1.55,
        z+1.246+.406*arc+.29*t*t+.055*arc*cos(dx*7))
    }
    sheet.computeBoundingSphere()
    mesh(scene,sheet,waterSheet)
    const frost = zone(x, z) === 1
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const ox = sign * (4.05 + i * 0.97),
          oz = 0.78 + rand() * 1.55,
          rad = 0.98 + rand() * 0.48
        const roof = 8.13 - i * 1.14 + 0.63 * rand()
        const rock = drum(
          ledge,
          rocky(i % 2 ? 0x5a507c : 0x443766),
          ox,
          (roof - 3.54) * 0.5,
          oz,
          rad * 0.82,
          rad,
          roof + 3.54,
          7,
        )
        drum(
          ledge,
          frost ? 0xc7f3ff : 0x4a9c89,
          ox,
          roof + 0.074,
          oz,
          rad * 0.78,
          rad * 0.85,
          0.19,
          7,
        )
        collider(x + ox, z + oz, -3.5, roof + 0.17, rad * 0.92)
        for (let n = 0; n < 3; n++) {
          const stem = drum(
            ledge,
            frost ? 0x93cdff : 0x9dea9d,
            ox + (n - 1) * 0.21,
            roof + 0.39,
            oz,
            0.01,
            0.114,
            0.51 + rand() * 0.55,
            5,
          )
          stem.rotation.z = (1 - n) * 0.42
        }
        const near = 1.55 + rand() * 0.48
        const height = rand() * 1.38 + 0.52
        const base = mesh(ledge, stone, rocky(0x554576), ox, SEA - 0.11, oz + near)
        base.scale.set(1.17, height, 1.12)
        collider(x + ox, z + oz + near, SEA - 1, SEA - 0.11 + height * 0.9, 1.07)
      }
    }
    bakeStatic(ledge)
    // As 48 gotas se movem no mesmo lote. O limite inclui toda a queda.
    const flow = new T.InstancedMesh(new T.BoxGeometry(), ice, 48)
    const phases = new Float32Array(flow.count)
    flow.position.set(x, 0, z + 1.77)
    flow.boundingSphere = new T.Sphere(new T.Vector3(0, 2.4, 0), 7)
    flow.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(flow)
    for (let i = 0; i < flow.count; i++) {
      stub.position.set(rand()*5.6-2.8, 0, rand()*.24)
      stub.rotation.set(0, 0, 0)
      stub.scale.set(.04+rand()*.05, .34+rand()*1.21, .042)
      stub.updateMatrix()
      flow.setMatrixAt(i, stub.matrix)
      phases[i] = rand()
    }
    const foam = group(scene, x, SEA + 0.1, z + 1.9)
    for (let i = 0; i < 37; i++)
      ball(
        foam,
        ice,
        rand() * 6.2 - 3.1,
        rand() * 0.31,
        rand() * 1.08,
        0.23 + rand() * 0.51,
        0.39,
        0.48,
        7,
      )
    bakeStatic(foam)
    const waves = []
    for (let i = 0; i < 3; i++) {
      const wave = ring(
        scene,
        new T.MeshBasicMaterial({ color: 0xbffaff, transparent: true, depthWrite: false }),
        x,
        SEA + 0.045,
        z + 2.04,
        1,
        0.024,
      )
      wave.rotation.x = PI / 2
      waves.push(wave)
    }
    visibility?.track(flow, 10, 53)
    visibility?.track(foam, 6, 55)
    for (const wave of waves) visibility?.track(wave, 6, 43)
    fountains.push({ flow, phases, foam, waves })
  }
  const wreck = group(scene,ship.x,.6,ship.z)
  const craft = starship(wreck,true)
  for(const sign of [-1,1])
    collider(ship.x + sign * 3.17, ship.z - .52, .46, 2.86, 0, 1.44, 1.6)
  const skid=group(wreck,4,.7,3)
  drum(skid,0x29254a,0,0,0,1,1.1,1.4)
  drum(skid,0xff671d,0,.65,0,1,1,.21)
  bakeStatic(skid)
  collider(ship.x + 4, ship.z + 3, 0.41, 2.14, 1.14)
  collider(ship.x, ship.z, 0.4, 3.47, 0, 1.95, 3.71)
  collider(ship.x, ship.z + 0.58, 3.47, 4.32, 1.63)
  collider(ship.x, ship.z - 3.12, 3.47, 6.42, 0, 0.69, 1.07)
  collider(ship.x, ship.z + 3.86, 0.5, 2.32, 1.16)
  collider(ship.x, ship.z - 4.21, 1, 3.38, 0, 2.07, 0.92)

  const distress = light(0xff3a42)
  const beacon = ball(scene, distress, ship.x + 0.69, 6.37, ship.z - 3.46, 0.225)
  const flare = shine(scene, ship.x + 0.69, 6.37, ship.z - 3.46, 0xff5422, 3)
  const beam = drum(
    scene,
    new T.MeshBasicMaterial({ color: 0x4dffdc, transparent: true, opacity: 0.52 }),
    ship.x + 0.69,
    24,
    ship.z - 3.46,
    0.36,
    0.111,
    35,
  )
  const smokeMat = new T.MeshBasicMaterial({
    color: 0x403653,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  })
  const smoke = Array.from({ length: 11 }, () => ball(scene, smokeMat, 0, 0, 0, 0.72, 1, 0.78, 7))
  const items = pickups.map((resource, id) => {
    const { x, y, z, type, color } = resource
    const node = group(scene, x, y, z)
    const m = light(color)
    const halo = ring(node, m, 0, 0.09, 0, 0.96, 0.038)
    halo.rotation.x = PI / 2
    const prop = group(node, 0, 0.49, 0)
    if (type === 0) {
      for (let j = 0; j < 3; j++) {
        const a = (j % 2) * 0.61 - 0.3,
          b = j === 2 ? 0.54 : 0.01
        drum(prop, bark(0x874228), j === 2 ? 0 : a, b, 0, 0.31, 0.31, 1.36, 9).rotation.x = PI / 2
        for (const s of [-1, 1]) {
          drum(prop, wood(0xffc477), j === 2 ? 0 : a, b, s * 0.687, 0.25, 0.25, 0.03, 9).rotation.x = PI / 2
          drum(prop, bark(0xc98a4c), j === 2 ? 0 : a, b, s * 0.704, 0.12, 0.12, 0.012, 9).rotation.x = PI / 2
        }
      }
    } else if (type === 4) {
      drum(prop, bark(0xb399ff), 0, 0.15, 0, 0.22, 0.3, 0.95, 10)
      ball(prop, leafy(color), 0, 0.66, 0, 0.8, 0.45, 0.8)
      for (let i = 0; i < 6; i++) ball(prop, ice, 0.56 * sin(i), 0.96, 0.56 * cos(i), 0.082)
    } else if (type === 5) {
      ball(prop, rocky(0xcc86ff), 0, -0.2, 0, 0.83, 0.21, 0.84)
      ball(prop, gem(color), 0, 0.28, 0, 0.515)
    } else {
      for (let j = -1; j <= 1; j++) {
        const h = j === 0 ? 1.15 : 0.65
        const node = group(prop, j * 0.37, -0.34, 0)
        node.rotation.z = -j * 0.43
        drum(
          node,
          type === 3 ? gem(0x3a2352) : type === 1 ? gem(0x2a9dcc) : metal(0xd0602a),
          0,
          h * 0.48,
          0,
          0.29,
          0.22,
          h,
          6,
        )
        drum(node, type === 2 ? metal(color) : gem(color), 0, h + 0.16, 0, 0.035, 0.29, 0.38, 6)
      }
    }
    bakeStatic(prop)
    shine(node, 0, 0.74, 0, color, 2.7, 0.5)
    return { node, prop }
  })
  function update(t, s) {
    items.forEach(({ node, prop }, i) => {
      node.visible = !(s.bag.timers['s' + i] > t)
      prop.position.y = 0.5 + 0.105 * sin(t * 2.5 + i)
      prop.rotation.y = t * 1.06
    })
    for (const { flow, phases, foam, waves } of fountains) {
      if (!flow.parent.visible && !foam.parent.visible) continue
      waves.forEach((wave, i) => {
        const k = (i / 3 + t * 0.36) % 1
        wave.scale.set(2.67 + 2.27 * k, 0.53 + 3.98 * k, 1)
        wave.material.opacity = 0.86 * (1 - k)
      })
      for (let i = 0; i < flow.count; i++)
        flow.instanceMatrix.array[16*i + 13] = 7.12 - 9.56 * ((t * 1.1 + phases[i]) % 1) ** 1.3
      flow.instanceMatrix.needsUpdate = true
      foam.position.y = SEA + 0.12 + 0.091 * sin(t * 8)
    }
    const installed = s.story?.installed ?? 0
    craft.repair(installed)
    flare.visible = beacon.visible = installed !== 31
    beam.visible = s.rescue && installed !== 31
    flare.material.opacity = 0.65 + 0.33 * cos(t * 5)
    distress.color.set(s.rescue ? 0x49ffd5 : 0xff4139)
    flare.material.color.copy(distress.color)
    smoke.forEach((o, i) => {
      const u = (i / 11 + t * 0.19) % 1
      o.visible = !s.rescue && !(installed & 4)
      o.position.set(ship.x + 3.9 + u * 2, 2.13 + u * 7.9, ship.z + 3 + 0.33 * sin(12 * u))
      o.scale.setScalar(0.47 + 0.73 * sin(u * PI))
    })
  }
  return { contacts, items, solids, update, wreck }
}
