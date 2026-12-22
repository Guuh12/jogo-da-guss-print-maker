import { EDGE } from '../world/terrain.js'
import { caches, STACK, SHELL } from '../companions/companions.js'
import { blocks } from '../workshop/modules.js'

const valid = (n, l) => Number.isInteger(n) && n >= 0 && n < l
export function restore(m = {}) {
  const d = {
    rolls: [0, 0, 0, 0, 0, 0, 0],
    ride: -1, vehicle: -1, parked: null, lights: null,
    trunk: Array(16).fill(null),
    outfit: [0,0,0,0], figures: [], stored: [],
    queue: [],
    gear: [],
    level: 1,
    base: [],
    friends: [],
    treats: [], tracking: -1,
    atBase: [],
    opened: [],
    cargo: Array(12).fill(null),
    cold: 0, heat: 0,
    pet: -1,
    home: null,
  }
  for (const k in d) if (m[k] !== undefined) d[k] = m[k]
  // Nas edições anteriores não havia o filamento cinza.
  if (Array.isArray(d.rolls) && d.rolls.length === 6) d.rolls = [...d.rolls, 0]
  const idList = (a, n) =>
    Array.isArray(a) && a.every((v) => valid(v, n)) && new Set(a).size === a.length
  if (
    !Array.isArray(d.rolls) ||
    d.rolls.length !== 7 ||
    d.rolls.some((n) => !valid(n, 1e6)) ||
    !Array.isArray(d.outfit) || d.outfit.length !== 4 || d.outfit.some(n=>!valid(n,4)) ||
    !idList(d.figures,10) || !idList(d.stored,10) || d.stored.some(i=>!d.figures.includes(i)) ||
    !idList(d.gear, 8) ||
    ![d.ride,d.vehicle].every(id => id === -1 || ([6,7].includes(id) && d.gear.includes(id))) ||
    (d.ride !== -1 && d.vehicle !== d.ride) ||
    ![true,false,null].includes(d.lights) ||
    (d.parked !== null && (d.ride !== -1 || d.vehicle === -1 ||
      ![d.parked.x,d.parked.z,d.parked.dir].every(Number.isFinite) ||
      Math.hypot(d.parked.x,d.parked.z)>EDGE)) ||
    !Array.isArray(d.trunk) || d.trunk.length !== 16 ||
    d.trunk.some(p => p !== null && (!d.gear.includes(7) || !p || !valid(p.item,12) ||
      !Number.isInteger(p.count) || p.count < 1 || p.count > 64)) ||
    !idList(d.friends, 6) ||
    ![-1,0,1,2,3,4,5].includes(d.tracking) || d.friends.includes(d.tracking) ||
    !idList(d.treats, 6) || d.treats.some(id => id === 0 || d.friends.includes(id)) ||
    !idList(d.atBase, 6) || d.atBase.some(id => !d.friends.includes(id) || id === d.pet) ||
    !idList(d.opened, caches.length) ||
    !Array.isArray(d.cargo) || d.cargo.length !== 12 ||
    d.cargo.some(p => p !== null && (!d.friends.includes(SHELL) || !p ||
      !valid(p.item, 12) || !valid(p.count - 1, STACK) || typeof p.count !== 'number')) ||
    ![d.cold,d.heat].every(v => Number.isFinite(v) && v >= 0 && v <= 15) ||
    ![-1, ...d.friends].includes(d.pet) ||
    ![1, 2, 3].includes(d.level) ||
    !Array.isArray(d.queue) ||
    d.queue.length > 3 ||
    d.queue.some((q) => !valid(q.id, 8) || !Number.isFinite(q.left) || q.left < 0 || q.left > 10) ||
    !idList(d.queue.map(q => q.id), 8) ||
    d.queue.some(q => d.gear.includes(q.id)) ||
    !Array.isArray(d.base) ||
    d.base.length > 100
  )
    throw Error('Dados inválidos')
  for (const b of d.base)
    if (
      !valid(b.k, blocks.length) ||
      !valid(b.r, 4) ||
      ![b.x, b.y, b.z, b.last].every((n) => Number.isFinite(n) && Math.abs(n) < 1e9) ||
      Math.abs(b.y) > 40 || b.last < 0 || Math.hypot(b.x, b.z) > EDGE ||
      !Array.isArray(b.store) ||
      b.store.length !== 11 ||
      b.store.some((n) => !valid(n, 10000))
    )
      throw Error('Base inválida')
  if (d.home && !d.base.some((b) => b.k === 12 && b.x === d.home.x && b.z === d.home.z))
    d.home = null
  if (d.home) d.home = { x: d.home.x, z: d.home.z }
  return d
}
