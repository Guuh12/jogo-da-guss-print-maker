import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, PlaneGeometry, Vector3, Group } from 'three'
import { Player } from '../src/player/Player.js'
import { CameraRig } from '../src/graphics/CameraRig.js'
import { collisionWorld } from '../src/world/physics.js'
import { groundPatches } from '../src/graphics/SurfaceCulling.js'
import { Visibility } from '../src/graphics/Visibility.js'
import { initial } from '../src/inventory/survival.js'
import { restore } from '../src/core/workshopState.js'
import { newStory } from '../src/story/StoryData.js'
import { SaveSystem, exportSave, importSave, SAVE_KEY } from '../src/core/SaveSystem.js'

const station = {x:55,z:55}
const physics = (...solids) => collisionWorld({obstacles:[],solids}, station, [])
const wall = z => ({x:0,z,bottom:-2,top:8,r:0,halfX:6,halfZ:.04})

function spawn() {
  const s = {x:0,y:0,z:0,pitch:.245,yaw:0,dir:0,zoom:6.1,time:0,fuel:1,
    jet:false,rescue:false,gems:[],stars:[],loot:[],maker:restore(),story:newStory()}
  s.bag = initial(s)
  return s
}

test('Aceleração e parada curta em 30, 60 e 120 Hz', () => {
  const runs = [30,60,120].map(hz => {
    const s = spawn(), keys = new Set(['KeyD']), world = physics()
    const {move,motion} = Player(keys,()=>{},()=>{})
    const frame = () => move(s,world,1/hz,0,0,null)
    frame()
    assert(motion.vx > 0 && motion.vx < 3)
    for(let i=1;i<hz;i++) frame()
    assert(Math.abs(motion.vx-5.05)<.01)
    const at = s.x
    keys.clear()
    for(let i=0;i<hz/2;i++) frame()
    assert.equal(motion.vx,0)
    assert(s.x-at < .16 && s.x > at)
    return s.x
  })
  assert(Math.max(...runs)-Math.min(...runs)<.025)
})

test('Paredes interrompem passos e corrida mesmo em um quadro longo',()=>{
  const s = spawn(), world = physics(wall(2))
  world.advance(s,0,6,0,.1,true)
  assert(s.z > 1 && s.z < 1.31)
  const {move,motion} = Player(new Set(['KeyS','ShiftLeft']),()=>{},()=>{})
  for(let i=0;i<90;i++) move(s,world,1/60,0,0,null)
  assert(motion.blocked)
  assert.equal(motion.sprinting,false)
  assert(motion.step < .001 && motion.moving < .001)
  assert.equal(s.bag.energy,100)
})

test('O braço da câmera respeita o cenário e recupera o zoom manual aos poucos',()=>{
  const s = spawn(), cam = new PerspectiveCamera(59,16/9,.08,305)
  const rig = CameraRig(cam,station), m = {airTilt:0,grounded:true,impact:0}
  const clear = physics(), blocked = physics(wall(5))
  const step = world => rig.update(s,m,1/60,false,false,world)
  step(clear)
  const initial = cam.position.z
  step(blocked)
  const short = cam.position.z
  assert(short < 4.96 && short > 4)
  step(clear)
  assert(cam.position.z>short && cam.position.z<initial)
  for(let i=0;i<120;i++) step(clear)
  assert(Math.abs(cam.position.z-initial)<.001)
  assert.equal(s.zoom,6.1)
  s.yaw = Math.PI
  for(let i=0;i<60;i++) {
    step(clear)
    assert(Math.hypot(cam.position.x,cam.position.z)>5.7)
  }
  assert(cam.position.z < -5.7)
})

test('Terreno distante conserva toda a borda, a orientação e a área da malha',()=>{
  const g = new PlaneGeometry(16,16,16,16).rotateX(-Math.PI/2)
  const surface = groundPatches(g,16), patch = surface.patches[0]
  const far = patch.far, ids = new Set(far)
  assert(far.length < patch.indices.length*.5)
  for(let i=0;i<=16;i++) for(const id of [i,272+i,i*17,i*17+16]) assert(ids.has(id))
  let area=0
  for(let i=0;i<far.length;i+=3){
    const [a,b,c] = Array.from(far.slice(i,i+3),id=>new Vector3().fromBufferAttribute(g.attributes.position,id))
    const delta = b.sub(a).cross(c.sub(a)).y/2
    assert(delta>0)
    area += delta
  }
  assert.equal(area,256)
  const show = z=>surface.update({intersectsBox:()=>true},{position:new Vector3(0,0,z)},1)
  show(50)
  assert.equal(g.drawRange.count,far.length)
  show(42)
  assert(patch.coarse)
  show(38)
  assert(!patch.coarse)
  show(42)
  assert.equal(g.drawRange.count,patch.indices.length)
  g.dispose()
})

test('Com câmera fixa os grupos móveis continuam visíveis ao se aproximar',()=>{
  const camera = new PerspectiveCamera(59,1,.08,305), visibility = new Visibility()
  const parent = new Group(), item = new Group()
  parent.add(item)
  item.position.z=-50
  visibility.track(item,1,15)
  visibility.update(camera,1)
  assert.equal(item.parent.visible,false)
  item.position.z=-5
  visibility.update(camera,1)
  assert.equal(item.parent.visible,true)
})

test('A edição 1.6.1 preserva o save 1.0 e recupera a cópia de segurança antiga',()=>{
  const s = spawn()
  Object.assign(s.story,{found:31,installed:31,completed:true,gear:1,gold:7,target:-1})
  const data = JSON.parse(exportSave(s))
  data.gameVersion='1.0'
  data.version=12
  const key='guss.makerverse.save.v1.0'
  const raw=JSON.stringify(data)
  const db=new Map([[key,raw],[key+'.backup',raw]])
  const save = new SaveSystem(()=>({getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)}))
  assert.deepEqual(save.load().story,s.story)
  db.set(key,'{')
  const recovered = save.load()
  assert.deepEqual(recovered.story,s.story)
  assert(save.commit(recovered))
  assert.equal(db.get(key+'.backup'),raw)
  assert.equal(JSON.parse(db.get(SAVE_KEY)).gameVersion,'1.6.1')
  assert.deepEqual(importSave(db.get(SAVE_KEY)).story,s.story)
})
