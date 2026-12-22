import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, capacity } from '../src/inventory/survival.js'
import { restore } from '../src/core/workshopState.js'
import { exportSave, importSave } from '../src/core/SaveSystem.js'
import { ground, SEA, regionAt } from '../src/world/terrain.js'
import {
  species, caches, assign, tame, tracked, baseAnchor, powered, printRate, thermal, detected,
  claim, packShell, unpackShell, STACK, DOG, CAT, SHELL, PYRON, FROSTY, BLUBI, SCAN_RADIUS,
} from '../src/companions/companions.js'

function player(friends = []) {
  const s = {
    x: 0, y: 0, z: 9, dir: 0, yaw: 0, pitch: 0.24, zoom: 6, time: 0, jet: false,
    gems: [], stars: [], loot: [], rescue: false, fuel: 1, maker: restore({friends}),
  }
  s.bag = initial(s)
  return s
}
function relocate(s, {x,z}) {
  Object.assign(s, {x,z,y:ground(x,z)})
}

test('Seis espécies e alimentos distintos, em terra firme nos respectivos biomas', () => {
  assert.equal(new Set(species.map(o => o.food)).size, 6)
  assert.deepEqual(species.map(o => o.region), [0, 2, 0, 3, 1, 4])
  for (const {x,z,plant,region} of species) {
    for (const [a,b] of [[x,z], ...(plant ? [plant] : [])]) {
      assert.equal(regionAt(a,b), region)
      assert.ok(ground(a,b) > SEA)
    }
  }
  for (const o of caches) assert.ok(o.y > SEA)
})

test('A erva é exclusiva do AstroDog. O rastreador muda do petisco para a criatura', () => {
  const s = player(), m = s.maker
  const herbs = s.bag.units[0]
  for (let id = 1; id < species.length; id++) {
    const pet = species[id]
    m.tracking = id
    m.treats = [id === CAT ? SHELL : CAT]
    assert.equal(tame(s,id), false)
    assert.deepEqual([tracked(s).x,tracked(s).z],pet.plant)
    m.treats.push(id)
    assert.equal(tracked(s).label,pet.name)
    assert.equal(tame(s,id),true)
    assert.equal(m.treats.length,1)
    assert.equal(m.pet,id)
    assert.equal(tracked(s),null)
    assert.equal(tame(s,id),false)
    assert.equal(s.bag.units[0],herbs)
  }
  m.treats = []
  assert.equal(tame(s,DOG),true)
  assert.equal(s.bag.units[0],herbs-1)
  assert.equal(m.friends.length,6)
})

test('Blubi sustenta a rede à noite e se conecta primeiro ao gerador', () => {
  const s = player([BLUBI,PYRON,CAT]), m = s.maker
  const solar = {k:7}, generator = {k:8}, printer = {k:11}
  m.base = [solar,printer]
  assert.equal(powered(s),true)
  s.time = 120
  assert.equal(powered(s),false)
  assert.equal(assign(s,BLUBI,'base'),true)
  assign(s,PYRON,'base')
  assign(s,CAT,'follow')
  assert.equal(powered(s),true)
  assert.equal(baseAnchor(m,BLUBI),solar)
  assert.equal(baseAnchor(m,PYRON),printer)
  m.base.push(generator)
  assert.equal(baseAnchor(m,BLUBI),generator)
  m.base.pop()
  assign(s,BLUBI,'follow')
  assert.equal(powered(s),false)
  assert.deepEqual(m.atBase,[PYRON])
  assert.equal(assign(s,FROSTY,'base'),false)
})

test('Pyron na base reduz pela metade o tempo nos três níveis de impressão', () => {
  const s = player([PYRON]), m = s.maker
  for (const level of [1,2,3]) {
    m.level = level
    assign(s,PYRON,'follow')
    const t = 6 / printRate(m)
    assign(s,PYRON,'base')
    assert.equal(6/printRate(m), t/2)
    assign(s,PYRON,'rest')
    assert.equal(6/printRate(m),t)
  }
})

