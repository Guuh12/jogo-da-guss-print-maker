import { supplies } from '../inventory/survival.js'
import { ship, ground, SEA, regionAt } from './terrain.js'
export const samples = [
  {
    name: 'Madeira alienígena',
    color: '#ffc478',
    points: [
      [-26, 8],
      [14, -22],
      [-62, 4],
    ],
  },
  {
    name: 'Gelo energético',
    color: '#b2faff',
    points: [
      [-10, -48],
      [-29, -64],
      [-40, -52],
    ],
  },
  {
    name: 'Cobre',
    color: '#ff8444',
    points: [
      [35, -38],
      [62, -12],
      [36, -13],
    ],
  },
  {
    name: 'Obsidiana',
    color: '#ff6289',
    points: [
      [-31, 38],
      [-61, 48],
      [-59, 60],
    ],
  },
  {
    name: 'Fungo luminoso',
    color: '#88ff8e',
    points: [
      [54, 52],
      [31, 55],
      [64, 35],
    ],
  },
  {
    name: 'Pérola',
    color: '#fff2ce',
    points: [
      [0, 92],
      [-81, -36],
      [90, 20],
    ],
  },
]
export const pickups = samples.flatMap((sample, type) =>
  sample.points.map(([x, z]) => ({
    x,
    z,
    y: Math.max(ground(x, z), SEA),
    type,
    ...sample,
  })),
)
export const count = (state, i) =>
  state.loot.filter((id) => pickups[id].type === i).length +
  (state.bag
    ? supplies.filter((o, n) => o.type === 5 + i && state.bag.timers['p' + n] !== undefined).length
    : 0)
export const kinds = (s) => samples.filter((_, k) => count(s, k)).length
export function expeditionTarget(s) {
  if (s.rescue || s.stars.length !== 3) return null
  let nearest = Infinity,
    point = ship
  for (const o of pickups) {
    if (count(s, o.type)) continue
    const d = Math.hypot(s.x - o.x, s.z - o.z)
    if (d < nearest) {
      point = o
      nearest = d
    }
  }
  return point === ship ? { ...ship, name: 'Nave', y: 4 } : point
}
// Um dia completo dura 6 minutos reais.
export const DAY = 360
export const dayLight = (time) => Math.cos((Math.PI * 2 * time) / DAY)
export function atmosphere(time, x, z) {
  const angle = (Math.PI * 2 * time) / DAY
  const sun = Math.min(1, Math.max(0, 0.5 + 0.74 * Math.cos(angle)))
  const half = DAY / 2
  const phase = time % half
  const weather =
    phase >= half * (33 / 120) && phase < half * (53 / 120)
      ? regionAt(x, z) === 1
        ? 'Neve'
        : 'Chuva'
      : phase >= half * (87 / 120) && phase < half * (105 / 120)
        ? 'Tempestade espacial'
        : ''
  const mins = Math.floor((720 + time * (1440 / DAY)) % 1440)
  const clock =
    String(Math.floor(mins / 60)).padStart(2, '0') + 'h' + String(mins % 60).padStart(2, '0')
  return { angle, sun, weather, clock }
}
