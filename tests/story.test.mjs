import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {parts,newStory,install,recover,restoreStory,has,total,extract,forge,objective,dock,veins} from '../src/story/StoryData.js'
import {starship} from '../src/story/Starship.js'
import {gravity,lunarFloor} from '../src/story/Moon.js'
import {encounter,sites} from '../src/story/Ruins.js'
import {ship,SEA,ground,regionAt,volcano,surface} from '../src/world/terrain.js'
import {restore} from '../src/core/workshopState.js'
import {initial} from '../src/inventory/survival.js'
import {collisionWorld} from '../src/world/physics.js'
import {disposeOwned} from '../src/core/resources.js'
import {importSave,exportSave,SaveSystem} from '../src/core/SaveSystem.js'

const player=()=>{
  const s={x:-17,z:-9.7,y:.6,dir:3.14,yaw:0,pitch:.24,zoom:6.1,time:0,
    jet:false,gems:[],loot:[],stars:[],fuel:1,rescue:false,maker:restore()}
  s.bag=initial(s)
  return s
}
test('A versão 0.9.1 migra os visuais e a coleção sem exigir dados da campanha',()=>{
  const s=player()
  s.maker.outfit=[1,3,1,2]
  s.maker.figures=[2,5]
  const f=JSON.parse(exportSave(s))
  f.version=11;f.gameVersion='0.9.1'
  const saves=new SaveSystem(()=>({getItem:k=>k==='guss.makerverse.save.v9.1'?JSON.stringify(f):null}))
  assert.deepEqual(saves.load(),s)
  s.story=newStory()
  assert.deepEqual(importSave(exportSave(s)),s)
})
test('A partida nova já aponta para a Ruína A',()=>{
  const q=newStory()
  assert.equal(q.target,0)
  assert.equal(objective(q).name,'Ruína A')
  assert.equal(objective(q).region,'Floresta Cristalina')
})
test('Coleta, rastreio e montagem em qualquer ordem sem duplicar peças',()=>{
  const q=newStory()
  assert.equal(install(q,0),false)
  for(const id of [2,0,4,1,3]){
    assert(recover(q,id))
    assert(!recover(q,id))
    assert(has(q.found,id))
  }
  assert.equal(objective(q),dock)
  for(const id of [1,4,3,0,2]){
    assert(install(q,id))
    assert(!install(q,id))
  }
  assert.equal(total(q.installed),5)
  assert.equal(q.completed,false)
  assert.deepEqual(restoreStory(q),q)
})
test('Progresso incompleto não permite Lua, peças inexistentes ou filamento',()=>{
  for(const bad of [{found:32},{target:5},{installed:1},{completed:true},{lunar:true},
    {mx:-40},{mz:Infinity},{gear:2},{gold:1},{cooldowns:[0]}, {cooldowns:veins.map(()=>-1)}]){
    assert.throws(()=>importSave(exportSave({...player(),story:{...newStory(),...bad}})))
  }
})
test('A oficina desconta ouro, os veios não duplicam e o JSON mantém a expedição',()=>{
  const q={...newStory(),found:31,installed:31,completed:true,lunar:true,mx:4,mz:-5}
  assert(gravity>0&&gravity<19/3)
  assert(!forge(q,0))
  for(let i=0;i<4;i++){
    assert(extract(q,i))
    assert(!extract(q,i))
    assert(Number.isFinite(lunarFloor(...veins[i])))
  }
  assert(forge(q,1))
  assert(!forge(q,1))
  assert(forge(q,0))
  assert.equal(q.gold,0)
  assert.equal(q.gear,3)
  assert.deepEqual(importSave(exportSave({...player(),story:q})).story,q)
})
test('A restauração troca fisicamente cada módulo e nivela o casco',()=>{
  const scene=new T.Scene(),ship=starship(scene,true)
  const visible=()=>ship.hull.children.filter(o=>o.visible)
  const before=visible()
  for(let i=0;i<5;i++){
    ship.repair((1<<(i+1))-1)
    assert.equal(visible().filter(o=>!before.includes(o)).length,i+1)
  }
  assert.equal(Math.abs(ship.hull.rotation.z),0)
  ship.repair(0)
  assert.deepEqual(visible(),before)
  disposeOwned(scene)
})
test('Os cinco destinos são acessíveis pelo chão ou água sem salto, jato ou traje',async()=>{
  globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
  const {World,station,islands}=await import('../src/world/world.js')
  const scene=new T.Scene(),map=World(scene)
  sites(scene,map)
  const physics=collisionWorld(map,station,islands)
  assert.equal(encounter(player()),-1)
  assert.deepEqual(parts.map(p=>regionAt(p.x,p.z)),[0,2,1,5,3])
  assert(parts[3].y<SEA-5)
  assert(volcano(parts[4].x,parts[4].z)<10)
  // Flood fill de centros livres. Confirma os caminhos obtidos em passos de 5 cm
  // com o mesmo resolvedor de colisão usado pelo personagem.
  const key=(x,z)=>x+z*256
  const start={x:ship.x,z:ship.z+6}
  const seen=new Set([key(start.x,start.z)]),queue=[start],ends=new Map()
  for(let n=0;n<queue.length&&ends.size<5;n++){
    const point=queue[n]
    const id=encounter({...point,y:surface(point.x,point.z)})
    if(id!==null&&id>=0&&!ends.has(id))ends.set(id,point)
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const x=point.x+dx,z=point.z+dz
      if(seen.has(key(x,z))||Math.hypot(x,z)>104)continue
      const clear=(a,b)=>physics.clearAt({x:a,z:b,y:surface(a,b)},.8,2.45)
      if(!clear(x,z)||!clear(x-dx*.5,z-dz*.5))continue
      seen.add(key(x,z));queue.push({x,z,prev:point})
    }
  }
  assert.equal(ends.size,5)
  for(const [id,end] of ends){
    const path=[]
    for(let dest=end;dest.prev;dest=dest.prev)path.unshift(dest)
    const g={...start,y:ground(start.x,start.z)}
    for(const p of path){
      const dx=(p.x-g.x)/20,dz=(p.z-g.z)/20
      for(let k=0;k<20;k++)physics.advance(g,dx,dz,-.2,.01,true)
      assert(Math.hypot(g.x-p.x,g.z-p.z)<.01,parts[id].region)
    }
    assert.equal(encounter(g),id)
  }
  disposeOwned(scene,true)
  delete globalThis.document
})
