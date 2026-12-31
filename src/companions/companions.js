import { coldLimit, coldFactor } from '../core/Balance.js'
import { regionAt, ground, SEA } from '../world/terrain.js'
import { dayLight } from '../world/expedition.js'
import { capacity, names, supplies } from '../inventory/survival.js'

// Os índices são os da versão 0.8. Não reordenar em novas versões.
export const DOG = 0, CAT = 1, SHELL = 2, PYRON = 3, FROSTY = 4, BLUBI = 5
export const species = [
  { name: 'AstroDog', region: 0, x: -5, z: 10, color: 0xff913f, food: 'Erva solar',
    ability: 'Localiza o cristal azul mais próximo.' },
  { name: 'CosmoCat', region: 2, x: 44, z: -21, color: 0xc37bfa, food: 'Figo do deserto',
    plant: [37, -16], ability: 'Mia e marca baús e cápsulas a até 27 m. Também rastreia pérolas.' },
  { name: 'TerraShell', region: 0, x: -24, z: 14, color: 0x73d856, food: 'Trevo de cristal',
    plant: [-18, 12], ability: 'Carrega 12 pilhas no casco e dobra a capacidade da mochila ao seguir você.' },
  { name: 'Pyron', region: 3, x: -31, z: 34, color: 0xff5937, food: 'Pimenta de brasa',
    plant: [-25, 32], ability: 'Reduz o calor em 80% e agiliza a corrida no vulcão. Na base, dobra a velocidade da impressora.' },
  { name: 'Frosty', region: 1, x: -12, z: -43, color: 0x73dfff, food: 'Amora glacial',
    plant: [-6, -44], ability: 'Impede o congelamento em um raio de 5 m e recupera estamina no gelo.' },
  { name: 'Blubi', region: 4, x: 28, z: 49, color: 0x42efea, food: 'Geleia de néon',
    plant: [27, 42], ability: 'Recarrega o jato em voo. Na base, alimenta toda a rede, inclusive à noite.' },
]

export const SCAN_RADIUS = 27
export const AURA = 5
export const STACK = 16
export const caches = [
  [51, -16, 2, 2], [44, -27, 7, 3], [-24, 5, 5, 3], [13, 17, 4, 2],
  [-31, 46, 8, 2], [-58, 33, 7, 3], [-19, -41, 2, 2], [4, -52, 6, 3],
  [23, 51, 9, 2], [63, 38, 4, 2], [51, -48, 10, 1], [20, -33, 1, 3],
].map(([x,z,item,amount], id) => ({
  id, x, z, y: ground(x,z), item, amount, capsule: !!(id%2),
  name: id%2 ? 'Cápsula tecnológica' : 'Baú escondido',
}))

export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function bearing(a, b) {
  const angle = Math.atan2(b.x - a.x, a.z - b.z)
  return Math.round(dist(a,b)) + ' m ' + ['N','NE','L','SE','S','SO','O','NO'][(Math.round(angle * 4 / Math.PI) + 8) % 8]
}

export const hasFood = (s, id) => id === DOG ? s.bag.units[0] > 0 : s.maker.treats.includes(id)
export function tame(s, id) {
  const m = s.maker
  if (!species[id] || m.friends.includes(id) || !hasFood(s, id)) return false
  if (id === DOG) s.bag.units[0]--
  else m.treats.splice(m.treats.indexOf(id), 1)
  if (m.tracking === id) m.tracking = -1
  m.friends.push(id)
  return assign(s, id, 'follow')
}

export function assign(s, id, mode) {
  const m = s.maker
  if (!m.friends.includes(id) || !['follow','rest','base'].includes(mode)) return false
  m.atBase = m.atBase.filter(p => p !== id)
  if (mode === 'follow') m.pet = id
  else if (id === m.pet) m.pet = -1
  if (mode === 'base') m.atBase.push(id)
  s.bag.shell = m.pet === SHELL
  return true
}