test('Frio acumula, a aura de Frosty desfaz o congelamento e Pyron reduz calor em 80%', () => {
  const s = player()
  relocate(s,species[FROSTY])
  thermal(s,16,()=>false)
  assert.equal(s.maker.cold,15)
  thermal(s,1,id=>id===FROSTY)
  assert.equal(s.maker.cold,0)
  relocate(s,species[PYRON])
  thermal(s,15,id=>id===PYRON)
  assert.equal(s.maker.heat,3)
  assert.equal(s.bag.hp,100)
  thermal(s,12,()=>false)
  assert.equal(s.bag.hp,99)
  relocate(s,species[DOG])
  thermal(s,1,()=>false)
  assert.equal(s.maker.heat,0)
})

test('CosmoCat marca somente tesouros próximos e inéditos. Mochila cheia preserva o saque', () => {
  const s=player([CAT]), m=s.maker
  assert.equal(caches.filter(c=>c.capsule).length,6)
  assert.equal(caches.filter(c=>!c.capsule).length,6)
  for (const c of caches) {
    assign(s,CAT,'rest')
    relocate(s,c)
    assert.equal(detected(s,c),false)
    assign(s,CAT,'follow')
    s.x += SCAN_RADIUS
    assert.equal(detected(s,c),true)
    s.x += 0.01
    assert.equal(detected(s,c),false)
    relocate(s,c)
    s.bag.units[c.item]=capacity(s.bag)
    claim(s,c)
    assert.equal(detected(s,c),true)
    s.bag.units[c.item]=0
    claim(s,c)
    assert.equal(detected(s,c),false)
    claim(s,c)
    assert.equal(s.bag.units[c.item],c.amount)
  }
  assert.equal(m.opened.length,12)
})

test('O casco guarda 12 pilhas reais, sem duplicação e sem perda ao trocar de companheiro', () => {
  let s=player([SHELL,DOG])
  assign(s,SHELL,'follow')
  for (let i=0;i<12;i++) {
    s.bag.units[i]=STACK
    assert.equal(packShell(s,i),STACK)
    assert.equal(s.bag.units[i],0)
  }
  s.bag.units[0]=5
  assert.equal(packShell(s,0),0)
  assign(s,DOG,'follow')
  s=importSave(exportSave(s))
  assert.equal(s.maker.cargo.filter(Boolean).length,12)
  assert.equal(unpackShell(s,0),0)
  assign(s,SHELL,'follow')
  assert.equal(unpackShell(s,0),11)
  assert.equal(s.maker.cargo[0].count,5)
  assert.equal(unpackShell(s,0),0)
  s.bag.units[0]=0
  assert.equal(unpackShell(s,0),5)
  assert.equal(s.maker.cargo[0],null)
})

test('Migração 0.8 mantém amizades. O JSON novo conserva base, rastreio, tesouros e petiscos', () => {
  const s=player([SHELL,BLUBI,PYRON])
  s.maker.pet=SHELL
  for(const key of ['atBase','cold','heat','cargo','treats','opened','tracking']) delete s.maker[key]
  const file=JSON.parse(exportSave(s))
  file.version=8
  file.gameVersion='0.8.0'
  const revived=importSave(JSON.stringify(file))
  assert.deepEqual(revived.maker.cargo,Array(12).fill(null))
  assert.equal(revived.maker.pet,SHELL)
  assign(revived,PYRON,'base')
  assign(revived,BLUBI,'base')
  Object.assign(revived.maker,{tracking:CAT,opened:[7,4],treats:[FROSTY]})
  assert.deepEqual(importSave(exportSave(revived)).maker,revived.maker)
})

test('A validação impede estados simultâneos e cargas ou identificadores inválidos', () => {
  for (const data of [
    {atBase:[PYRON]}, {friends:[FROSTY],pet:FROSTY,atBase:[FROSTY]},
    {friends:[CAT],treats:[CAT]}, {treats:[DOG]}, {treats:[CAT,CAT]}, {opened:[caches.length]},
    {cargo:[]}, {cargo:Array(12).fill({item:1,count:2})},
    {friends:[SHELL],cargo:Array(12).fill({item:5,count:STACK+1})},
    {friends:[SHELL],cargo:Array(12).fill({item:-1,count:1})}, {cold:-1}, {heat:Infinity},
  ]) assert.throws(()=>restore(data))
})
