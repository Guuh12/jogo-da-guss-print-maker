import test from 'node:test'
import assert from 'node:assert/strict'
import { SaveSystem, SAVE_KEY, WORLDS, exportSave, importSave, saveName } from '../src/core/SaveSystem.js'

const base = {
  x:0, y:0, z:9, pitch:.25, yaw:0, zoom:6, dir:0, time:0, fuel:1,
  jet:false, gems:[], loot:[], stars:[], rescue:false,
}
const at = time => ({ ...base, time })
function setup(entries = []) {
  const db = new Map(entries), files = new Map()
  const store = {
    getItem: k => db.get(k) ?? null, setItem: (k, v) => db.set(k, v), removeItem: k => db.delete(k),
  }
  const mirror = { write: (slot, text) => files.set(slot, text), remove: slot => files.delete(slot) }
  return { db, files, open: () => new SaveSystem(() => store, mirror) }
}
const copies = files => [...files].map(([slot, text]) => ({ slot, text }))

test('Os três mundos são independentes e o último usado reabre', () => {
  const { open } = setup()
  const saves = open()
  for (let slot = 0; slot < WORLDS; slot++) {
    assert.equal(saves.free(), slot)
    saves.select(slot)
    assert(saves.commit(at(slot + 1)))
  }
  assert.equal(saves.free(), -1)
  assert.deepEqual(saves.list().map(w => w.progress.time), [1, 2, 3])
  assert.deepEqual(saves.list().map(w => w.name), ['Mundo 1', 'Mundo 2', 'Mundo 3'])
  saves.select(1)
  saves.commit(at(20))
  assert.equal(open().load().time, 20)
  assert.deepEqual(open().list().map(w => w.progress.time), [1, 20, 3])
})

test('A partida existente vira o Mundo 1 e continua lá após gravar', () => {
  const { open, db } = setup([['guss.makerverse.save.v1.6.1', exportSave(at(5))]])
  const saves = open()
  assert.equal(saves.load().time, 5)
  assert.deepEqual(saves.list().map(Boolean), [true, false, false])
  assert(saves.commit(at(6)))
  assert(db.has(SAVE_KEY))
  assert.equal(open().load().time, 6)
})

test('O nome resiste a novas gravações, é limitado e acompanha o arquivo', () => {
  const { open } = setup()
  const saves = open()
  saves.commit(at(1))
  assert(saves.rename(0, '  Base   da  Lua com nome comprido  '))
  saves.commit(at(2))
  assert.equal(saves.read(0).name, 'Base da Lua com nome')
  assert.equal(saves.read(0).progress.time, 2)
  assert(saves.rename(0, '   '))
  assert.equal(saves.read(0).name, 'Mundo 1')
  const file = exportSave(at(3), true, 'Órbita')
  assert.equal(saveName(file), 'Órbita')
  assert.equal(importSave(file).time, 3)
  assert(!saves.rename(2, 'Vazio'))
})

test('Apagar um mundo não afeta os outros nem traz de volta uma partida antiga', () => {
  const { open, files } = setup([['guss.makerverse.save.v1.5', exportSave(at(5))]])
  const saves = open()
  saves.commit(saves.load())
  saves.select(2)
  saves.commit(at(30))
  assert(saves.remove(0))
  assert.equal(saves.read(0), null)
  assert.deepEqual([...files.keys()], [2])
  saves.select(0)
  assert.equal(saves.load().time, 30)
  assert.equal(saves.slot, 2)
  saves.remove(2)
  const empty = open()
  assert.equal(empty.load(), null)
  assert.equal(empty.slot, 0)
})

test('Após reinstalar, os arquivos do backup devolvem os mundos', () => {
  const old = setup(), saves = old.open()
  saves.commit(at(1))
  saves.select(1)
  saves.commit(at(2))
  saves.rename(1, 'Vulcão')
  const fresh = setup(), restored = fresh.open()
  assert.equal(restored.load(), null)
  assert.equal(restored.restore(copies(old.files)), 2)
  assert.equal(restored.read(1).name, 'Vulcão')
  assert.deepEqual(restored.list().map(w => w?.progress.time), [1, 2, undefined])
})

test('Um arquivo antigo ou inválido nunca substitui a gravação local', () => {
  const { open } = setup()
  const saves = open()
  saves.commit(at(9))
  const bad = [
    { slot: 0, text: exportSave(at(1)) }, { slot: 1, text: '{"progress":' },
    { slot: 2, text: '' }, { slot: 7, text: exportSave(at(1)) }, { slot: '1', text: exportSave(at(1)) },
  ]
  assert.equal(saves.restore(bad), 0)
  assert.equal(saves.read(0).progress.time, 9)
  assert.equal(saves.free(), 1)
})
