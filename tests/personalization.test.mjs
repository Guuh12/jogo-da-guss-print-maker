import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { duck } from '../src/graphics/models.js'
import { wardrobe, slots } from '../src/player/Equipment.js'
import { restore } from '../src/core/workshopState.js'
import { initial } from '../src/inventory/survival.js'
import { exportSave, importSave } from '../src/core/SaveSystem.js'
import { figures, SHELF, miniature, collect, toggleExhibit, syncShelf, secrets } from '../src/collection/Figures.js'
import { blocks, structure, solid } from '../src/workshop/modules.js'
import { Visibility } from '../src/graphics/Visibility.js'
import { disposeOwned } from '../src/core/resources.js'

const shelf = {x:0,y:0,z:6,k:SHELF,r:0,last:0,store:Array(11).fill(0)}
function game() {
  const s = {x:0,y:0,z:9,dir:0,yaw:0,pitch:.24,zoom:6,time:0,jet:false,
    gems:[],stars:[],loot:[],rescue:false,fuel:1,maker:restore()}
  s.bag = initial(s)
  return s
}
function signature(body) {
  const keys = []
  body.traverseVisible(o=>{if (o.isMesh) keys.push(o.geometry.id+'-'+o.material.id)})
  return keys.join(',')
}

test('Quatro visuais por espaço produzem 256 aparências distintas, sem recriar malhas',()=>{
  assert.deepEqual(slots.map(row=>row.length-1),[4,4,4,4])
  const player=duck(new Scene()), apply=wardrobe(player)
  const looks=new Set(), original=signature(player.body)
  for (let k=0;k<256;k++) {
    apply([k%4,(k>>2)%4,(k>>4)%4,(k>>6)%4])
    looks.add(signature(player.body))
  }
  assert.equal(looks.size,256)
  apply([0,0,0,0])
  assert.equal(signature(player.body),original)
})
test('A mochila visual deixa espaço no buggy e reaparece ao desembarcar',()=>{
  const player=duck(new Scene()), apply=wardrobe(player), outfit=[1,2,3,1]
  apply(outfit)
  const normal=signature(player.body)
  apply(outfit,true)
  const seated=signature(player.body)
  assert.notEqual(seated,normal)
  apply([1,2,0,1])
  assert.equal(signature(player.body),seated)
  apply(outfit)
  assert.equal(signature(player.body),normal)
})
test('Dez segredos com pistas próprias, coleta por proximidade e uma gravação por peça',()=>{
  const map={visibility:new Visibility(),solids:[],pickupSites:[]}, s=game()
  let saves=0
  const hunt=secrets(new Scene(),map,{ding(){},toast(){},save(){saves++}})
  const none={best:5.4,near:null}
  assert.equal(new Set(figures.map(f=>f.hint)).size,10)
  assert.equal(map.solids.length,0)
  assert.equal(map.pickupSites.length,10)
  const models = [...map.visibility.groups.keys()]
  assert.equal(models.length,10)
  for(const f of figures){
    Object.assign(s,{x:f.x,z:f.z+1.6,y:f.y+2})
    assert.equal(hunt.find(s,none).near,null)
    s.y=f.y
    assert.equal(hunt.find(s,none).near.id,f.id)
    hunt.take(s,f.id)
    hunt.take(s,f.id)
    assert.equal(hunt.find(s,none).near,null)
    assert.equal(models[f.id].visible,false)
  }
  assert.equal(saves,10)
  assert.deepEqual(s.maker.figures,figures.map(f=>f.id))
  hunt.reset(game())
  assert(models.every(o=>o.visible))
})
test('Prateleira acompanha a coleção, inclusive ao guardar, desmontar e reconstruir',()=>{
  const m=restore()
  assert.equal(blocks[SHELF][2],5)
  const display=structure(shelf)
  assert.equal(display.exhibits.length,10)
  assert.equal(solid(shelf)[0].halfX,solid({...shelf,r:1})[0].halfZ)
  assert.equal(structure(shelf,true).exhibits,undefined)
  assert(!collect(m,10))
  toggleExhibit(m,7)
  assert.deepEqual(m.stored,[])
  for(const f of figures) assert(collect(m,f.id))
  syncShelf(display,m)
  assert(display.exhibits.every(o=>o.visible))
  toggleExhibit(m,3)
  syncShelf(display,m)
  assert.equal(display.exhibits.filter(o=>o.visible).length,9)
  disposeOwned(display)
  const next=structure(shelf)
  syncShelf(next,m)
  assert(!next.exhibits[3].visible)
  toggleExhibit(m,3)
  syncShelf(next,m)
  assert(next.exhibits.every(o=>o.visible))
})
test('Desmontar não descarta os modelos compartilhados pelo mapa e pelo álbum',()=>{
  const display=structure(shelf), fig=miniature(0)
  let disposed=0
  assert.equal(display.exhibits[0].geometry,fig.geometry)
  const record=()=>disposed++
  for(const res of [fig.geometry,fig.material]) res.addEventListener('dispose',record)
  disposeOwned(display)
  for(const res of [fig.geometry,fig.material]) res.removeEventListener('dispose',record)
  assert.equal(disposed,0)
})
test('O JSON da 1.6.1 preserva prateleira, seleção e visual',()=>{
  const s=game()
  Object.assign(s.maker,{outfit:[3,2,0,1],figures:[8,0,3],stored:[0],base:[shelf]})
  const file=exportSave(s)
  assert.equal(JSON.parse(file).gameVersion,'1.6.1')
  assert.deepEqual(importSave(file).maker,s.maker)
})
test('A edição Veículos migra com a aparência original, mantendo a garagem e os pets',()=>{
  const s=game()
  Object.assign(s.maker,{gear:[6,7],friends:[0,1],pet:0,vehicle:6})
  for(const prop of ['outfit','figures','stored']) delete s.maker[prop]
  const file=JSON.parse(exportSave(s))
  file.version=10
  file.gameVersion='0.8.0-veiculos'
  const m=importSave(JSON.stringify(file)).maker
  assert.deepEqual(m,{...s.maker,outfit:[0,0,0,0],figures:[],stored:[]})
})
test('Importação rejeita opções inválidas, duplicatas e miniaturas não coletadas',()=>{
  for(const patch of [{outfit:[0,0,0]},{outfit:[2,3,0,4]},{outfit:[0,1.2,1,2]},
     {figures:[0,0]},{figures:[10]},{figures:[2],stored:[3]},{figures:[2],stored:[2,2]}]) {
    assert.throws(()=>restore(patch))
  }
})
