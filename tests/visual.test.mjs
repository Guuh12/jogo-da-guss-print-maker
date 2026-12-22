import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { CameraRig } from '../src/graphics/CameraRig.js'
import { biomeFog, footsteps } from '../src/graphics/Effects.js'
import { printGeometry, sliceWidths, layerAt } from '../src/workshop/PrintStudio.js'
import { Player } from '../src/player/Player.js'
import { duck } from '../src/graphics/models.js'
import { restore } from '../src/core/workshopState.js'
import { exportSave, importSave } from '../src/core/SaveSystem.js'
import { initial } from '../src/inventory/survival.js'
import { collisionWorld } from '../src/world/physics.js'
import { regionAt } from '../src/world/terrain.js'

function player() {
  const state = {
    x: 0, y: 0, z: 9, pitch: 0.245, yaw: 0, dir: 0, zoom: 6.1, time: 0, fuel: 1,
    jet: false, rescue: false, gems: [], stars: [], loot: [], maker: restore(),
  }
  state.bag = initial(state)
  return state
}

test('Os seis projetos têm 36 camadas e consomem filamento sem crescer no meio da impressão', () => {
  const signatures = new Set()
  for (let id = 0; id < 6; id++) {
    const { part, height } = printGeometry(id, 0xff5555)
    const widths = sliceWidths(part, height)
    signatures.add([...widths].join(','))
    assert.equal(widths.length, 36)
    assert(widths.every(w => w > 0 && w < 0.9))
    let last = layerAt(0, height, widths)
    for (let j = 1; j <= 360; j++) {
      const next = layerAt(j / 360, height, widths)
      assert(next.y >= last.y && next.y < 1.94)
      assert(next.thickness < last.thickness)
      assert(Math.abs(next.x) <= widths[next.level])
      last = next
    }
    assert(Math.abs(last.y - 0.495 - height) < 1e-6)
  }
  assert.equal(signatures.size, 6)
})

test('A fila de uma partida da 0.7.2 retoma exatamente a mesma camada', () => {
  const s = player()
  s.maker.queue = [{ id: 0, left: 1.4 }, { id: 1, left: 6 }]
  const legacy = JSON.parse(exportSave(s))
  legacy.version = 7
  legacy.gameVersion = '0.7.2'
  const resumed = importSave(JSON.stringify(legacy))
  assert.deepEqual(resumed.maker.queue, s.maker.queue)
  const { part, height } = printGeometry(0, 0xff9955)
  const widths = sliceWidths(part, height)
  const p = 1 - resumed.maker.queue[0].left / 2.8
  assert.equal(layerAt(p, height, widths).level, 18)
})

test('Câmera segue com atraso controlado, afasta na corrida e respeita o zoom manual', () => {
  const s = player(), camera = new T.PerspectiveCamera()
  const rig = CameraRig(camera, { x: -4.6, z: 1 })
  const m = { airTilt: 0, impact: 0 }
  rig.update(s, m, 0, false)
  const start = camera.position.clone()
  s.x = 1
  m.sprinting = true
  rig.update(s, m, 1 / 60, false)
  assert(camera.position.x > 0 && camera.position.x < 1)
  for (let i = 0; i < 90; i++) rig.update(s, m, 1 / 60, false)
  assert(camera.position.z - start.z > 0.78)
  assert.equal(s.zoom, 6.1)
  m.sprinting = false
  for (let i = 0; i < 100; i++) rig.update(s, m, 1 / 60, false)
  assert(Math.abs(camera.position.z - start.z) < 0.002)
  m.impact = 1
  rig.update(s, m, 1 / 60, false)
  assert(camera.position.y > start.y + 0.09)
  for (let i = 0; i < 30; i++) rig.update(s, m, 1 / 60, false)
  assert(Math.abs(camera.position.y - start.y) < 0.001)
})

test('Curvas inclinam o corpo. Apenas quedas altas em terra acionam a tremida', () => {
  const s = player(), keys = new Set(['KeyD'])
  const { motion, move } = Player(keys, () => {}, () => {})
  const physics = collisionWorld({ obstacles: [], crystals: [], stars: [] }, {x:-4.6,z:1}, [])
  const tick = () => move(s, physics, 0.01, 0, 0, null)
  for (let i = 0; i < 8; i++) tick()
  assert(Math.abs(motion.bank) > 0.03)
  keys.clear()
  motion.jumpRequest = true
  tick()
  assert(motion.launch > 0)
  for (let i = 0; i < 95; i++) tick()
  assert(motion.grounded && motion.impact === 0)
  s.y = 8
  motion.grounded = false
  for (let i = 0; i < 110; i++) tick()
  assert(motion.grounded && motion.impact > 0.6)
})

test('Deformação mantém o volume e não altera a física', () => {
  const model = duck(new T.Scene())
  for (const launch of [0.12, 0]) {
    model.animate(0, 0, 0, !!launch, false, false, 0, 0, launch ? 0 : 0.145, 0, 0, 0.15, launch)
    const {x,y,z} = model.body.scale
    assert(launch ? y > 1 : y < 1)
    assert(Math.abs(x*y*z-1) < 0.0001)
  }
})

test('O emissor reutiliza 48 partículas e não deixa rastro de passos ao nadar', () => {
  const scene = new T.Scene(), emitter = footsteps(scene)
  const m = { grounded:true, justLanded:true, moving:1, step:1 }
  const s = player()
  for (let i=0;i<80;i++) {
    m.step += Math.PI
    emitter.update(s, m, 0, 0.01, false)
  }
  assert.equal(scene.children.length,1)
  assert(scene.children[0].count <= 48 && scene.children[0].count > 0)
  emitter.update(s,m,-3,1,false)
  assert.equal(scene.children[0].count,0)
})

test('Neblina transita por seis regiões e reage à noite e à chuva', () => {
  const fog = new T.FogExp2(), update = biomeFog(fog)
  const s = player(), sky = {sun:1, weather:''}
  const points = [[0,9],[-10,-44],[52,-20],[-36,42],[27,44],[0,92]]
  const colors = new Set()
  points.forEach(([x,z], i) => {
    Object.assign(s, {x,z})
    assert.equal(regionAt(x,z),i)
    const prev = fog.color.clone()
    update(s,sky,1/60)
    const middle = fog.color.clone()
    update(s,sky,10)
    if(i) assert(!prev.equals(middle) && !fog.color.equals(middle))
    colors.add(fog.color.getHex())
  })
  assert.equal(colors.size,6)
  const density = fog.density, day = fog.color.clone()
  update(s, { sun:0, weather:'Chuva' }, 2)
  assert(fog.density > density && fog.color.b < day.b)
})
