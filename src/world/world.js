import { buildIslets } from './Islets.js'
import { cameraCutaway } from '../graphics/Cutaway.js'
import { groundPatches, grassPatches } from '../graphics/SurfaceCulling.js'
import { biomeFog } from '../graphics/Effects.js'
import { Visibility } from '../graphics/Visibility.js'
import { clearSite, wilderness } from './wilds.js'
import { weatherSystem } from './climate.js'
import { artDirection, skyMaterial, oceanMaterial, groundMaterial, foliage } from '../graphics/ArtDirection.js'
import { atmosphere } from './expedition.js'
import {
  SEA,
  EDGE,
  ground,
  SIZE,
  STEPS,
  elevations,
  zone,
  colors as biomeColors,
  volcano, ship,
} from './terrain.js'
const abs = Math.abs
import * as T from 'three'
import { group, mesh, ball, drum, ring, light, put, printer, bark, stone, gem, leafy, bakeStatic } from '../graphics/models.js'
const { sin, cos, hypot, max, min, PI, pow } = Math
const sat = (x) => max(0, min(1, x)),
  mix = (a, b, t) => a + (b - a) * t
function smooth(a, b, x) {
  const t = sat((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
let seed = 49
function rnd() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
const between = (a, b) => mix(a, b, rnd())
export const station = { x: -4.6, z: 1 }
export const islands = [
  [12, 6, -16, 4],
  [-21, 8, -7, 4.7],
  [3, 9, 32, 5.2],
]
export const deposits = [
  [3.5, 2],
  [-1.7, -6],
  [8.9, -8],
  [-12, -5],
  [-10, 9],
  [7, 16],
  [-15, 17],
  [20, 6],
  [-16, -24],
  [5, -28],
  [21, -19],
  [26, 22],
  [-22, 21],
  [0, 23],
]
export const distance = (a, b) => hypot(a.x - b.x, a.z - b.z)
function path(x, z) {
  return min(
    Math.abs(x - 2.86 * sin(z * 0.21) + 0.4),
    Math.abs(z - 3 - 0.31 * x - 3 * sin(0.24 * x)),
    Math.abs(hypot(x, z) - 23 - 1.4 * cos(0.31 * x)),
  )
}
function softSpot() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const c = canvas.getContext('2d'),
    g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [t, a] of [
    [0, 1],
    [0.26, 0.74],
    [0.6, 0.29],
    [1, 0],
  ])
    g.addColorStop(t, 'rgba(255,255,255,' + a + ')')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(canvas)
}
const glowMap = softSpot()
export function shine(p, x, y, z, c, size, opacity = 0.6) {
  const s = put(
    p,
    new T.Sprite(
      new T.SpriteMaterial({
        map: glowMap,
        color: c,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        opacity,
      }),
    ),
    x,
    y,
    z,
  )
  s.scale.setScalar(size)
  return s
}
export function shadow(scene) {
  const obj = mesh(
    scene,
    new T.PlaneGeometry(2.07, 1.67),
    new T.MeshBasicMaterial({
      map: glowMap,
      color: 0x1a0f38,
      depthWrite: false,
      transparent: true,
    }),
  )
  obj.rotation.x = -PI / 2
  return obj
}
function sky(scene, art) {
  const dome = group(scene)
  const skyMat = skyMaterial(art)
  mesh(dome, new T.SphereGeometry(268, 40, 24), skyMat).renderOrder = 5
  const stars = []
  for (let i = 0; i < 1900; i++) {
    const angle = rnd() * 2 * PI,
      elev = between(0.02, 1.34)
    stars.push(233 * sin(angle) * cos(elev), 233 * sin(elev), 233 * cos(angle) * cos(elev))
  }
  const buffer = new T.BufferGeometry()
  buffer.setAttribute('position', new T.Float32BufferAttribute(stars, 3))
  const starMat = new T.PointsMaterial({
    size: 1.24,
    map: glowMap,
    transparent: true,
    depthWrite: false,
    fog: false,
  })
  put(dome, new T.Points(buffer, starMat))
  const saturn = group(dome, 45, 30, -149)
  saturn.rotation.z = 0.32
  mesh(
    saturn,
    new T.SphereGeometry(25, 64, 48),
    new T.ShaderMaterial({
      vertexShader: `varying vec3 v;void main(){v=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 v;void main(){
      vec3 n=normalize(v);float t=dot(n,normalize(vec3(-.66,.63,.19)));
      float bands=sin(n.y*43.+sin(n.x*9.)*.72)*.041+sin(n.y*92.)*.013+sin(n.y*15.)*.041;
      vec3 c=mix(vec3(.36,.25,.75),vec3(1.,.49,.58),smoothstep(-.38,.64,t+bands));
      c=mix(c,vec3(1.,.91,.61),smoothstep(.38,1.,t+bands));
      c+=vec3(1.,.69,.47)*.48*pow(1.-max(0.,dot(n,normalize(vec3(-.32,-.1,1.)))),4.);
      gl_FragColor=vec4(c,1.);}`,
    }),
  )
  const rings = group(saturn)
  rings.rotation.x = PI / 2 + 0.025
  for (const [r1, r2, c, o] of [
    [32, 38, 0xffc4c9, 0.46],
    [38, 41, 0xffce99, 0.88],
    [41, 46, 0xff8986, 0.64],
    [47, 48, 0xffe6c0, 0.84],
    [48, 51, 0xff92a7, 0.46],
  ]) {
    mesh(
      rings,
      new T.RingGeometry(r1, r2, 128),
      new T.MeshBasicMaterial({
        color: c,
        side: T.DoubleSide,
        transparent: true,
        opacity: o,
        fog: false,
      }),
    )
  }
  ball(dome, new T.MeshBasicMaterial({ color: 0xffdbd1, fog: false }), -86, 31, -129, 5)
  const hemi = put(scene, new T.HemisphereLight(0xffeeff, 0xf5b1ec, 1.74))
  const key = put(scene, new T.DirectionalLight(0xffecc4, 2.06), -30, 48, 24)
  const fill = put(scene, new T.DirectionalLight(0x97beff, 1.14), 7, 6, -14)
  scene.fog = new T.FogExp2(0xf0a3d7, 0.0115)
  key.castShadow = true
  scene.add(key.target)
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, {
    near: 1,
    far: 132,
    left: -32,
    right: 32,
    top: 32,
    bottom: -32,
  })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.bias = -0.0004
  key.shadow.normalBias = .036
  key.shadow.radius = 2.1
  key.shadow.intensity = .86
  const sunBall = ball(dome, new T.MeshBasicMaterial({ color: 0xffed97, fog: false }), 0, 0, 0, 6)
  const moon = ball(dome, new T.MeshBasicMaterial({ color: 0xd8eeff, fog: false }), 0, 0, 0, 7)
  const lamp = put(scene, new T.PointLight(0xffe5e0, 0, 9))

  const fog = biomeFog(scene.fog)
  // Mantém o mapa de sombras entre atualizações. O relógio do mundo
  // e o movimento do personagem continuam na frequência normal.
  key.shadow.autoUpdate = false
  let shadowTime = -Infinity
  const origin = new T.Vector3()
  const sunrise = new T.Color(0xffb06a), warm = new T.Color(0xffedc8), daylight = new T.Color(0xffeeff)
  const teal = new T.Color(0x74daff), peach = new T.Color(0xffabb6)
  const bounce = new T.Color(0xe69bc3), lavender = new T.Color(0xafa5ff)
  const halo = shine(dome,0,0,0,0xffd87d,58,.69)
  halo.material.fog=false
  return (cam, t, s, sky, dt, studio, low) => {
    dome.position.copy(cam.position)
    const { sun, angle, weather } = sky
    const relocated = origin.distanceToSquared(s) > .12
    if (!dt || t < shadowTime || relocated || t-shadowTime >= (studio ? .032 : .065)) {
      key.shadow.needsUpdate = true
      shadowTime = t
      origin.copy(s)
    }
    fog(s,sky,dt)
    art.update(s,t,sky,scene.fog,dt,low)
    const twilight=art.uniforms.dusk.value
    const storm=1-.31*art.uniforms.cloudCover.value
    const sx = sin(angle - 0.55),
      sy = cos(angle)
    sunBall.position.set(155 * sx, 140 * sy, 73)
    moon.position.copy(sunBall.position).multiplyScalar(-1)
    sunBall.visible = sy > -0.05
    moon.visible = sy < 0.05
    halo.position.copy(sy>0 ? sunBall.position : moon.position)
    halo.material.color.set(sy>0 ? 0xffbd6c : 0x95bcff)
    halo.material.opacity = .57*storm
    const phase = Math.tanh(6*sy)
    key.position.set(s.x+49*sx*phase,s.y+15+37*Math.abs(sy),s.z+25*phase)
    fill.position.set(-12*sx,7,-15*phase)
    key.target.position.set(s.x, s.y, s.z)
    key.color
      .set(0x99a9ff)
      .lerp(sunrise, Math.min(1, sun * 3))
      .lerp(warm, sun)
    hemi.color.set(0x809fff).lerp(daylight,sun).lerp(lavender,twilight*.46)
    hemi.groundColor.set(0x7565ba).lerp(bounce,sun).lerp(scene.fog.color,.35)
    fill.color.copy(teal).lerp(lavender,sun).lerp(peach,twilight*.69)
    fill.intensity=1.18+.33*twilight
    hemi.intensity = (.82 + .79 * sun) * storm
    key.intensity = (.87 + 1.61 * sun - .58*twilight) * storm
    lamp.position.set(s.x, s.y + 3.6, s.z + 0.5)
    lamp.intensity = 12 * (1 - sun)
    starMat.opacity = 0.95 - 0.52 * sun + 0.05 * sin(t * 2)
  }
}
function landscape(scene,art) {
  const savedSeed = seed
  const terrain = new T.PlaneGeometry(SIZE, SIZE, STEPS, STEPS)
  terrain.rotateX(-PI / 2)
  const pos = terrain.attributes.position,
    colors = [],
    col = new T.Color()
  const climate=new Uint8Array(pos.count*4)
  const pink = new T.Color(0xe575c7), pathTint = new T.Color(0xffbd8f)
  const snow=new T.Color(0xfffaff), basin=new T.Color(0x332047), coral=new T.Color(0xfe764a)
  const turquoise=new T.Color(0x2da896), glow=new T.Color(0xff4a23)
  const dark = new T.Color(0x45277a), shore = new T.Color(0xffcb98)
  const tints = biomeColors.map(color => new T.Color(color))
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      h = elevations[i]
    pos.setY(i, h)
    col
      .set(0x7942be)
      .lerp(pink, 0.46 + 0.31 * sin(0.33 * x + 0.44 * z) + 0.19 * cos(z * 0.77))
    col.lerp(
      pathTint,
      0.88 * (1 - smooth(1.05, 2.47, path(x, z) + 0.36 * sin(z * 0.632))),
    )
    col.lerp(dark, 1 - smooth(-4, -0.4, h))
    const biome = zone(x, z)
    if (biome) {
      col.lerp(tints[biome], .96)
      climate[i*4+biome-1]=255
    }
    const band=sin(x*.34+z*.25+sin(z*.81))
    if (biome===2) col.lerp(coral,.28+.23*band)
    if (biome===4) col.lerp(turquoise,.32+.29*band)
    if (biome===1) col.lerp(snow,.15+.69*smooth(2,9,h+.66*band))
    if (biome===3) col.lerp(basin,.47+.32*band).lerp(glow,1-smooth(3.6,4.3,volcano(x,z)))
    if (h < -0.82 && hypot(x, z) > 36) col.lerp(shore, 0.83)
    col.multiplyScalar(0.87 + 0.116 * rnd() + 0.08 * sin(x * 0.67 + z * 0.23))
    colors.push(col.r, col.g, col.b)
  }
  seed = savedSeed
  for (let i = 0; i < 175 * 175; i++) rnd()
  terrain.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  terrain.setAttribute('climate',new T.BufferAttribute(climate,4,true))
  terrain.computeVertexNormals()
  mesh(scene, terrain, groundMaterial(art))
  const sea = mesh(scene, new T.CircleGeometry(183, 160), oceanMaterial(art), 0, SEA, 0)
  sea.rotation.x = -PI / 2
  sea.renderOrder = 4
  sea.userData.water = true
  // The perimeter stays out at sea, beyond even the longest headland.
  const fence = group(scene)
  const orange = light(0xff963e),
    band = light(0xfff5b8)
  mesh(fence, new T.TorusGeometry(EDGE + 0.94, 0.045, 5, 192), band, 0, SEA + 0.11, 0).rotation.x =
    PI / 2
  for (let i = 0; i < 96; i++) {
    const angle = (i * PI) / 48
    const x = (EDGE + 0.94) * cos(angle),
      z = (EDGE + 0.94) * sin(angle)
    drum(fence, orange, x, SEA + 0.14, z, 0.21, 0.34, 0.62, 7)
    drum(fence, band, x, SEA + 0.24, z, 0.24, 0.27, 0.14, 7)
    drum(fence, orange, x, SEA + 0.62, z, 0.046, 0.055, 0.51, 6)
    ball(fence, band, x, SEA + 0.887, z, 0.121, 0.121, 0.121, 5)
  }
  bakeStatic(fence)
  const far = group(scene)
  for (let i = 0; i < 115; i++) {
    const ang = i * 2.4,
      r = between(134, 161),
      h = between(7, 31)
    const peak = group(far, r * sin(ang), -6, r * cos(ang))
    peak.rotation.z = between(-0.24, 0.24)
    drum(peak, i % 2 ? 0x46267d : 0x373074, 0, h * 0.49, 0, between(0.72, 3), between(8, 24), h, 6)
    drum(peak, 0xcd75be, 0, h, 0, 0.32, 3, h * 0.106, 6)
  }
  bakeStatic(far)
  for (const [x, h, z, r] of islands) {
    const island = group(scene, x, h, z)
    drum(island, 0xba5cbb, 0, -0.218, 0, r, r * 0.965, 0.44, 28)
    drum(island, stone(0x56378a), 0, -1.56, 0, r * 0.966, r * 0.62, 2.25, 13)
    drum(island, stone(0x362957), 0, -3.78, 0, r * 0.62, 0.56, 2.2, 9)
    for (let i = 0; i < 13; i++) {
      const a = (i * 2 * PI) / 13
      drum(
        island,
        gem(i % 2 ? 0x4666bc : 0x7754bd),
        r * 0.805 * cos(a),
        -1.27,
        r * 0.805 * sin(a),
        r * 0.18,
        0.09,
        between(1.5, 3.1),
        6,
      )
      if (i % 2)
        ball(island, 0xfa86cb, r * 0.83 * cos(a), 0.05, r * 0.83 * sin(a), 0.47, 0.41, 0.5, 8)
    }
    ring(island, light(0xffd04f), 0, 0.042, 0, 1.21, 0.052).rotation.x = PI / 2
    for (let j = 0; j < 46; j++) {
      const a = j * 2.4,
        d = between(0.68, 0.95) * r
      const flower = group(island, d * cos(a), 0, d * sin(a))
      for (const k of [-1, 0, 1]) {
        drum(
          flower,
          j % 2 ? 0xe041ac : 0x673dba,
          k * 0.118,
          0.16,
          0,
          0.011,
          0.085,
          between(0.29, 0.63),
          4,
        ).rotation.z = -k * 0.41
      }
      if (j % 4 === 0) ball(flower, lightBerry, 0, 0.403, 0, 0.081, 0.129, 0.081, 6)
    }
    bakeStatic(island)
  }
  return { terrain }
}
function treesAndStones(scene, terrain, visibility) {
  const obstacles = [],
    blots = [[ship.x,ship.z,4.7],[ship.x+4,ship.z+3,1.6],[ship.x,ship.z+3.86,1.5]]
  const prototypes = [], distant = []
  for (let j = 0; j < 3; j++) {
    const t = new T.Group(), lod = new T.Group()
    drum(lod, 0x4c2763, 0, 1.42, 0, .19, .41, 3.32, 6)
    drum(t, bark(0x4c2763), 0, 1.42, 0, 0.19, 0.41, 3.32, 9)
    for (const s of [-1, 1])
      drum(t, bark(0x532864), s * 0.46, 2.47, 0, 0.105, 0.18, 1.93, 9).rotation.z = -s * 0.61
    for (const [x, y, z, r] of [
      [0.04, 3.49, 0, 1.37],
      [1.04, 3.05, 0.16, 0.88],
      [-0.95, 3.14, -0.11, 1.011],
      [0.24, 3, 0.69, 0.901],
    ]) {
      ball(lod, [0xf3349b, 0x8845e5, 0xe54c8e][j], x, y, z, r, r*.89, r, 7)
      ball(lod, [0xff7cba, 0xad67ff, 0xff9c8e][j], x-.11,y+.35*r,z,r*.85,r*.65,r*.88,6)
      ball(t, leafy([0xf3349b, 0x8845e5, 0xe54c8e][j]), x, y, z, r, r * 0.87, r, 10)
      ball(
        t,
        leafy([0xff7cba, 0xad67ff, 0xff9c8e][j]),
        x - 0.11,
        y + 0.35 * r,
        z,
        r * 0.85,
        r * 0.65,
        r * 0.88,
        10,
      )
      for (let k = 0; k < 4; k++) {
        const a = k * 1.7
        ball(
          t,
          lightBerry,
          x + r * cos(a) * 0.79,
          y - 0.45 * r,
          z + r * sin(a) * 0.79,
          0.073,
          0.109,
          0.073,
          6,
        )
      }
    }
    prototypes.push(foliage(bakeStatic(t),0))
    distant.push(foliage(bakeStatic(lod),0))
  }
  const boulder = new T.DodecahedronGeometry(1)
  function scatter(proto, spots, tree = false, end, start = 0) {
    const meshes = []
    for (const child of proto.children) {
      const ins = new T.InstancedMesh(child.geometry, child.material, spots.length)
      spots.forEach((a, i) => ins.setMatrixAt(i, a))
      scene.add(ins)
      if (start) ins.userData.detail = true
      meshes.push(ins)
    }
    visibility.instances(meshes, spots, tree, end, start)
  }
  const placements = [[], [], []],
    rocks = [[], []]
  const temp = new T.Object3D()
  function place(x, z, scale, tree, type) {
    const y = ground(x, z)
    if (
      y < -1.45 ||
      deposits.some(([a, b]) => hypot(x - a, z - b) < 2.25) ||
      islands.some(([a, h, b, r]) => hypot(x - a, z - b) < r + 1)
    )
      return
    temp.position.set(x, y - (tree ? 0.19 : 0), z)
    temp.rotation.y = rnd() * 6
    if (clearSite(x, z) || zone(x, z) !== 0) return
    temp.scale.set(scale, tree ? scale : scale * 0.76, tree ? scale : scale * 0.82)
    temp.updateMatrix()
    ;(tree ? placements : rocks)[type].push(temp.matrix.clone())
    obstacles.push({ x, y: temp.position.y, z, scale, tree, yaw: temp.rotation.y })
    blots.push([x, z, scale * (tree ? 2.3 : 1.35)])
  }
  place(-10, 0, 1.33, true, 0)
  place(10.7, -1.3, 1.44, true, 1)
  place(7.6, 4.5, 1.01, true, 0)
  for (let i = 0; i < 640; i++) {
    let x = between(-43, 43),
      z = between(-43, 43),
      d = hypot(x, z),
      tree = i < 111
    if (d > 43 || d < 10 || path(x, z) < 2.33 || (z > 0 && z < 19 && Math.abs(x) < 8)) continue
    place(x, z, tree ? between(0.82, 1.89) : between(0.15, 1.53), tree, i % (tree ? 3 : 2))
  }
  prototypes.forEach((p, i) => {
    scatter(p, placements[i], true, 29)
    scatter(distant[i], placements[i], true, 100, 29)
  })
  rocks.forEach((r, i) => {
    const g = new T.Group()
    mesh(g, boulder, stone(i ? 0x6145a2 : 0x493378))
    scatter(g, r)
  })
  blots.push([station.x, station.z, 3.21], ...deposits.map(([x, z]) => [x, z, 1.21]))
  shadeTerrain(terrain,blots)
  return obstacles
}

