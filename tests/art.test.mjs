import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {
  artDirection, brushTexture, depthTexture, skyMaterial, oceanMaterial, cascadeMaterial,
} from '../src/graphics/ArtDirection.js'
import { SEA, STEPS, elevations, surface, ground } from '../src/world/terrain.js'
import { atmosphere } from '../src/world/expedition.js'
import { disposeOwned } from '../src/core/resources.js'
import { CameraRig } from '../src/graphics/CameraRig.js'
import { collisionWorld } from '../src/world/physics.js'
import { initial } from '../src/inventory/survival.js'
import { restore } from '../src/core/workshopState.js'
import { newStory } from '../src/story/StoryData.js'
import { exportSave, importSave, SaveSystem, SAVE_KEY } from '../src/core/SaveSystem.js'

test('O mapa de profundidade segue o relevo sem alterar os vértices físicos',()=>{
  const before = elevations.slice()
  const texture = depthTexture()
  const {data,width,height}=texture.image
  assert.equal(width,STEPS+1)
  assert.equal(height,STEPS+1)
  assert.deepEqual(before,elevations)
  let wet=0,shore=0,dry=0
  for(let i=0;i<data.length;i++){
    const actual = data[i]*16/255-2
    const expected = T.MathUtils.clamp(SEA-before[i],-2,14)
    assert(Math.abs(actual-expected)<=8.001/255)
    if(expected>1) wet++
    else if(expected>-.2) shore++
    else dry++
  }
  assert(wet && shore && dry)
  texture.dispose()
})

test('O padrão visual independe da sequência aleatória de cada partida',()=>{
  const a=brushTexture(), b=brushTexture()
  assert.deepEqual(a.image.data,b.image.data)
  assert.equal(a.wrapS,T.RepeatWrapping)
  assert.equal(a.wrapT,T.RepeatWrapping)
  a.dispose()
  b.dispose()
})

test('Luz, tempestade e qualidade mudam sem substituir as texturas',()=>{
  const art=artDirection(), uniforms=art.uniforms
  const fog=new T.FogExp2(0x848eff,.012), s={x:2,z:3}
  const sample=(t,low=false)=>art.update(s,t,atmosphere(t,s.x,s.z),fog,.016,low)
  const brush=uniforms.brush.value
  sample(32.99)
  assert.equal(uniforms.cloudCover.value,0)
  sample(33.01,true)
  assert(uniforms.cloudCover.value>0 && uniforms.cloudCover.value<.1)
  assert.equal(uniforms.economy.value,true)
  sample(60)
  assert(uniforms.dusk.value>.99)
  sample(120)
  assert.equal(uniforms.day.value,0)
  assert(uniforms.lightRay.value.y<0)
  sample(240)
  assert.equal(uniforms.economy.value,false)
  assert.equal(uniforms.day.value,1)
  assert.equal(uniforms.brush.value,brush)
  brush.dispose()
})

test('Céu, água e cascatas compartilham uma textura e liberam cada recurso uma vez',()=>{
  const scene=new T.Scene(), art=artDirection()
  const sea=oceanMaterial(art), sky=skyMaterial(art), falls=cascadeMaterial(art)
  let depth=0, brush=0
  sea.uniforms.depthField.value.addEventListener('dispose',()=>depth++)
  art.uniforms.brush.value.addEventListener('dispose',()=>brush++)
  for(const material of [sea,sky,falls,falls]){
    scene.add(new T.Mesh(new T.PlaneGeometry(),material))
    assert.equal(material.uniforms.brush.value,art.uniforms.brush.value)
  }
  disposeOwned(scene,true)
  assert.equal(depth,1)
  assert.equal(brush,1)
})

test('A câmera mantém a cabeça visível na margem íngreme e na cratera',()=>{
  const camera=new T.PerspectiveCamera(59,16/9,.08,305)
  const station={x:-4.6,z:1}
  const world=collisionWorld({obstacles:[]},station,[])
  for(const [x,z,yaw,pitch] of [[-41,43,1.96,.16],[-54,54,0,.42]]){
    const y=surface(x,z)
    const s={x,y,z,yaw,pitch,zoom:7}
    CameraRig(camera,station).update(s,{grounded:true,airTilt:0,impact:0},1/60,false,false,world)
    const head=new T.Vector3(x,y+1.59,z)
    for(let i=1;i<=32;i++){
      const point=head.clone().lerp(camera.position,i/32)
      assert(point.y>ground(point.x,point.z))
    }
    const projected=head.project(camera)
    assert(Math.abs(projected.y)<.9 && Math.abs(projected.x)<.9)
    assert.equal(s.pitch,pitch)
    assert.equal(s.zoom,7)
  }
})

test('A versão 1.6.1 importa o JSON da 1.1 e mantém a cópia antiga intacta',()=>{
  const oldKey='guss.makerverse.save.v1.1'
  const s={x:0,y:0,z:9,yaw:0,dir:0,pitch:.24,zoom:6,time:126,jet:false,
    gems:[],stars:[],loot:[],rescue:false,fuel:1,maker:restore(),story:newStory()}
  s.bag=initial(s)
  Object.assign(s.story,{found:31,installed:31,target:-1,completed:true,lunar:true,gold:4,gear:1})
  const file=JSON.parse(exportSave(s))
  file.gameVersion='1.1'
  file.version=12
  const raw=JSON.stringify(file)
  const data=new Map([[oldKey,raw]])
  const saves=new SaveSystem(()=>({getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}))
  const json=importSave(raw)
  assert.deepEqual(saves.load(),json)
  assert.deepEqual(json.story,s.story)
  assert(saves.commit(json))
  assert.equal(data.get(oldKey),raw)
  assert.equal(JSON.parse(data.get(SAVE_KEY)).gameVersion,'1.6.1')
  assert.deepEqual(saves.load(),json)
})