export function baseAnchor(m, id, station) {
  if (id === BLUBI) return m.base.find(b => b.k === 8) || m.base.find(b => b.k === 7) || m.base[0] || station
  if (id === PYRON) return m.base.find(b => b.k === 11) || station
  return m.base.find(b => b.k === 12) || m.base[0] || station
}
export function powered(s) {
  return s.maker.atBase.includes(BLUBI) ||
    s.maker.base.some(b => b.k === 8 || (b.k === 7 && dayLight(s.time) > 0))
}
export function printRate(m) {
  return ((1 + m.level) / 2) * (m.atBase.includes(PYRON) ? 2 : 1)
}
export function detected(s, cache) {
  return s.maker.pet === CAT && !s.maker.opened.includes(cache.id) && dist(s, cache) <= SCAN_RADIUS
}
export function claim(s, cache) {
  const {id, item, amount} = cache
  if (s.maker.opened.includes(id)) return 'Já coletado'
  if (s.bag.units[item] + amount > capacity(s.bag))
    return 'Libere espaço para ' + amount + ' × ' + names[item]
  s.bag.units[item] += amount
  s.maker.opened.push(id)
  return '+' + amount + ' ' + names[item] + ' · ' + cache.name
}

// Qualquer um dos 12 espaços pode receber qualquer tipo de recurso.
export function packShell(s, item) {
  const {cargo, pet} = s.maker
  if (pet !== SHELL || !s.bag.units[item]) return 0
  let slot = cargo.findIndex(o => o && o.item === item && o.count < STACK)
  if (slot < 0) slot = cargo.indexOf(null)
  if (slot < 0) return 0
  const pile = cargo[slot] ??= { item, count: 0 }
  const n = Math.min(STACK - pile.count, s.bag.units[item])
  pile.count += n
  s.bag.units[item] -= n
  return n
}
export function unpackShell(s, slot) {
  const {cargo, pet} = s.maker
  const pile = cargo[slot]
  if (pet !== SHELL || !pile) return 0
  const n = Math.min(pile.count, capacity(s.bag) - s.bag.units[pile.item])
  if (n <= 0) return 0
  s.bag.units[pile.item] += n
  pile.count -= n
  if (!pile.count) cargo[slot] = null
  return n
}

// Só as condições extremas afetam Guss. A água e os biomas temperados
// interrompem o efeito. O congelamento reduz o passo sem travar o jogador.
export function thermal(s, dt, protectedBy) {
  const m = s.maker
  const zone = s.y < SEA ? -1 : regionAt(s.x, s.z)
  if (zone === 1) {
    m.heat = 0
    if (protectedBy(FROSTY)) {
      m.cold = 0
      return 'Aura térmica · imune ao frio'
    }
    m.cold = Math.min(coldLimit, m.cold + dt)
    return m.cold >= coldLimit ? 'Frio · velocidade −'+Math.round(100*(1-coldFactor))+'%' : 'Frio · ' + Math.ceil(coldLimit - m.cold) + ' s até congelar'
  }
  if (zone === 3) {
    m.cold = 0
    const shield = protectedBy(PYRON)
    m.heat += dt * (shield ? 0.2 : 1)
    if (m.heat >= 15-1e-8) {
      const damage = Math.floor((m.heat - 12 + 1e-8) / 3)
      s.bag.hp = Math.max(0, s.bag.hp - damage)
      m.heat -= damage * 3
    }
    const seconds = Math.ceil((15-m.heat)/(shield?.2:1)-1e-8)
    return (shield ? 'Calor −80%' : 'Calor') + ' · −1 de vida em ' + seconds + ' s'
  }
  m.heat = m.cold = 0
  return ''
}

export function tracked(s, id = s.maker.tracking) {
  if (id < 0 || !species[id]) return null
  const spec = species[id]
  if (!hasFood(s, id)) {
    if (spec.plant) return { x: spec.plant[0], z: spec.plant[1], label: spec.food }
    let herb = null
    for (let i = 0; i < supplies.length; i++) {
      const o = supplies[i]
      if (o.type !== 0 || s.bag.timers['p' + i] > s.time) continue
      if (!herb || dist(s, o) < dist(s, herb)) herb = o
    }
    if (herb) return { x: herb.x, z: herb.z, label: spec.food }
  }
  return { x: spec.x, z: spec.z, label: spec.name }
}
