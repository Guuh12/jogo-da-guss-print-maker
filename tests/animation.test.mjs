import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Scene, Vector3 } from 'three'
import { duck } from '../src/graphics/models.js'
import { Creature } from '../src/companions/Creature.js'
import { petMotion } from '../src/companions/PetMotion.js'
import { makeRovers } from '../src/vehicles/Rovers.js'
import { rayHeight, BOARD, BUGGY } from '../src/vehicles/Drive.js'
import { ground, SEA } from '../src/world/terrain.js'
import { restore } from '../src/core/workshopState.js'
import { initial } from '../src/inventory/survival.js'
import { exportSave, SaveSystem, SAVE_KEY } from '../src/core/SaveSystem.js'

const close=(a,b,tolerance=1e-6)=>assert(Math.abs(a-b)<tolerance,`${a} ≠ ${b}`)
function game(){
  const s={x:0,z:0,y:0,dir:0,yaw:0,pitch:.25,time:0,zoom:6,fuel:1,
    jet:false,rescue:false,gems:[],stars:[],loot:[],maker:restore()}
  s.bag=initial(s)
  return s
}
const creature=id=>new Creature(id,new Scene(),{track(){}},{x:0,z:0})

test('Cada passada alterna o apoio e a corrida aumenta a altura da bota',()=>{
  const g=duck(new Scene())
  const pose=(step,pace)=>g.animate(2,step,1,false,false,false,0,0,0,0,0,0,0,-1,pace)
  const [left,right]=g.limbs.map(l=>l.leg)
  pose(0,5)
  close(left.position.y,.464)
  const walk=right.position.y
  assert(walk>.464)
  pose(0,8.6)
  assert(right.position.y>walk)
  pose(Math.PI,8.6)
  close(right.position.y,.464)
  close(right.rotation.x,0)
  assert(left.position.y>walk)
  pose(Math.PI/2,5)
  assert(right.position.z>0 && g.limbs[1].arm.rotation.x>0)
})

test('A pose de salto é gradual e o repouso não conserva nado, jato ou direção',()=>{
  const g=duck(new Scene())
  const idle=()=>g.animate(1,0,0,false,false,false,0,0,0,0,0,0,0)
  const snapshot=()=>[g.body,g.head,g.torso,...g.limbs.flatMap(l=>[l.leg,l.arm])]
    .map(n=>{n.updateMatrix();return [...n.matrix.elements]})
  idle()
  const original=snapshot()
  const tilt=g.limbs[1].arm.rotation.z
  const jump=a=>g.animate(1,0,0,true,false,false,0,0,0,6,0,0,.18,-1,0,a)
  jump(.5)
  const mid=g.limbs[1].arm.rotation.z
  jump(1)
  assert(mid>tilt && g.limbs[1].arm.rotation.z>mid)
  g.animate(0,1,1,false,false,false,1,0,0,0,2,0,0)
  assert(g.limbs[0].leg.position.z<-.3)
  g.animate(0,1,1,true,true,true,0,0,0,8,2,0,0)
  assert(g.limbs.every(l=>l.fire.visible))
  for(const id of [6,7]) g.animate(1,0,0,false,false,false,0,0,0,0,0,.33,0,id,12)
  idle()
  assert(g.limbs.every(l=>!l.fire.visible))
  assert.deepEqual(snapshot(),original)
})

test('Os seis pets dormem sem deslizar e acordam no mesmo ponto',()=>{
  for(let id=0;id<6;id++){
    const c=creature(id), s=game()
    s.time=112-13*id
    c.update(s)
    const start=c.position.clone()
    assert(c.model.userData.eyes.scale.y<.1)
    s.time+=7.99
    c.update(s)
    close(start.distanceTo(c.position),0)
    s.time+=.02
    c.update(s)
    assert(start.distanceTo(c.position)<.01)
    s.time+=1
    c.update(s)
    assert(start.distanceTo(c.position)>.4)
  }
})

test('Patas diagonais alternam, acompanham o relevo e somem na água',()=>{
  const {model}=creature(0)
  const feet=model.userData.feet
  assert.equal(feet.length,4)
  model.position.set(0,ground(0,0),0)
  petMotion(model,0,1,0,1,0,false)
  for(const f of feet) close(f.position.y,f.userData.diagonal===1 ? .302 : .165)
  model.position.set(-17,ground(-17,14),14)
  model.rotation.y=.8
  petMotion(model,0,1,0,0,0,false)
  for(const foot of feet){
    const p=foot.getWorldPosition(new Vector3())
    close(p.y-.165,ground(p.x,p.z))
  }
  petMotion(model,0,1,0,1,0,true)
  assert(feet.every(f=>!f.visible))
})

