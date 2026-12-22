import { exportSave, importSave } from '../src/core/SaveSystem.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { tick, initial, consume, upgrade, capacity, fall, validate } from '../src/inventory/survival.js'
const s = {
  gems: [1, 3, 5],
  stars: [],
  jet: true,
  loot: [],
  x: 0,
  z: 0,
  y: 0,
  yaw: 0,
  dir: 0,
  time: 0,
  fuel: 1,
  zoom: 6,
  pitch: 0,
}
test('Fôlego e recuperação na água', () => {
  const b = initial(s)
  tick(b, 8, true, true)
  assert.equal(b.energy, 0)
  tick(b, 6, false, true)
  assert(!b.winded)
})
test('Poção, pouso na água e impacto amortecido', () => {
  const b = initial(s)
  assert.equal(fall(b, 19, true), 0)
  assert(fall(b, 19, false, true) < fall(b, 19, false))
  consume(b, 2)
  assert.equal(b.units[2], 0)
  assert(b.hp > 85)
})
test('Melhorias e restauração do inventário', () => {
  const b = initial(s)
  assert(!upgrade(b))
  b.units[3] = 5
  b.units[5] = 3
  b.units[7] = 1
  assert(upgrade(b))
  assert(upgrade(b))
  assert.equal(capacity(b), 32)
  assert(!upgrade(b))
  b.slots.reverse()
  const data = { ...s, bag: b, rescue: false }
  assert.deepEqual(importSave(exportSave(data)), data)
  b.slots[0] = 0
  assert.throws(() => validate(b))
})
import { brew } from '../src/inventory/survival.js'
import { restore } from '../src/core/workshopState.js'
import { blocks, solid, structure, pets, companion } from '../src/workshop/modules.js'
test('Poção exige os dois ingredientes e respeita a vida máxima', () => {
  const b = initial(s)
  assert(brew(b))
  assert.deepEqual(b.units.slice(0, 3), [1, 1, 2])
  consume(b, 2)
  assert.equal(b.units[2], 2)
  b.hp = 31
  consume(b, 2)
  assert.equal(b.hp, 86)
  tick(b, 1800, false, false)
  assert.equal(b.hp, 86)
  consume(b, 2)
  assert.equal(b.hp, 100)
  b.units[1] = 0
  assert(!brew(b))
  assert.equal(b.units[0], 1)
})
test('Migração da 0.4 preserva quantidades e elimina fome e sede', () => {
  const b = { ...initial(s), food: 0, water: 0 }
  b.units.splice(0, 3, 4, 7, 3)
  const result = importSave(
    JSON.stringify({ game: 'GUSS-Makerverse', version: 4, progress: { ...s, bag: b } }),
  )
  assert.deepEqual(result.bag.units.slice(0, 3), [4, 7, 3])
  assert(!('food' in result.bag || 'water' in result.bag))
  tick(result.bag, 500, false, false)
  assert.equal(result.bag.hp, 100)
})
test('Base, baú, impressão e companheiro sobrevivem à exportação', () => {
  const m = restore()
  m.friends = [0, 3]
  m.pet = 3
  m.queue = [{ id: 1, left: 4.5 }]
  const b = { k: 5, r: 1, x: 3, y: 0, z: 6, last: 0, store: Array(11).fill(2) }
  m.base = [b]
  const v = { ...s, rescue: false, bag: initial(s), maker: m }
  assert.deepEqual(importSave(exportSave(v)), v)
  assert.throws(() => restore({ ...m, pet: 4 }))
  assert.throws(() => restore({ ...m, base: [{ ...b, k: 16 }] }))
  assert.throws(() => restore({ ...m, queue: [{ id: 3, left: -2 }] }))
})
test('Geometria e colisores dos 16 módulos em quatro ângulos e seis criaturas', () => {
  blocks.forEach((_, k) => {
    for (let r = 0; r < 4; r++) {
      const b = { k, r, x: 0, y: 0, z: 0 }
      assert(structure(b).children.length)
      assert(solid(b).every((c) => c.top > c.bottom && c.halfX > 0 && c.halfZ > 0))
    }
  })
  pets.forEach((_, i) => assert(companion(i).userData.body))
})
