import { miniature } from '../vehicles/Rovers.js'
import * as T from 'three'
import { group, box, drum, ring, ball, bake, pack, light } from '../graphics/models.js'
import { particles } from '../graphics/Effects.js'

const navy = 0x172545, ivory = 0xfff5df, gold = 0xff9325
const bed = 0.495, layers = 36, tau = Math.PI * 2

export function printGeometry(id, color) {
  const part = new T.Group()
  if (id >= 6) miniature(part,id)
  else if (id === 0) {
    const jet = pack(part)
    jet.rotation.y = Math.PI
    jet.scale.setScalar(1.28)
  } else if (id === 4) {
    box(part, navy, 0, 0, 0, 0.92, 0.89, 0.41, 0.12)
    for (const side of [-1, 1]) drum(part, color, side * 0.46, 0, 0, 0.15, 0.15, 0.71)
    ring(part, color, 0, 0, 0.225, 0.29, 0.062)
    ball(part, 0xffeaff, 0, 0, 0.245, 0.195, 0.195, 0.08)
    box(part, ivory, 0, -0.56, 0, 0.8, 0.24, 0.47, 0.04)
  } else {
    for (const side of [-1, 1]) {
      const x = side * 0.35
      if (id === 1) {
        box(part, navy, x, -0.29, 0.1, 0.59, 0.15, 0.82, 0.05)
        box(part, color, x, -0.1, 0.11, 0.56, 0.34, 0.8, 0.1)
        box(part, ivory, x, 0.15, -0.06, 0.52, 0.5, 0.47, 0.07)
        box(part, navy, x, 0.36, -0.06, 0.56, 0.14, 0.5, 0.05)
        box(part, color, x, 0.16, 0.19, 0.38, 0.095, 0.075)
      } else if (id === 2) {
        drum(part, navy, x, 0, 0, 0.114, 0.114, 0.92)
        for (let j = -2; j <= 2; j++) {
          ring(part, ivory, x, j * 0.135, 0, 0.21, 0.044).rotation.x = 1.48
        }
        for (const k of [-1, 1]) drum(part, gold, x, k * 0.44, 0, 0.29, 0.29, 0.16)
      } else if (id === 3) {
        drum(part, color, x, 0, 0, 0.282, 0.282, 0.8)
        for (const k of [-1, 1]) {
          ball(part, color, x, k * 0.375, 0, 0.28, 0.19, 0.28)
          drum(part, ivory, x, k * 0.26, 0, 0.292, 0.292, 0.085)
        }
        drum(part, navy, x, -0.54, 0, 0.215, 0.25, 0.14)
        drum(part, navy, x, 0.57, 0, 0.12, 0.12, 0.16)
      } else {
        drum(part, navy, x, -0.31, 0, 0.18, 0.32, 0.39)
        drum(part, color, x, -0.5, 0, 0.33, 0.33, 0.1)
        drum(part, color, x, 0.12, 0, 0.28, 0.22, 0.52)
        drum(part, ivory, x, 0.39, 0, 0.18, 0.28, 0.18)
        box(part, gold, side * 0.6, 0, 0, 0.12, 0.69, 0.22, 0.03).rotation.z = -side * 0.28
      }
    }
  }
  bake(part)
  const bounds = new T.Box3().setFromObject(part)
  part.position.y = bed - bounds.min.y
  return { part, height: bounds.max.y - bounds.min.y }
}

// Calcula uma vez a largura da peça em cada camada pela interseção
// de suas arestas com planos horizontais em coordenadas locais.
export function sliceWidths(part, height) {
  const widths = new Float32Array(layers)
  for (const mesh of part.children) {
    const points = mesh.geometry.attributes.position
    for (let i = 0; i < points.count; i++) {
      const j = i % 3 === 2 ? i - 2 : i + 1
      const y0 = points.getY(i) + part.position.y - bed
      const y1 = points.getY(j) + part.position.y - bed
      const from = Math.ceil(Math.min(y0, y1) * layers / height - 0.5)
      const to = Math.floor(Math.max(y0, y1) * layers / height - 0.5)
      if (y0 === y1) continue
      for (let k = from; k <= to; k++) {
        const f = ((k + 0.5) * height / layers - y0) / (y1 - y0)
        const x = T.MathUtils.lerp(points.getX(i), points.getX(j), f)
        widths[k] = Math.max(widths[k], Math.abs(x))
      }
    }
  }
  return widths
}