test('As seis animações próprias reutilizam as mesmas malhas',()=>{
  const read=[
    d=>d.tail.rotation.y,d=>d.tail.rotation.x,d=>d.neck.position.z,
    d=>d.fins[0].rotation.z,d=>d.fins[0].rotation.x,d=>d.bubbles.position.y,
  ]
  for(let id=0;id<6;id++){
    const {model}=creature(id), data=model.userData
    const meshes=()=>{const ids=[];model.traverse(o=>{if(o.isMesh)ids.push(o.geometry.uuid)});return ids}
    const before=meshes()
    petMotion(model,id,0,0,1,0,false)
    const first=read[id](data)
    for(let i=1;i<=30;i++) petMotion(model,id,i/60,i/20,1,0,false)
    assert.notEqual(read[id](data),first)
    assert.deepEqual(meshes(),before)
  }
})

function driving(id){
  const s=game(), scene=new Scene(), body=new Group()
  const draw=makeRovers(scene), motion={speed:10,bank:.29}
  const [deck,buggy,...strips]=scene.children
  s.maker.ride=s.maker.vehicle=id
  const tick=(dt=1/60)=>{s.time+=dt;draw(s,body,motion,dt)}
  tick()
  return {s,body,deck,buggy,strips,tick,motion}
}
test('O hoverboard alinha o piloto e os rastros aos propulsores, até na água',()=>{
  const {s,body,deck,strips,tick}=driving(BOARD)
  s.z=92
  tick()
  close(deck.position.y,SEA+.6)
  s.z+=.3
  tick()
  close(body.quaternion.angleTo(deck.quaternion),0)
  close(body.position.distanceTo(deck.position),0)
  strips.forEach((strip,i)=>{
    assert(strip.visible)
    const pos=strip.geometry.attributes.position
    const center=new Vector3().fromBufferAttribute(pos,0)
      .lerp(new Vector3().fromBufferAttribute(pos,1),.5)
    close(center.distanceTo(deck.localToWorld(new Vector3(i ? .55 : -.55,-.115,-1.2))),0,1e-5)
  })
  s.maker.ride=-1
  tick()
  assert(!deck.visible && strips.every(t=>!t.visible))
  close(body.rotation.z,0)
})
test('Os rastros têm o mesmo comprimento a 30 e a 120 quadros por segundo',()=>{
  const length=hz=>{
    const {s,tick,strips}=driving(BOARD)
    for(let i=1;i<=hz;i++){s.z=10*i/hz;tick(1/hz)}
    const pos=strips[0].geometry.attributes.position
    return pos.getZ(0)-pos.getZ(pos.count-2)
  }
  const a=length(30), b=length(120)
  assert(a>3.6 && b>3.6)
  close(a,b,.15)
})

test('O buggy mantém as quatro rodas apoiadas e só gira com deslocamento',()=>{
  const {s,tick,buggy,body,motion}=driving(BUGGY)
  const [frame,...tires]=buggy.children
  assert.equal(tires.length,4)
  tick()
  close(tires[0].rotation.x,0)
  s.z+=.47
  tick()
  close(tires[0].rotation.x,1)
  tick(0)
  close(tires[0].rotation.x,1)
  close(tires[0].rotation.y,-motion.bank)
  close(tires[2].rotation.y,0)
  motion.speed=0
  s.x=-22;s.z=15;s.dir=1.2
  tick()
  for(const tire of tires) {
    const p=tire.getWorldPosition(new Vector3())
    close(p.y-.47,rayHeight(p.x,p.z))
  }
  close(body.position.distanceTo(frame.localToWorld(new Vector3(0,.827,-.06))),0)
})

test('Um backup da versão 1.3 tem prioridade sobre a 1.2 sem alterar o original',()=>{
  const s=game()
  s.maker.friends=[0,2]
  s.maker.pet=2
  s.maker.gear=[6,7]
  s.maker.vehicle=s.maker.ride=7
  const old=JSON.parse(exportSave(s))
  old.gameVersion='1.3'
  const key='guss.makerverse.save.v1.3', raw=JSON.stringify(old)
  const data=new Map([[key,'{'],[key+'.backup',raw],['guss.makerverse.save.v1.2',exportSave(game())]])
  const saves=new SaveSystem(()=>({getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}))
  const restored=saves.load()
  assert.equal(restored.maker.pet,2)
  assert.equal(restored.maker.ride,7)
  assert(saves.commit(restored))
  assert.equal(data.get(key+'.backup'),raw)
  assert.equal(JSON.parse(data.get(SAVE_KEY)).gameVersion,'1.6.1')
})
