import test from 'node:test'
import assert from 'node:assert/strict'
import { collisionWorld } from '../src/world/physics.js'
import { ground, surface, EDGE, SEA } from '../src/world/terrain.js'

const solid = (x, z) => ({ visible: true, position: { x, y: ground(x, z), z } })
function stage({ obstacles = [], crystals = [], stars = [], islands = [] } = {}) {
  return collisionWorld({ obstacles, crystals, stars }, { x: -4.6, z: 1 }, islands)
}
function simulate(world, s, dx, dz, n, rising = false) {
  let grounded = world.restore(s)
  let vy = 0
  for (let i = 0; i < n; i++) {
    const r = world.advance(s, dx, dz, rising ? 8.5 : Math.max(-19, vy - 0.19), 0.01, grounded)
    grounded = r.grounded
    vy = r.vy
  }
  return s
}
test('Vale abaixo do limite antigo e retorno à trilha', () => {
  const w = stage(),
    s = { x: -3.3, z: 15, y: ground(-3.3, 15) }
  simulate(w, s, 0, 0.05, 80)
  assert(s.y < -1.86 && s.z > 18.9)
  simulate(w, s, 0, 0.05, 100)
  assert(s.z > 23.9)
})
test('Limite apenas no mar e movimento tangencial', () => {
  const w = stage(),
    s = { x: 0, z: EDGE - 5, y: SEA }
  simulate(w, s, 0, 0.08, 120)
  assert.equal(s.z, EDGE)
  assert.equal(s.y, surface(0, EDGE))
  simulate(w, s, 0.07, 0.01, 50)
  assert(s.x > 3 && Math.hypot(s.x, s.z) <= EDGE + 0.0001)
  simulate(w, s, 0, -0.08, 80)
  assert(s.z < EDGE - 5)
  for (let a = 0; a < Math.PI * 2; a += 0.01)
    for (let d = EDGE - 1; d < EDGE + 4; d += 0.2)
      assert(ground(d * Math.cos(a), d * Math.sin(a)) < SEA)
})
test('Guss atravessa cristais e estrelas antes da coleta, depois dela e no reaparecimento', () => {
  const crystal = solid(0, 0), star = solid(12, -16)
  const w = stage({ crystals: [crystal], stars: [star], islands: [[12, 6, -16, 4]] })
  for (const visible of [true, false, true]) {
    crystal.visible = star.visible = visible
    const g = simulate(w, {x:0, y:surface(0,3), z:3}, 0, -.08, 60)
    assert(Math.abs(g.z + 1.8) < 1e-6)
    assert.equal(g.y, surface(g.x,g.z))
    const f = simulate(w, {x:12, z:-13, y:6}, 0, -.08, 60)
    assert(Math.abs(f.z + 17.8) < 1e-6)
    assert.equal(f.y,6)
    assert.equal(w.floorAt({x:12,y:15,z:-16}),6)
    assert.equal(w.floorAt({x:0,y:5,z:0}),surface(0,0))
    assert(w.clearAt({x:0,y:surface(0,0),z:0},1.33,3.05))
  }
})
test('Árvore, copa, pedras pequenas e grandes', () => {
  const w = stage({
    obstacles: [
      { x: 0, y: 0, z: 0, tree: true, scale: 1.5, yaw: 0 },
      { x: 4, y: 0, z: 0, tree: false, scale: 1.4, yaw: 0 },
      { x: -1, y: 0, z: 4, tree: false, scale: 0.31, yaw: 0 },
    ],
  })
  const trunk = simulate(w, { x: 0, z: 4, y: 0 }, 0, -0.086, 65)
  assert(trunk.z > 1.2)
  const crown = simulate(w, { x: 0, z: 0, y: 12 }, 0, 0, 150)
  assert(crown.y > 7)
  const rock = simulate(w, { x: 4, z: 4, y: 0 }, 0, -0.086, 65)
  assert(rock.z > 1.6)
  const top = simulate(w, { x: 4, z: 0, y: 4 }, 0, 0, 110)
  assert(top.y > 0.94)
  const pebble = simulate(w, { x: -1, z: 5, y: 0 }, 0, -0.05, 20)
  assert(pebble.y > 0.2 && pebble.y < 0.26)
})
test('Laterais e teto da impressora, pouso e face inferior da ilha', () => {
  const w = stage({ stars: [solid(-21, -7)], islands: [[-21, 8, -7, 4.7]] })
  assert(simulate(w, { x: -4.6, z: 5, y: 0 }, 0, -0.08, 60).z > 2.2)
  assert.equal(simulate(w, { x: -4.6, z: 1, y: 12 }, 0, 0, 190).y, 3.05)
  assert(simulate(w, { x: -21, z: -7, y: -5 }, 0, 0, 80, true).y < 0.73)
  assert.equal(simulate(w, { x: -18, z: -7, y: 14 }, 0, 0, 130).y, 8)
})