function shadeTerrain(terrain,blots) {
  // Bake local contact shadows into the terrain, following the slope.
  const { position, color } = terrain.attributes
  for (const [x, z, r] of blots) {
    const k = STEPS / SIZE,
      ix = (x + SIZE / 2) * k,
      iz = (z + SIZE / 2) * k,
      n = r * 1.26 * k
    for (let i = max(0, Math.floor(ix - n)); i <= min(STEPS, ix + n); i++) {
      for (let j = max(0, Math.floor(iz - n)); j <= min(STEPS, iz + n); j++) {
        const index = i + j * (STEPS + 1)
        const d = hypot(x - position.getX(index), z - position.getZ(index)) / r
        const occlusion = 1 - smooth(0, 1.25, d)
        color.setXYZ(
          index,
          color.getX(index) * (1 - 0.74 * occlusion),
          color.getY(index) * (1 - 0.72 * occlusion),
          color.getZ(index) * (1 - 0.43 * occlusion),
        )
      }
    }
  }
}
const lightBerry = light(0xffdc88)
function flora(scene, visibility, art) {
  const grass = [],
    colors = []
  for (let i = 0; i < 12500; i++) {
    const x = between(-42, 42),
      z = between(-42, 42)
    if (hypot(x, z) > 43 || path(x, z) < 1.59 || distance({ x, z }, station) < 2.5) continue
    const y = ground(x, z) - 0.052
    if (y < -1.75) continue
    const flower = i % 9 === 0,
      size = between(0.145, 0.528)
    const col = new T.Color(
      flower ? 0xffdd7f : sin(x * 0.55 + z * 0.35) > 0.1 ? 0xff76c0 : 0xbc97ff,
    )
    for (let k = 0; k < 4; k++) {
      const a = k * 2.4 + x,
        u = cos(a),
        v = sin(a),
        h = size * between(0.53, 1.36),
        w = h * .23
      grass.push(
        x - w * v,
        y,
        z + w * u,
        x + w * v,
        y,
        z - w * u,
        x + h * 0.58 * u,
        y + h,
        z + h * 0.58 * v,
      )
      colors.push(0.115, 0.028, 0.238, 0.206, 0.055, 0.351, col.r, col.g, col.b)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(grass, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })

  material.onBeforeCompile = (shader) => {
    shader.uniforms.wind = art.uniforms.clock
    shader.uniforms.playerXZ = art.uniforms.playerXZ
    shader.vertexShader =
      'uniform float wind;uniform vec2 playerXZ;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      if(gl_VertexID%3==2){
        vec2 diff=position.xz-playerXZ;
        float bend=1.-smoothstep(.05,1.35,dot(diff,diff));
        float breeze=sin(wind*2.3+position.z*.66+position.x*.33);
        transformed.xz+=vec2(.068,.032)*breeze+.26*diff*bend;
        transformed.y-=.084*bend;
      }
    `,
      )
  }
  visibility.surfaces.push(grassPatches(geo))
  const lawn = mesh(scene, geo, material)
  lawn.userData.noCut = true
  return (t, sun) => {
    material.color.setScalar(0.32 + 0.68 * sun)
  }
}
function crystal() {
  const g = new T.Group()
  for (const [x, h, rot, z] of [
    [-0.37, 1.11, 0.46, 0.14],
    [0.32, 1.26, -0.47, 0.197],
    [0, 1.94, -0.088, -0.16],
  ]) {
    const node = group(g, x, 0, z)
    node.rotation.z = rot
    const r = h * 0.19
    drum(node, gem(0x00bde6), 0, h * 0.35, 0, r, r * 0.83, h * 0.78, 5)
    drum(node, gem(0x64fffd), 0, h * 0.86, 0, 0, r, h * 0.26, 5)
    drum(node, lightIce, 0, h * 0.36, r * 0.85, 0.019, 0.014, h * 0.689, 4)
  }
  bakeStatic(g)
  shine(g, 0, 1, 0, 0x15faff, 3, 0.67)
  return g
}
const lightIce = light(0xb5fffe)
function goldStar() {
  const g = new T.Group(),
    s = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5,
      r = i % 2 ? 0.45 : 0.87
    s[i ? 'lineTo' : 'moveTo'](sin(a) * r, cos(a) * r)
  }
  s.closePath()
  mesh(
    g,
    new T.ExtrudeGeometry(s, {
      depth: 0.21,
      bevelThickness: 0.067,
      bevelSize: 0.063,
      bevelSegments: 3,
    }),
    new T.MeshStandardMaterial({ color: 0xffbf0a, emissive: 0xff9201, emissiveIntensity: 0.57 }),
    0,
    0,
    -0.105,
  )
  shine(g, 0, 0, 0, 0xffba14, 3.4)
  return g
}
export function World(root) {
  // O provador pode preparar Guss antes do mundo. Somente o grupo de cenário
  // recebe o efeito que abre a visão quando um objeto bloqueia a câmera.
  seed = 49
  const scene = group(root)
  scene.name = 'Cenário'
  const visibility = new Visibility()
  const art = artDirection()
  const cycle = sky(root,art)
  const { terrain } = landscape(scene,art)
  const breeze = flora(scene, visibility, art)
  visibility.surfaces.push(groundPatches(terrain, STEPS))
  const obstacles = treesAndStones(scene, terrain, visibility)
  const machine = printer(scene, station.x, 0, station.z)
  const crystals = deposits.map(([x, z]) => put(scene, crystal(), x, ground(x, z), z))
  const stars = islands.map(([x, h, z]) => put(scene, goldStar(), x, h + 1.53, z))
  const mist = []
  for (let i = 0; i < 700; i++) mist.push(between(-41, 41), between(0.17, 9), between(-41, 41))
  const dust = new T.BufferGeometry()
  dust.setAttribute('position', new T.Float32BufferAttribute(mist, 3))
  const sparks = put(
    scene,
    new T.Points(
      dust,
      new T.PointsMaterial({
        color: 0xffe597,
        size: 0.136,
        map: glowMap,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  )
  const wild = wilderness(scene, shine, visibility, art)
  buildIslets(scene, visibility, wild.solids)
  shadeTerrain(terrain,wild.contacts)
  for (const item of wild.items) visibility.track(item.node, 3, 95)
  for (const crystal of crystals) visibility.track(crystal, 4, 112)
  visibility.track(wild.wreck, 9, 87)
  visibility.track(machine, 5, 65)
  const weather = weatherSystem(scene,glowMap)
  scene.traverse((o) => {
    if (o.isMesh && o.material.isMeshLambertMaterial && !o.material.transparent) {
      o.receiveShadow = true
      o.castShadow = o.geometry !== terrain && !o.userData.detail
    }
  })
  // Only perforate the small section of scenery between the camera and Guss.
  const focus = { value: new T.Vector3() }
  const cutaway = cameraCutaway(focus, terrain)
  cutaway(scene)
  function update(cam, t, s, dt = null, studio = false, low = false) {
    focus.value.set(s.x, s.y + 1.2, s.z).applyMatrix4(cam.matrixWorldInverse)
    const sky = atmosphere(t, s.x, s.z)
    if (studio) focus.value.set(0, 0, -0.05)
    cycle(cam, t, s, sky, dt, studio, low)
    breeze(t, sky.sun)
    weather(t, s, sky.weather)
    wild.update(t, s)
    sparks.position.y = 0.41 * sin(t)
    sparks.position.x = sin(t * 0.5)
    stars.forEach((o, i) => {
      o.rotation.y =
        0.76 * sin(t * 1.81) +
        Math.atan2(cam.position.x - o.position.x, cam.position.z - o.position.z)
      o.position.y = islands[i][1] + 1.51 + 0.216 * sin(t * 3)
    })
    return sky
  }
  // Reserva os locais de reaparecimento para que uma construção não esconda os itens.
  // Esses pontos não participam da física, mesmo com o item visível.
  const pickupSites = [
    ...crystals.map(o => o.position),
    ...wild.items.map(({node}) => ({ x: node.position.x, z: node.position.z, r: .78 })),
  ]
  return { visibility, cutaway, obstacles, crystals, stars, update, machine, pickupSites, wreck:wild.wreck, solids: wild.solids }
}
