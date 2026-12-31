import { characterMotion } from '../player/CharacterMotion.js'
import { plumage, surfaced, SURFACE } from './ArtDirection.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

import { share } from '../core/resources.js'

const cache = new Map(),
  shapes = new Map()
export function mat(color, kind = SURFACE.plain) {
  if (color.isMaterial) return color
  const key = color + ':' + kind
  if (!cache.has(key)) cache.set(key, share(surfaced(new T.MeshLambertMaterial({ color }), kind)))
  return cache.get(key)
}
export const wood = (color) => mat(color, SURFACE.wood)
export const planks = (color) => mat(color, SURFACE.planks)
export const bark = (color) => mat(color, SURFACE.bark)
export const stone = (color) => mat(color, SURFACE.stone)
export const metal = (color) => mat(color, SURFACE.metal)
export const gem = (color) => mat(color, SURFACE.gem)
export const leafy = (color) => mat(color, SURFACE.leaf)
export const cloth = (color) => mat(color, SURFACE.cloth)
export const light = (color) => new T.MeshBasicMaterial({ color })
export function put(parent, object, x = 0, y = 0, z = 0) {
  object.position.set(x, y, z)
  parent.add(object)
  return object
}
export const group = (p, ...args) => put(p, new T.Group(), ...args)
export function mesh(p, geo, c, ...args) {
  return put(p, new T.Mesh(geo, mat(c)), ...args)
}
export function shape(key, factory) {
  if (!shapes.has(key)) shapes.set(key, share(factory()))
  return shapes.get(key)
}
export function ball(p, c, x, y, z, a, b = a, d = a, n = 20) {
  const o = mesh(
    p,
    shape('s' + n, () => new T.SphereGeometry(1, n, Math.floor(n * 0.7))),
    c,
    x,
    y,
    z,
  )
  o.scale.set(a, b, d)
  return o
}
export function box(p, c, x, y, z, a, b, d, r = 0, segments = 2) {
  return mesh(
    p,
    shape([a, b, d, r, segments].join(), () =>
      r ? new RoundedBoxGeometry(a, b, d, segments, r) : new T.BoxGeometry(a, b, d),
    ),
    c,
    x,
    y,
    z,
  )
}
// Pedra facetada, com raio 1 antes da escala.
export function rock(p, c, x, y, z, a, b = a, d = a) {
  const o = mesh(p, shape('rock', () => new T.DodecahedronGeometry(1)), stone(c), x, y, z)
  o.scale.set(a, b, d)
  return o
}
export function drum(p, c, x, y, z, a, b, h, n = 16) {
  return mesh(
    p,
    shape('c' + [a, b, h, n].join(), () => new T.CylinderGeometry(a, b, h, n)),
    c,
    x,
    y,
    z,
  )
}
export function ring(p, c, x, y, z, r, t) {
  return mesh(
    p,
    shape('r' + [r, t].join(), () => new T.TorusGeometry(r, t, 7, 36)),
    c,
    x,
    y,
    z,
  )
}
// Combine non-moving parts so each material only needs one draw call.
// As partes fixas preservam os tons originais em cada vértice e podem
// compartilhar uma chamada por tipo de iluminação. Peças tingíveis usam bake.
const opaque = share(surfaced(new T.MeshLambertMaterial({vertexColors:true})))
const luminous = share(new T.MeshBasicMaterial({vertexColors:true}))
export const bakeStatic = root => bake(root, true)

export function bake(root, palette = false) {
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert(),
    sets = new Map()
  root.traverse((o) => {
    if (!o.isMesh) return
    let m = o.material
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    if (palette && !m.transparent && !m.map && !m.vertexColors &&
        (m.isMeshLambertMaterial || m.isMeshBasicMaterial)) {
      const rgb = new Float32Array(geo.attributes.position.count * 3)
      for (let i = 0; i < rgb.length; i += 3) m.color.toArray(rgb, i)
      geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
      if (m.isMeshLambertMaterial) geo.setAttribute('surface',
        new T.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(m.userData.surface ?? 0), 1))
      m = m.isMeshBasicMaterial ? luminous : opaque
    }
    if (!sets.has(m)) sets.set(m, [])
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
    sets.get(m).push(geo)
  })
  root.clear()
  sets.forEach((list, m) => {
    mesh(root, mergeGeometries(list), m)
    list.forEach((g) => g.dispose())
  })
  return root
}
const white = 0xfff9ef,
  blue = 0x19254a,
  orange = 0xff601b,
  trim = 0x50638c,
  cyan = light(0x64ffff)
