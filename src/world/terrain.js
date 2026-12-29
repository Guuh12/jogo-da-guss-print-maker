const { abs, sin, cos, hypot, min, max, floor } = Math
export const SEA = -2.28
export const EDGE = 122
// A faixa adicional usa a mesma resolução e a mesma diagonal da malha anterior.
export const STEPS = 310 + 2 * 24
export const SIZE = STEPS * (220 / 310)
// Clareiras lisas para casa. O vale ao sul da oficina permanece fundo.
export const plots = [
  { x: 0, z: 3, r: 12, y: 0, name: 'Oficina' },
  { x: 0, z: 66, r: 12, y: 2.86, name: 'Floresta' },
  { x: 27, z: -51, r: 12, y: 2.24, name: 'Montanha' },
  { x: 51, z: -57, r: 12, y: 7.84, name: 'Deserto' },
  { x: -18, z: 45, r: 12, y: 2.31, name: 'Vulcão' },
  { x: 24, z: 42, r: 12, y: 1.02, name: 'Fluorescente' },
]
export function onPlot(x, z, pad = 0) {
  return plots.some((p) => hypot(x - p.x, z - p.z) < p.r + pad)
}
export function onPad(x, z) {
  return plots.some((p) => hypot(x - p.x, z - p.z) < p.r - 5)
}
export const islets = [
  { x: -101, z: -24, name: 'Farol' },
  { x: 98, z: 33, name: 'Arco' },
]
function smooth(a, b, x) {
  const t = max(0, min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export const ship = { x: -17, z: -16 }
export const falls = [
  [-48, -48],
  [46, 14],
]
export const caves = [
  [-62, 4],
  [54, 53],
]
export const regions = [
  'Floresta Cristalina',
  'Montanhas Congeladas',
  'Deserto Vermelho',
  'Região Vulcânica',
  'Floresta Fluorescente',
  'Oceano alienígena',
]
export const colors = ['#9656c8', '#a6defc', '#ee8856', '#844663', '#3b818d', '#24b4da']
export const riverX = (z, side) =>
  side < 0
    ? -43 + 5 * sin((z + 48) * 0.086 - 1.57) + 4 * sin((z + 48) * 0.14)
    : 42 + 4 * cos((z - 14) * 0.115) + 4 * sin((z - 14) * 0.082)
export function zone(x, z) {
  if (hypot(x, z) < 35 + 2 * sin(z * 0.25)) return 0
  if (z < -33 + 5 * sin(0.19 * x) && x < 19 - z * 0.17) return 1
  if (x > 11 + 4 * cos(z * 0.18) && z < 7 + sin(0.1 * x) * 6) return 2
  if (x < -4 + 4 * sin(z * 0.16) && z > 10 + 4 * sin(0.12 * x)) return 3
  if (z > 12 && x > 2) return 4
  return 0
}
export function regionAt(x, z) {
  return ground(x, z) < SEA && hypot(x, z) > 74 ? 5 : zone(x, z)
}
export const volcano = (x, z) => hypot(x + 54, z - 49)
function height(x, z) {
  const d = hypot(x, z)
  const h =
    1.14 * sin(x * 0.167 + z * 0.094) * cos(z * 0.18) +
    0.44 * cos(x * 0.31 - z * 0.09) +
    0.8 * sin(z * 0.23) +
    0.22 * sin(x * 0.42) * sin(z * 0.46)
  let y =
    h * smooth(6, 19, d) +
    smooth(16, 46, d) * (1.7 + 1.62 * sin(0.255 * x + z * 0.131) + cos(z * 0.44))
  if (d > 30) {
    const peak = (a, b, r) => max(0, 1 - hypot(x - a, z - b) / r)
    y +=
      12 * peak(-21, -68, 22) +
      14 * peak(-45, -70, 19) +
      10 * peak(-64, -51, 21) +
      11 * peak(5, -64, 19) +
      7 * peak(53, -58, 19)
    const v = volcano(x, z)
    y += 11 * (1 - smooth(6, 22, v)) - 5 * (1 - smooth(4, 7, v))
    if (x > 34 && z < 6) y += 1.5 * sin(0.4 * z + sin(0.22 * x)) * smooth(34, 55, x)
    for (const [i, [a, b]] of falls.entries()) {
      const delta = z - b
      const lake = hypot(x - a, (delta - 10) * 0.94)
      const river = abs(x - riverX(z, i ? 1 : -1))
      const cut = max(
        1 - smooth(9, 14, lake),
        (1 - smooth(3.25, 6.75, river)) * smooth(-1, 4, delta),
      )
      y += (-4.13 - y) * cut
      const lip =
        (1 - smooth(5, 10, abs(x - a))) * smooth(-15, -6, delta) * (1 - smooth(-1, 1, delta))
      y += (7.5 - y) * lip
      if (delta >= 0 && delta < 3 && abs(x - a) < 4) y = -3.9
    }
    for (const [a, b] of caves) {
      const f = 1 - smooth(7, 12, hypot(x - a, z - b))
      y += (1.4 - y) * f
    }
    y -= smooth(79, 98, d + 3.7 * sin(x * 0.17) + 2.6 * cos(z * 0.21)) * 14
  }
  if (d > 93) for (const p of islets) {
    const dx = x - p.x, dz = z - p.z
    const r = hypot(dx, dz) * (1 + .04 * sin(dx * 1.23) * cos(dz))
    if (r < 9.6) {
      const shore = .35 + .14 * sin(dx * .7) * cos(dz * .8)
      y = max(y, shore - 4.3 * smooth(3.6, 9.5, r) - 16 * smooth(8.25, 9.55, r))
    }
  }
  for (const p of plots) {
    const t = 1 - smooth(p.r - 5, p.r, hypot(x - p.x, z - p.z))
    if (t) y += (p.y - y) * t
  }
  const flat = 1 - smooth(6, 9, hypot(x - ship.x, z - ship.z))
  return y + (0.6 - y) * flat
}
// Render and simulate the same triangles, including their diagonal.
const stride = STEPS + 1
export const elevations = Float32Array.from({ length: stride * stride }, (_, i) =>
  height(((i % stride) * SIZE) / STEPS - SIZE / 2, (floor(i / stride) * SIZE) / STEPS - SIZE / 2),
)
export function ground(x, z) {
  const u = (x / SIZE + 0.5) * STEPS,
    v = (z / SIZE + 0.5) * STEPS
  if (u < 0 || u > STEPS || v < 0 || v > STEPS) return SEA - 8
  const ix = min(STEPS - 1, floor(u)),
    iz = min(STEPS - 1, floor(v)),
    i = ix + iz * stride
  const a = u - ix,
    b = v - iz,
    h = elevations
  return a + b <= 1
    ? h[i] * (1 - a - b) + h[i + 1] * a + h[i + stride] * b
    : h[i + stride + 1] * (a + b - 1) + h[i + stride] * (1 - a) + h[i + 1] * (1 - b)
}
export const surface = (x, z) => max(SEA - 0.48, ground(x, z))
