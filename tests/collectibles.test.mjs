import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Group } from 'three'
import { collisionWorld } from '../src/world/physics.js'
import { canDrive, safeExit, steer, resetMotion, BOARD, BUGGY, rideHeight } from '../src/vehicles/Drive.js'
import { provisions } from '../src/player/swim.js'
import { supplies, initial } from '../src/inventory/survival.js'
import { encounters } from '../src/companions/Creature.js'
import { secrets, figures } from '../src/collection/Figures.js'
import { caches, species } from '../src/companions/companions.js'
import { pickups } from '../src/world/expedition.js'
import { Visibility } from '../src/graphics/Visibility.js'
import { restore } from '../src/core/workshopState.js'
import { disposeOwned } from '../src/core/resources.js'

const station = {x:-4.6, z:1}
test('Itens de coleta reservam espaço para construção sem entrar na grade de colisão', () => {
  const scene = new Scene()
  const map = {visibility:new Visibility(), solids:[], pickupSites:[]}
  provisions(scene,map)
  encounters(scene,map,{station,pickups,shadow:()=>new Group()})
  secrets(scene,map,{})
  assert.equal(map.solids.length,0)
  const points = [...supplies, ...figures, ...caches,
    ...species.filter(o=>o.plant).map(({plant:[x,z]})=>({x,z}))]
  assert.equal(map.pickupSites.length,points.length)
  for(const {x,z} of points) assert(map.pickupSites.some(p=>p.x===x && p.z===z))
  disposeOwned(scene,true)
})

test('O hoverboard e o buggy atravessam os itens e param na parede', () => {
  const crystal = {position:{x:0, y:0, z:0}, visible:true}
  const map = {obstacles:[], crystals:[crystal], pickupSites:[{x:0,z:0,r:.78}],
    solids:[{x:0,z:5,bottom:-2,top:6,r:0,halfX:6,halfZ:.15}]}
  const physics = collisionWorld(map,station,[])
  for (const id of [BOARD, BUGGY]) {
    const s = {x:0, z:-4, dir:0, yaw:0, fuel:1, gems:[], stars:[], loot:[],
      maker:restore({gear:[id], vehicle:id, ride:id})}
    s.bag=initial(s)
    s.y=rideHeight(s,id)
    const m={}
    resetMotion(m)
    assert(canDrive({x:0,z:0,dir:0},id,physics))
    assert(safeExit({x:0,z:0,dir:0},id,physics))
    for(let n=0; n<130; n++) steer(s,m,physics,.01,0,1,0)
    assert(s.z>2.5 && s.z<4)
    assert.equal(m.speed,0)
    assert.equal(crystal.visible,true)
  }
})
