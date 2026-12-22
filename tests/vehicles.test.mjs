import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Box3 } from 'three'
import { rayHeight, rideHeight, suspension, canDrive, safeExit, walkablePath, transfer, steer, radius, resetMotion, BOARD, BUGGY } from '../src/vehicles/Drive.js'
import { restore } from '../src/core/workshopState.js'
import { ground, surface, SEA } from '../src/world/terrain.js'
import { initial } from '../src/inventory/survival.js'
import { collisionWorld } from '../src/world/physics.js'
import { recipeState, extrude, enqueue } from '../src/workshop/Recipes.js'
import { exportSave, importSave } from '../src/core/SaveSystem.js'
import { Creature } from '../src/companions/Creature.js'
import { printGeometry, sliceWidths } from '../src/workshop/PrintStudio.js'

function game(){
  const s={x:0,z:0,y:0,dir:0,yaw:0,pitch:.25,time:0,zoom:6,fuel:1,
    jet:false,rescue:false,gems:[],stars:[],loot:[],maker:restore()}
  s.bag=initial(s)
  return s
}
function world(solids=[]){
  return collisionWorld({obstacles:[],crystals:[],stars:[],solids},{x:40,z:40},[])
}
const wall=(x,z,halfX,halfZ)=>({x,z,halfX,halfZ,bottom:-3,top:6,r:0})

test('Raio vertical reproduz a malha e a prancha fica a 60 cm da terra e da água',()=>{
  for(let i=0;i<1500;i++){
    const x=99*Math.sin(i*1.14),z=99*Math.cos(i*1.67)
    assert.ok(Math.abs(rayHeight(x,z)-ground(x,z))<1e-6)
    assert.ok(Math.abs(rideHeight({x,z},BOARD)-Math.max(ground(x,z),SEA)-.6)<1e-6)
  }
  const p={x:0,z:98,dir:0}
  assert.equal(canDrive(p,BUGGY,world()),false)
  assert.ok(canDrive(p,BOARD,world()))
  const exit=safeExit(p,BOARD,world())
  assert.ok(exit)
  assert.equal(exit.y,surface(exit.x,exit.z))
})

test('Suspensão independente segue o relevo das quatro rodas',()=>{
  const h=[]
  const y=suspension(23,21,.7,h)
  assert.equal(h.length,4)
  assert.ok(Math.max(...h)-Math.min(...h)>.02)
  assert.equal(y,h.reduce((a,b)=>a+b)/4)
})
test('O Hoverboard chega a 2,5 vezes a caminhada, consome carga e inclina ao virar',()=>{
  const s=game(),m={},physics=world()
  s.maker.ride=BOARD
  s.y=.6
  resetMotion(m)
  for(let n=0;n<100;n++) steer(s,m,physics,.01,0,1,0)
  assert.ok(Math.abs(m.speed-5.05*2.5)<.01)
  assert.ok(s.fuel<.96)
  steer(s,m,physics,.01,1,0,0)
  assert.ok(Math.abs(m.bank)>0)
})

test('Desembarque rejeita o caminho através de uma parede mesmo com destino livre',()=>{
  for (const id of [BOARD,BUGGY]){
    const s=game()
    const physics=world([wall(1.15,0,.04,5)])
    assert.equal(walkablePath(s,{x:3,z:0},physics),false)
    const exit=safeExit(s,id,physics)
    assert.ok(exit.x<0)
    assert.ok(physics.clearAt(exit))
    assert.ok(Math.hypot(exit.x,exit.z)>radius(id)+.69)
    const closed=world([wall(1.25,0,.1,3),wall(-1.25,0,.1,3),wall(0,1.25,3,.1),wall(0,-1.25,3,.1)])
    assert.equal(safeExit(s,id,closed),null)
  }
})

test('Movimento dos veículos respeita a largura do chassi e bloqueia paredes finas',()=>{
  for (const id of [BOARD,BUGGY]){
    const s=game(),m={}
    s.maker.ride=id
    s.y=rideHeight(s,id)
    resetMotion(m)
    const physics=world([wall(0,4,10,.03)])
    for(let n=0;n<300;n++) steer(s,m,physics,.01,0,1,0)
    assert.ok(s.z>1 && s.z+radius(id)<=4)
    assert.ok(safeExit(s,id,physics))
  }
})