export function pack(p) {
  const g = group(p)
  box(g, blue, 0, 0, 0, 0.8, 0.78, 0.38, 0.13)
  box(g, orange, 0, 0, -0.13, 0.68, 0.69, 0.24, 0.1)
  box(g, white, 0, 0.05, -0.2, 0.52, 0.48, 0.17, 0.06)
  for (let i = -1; i <= 1; i++)
    box(g, i === -1 ? cyan : blue, 0, 0.05 + i * 0.105, -0.29, 0.35, 0.062, 0.027, 0.01)
  for (const s of [-1, 1]) {
    drum(g, white, s * 0.41, 0, 0, 0.155, 0.155, 0.6)
    ball(g, orange, s * 0.41, 0.28, 0, 0.157, 0.13, 0.157)
    drum(g, trim, s * 0.41, -0.32, 0, 0.14, 0.17, 0.17)
    drum(g, cyan, s * 0.41, -0.41, 0, 0.15, 0.15, 0.04)
  }
  return bake(g)
}
export function duck(scene) {
  const body = group(scene),
    torso = group(body),
    head = group(torso, 0, 1.59, 0)
  const gold = 0xffca08
  ball(head, gold, 0, 0, 0, 0.729, 0.67, 0.693, 36)
  // Curved feather crests taper backwards above the sunglasses.
  for (const [x, h, l] of [
    [-0.08, 0.94, 0.52],
    [0.1, 0.815, 0.68],
  ]) {
    const points = [],
      faces = []
    for (let i = 0; i <= 12; i++) {
      const t = i / 12,
        r = 0.245 * (1 - t * t)
      for (let j = 0; j < 12; j++) {
        const ang = (j * Math.PI) / 6
        points.push(
          x + t * t * 0.14 + r * Math.cos(ang),
          0.49 + (h - 0.49) * (1 - (1 - t) ** 2) + r * 0.61 * Math.sin(ang),
          0.21 - l * t * 1.45 + r * 0.62 * Math.sin(ang),
        )
        if (i) {
          let a = i * 12 + j,
            b = i * 12 + ((j + 1) % 12)
          faces.push(a - 12, a, b, b, b - 12, a - 12)
        }
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    mesh(head, geo, new T.MeshLambertMaterial({ color: gold, side: T.DoubleSide }))
  }
  const lens = new T.MeshPhongMaterial({ color: 0x101636, specular: 0x405587, shininess: 14 })
  for (let s of [-1, 1]) {
    const eye = group(head, s * 0.32, 0.068, 0.606)
    eye.rotation.y = s * 0.37
    eye.rotation.z = s * 0.075
    box(eye, 0x0b1027, 0, 0, 0, 0.643, 0.433, 0.24, 0.118)
    box(eye, lens, 0, 0, 0.054, 0.558, 0.358, 0.195, 0.095)
    ball(eye, light(0xa9dcff), -0.139, 0.094, 0.154, 0.061, 0.018, 0.007).rotation.z = 0.42
    box(head, 0x111328, s * 0.69, 0.045, 0.08, 0.082, 0.105, 0.72, 0.04).rotation.y = -s * 0.2
    ball(head, orange, s * 0.145, -0.162, 0.66, 0.021, 0.017, 0.025)
  }
  box(head, 0x101028, 0, 0.116, 0.688, 0.23, 0.085, 0.068, 0.03)
  ball(head, 0xff7810, 0, -0.349, 0.737, 0.321, 0.08, 0.29).rotation.x = 0.36
  ball(head, 0x611c18, 0, -0.296, 0.756, 0.354, 0.089, 0.298).rotation.x = 0.16
  ball(head, 0xff6247, 0, -0.328, 0.861, 0.22, 0.048, 0.18).rotation.x = 0.23
  ball(head, 0xff9206, 0, -0.219, 0.764, 0.39, 0.1, 0.345).rotation.x = -0.07
  bake(head)
  for(const piece of head.children) {
    if(piece.material.isMeshLambertMaterial && piece.material.color.getHex()===gold)
      piece.material=plumage(piece.material)
  }
  const suit = group(torso)
  ball(suit, white, 0, 0.73, 0, 0.496, 0.51, 0.42)
  drum(suit, blue, 0, 1.061, 0, 0.481, 0.475, 0.145, 32)
  drum(suit, orange, 0, 1.033, 0, 0.485, 0.485, 0.052, 32)
  drum(suit, blue, 0, 0.53, 0, 0.484, 0.456, 0.126, 32).scale.z = 0.91
  box(suit, trim, 0, 0.804, 0.39, 0.474, 0.31, 0.108, 0.04)
  box(suit, blue, 0, 0.804, 0.434, 0.383, 0.221, 0.038, 0.018)
  box(suit, cyan, -0.04, 0.834, 0.454, 0.215, 0.045, 0.021)
  box(suit, orange, 0.116, 0.783, 0.454, 0.059, 0.07, 0.021)
  box(suit, white, 0, 0.76, -0.398, 0.63, 0.64, 0.28, 0.112)
  box(suit, trim, 0, 0.76, -0.527, 0.501, 0.484, 0.09, 0.041)
  box(suit, orange, 0, 0.869, -0.58, 0.32, 0.099, 0.033, 0.016)
  for (let j = 0; j < 3; j++) box(suit, cyan, (j - 1) * 0.097, 0.698, -0.578, 0.057, 0.113, 0.018)
  bake(suit)
  const jet = pack(torso)
  jet.position.set(0, 0.79, -0.56)
  const limbs = []
  for (let s of [-1, 1]) {
    const arm = group(torso, s * 0.465, 0.935, 0),
      leg = group(body, s * 0.224, 0.464, 0)
    ball(arm, white, 0, -0.158, 0, 0.174, 0.259, 0.167)
    drum(arm, orange, 0, -0.265, 0, 0.176, 0.164, 0.105)
    drum(arm, blue, 0, -0.36, 0, 0.146, 0.152, 0.092)
    ball(arm, white, 0, -0.456, 0, 0.155, 0.152, 0.172)
    ball(arm, white, -s * 0.106, -0.426, 0.098, 0.077)
    ball(leg, blue, 0, -0.121, 0, 0.171, 0.158, 0.18)
    box(leg, white, 0, -0.269, 0.064, 0.374, 0.304, 0.49, 0.1)
    box(leg, orange, 0, -0.35, 0.083, 0.404, 0.17, 0.536, 0.061)
    box(leg, blue, 0, -0.425, 0.084, 0.4, 0.077, 0.529, 0.03)
    bake(arm)
    bake(leg)
    const fire = drum(torso, cyan, s * 0.41, 0.09, -0.56, 0.107, 0, 0.55)
    limbs.push({ s, arm, leg, fire })
  }
  const animate = characterMotion(body, torso, head, limbs, jet)
  return { body, animate, head, torso, suit, limbs, jet }
}
export function printer(scene, x, y, z) {
  const g = group(scene, x, y, z),
    base = group(g)
  drum(base, blue, 0, 0.06, 0, 2.28, 2.4, 0.29, 12)
  drum(base, trim, 0, 0.21, 0, 2.2, 2.22, 0.1, 12)
  drum(base, blue, 0, 0.29, 0, 1.31, 1.43, 0.2, 12)
  ring(base, cyan, 0, 0.397, 0, 1.19, 0.038).rotation.x = Math.PI / 2
  for (let i = 0; i < 12; i++) {
    const edge = group(base)
    edge.rotation.y = (i * Math.PI) / 6
    box(edge, i % 3 ? white : orange, 0, 0.258, 1.979, 0.341, 0.02, 0.085)
  }
  for (const s of [-1, 1]) {
    box(base, white, s * 1.19, 1.48, -0.36, 0.321, 2.55, 0.5, 0.091)
    box(base, orange, s * 1.19, 0.676, -0.36, 0.41, 0.648, 0.58, 0.08)
    box(base, blue, s * 1.19, 1.757, -0.116, 0.176, 1.51, 0.06, 0.03)
    box(base, cyan, s * 1.19, 1.757, -0.085, 0.053, 1.36, 0.022)
  }
  box(base, white, 0, 2.78, -0.27, 2.93, 0.537, 0.943, 0.14)
  box(base, blue, 0, 2.78, 0.193, 1.976, 0.32, 0.055, 0.027)
  box(base, cyan, 0, 2.78, 0.225, 1.29, 0.077, 0.02)
  box(base, blue, -1.524, 1.167, 0.053, 0.863, 0.665, 0.19, 0.051).rotation.x = -0.3
  box(base, cyan, -1.524, 1.199, 0.147, 0.713, 0.48, 0.03).rotation.x = -0.3
  bakeStatic(base)
  return g
}