export function layerAt(fraction, height, widths) {
  const progress = T.MathUtils.clamp(fraction, 0, 1)
  const level = Math.min(layers - 1, Math.floor(progress * layers))
  const x = -Math.cos(progress * Math.PI * layers) * widths[level] * 0.91
  const y = bed + height * (progress === 1 ? 1 : level / layers)
  return { level, x, y, thickness: Math.sqrt(1 - 0.93 * progress) }
}

function hologram() {
  return new T.ShaderMaterial({
    uniforms: { floorY: { value: bed }, clock: { value: 0 } },
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `
      varying float h;
      varying float rim;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position,1.);
        h = (modelMatrix * vec4(position,1.)).y;
        rim = pow(1.-abs(dot(normalize(normalMatrix*normal),normalize(-eye.xyz))),2.);
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      varying float h;
      varying float rim;
      uniform float floorY;
      uniform float clock;
      void main() {
        if(h < floorY) discard;
        float lines = smoothstep(.56,.92,sin(h*163. - clock*4.));
        float pulse = pow(max(0.,sin(5.*h-clock*3.)),18.);
        vec3 tint = mix(vec3(.04,.68,1.),vec3(.65,1.,1.),rim);
        gl_FragColor = vec4(tint,.086 + .21*lines + .39*rim + .18*pulse);
      }`,
  })
}

function stationHardware(root) {
  const fixed = group(root)
  box(fixed, navy, 0, 0.434, 0.15, 1.86, 0.1, 1.35, 0.046)
  box(fixed, 0x365378, 0, 0.485, 0.15, 1.72, 0.02, 1.25)
  const glow = light(0x69ffff)
  for (let n = -4; n <= 4; n++) {
    box(fixed, 0x5381a2, n * 0.185, 0.496, 0.15, 0.009, 0.003, 1.2)
    box(fixed, 0x5381a2, 0, 0.496, 0.15 + n * 0.132, 1.68, 0.003, 0.009)
  }
  box(fixed, glow, 0, 0.449, 0.829, 1.58, 0.023, 0.02)
  for (const side of [-1, 1]) {
    box(fixed, navy, side * 0.94, 3.26, -0.32, 0.13, 0.57, 0.18, 0.04)
    box(fixed, gold, side * 0.94, 3.49, -0.32, 0.155, 0.17, 0.22, 0.05)
  }
  drum(fixed, navy, 0, 3.48, -0.32, 0.088, 0.088, 2.1).rotation.z = Math.PI / 2
  bake(fixed)
  const spool = group(root, 0, 3.48, -0.32)
  const filament = light(0x39ceff)
  const coil = group(spool)
  drum(coil, filament, 0, 0, 0, 0.405, 0.405, 1.35, 40).rotation.z = Math.PI / 2
  for (let i = -7; i <= 7; i++) {
    ring(coil, 0x273655, 0.085 * i, 0, 0, 0.405, 0.007).rotation.y = Math.PI / 2
  }
  bake(coil)
  const discs = group(spool)
  for (const side of [-1, 1]) {
    drum(discs, navy, side * 0.715, 0, 0, 0.47, 0.47, 0.09, 32).rotation.z = Math.PI / 2
    ring(discs, ivory, side * 0.765, 0, 0, 0.38, 0.026).rotation.y = Math.PI / 2
    box(discs, gold, side * 0.77, 0.29, 0, 0.06, 0.24, 0.075)
  }
  bake(discs)
  const crossbar = group(root)
  box(crossbar, 0x34476b, 0, 0, -0.16, 2.45, 0.122, 0.14)
  box(crossbar, ivory, 0, 0.02, -0.08, 2.32, 0.033, 0.027)
  const head = group(root)
  box(head, 0xff671a, 0, 0.355, 0, 0.456, 0.34, 0.44, 0.06)
  box(head, navy, 0, 0.385, 0.217, 0.278, 0.126, 0.034, 0.016)
  box(head, filament, 0, 0.385, 0.238, 0.195, 0.038, 0.01)
  drum(head, navy, 0, 0.165, 0, 0.139, 0.139, 0.117)
  drum(head, gold, 0, 0.077, 0, 0.104, 0.025, 0.114)
  ball(head, light(0xfffcd5), 0, 0.018, 0, 0.036)
  bake(head)
  const cable = drum(root, filament, 0, 0, 0, 0.018, 0.018, 1, 8)
  const top = new T.Vector3(0, 2.51, 0.15)
  const base = new T.Vector3(), axis = new T.Vector3(0, 1, 0)
  const direction = new T.Vector3()
  const label = document.createElement('canvas')
  label.width = 768
  label.height = 120
  const ctx = label.getContext('2d')
  ctx.fillStyle = '#182749'
  ctx.fillRect(0, 0, 768, 120)
  ctx.font = '1000 108px Arial, sans-serif'
  ctx.fillStyle = '#ffffed'
  ctx.fillText('GUSS', 113, 99)
  ctx.fillStyle = '#ffac3a'
  ctx.fillText('3D', 446, 99)
  for (const x of [32, 645]) {
    ctx.fillStyle = '#58efff'
    for (let i = 0; i < 3; i++) ctx.fillRect(x + i * 7, 32 + i * 21, 54, 12)
  }
  const texture = new T.CanvasTexture(label)
  texture.colorSpace = T.SRGBColorSpace
  const plate = new T.Mesh(new T.PlaneGeometry(1.93, 0.31),
    new T.MeshBasicMaterial({ map: texture }))
  plate.position.set(0, 2.78, 0.242)
  root.add(plate)
  const display = group(root, -1.524, 1.212, 0.176)
  display.rotation.x = -0.3
  box(display, light(0x152a49), 0, 0, 0, 0.689, 0.455, 0.023)
  for (let i = 0; i < 3; i++) {
    box(display, i ? glow : filament, -0.155, 0.022 + i * 0.061, 0.018, 0.21, 0.029, 0.018)
    box(display, glow, 0.14, 0.022 + i * 0.061, 0.018, 0.13, 0.016, 0.016)
  }
  box(display, 0x395370, 0, -0.112, 0.022, 0.56, 0.065, 0.02)
  const progressBar = box(display, filament, 0, -0.112, 0.036, 0.56, 0.062, 0.017)
  return (x, y, z, color, radius, angle) => {
    filament.color.setHex(color)
    coil.scale.set(1, radius, radius)
    spool.rotation.x = angle
    progressBar.scale.x = Math.max(0.05, angle / 42)
    progressBar.position.x = -0.28 * (1 - progressBar.scale.x)
    head.position.set(x, y, z)
    crossbar.position.y = y + 0.36
    base.set(x, y + 0.487, z)
    cable.position.lerpVectors(base, top, 0.5)
    direction.subVectors(top, base)
    cable.scale.y = direction.length()
    cable.quaternion.setFromUnitVectors(axis, direction.normalize())
  }
}

