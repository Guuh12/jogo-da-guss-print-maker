import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { wardrobe } from '../src/player/Equipment.js'
import { duck, bakeStatic, box, light } from '../src/graphics/models.js'
import { groundPatches, grassPatches } from '../src/graphics/SurfaceCulling.js'
import { Resolution } from '../src/graphics/Resolution.js'
import { disposeOwned } from '../src/core/resources.js'

test('Criar o mundo depois do provador não aplica o recorte do cenário ao Guss', async () => {
  const context = { createRadialGradient:()=>({addColorStop(){}}), fillRect(){} }
  globalThis.document = {createElement:()=>({getContext:()=>context})}
  try {
    const { World } = await import('../src/world/world.js')
    const scene = new T.Scene(), player = duck(scene)
    const apply = wardrobe(player)
    apply([1,2,3,1])
    const before = new Map()
    player.body.traverse(o=>{if(o.isMesh) before.set(o,o.material)})
    const map = World(scene)
    assert(before.size>20)
    for(const [part, material] of before) assert.equal(part.material,material)
    const scenery=scene.getObjectByName('Cenário')
    assert(scenery && !scenery.getObjectById(player.head.id))
    let cuts=0
    scenery.traverse(o=>{if(o.isMesh && o.material.onBeforeCompile.toString().includes('gussCenter')) cuts++})
    assert(cuts>0)
    assert(scene.fog.isFogExp2)
    assert.equal(map.visibility.surfaces.length,2)
    const cam=new T.PerspectiveCamera(59,16/9,.08,305)
    for(const [x,y,z] of [[0,4,14],[-48,10,-36],[55,6,30],[-53,20,66],[60,8,-40],[0,4,14]]) {
      cam.position.set(x,y,z)
      cam.lookAt(x,1,z-12)
      cam.updateMatrixWorld()
      map.visibility.update(cam,1.25)
      map.update(cam,1,{x,y,z,time:1,bag:{timers:{}}},1/60,false)
      map.update(cam,1.04,{x,y,z,time:1.04,bag:{timers:{}}},.04,true)
      const ground=map.visibility.surfaces[1].geometry
      assert(ground.drawRange.count>0 && ground.drawRange.count < ground.index.count)
    }
    disposeOwned(scene,true)
  } finally {
    delete globalThis.document
  }
})

test('Setores de terreno conservam a diagonal, as bordas e cada triângulo original',()=>{
  const side=35, geo=new T.PlaneGeometry(60,60,side,side)
  geo.rotateX(-Math.PI/2)
  const triples=a=>Array.from({length:a.length/3},(_,i)=>a.slice(i*3,i*3+3).join(',')).sort()
  const original=triples(geo.index.array)
  const cull=groundPatches(geo,side,16)
  const all={intersectsBox:()=>true}
  cull.update(all,{},1)
  assert.deepEqual(triples(geo.index.array),original)
  const stamp=geo.index.version
  cull.update(all,{},1)
  assert.equal(geo.index.version,stamp)
  cull.update({intersectsBox:b=>b.min.x>0},{},1)
  assert(geo.drawRange.count>0 && geo.drawRange.count<side*side*6)
  cull.update({intersectsBox:()=>false},{},1)
  assert.equal(geo.drawRange.count,0)
  cull.update(all,{},1)
  assert.deepEqual(triples(geo.index.array),original)
})
test('A vegetação reaparece ao voltar e mantém os índices usados pelo vento',()=>{
  const g=new T.BufferGeometry()
  const array=Array.from({length:24},(_,i)=>[i<12?0:90,i%3,0]).flat()
  g.setAttribute('position',new T.Float32BufferAttribute(array,3))
  const cull=grassPatches(g), all={intersectsBox:()=>true}
  for(const x of [0,90,0]) {
    cull.update(all,{position:new T.Vector3(x,2,0)},1)
    assert.equal(g.drawRange.count,12)
    assert.equal(g.index.getX(0),x===0?0:12)
  }
})
test('Objetos rígidos agrupados preservam as cores e separam luz de material fosco',()=>{
  const g=new T.Group()
  box(g,0xff0000,0,0,0,1,1,1)
  box(g,0x00ff00,1,0,0,1,1,1)
  box(g,light(0x00ffff),2,0,0,1,1,1)
  bakeStatic(g)
  assert.equal(g.children.length,2)
  const colors=g.children[0].geometry.attributes.color
  assert.equal(colors.getX(0),1)
  assert.equal(colors.getY(colors.count-1),1)
  assert(g.children[1].material.isMeshBasicMaterial)
})
test('A resolução reage a lentidão sustentada, ignora pausas e volta ao limite escolhido',()=>{
  const res=new Resolution()
  for(let i=0;i<100;i++) res.sample(16)
  res.sample(2400)
  assert.equal(res.ratio(1,1.25),1)
  for(let i=0;i<125;i++) res.sample(50)
  assert(res.ratio(1,1.25)<.8)
  assert(res.ratio(2,.55)>=.5)
  for(let i=0;i<1300;i++) res.sample(16)
  assert.equal(res.ratio(1,1.25),1)
  assert.equal(res.ratio(2,.72),.72)
  res.reset()
  assert.equal(res.ratio(2,2),2)
})
