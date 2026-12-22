import { stamina } from '../core/Balance.js'
import { ground, SEA, islets } from '../world/terrain.js'
export const names = [
  'Erva solar',
  'Essência',
  'Poção',
  'Pedra',
  'Cristal azul',
  'Madeira',
  'Gelo',
  'Cobre',
  'Obsidiana',
  'Fungo',
  'Pérola',
  'Estrela',
]
export const tints = [
  '#77ef7c',
  '#42d5ff',
  '#ff294e',
  '#b2b4db',
  '#66fcff',
  '#ebac72',
  '#b1eaff',
  '#ff9140',
  '#b678ff',
  '#78ffa2',
  '#ffe7eb',
  '#ffda45',
]
export const supplies = []
for (const [x, z, type] of [
  [-3, 6, 0],
  [3, 7, 1],
  [-6, 6, 3],
  [6, -2, 3],
  [6, 10, 2],
  [-10, -10, 5],
  [-3, 13, 7],
  [-8, 13, 3],
  [10, 12, 0],
  [0, -13, 1],
]) {
  supplies.push({ x, z, type, y: ground(x, z) })
}
for (let i = 0; i < 116; i++) {
  const r = 16 + (67 * ((i * 47) % 116)) / 116,
    x = r * Math.sin(2.4 * i),
    z = r * Math.cos(2.4 * i),
    y = ground(x, z)
  if (y < SEA + 0.6 || Math.abs(ground(x + 1, z) - y) > 0.6 || Math.hypot(x + 17, z + 16) < 8)
    continue
  supplies.push({ x, z, type: [0, 1, 3, 5, 0, 1, 2, 7][i % 8], y })
}
// Acrescentar ao final mantém os índices dos suprimentos nos saves antigos.
for (const p of islets) {
  for (const [dx,dz,type] of [[-2.3,2.65,7],[2.3,2.65,2],[0,-3.6,1]]) {
    const x=p.x+dx, z=p.z+dz
    supplies.push({ x, z, type, y: ground(x,z) })
  }
}
export function initial(s) {
  const units = [2, 2, 1, 0, s.gems.length - (s.jet ? 3 : 0), 0, 0, 0, 0, 0, 0, s.stars.length]
  for (const id of s.loot) units[5 + Math.floor(id / 3)]++
  return {
    hp: 100,
    energy: 100,

    level: 0,
    units,
    slots: names.map((_, i) => i),
    timers: {},
    rest: 0,
    winded: false,
  }
}
export const capacity = (b) => [8, 16, 32][b.level] * (b.shell ? 2 : 1)
export function validate(b) {
  const fail = () => {
    throw Error('Mochila inválida')
  }
  if (
    !b ||
    ![0, 1, 2].includes(b.level) ||
    !Array.isArray(b.units) ||
    !Array.isArray(b.slots) ||
    b.units.length !== 12 ||
    b.slots.length !== 12 ||
    new Set(b.slots).size !== 12
  )
    fail()
  if (
    b.units.some((x) => !Number.isInteger(x) || x < 0 || x > capacity(b) * 2) ||
    b.slots.some((x) => !Number.isInteger(x) || x < 0 || x >= 12)
  )
    fail()
  for (const k of ['hp', 'energy', 'rest'])
    if (!Number.isFinite(b[k]) || b[k] < 0 || b[k] > 100) fail()
  if (
    typeof b.winded !== 'boolean' ||
    !b.timers ||
    typeof b.timers !== 'object' ||
    Object.entries(b.timers).some(
      ([k, t]) => !/^([csp])\d{1,3}$/.test(k) || !Number.isFinite(t) || t < 0,
    )
  )
    fail()
  return b
}
export function tick(b, dt, fast, swimming, moving=false, bonus=0) {
  const work = fast && !b.winded
  const recover = swimming ? (moving ? stamina.paddle : stamina.float)
    : (moving ? stamina.walk : stamina.rest)
  const rate = work ? -(swimming ? stamina.swim : stamina.sprint) : recover
  // Custo e bônus no mesmo passo, antes de limitar a estamina.
  b.energy = Math.min(100, Math.max(0, b.energy + dt*(rate+bonus)))
  if (b.energy < 1e-8) {
    b.energy = 0
    b.winded = true
  } else if (b.energy >= stamina.resume-1e-8) b.winded = false
}
export function fall(b, speed, wet, jet = false) {
  if (wet || speed <= 13) return 0
  const damage = Math.ceil((speed - 13) * (jet ? 2.5 : 6) * (b.cushion ? 0.5 : 1))
  b.hp = Math.max(0, b.hp - damage)
  b.rest = 8
  return damage
}
export function consume(b, id) {
  if (!b.units[id]) return 'Sem estoque'
  if (id !== 2) return names[id] + ' · ' + b.units[id] + ' na mochila'
  if (b.hp >= 100) return 'Vida cheia'
  b.units[2]--
  const heal = Math.min(55, 100 - b.hp)
  b.hp += heal
  return 'Poção de cura · +' + Math.round(heal) + ' de vida'
}
export function brew(b) {
  if (!b.units[0] || !b.units[1] || b.units[2] >= capacity(b)) return false
  b.units[0]--
  b.units[1]--
  b.units[2]++
  return true
}
export const cost = (b) =>
  b.level === 0
    ? [
        [3, 2],
        [5, 1],
      ]
    : [
        [3, 3],
        [5, 2],
        [7, 1],
      ]
export function upgrade(b) {
  if (b.level === 2 || cost(b).some(([i, n]) => b.units[i] < n)) return false
  for (const [i, n] of cost(b)) b.units[i] -= n
  b.level++
  return true
}