export function PrintStudio(root, colors) {
  const rig = stationHardware(root)
  const plane = new T.Plane(new T.Vector3(0, -1, 0), bed)
  const holo = hologram()
  const parts = colors.map((color, id) => {
    const { part, height } = printGeometry(id, color)
    const widths = sliceWidths(part, height)
    const projection = part.clone()
    for (const mesh of projection.children) mesh.material = holo
    for (const mesh of part.children) {
      mesh.material = mesh.material.clone()
      mesh.material.clippingPlanes = [plane]
      mesh.material.side = T.DoubleSide
    }
    part.position.z = projection.position.z = 0.15
    root.add(part, projection)
    return { part, projection, height, widths }
  })
  const sparks = particles(root, 36, new T.OctahedronGeometry(1))
  let residue = 0
  function draw(id, progress, time, dt) {
    const active = progress > 0 && progress < 1
    const { height, widths } = parts[id]
    const pass = layerAt(progress, height, widths)
    plane.constant = pass.y
    holo.uniforms.floorY.value = pass.y
    holo.uniforms.clock.value = time
    for (let i = 0; i < parts.length; i++) {
      parts[i].part.visible = i === id && progress > 0
      parts[i].projection.visible = i === id && progress < 1
    }
    const x = active ? pass.x : 0.69
    const y = active ? pass.y + 0.009 : 1.935
    const z = 0.15 + (active ? 0.126 * Math.sin(progress * tau * 6) : 0)
    rig(x, y, z, id === 7 && progress > .58 ? colors[0] : colors[id], pass.thickness, progress * 42)
    if (active) {
      residue += dt * 95
      while (residue >= 1) {
        residue--
        const angle = Math.random() * tau
        sparks.spawn(x, y + 0.03, z + 0.06, Math.cos(angle) * 1.22, 0.53 + Math.random() * 1.05,
          0.55 + Math.sin(angle) * 0.98, Math.random() < 0.55 ? colors[id] : 0xffdb65,
          0.019 + Math.random() * 0.022, 0.16 + Math.random() * 0.16, 9, 1.6)
      }
    }
    sparks.update(dt)
    return pass.level + 1
  }
  return { draw, model:id=>parts[id].part, reset: () => { residue = 0; sparks.reset() } }
}
