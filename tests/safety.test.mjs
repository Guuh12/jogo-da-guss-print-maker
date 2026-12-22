import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { SaveSystem, SAVE_KEY, exportSave, importSave } from '../src/core/SaveSystem.js'
import { Visibility } from '../src/graphics/Visibility.js'
import { share, disposeOwned } from '../src/core/resources.js'
import { restore } from '../src/core/workshopState.js'
import { initial } from '../src/inventory/survival.js'

function player() {
  const s = {
    x: 0, y: 0, z: 9, dir: 0, yaw: 0, pitch: 0.24, zoom: 6, time: 0, jet: false,
    gems: [], stars: [], loot: [], rescue: false, fuel: 1, maker: restore(),
  }
  s.bag = initial(s)
  return s
}

function memoryStore() {
  const values = new Map()
  return { getItem: k => values.get(k), setItem: (k, v) => values.set(k, v) }
}

test('Relógio de dois minutos preserva o excedente e ignora gravações por evento', () => {
  const saves = new SaveSystem(memoryStore)
  let count = 0
  const trigger = () => count++
  saves.advance(119999, trigger)
  assert.equal(count, 0)
  saves.commit(player())
  saves.advance(1, trigger)
  assert.equal(count, 1)
  saves.advance(120042, trigger)
  assert.equal(count, 2)
  assert.equal(saves.elapsed, 42)
})

test('Recupera a última cópia válida e tolera armazenamento bloqueado', () => {
  const store = memoryStore()
  const saves = new SaveSystem(() => store)
  assert(saves.commit(player()))
  assert(saves.commit({ ...player(), time: 17 }))
  store.setItem(SAVE_KEY, '{"progress":')
  assert.deepEqual(saves.load(), player())
  assert(saves.recovered)
  assert(saves.commit(player()))
  const current = store.getItem(SAVE_KEY)
  assert(!saves.commit({ ...player(), x: 120 }))
  assert.equal(store.getItem(SAVE_KEY), current)
  const denied = new SaveSystem(() => { throw Error('indisponível') })
  assert.equal(denied.load(), null)
  assert(!denied.commit(player()))
})

test('Valida origem, versão, integridade e dados antigos', () => {
  const data = JSON.parse(exportSave(player()))
  for (const change of [{ version: 99 }, { game: 'Outro' }, { formatVersion: 9 },
    { progress: { ...player(), x: 2 } }, { checksum: '0' }]) {
    assert.throws(() => importSave(JSON.stringify({ ...data, ...change })))
  }
  for (const version of [3, 4, 5, 6, 7, 8]) {
    const raw = JSON.stringify({ game: data.game, version, progress: player() })
    assert.deepEqual(importSave(raw), player())
  }
  const bad = player()
  bad.maker.queue = [{ id: 1, left: 1 }, { id: 1, left: 2 }]
  assert.throws(() => importSave(exportSave(bad)))
})

test('Descarta recursos exclusivos uma vez e mantém geometria compartilhada', () => {
  const root = new T.Group()
  const geometry = share(new T.BoxGeometry())
  const material = new T.MeshBasicMaterial()
  let count = 0
  geometry.addEventListener('dispose', () => assert.fail('Geometria compartilhada descartada'))
  material.addEventListener('dispose', () => count++)
  root.add(new T.Mesh(geometry, material), new T.Mesh(geometry, material))
  disposeOwned(root)
  assert.equal(count, 1)
  assert.equal(root.children.length, 0)
})

test('Visibilidade preserva o estado de coleta e restaura objetos ao voltar', () => {
  const view = new Visibility()
  const camera = new T.PerspectiveCamera(65, 1, 0.1, 300)
  const root = new T.Group(), item = new T.Group()
  root.add(item)
  view.track(item, 1, 50)
  for (const [z, visible] of [[-8, true], [8, false], [-60, false], [-8, true]]) {
    item.position.z = z
    view.update(camera, 1)
    assert.equal(item.parent.visible, visible)
    assert(item.visible)
  }
  item.visible = false
  view.update(camera, 1)
  assert(!item.visible)
  view.untrack(item)
  assert.equal(view.groups.size, 0)
})

test('Instâncias de rochas voltam ao lote quando a câmera gira', () => {
  const view = new Visibility()
  const cam = new T.PerspectiveCamera(65, 1, 0.1, 300)
  const batch = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 3)
  const spots = [-10, 8, -90].map(z => new T.Matrix4().makeTranslation(0, 0, z))
  spots.forEach((matrix, i) => batch.setMatrixAt(i, matrix))
  view.instances([batch], spots, false)
  for (const [yaw, z] of [[0, -10], [Math.PI, 8], [0, -10]]) {
    cam.rotation.y = yaw
    cam.updateMatrixWorld()
    view.update(cam, 1)
    assert.equal(batch.count, 1)
    assert.equal(batch.instanceMatrix.array[14], z)
  }
})