test('Desbloqueios e consumo único das bobinas, incluindo extrusão automática',()=>{
  const s=game()
  s.bag.units[4]=6
  s.bag.units[3]=2
  assert.equal(enqueue(s,BOARD),false)
  s.maker.level=2
  assert.ok(recipeState(s,BUGGY).locked)
  assert.ok(enqueue(s,BOARD))
  assert.equal(s.bag.units[4],3)
  assert.equal(enqueue(s,BOARD),false)
  s.maker.level=3
  assert.ok(extrude(s,6))
  assert.equal(s.bag.units[3],0)
  assert.equal(s.maker.rolls[6],1)
  assert.ok(enqueue(s,BUGGY))
  assert.equal(s.bag.units[4],0)
  assert.equal(s.maker.rolls[6],0)
  assert.deepEqual(importSave(exportSave(s)).maker.queue,[{id:6,left:7},{id:7,left:10}])
})

test('Com material insuficiente o buggy não consome a primeira bobina',()=>{
  const s=game()
  s.maker.level=3
  s.maker.rolls[6]=1
  s.bag.units[4]=2
  const before=structuredClone(s)
  assert.equal(enqueue(s,BUGGY),false)
  assert.deepEqual(s,before)
})
test('Porta-malas independente de 16 pilhas, retirada parcial e restauração',()=>{
  const s=game()
  s.maker.gear=[7]
  s.maker.vehicle=7
  s.maker.parked={x:3,z:4,dir:0}
  for(let n=0;n<16;n++){
    for(let i=0;i<8;i++){
      s.bag.units[7]=8
      assert.equal(transfer(s,7),8)
    }
  }
  s.bag.units[7]=3
  assert.equal(transfer(s,7),0)
  const restored=importSave(exportSave(s))
  assert.deepEqual(restored.maker,s.maker)
  assert.equal(transfer(restored,2,true),5)
  assert.equal(restored.maker.trunk[2].count,59)
  assert.equal(restored.bag.units[7],8)
  assert.equal(transfer(restored,2,true),0)
  assert.equal(restored.maker.cargo.filter(Boolean).length,0)
})

test('Migrar a 0.9 preserva filamentos e companheiro, recusando estados de veículo inválidos',()=>{
  const m=restore({rolls:[1,2,3,4,5,6],friends:[1],pet:1})
  assert.deepEqual(m.rolls,[1,2,3,4,5,6,0])
  assert.equal(m.pet,1)
  for(const data of [{ride:7,vehicle:7},{gear:[7],vehicle:7,parked:{x:150,z:10,dir:0}},
    {trunk:[null]},{gear:[7],trunk:Array(16).fill({item:4,count:65})},
    {gear:[7],vehicle:7,ride:7,parked:{x:0,z:0,dir:0}}])
    assert.throws(()=>restore(data))
})
test('Os dois novos hologramas cabem na mesa e possuem 36 camadas',()=>{
  for(const id of [BOARD,BUGGY]){
    const {part,height}=printGeometry(id,0xeeeeee)
    const box=new Box3().setFromObject(part)
    assert.ok(Math.abs(box.min.y-.495)<1e-5 && box.max.x<.94 && box.min.x>-.94)
    const widths=sliceWidths(part,height)
    assert.equal(widths.length,36)
    assert.ok(widths.every(w=>w>0))
  }
})
test('Os seis pets acompanham os passos sem copiar a altitude do salto ou do jato',()=>{
  const s=game()
  for(let id=0;id<6;id++){
    const creature=new Creature(id,new Scene(),{track(){}},{x:0,z:0})
    s.maker.friends=[id];s.maker.pet=id;s.y=0;s.x=0
    creature.update(s,.016,world())
    const start=creature.position.clone()
    s.y=19
    creature.update(s,.016,world())
    assert.equal(creature.position.y,start.y)
    for(let n=0;n<60;n++){
      s.x+=.06
      creature.update(s,.016,world())
      const {x,y,z}=creature.position
      assert.equal(y,ground(x,z))
    }
    assert.ok(creature.position.x>start.x+2)
  }
})
