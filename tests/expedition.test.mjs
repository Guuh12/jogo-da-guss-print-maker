import { exportSave, importSave } from '../src/core/SaveSystem.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { ground, EDGE, SEA, falls, regionAt, ship } from '../src/world/terrain.js'
import {
  pickups,
  samples,
  kinds,
  expeditionTarget,
  atmosphere,
  DAY,
} from '../src/world/expedition.js'

const legacy = {
  x: 0,
  y: 0,
  z: 9,
  dir: 0,
  yaw: 0,
  pitch: 0.245,
  zoom: 6,
  time: 50,
  fuel: 1,
  jet: true,
  gems: [1, 2, 3],
  stars: [0, 1, 2],
}
test('Área explorável e posição dos materiais', () => {
  assert.equal(EDGE, 122)
  assert.equal(samples.length, 6)
  for (const p of pickups) {
    assert(Math.hypot(p.x, p.z) < EDGE)
    assert.equal(regionAt(p.x, p.z), p.type)
  }
  for (const [x, z] of falls) {
    assert(ground(x, z - 2) > 7)
    assert(ground(x, z + 3) < SEA)
  }
})
test('Rota até a nave, importação antiga e exportação atual', () => {
  const s = importSave(JSON.stringify(legacy))
  assert.equal(kinds(s), 0)
  for (let i = 0; i < 6; i++) {
    const target = expeditionTarget(s)
    s.loot.push(pickups.indexOf(target))
    assert.equal(kinds(s), i + 1)
  }
  assert.equal(expeditionTarget(s).x, ship.x)
  assert.equal(expeditionTarget(s).z, ship.z)
  s.rescue = true
  assert.equal(expeditionTarget(s), null)
  assert.deepEqual(importSave(exportSave(s)), s)
})
test('Partidas inválidas e materiais duplicados são rejeitados', () => {
  for (const change of [
    { stars: [1, 1, 1] },
    { jet: false },
    { gems: [1] },
    { time: -1 },
    { loot: [51] },
    { x: 500 },
    { rescue: true },
    { z: '9' },
  ]) {
    assert.throws(() => importSave(JSON.stringify({ ...legacy, ...change })))
  }
  assert.throws(() => importSave('{}'))
})
test('Clima e iluminação mudam com o lugar e o horário', () => {
  const half = DAY / 2
  assert.equal(atmosphere(half * (36 / 120), 0, 0).weather, 'Chuva')
  assert.equal(atmosphere(half * (36 / 120), -10, -48).weather, 'Neve')
  assert.equal(atmosphere(half * (90 / 120), 0, 0).weather, 'Tempestade espacial')
  assert.equal(atmosphere(half, 0, 0).sun, 0)
  assert.equal(atmosphere(DAY, 0, 0).sun, 1)
  assert.equal(atmosphere(0, 0, 0).clock, '12h00')
  assert.equal(atmosphere(15, 0, 0).clock, '13h00')
})
