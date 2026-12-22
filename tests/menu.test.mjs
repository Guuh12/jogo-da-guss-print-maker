import test from 'node:test'
import assert from 'node:assert/strict'
import { menuStatus } from '../src/ui/MainMenu.js'
import { SaveSystem, SAVE_KEY, exportSave } from '../src/core/SaveSystem.js'
import { restore } from '../src/core/workshopState.js'

const base = {
  x:0, y:0, z:9, pitch:.25, yaw:0, zoom:6, dir:0, time:0, fuel:1,
  jet:false, gems:[], loot:[], stars:[],
}
const loaded = { ...base, maker:restore({figures:[0,1,5], stored:[1]}) }
function local(entries) {
  return new SaveSystem(() => ({ getItem(key) { return entries[key] } }))
}
test('Sem progresso utilizável, a aventura começa do zero', () => {
  for (const raw of [undefined, 'inválido', '{}', '{"progress":{}}']) {
    const status = menuStatus(local({[SAVE_KEY]:raw}).load())
    assert.equal(status.primary,'Iniciar Aventura')
    assert.equal(status.count,'0/10')
  }
})
test('Partidas antigas sem álbum permitem continuar', () => {
  const progress = local({'guss.makerverse.save.v8.0-veiculos':JSON.stringify(base)}).load()
  assert.equal(menuStatus(progress).primary,'Continuar')
  assert.equal(menuStatus(progress).count,'0/10')
})
test('O contador inclui miniaturas guardadas e deixa o progresso intacto', () => {
  const state = local({[SAVE_KEY]:exportSave(loaded)}).load()
  const before = structuredClone(state)
  assert.equal(menuStatus(state).count,'3/10')
  assert.equal(menuStatus(state).primary,'Continuar')
  assert.deepEqual(state,before)
})
test('Continuar usa a cópia de segurança quando a gravação principal está corrompida', () => {
  const storage = local({[SAVE_KEY]:'quebrado', [SAVE_KEY+'.backup']:exportSave(loaded)})
  const status = menuStatus(storage.load())
  assert(storage.recovered)
  assert.equal(status.primary,'Continuar')
  assert.equal(status.count,'3/10')
})
