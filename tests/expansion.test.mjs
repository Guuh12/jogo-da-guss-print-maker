import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { EDGE, islets, SEA, ground, surface, plots, onPlot, onPad, ship } from '../src/world/terrain.js'
import { supplies, initial } from '../src/inventory/survival.js'
import { buildIslets } from '../src/world/Islets.js'
import { Visibility } from '../src/graphics/Visibility.js'
import { collisionWorld } from '../src/world/physics.js'
import { newStory, veins, MOON_EDGE, extract, restoreStory } from '../src/story/StoryData.js'
import { footprints, constrainMoon, lunarBase } from '../src/story/LunarBase.js'
import { lunarFloor } from '../src/story/Moon.js'
import { restore } from '../src/core/workshopState.js'
import { importSave, exportSave, SaveSystem } from '../src/core/SaveSystem.js'
import { disposeOwned } from '../src/core/resources.js'

const moon=()=>({...newStory(),completed:true,lunar:true,found:31,installed:31})
const player=()=>({
  x:0,y:0,z:9,dir:0,yaw:0,pitch:.26,zoom:6.1,time:50,jet:false,fuel:1,
  gems:[],stars:[],loot:[],rescue:false,maker:restore(),story:moon()
})

test('A faixa nova tem terra em ambas as ilhotas e mar antes da divisa',()=>{
  assert(EDGE>114 && EDGE<=114*1.08)
  assert.equal(islets.length,2)
  for(const {x,z} of islets){
    const r=Math.hypot(x,z)
    assert(ground(x*107/r,z*107/r)>SEA)
    assert(ground(x*EDGE/r,z*EDGE/r)<SEA)
  }
})

test('As clareiras de construção ficam lisas, secas e fora do vale da oficina',()=>{
  assert.equal(plots.length,6)
  for(const p of plots){
    assert(onPlot(p.x,p.z) && onPad(p.x,p.z))
    assert(ground(p.x,p.z)>SEA+0.8)
    for(let dx=-4;dx<=4;dx+=2) for(let dz=-4;dz<=4;dz+=2)
      assert(Math.abs(ground(p.x+dx,p.z+dz)-p.y)<0.08)
  }
  assert(Math.hypot(ship.x,ship.z)>9)
  assert(ground(-3.3,18)<-1.8)
  assert(ground(0,18)<SEA+0.6)
})

test('Farol e Arco têm colisão. É possível atravessar o vão e pegar todos os recursos',()=>{
  const scene=new Scene(),solids=[],visibility=new Visibility()
  buildIslets(scene,visibility,solids)
  assert.equal(visibility.groups.size,2)
  const world=collisionWorld({obstacles:[],solids},{x:0,z:0},[])
  const clear=(x,z)=>world.clearAt({x,z,y:surface(x,z)})
  const [f,a]=islets
  assert(!clear(f.x,f.z))
  assert(!clear(a.x+2.86,a.z))
  const walker={x:a.x,z:a.z+7.8,y:surface(a.x,a.z+7.8)}
  for(let i=0;i<240;i++)world.advance(walker,0,-.05,-.2,.01,true)
  assert(walker.z<a.z-4)
  const added=supplies.slice(98)
  assert.deepEqual(added.map(p=>p.type),[7,2,1,7,2,1])
  for(const {x,y,z} of added){
    assert.equal(y,ground(x,z))
    assert(y>SEA && clear(x,z))
  }
  const swimmer={x:f.x,z:f.z,y:SEA-.48}
  world.restore(swimmer)
  assert(clear(swimmer.x,swimmer.z))
  disposeOwned(scene)
})

test('O backup da 1.6 preserva os oito prazos ao liberar os dois novos veios',()=>{
  const s=player()
  const timers=[23.1,0,30,44,20,0,1,9]
  s.story.cooldowns=timers
  const before=JSON.parse(exportSave(s))
  before.gameVersion='1.6'
  const key='guss.makerverse.save.v1.6.backup'
  const data=new Map([[key,JSON.stringify(before)]])
  const loaded=new SaveSystem(()=>({getItem:k=>data.get(k)??null})).load()
  assert.deepEqual(loaded.story.cooldowns,[...timers,0,0])
  assert.equal(data.get(key),JSON.stringify(before))
  assert.throws(()=>restoreStory({...moon(),cooldowns:Array(9).fill(0)}))
  for(const id of [8,9]){
    assert(extract(loaded.story,id))
    assert(!extract(loaded.story,id))
  }
  assert.equal(loaded.story.gold,4)
  assert.deepEqual(importSave(exportSave(loaded)),loaded)
})

test('Jogador, buggy, construção e expedição podem ser salvos além dos limites antigos',()=>{
  const s=player()
  const x=109,z=0
  Object.assign(s,{x,y:surface(x,z),z})
  s.story.mx=27.9
  s.story.mz=0
  s.bag=initial(s)
  s.bag.timers.p103=80
  Object.assign(s.maker,{gear:[7],vehicle:7,parked:{x,z,dir:0},
    base:[{k:0,r:0,x:101,y:ground(101,35),z:35,last:1,store:Array(11).fill(0)}]})
  assert.deepEqual(importSave(exportSave(s)),s)
  assert.throws(()=>importSave(exportSave({...s,x:EDGE+1})))
  assert.throws(()=>restoreStory({...s.story,mx:MOON_EDGE+.1}))
})

test('Saves dentro das estruturas lunares voltam para o piso livre mais próximo',()=>{
  for(const {x,z,r} of footprints){
    const q={mx:x,mz:z}
    constrainMoon(q)
    assert(Math.hypot(x-q.mx,z-q.mz)>=r-1e-6)
    const copy={...q}
    constrainMoon(q)
    assert.deepEqual(q,copy)
  }
  const q={mx:33,mz:-21}
  constrainMoon(q)
  assert(Math.abs(Math.hypot(q.mx,q.mz)-MOON_EDGE)<1e-5)
})

test('Da chegada há caminhos até a impressora, a plataforma e os dez veios',()=>{
  assert.equal(veins.length,10)
  assert(MOON_EDGE>26 && MOON_EDGE<=26*1.08)
  assert(veins.slice(8).every(p=>Math.hypot(...p)>26))
  const queue=[[0,6]], seen=new Set(['0,6'])
  for(const [x,z] of queue) {
    for(const [dx,dz] of [[1,0],[-1,0],[0,-1],[0,1]]){
      const a=x+dx,b=z+dz,key=[a,b].join()
      if(seen.has(key))continue
      const q={mx:x+.5*dx,mz:z+.5*dz}
      constrainMoon(q)
      if(q.mx!==x+.5*dx || q.mz!==z+.5*dz)continue
      q.mx=a;q.mz=b
      constrainMoon(q)
      if(q.mx!==a || q.mz!==b)continue
      queue.push([a,b])
      seen.add(key)
    }
  }
  for(const point of [[0,3],[-4,21],...veins])assert(seen.has(point.join()),point.join())
})

test('A estação agrupa partes fixas e movimenta somente a antena',()=>{
  const scene=new Scene()
  const update=lunarBase(scene,lunarFloor)
  assert.equal(scene.children.length,2)
  const [base,dish]=scene.children
  assert.equal(base.children.length,2)
  assert.equal(dish.children.length,2)
  update(0)
  const angle=dish.rotation.y
  update(2)
  assert.notEqual(dish.rotation.y,angle)
  assert.equal(base.rotation.y,0)
  disposeOwned(scene)
})
