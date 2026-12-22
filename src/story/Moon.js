import { cameraCutaway } from '../graphics/Cutaway.js'
import { gradeFloor, clearSite, constrainMoon, lunarBase } from './LunarBase.js'
import * as T from 'three'
import {group,ball,drum,ring,box,mesh,light,bakeStatic} from '../graphics/models.js'
import {MOON_EDGE,veins,has,legends,extract} from './StoryData.js'
import {portable} from './Starship.js'
import {orbit} from './Orbit.js'
import {disposeOwned} from '../core/resources.js'
const {cos,sin,PI,min,max,hypot,atan2}=Math
const $=id=>document.getElementById(id)
const gold=0xffb419, honey=0xffe277, navy=0x25274d
const craters=[[-9,-8,5.5],[12,10,5],[3,-16,6.1],[-16,11,4],[19,-7,6]]
export const gravity=4.2
export function lunarFloor(x,z) {
  let y=0
  for(const [a,b,r] of craters){
    const d=hypot(x-a,z-b)/r
    if(d<1.4)y+=.54*Math.exp(-((d-1)**2)*22)-1.06*max(0,1-d*d)
  }
  return gradeFloor(x,z,y+.28*sin(x*.61)*sin(z*.32)+.13*cos(z*.45))
}
function relic(parent,i){
  const g=group(parent)
  if(i===0){
    box(g,gold,0,0,.075,.426,.24,.56,.079)
    box(g,navy,0,-.105,.08,.427,.08,.56,.028)
    box(g,light(honey),0,0,.071,.432,.054,.574)
  }else{
    ring(g,light(honey),0,0,0,.68,.048).rotation.x=PI/2
    for(let j=0;j<8;j++)mesh(g,new T.OctahedronGeometry(.092),gold,.68*cos(j*PI/4),0,.68*sin(j*PI/4)).scale.y=1.6
  }
  return bakeStatic(g)
}
export function regalia(player){
  const boots=player.limbs.map(({leg})=>{const boot=relic(leg,0);boot.position.y=-.29;return boot})
  const halo=relic(player.head,1);halo.position.y=1.19
  return mask=>{
    for(const boot of boots)boot.visible=has(mask,0)
    halo.visible=has(mask,1)
  }
}

function landscape(scene){
  const {planet}=orbit(scene)
  planet.position.set(-26,28,-85);planet.scale.setScalar(24)
  const geo=new T.PlaneGeometry(108,108,162,162)
  geo.rotateX(-PI/2)
  const pos=geo.attributes.position, color=new Float32Array(pos.count*3),c=new T.Color()
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),edge=max(0,hypot(x,z)-MOON_EDGE)
    const y=lunarFloor(x,z)+min(edge,9)*(.32+.19*sin(x*.74)+.31*cos(z*.41))
    pos.setY(i,y)
    c.set(0xb6abd7).multiplyScalar(.79+sin(i*52)*.065+.17*sin(y)).toArray(color,i*3)
  }
  geo.setAttribute('color',new T.BufferAttribute(color,3))
  geo.computeVertexNormals()
  mesh(scene,geo,new T.MeshLambertMaterial({vertexColors:true,flatShading:true}))
  const rocks=group(scene)
  for(let i=0;i<420;i++){
    const a=i*2.4,r=3+(MOON_EDGE-2)*(i/420)**.5
    const x=r*sin(a),z=r*cos(a),k=.12+.46*sin(i*32)**4
    if(clearSite(x,z))continue
    ball(rocks,i%2?0x685f9d:0x958abb,x,lunarFloor(x,z),z,k,.51*k,k*.86,5)
  }
  for(let i=0;i<110;i++){
    const a=i*PI/55,x=MOON_EDGE*sin(a),z=MOON_EDGE*cos(a)
    drum(rocks,light(0xbbeaff),x,lunarFloor(x,z)+.32,z,.04,.04,.54,6)
  }
  bakeStatic(rocks)
  const structures=group(scene)
  const turnDish=lunarBase(structures,lunarFloor)
  const pad=group(structures)
  drum(pad,navy,0,.11,0,1.68,1.92,.25)
  drum(pad,light(0x51fafe),0,.24,0,1.63,1.68,.055)
  drum(pad,navy,0,.33,0,1.55,1.6,.15)
  const maker=portable(pad)
  maker.scale.setScalar(2.36);maker.position.y=1.38
  const beam=drum(pad,new T.MeshBasicMaterial({color:0x64faff,transparent:true,opacity:.47}),0,4.02,0,.045,.11,4.04)
  const items=veins.map(([x,z])=>{
    const g=group(scene,x,lunarFloor(x,z),z)
    ball(g,navy,0,0,0,1.18,.48,1,8)
    for(let j=-1;j<=1;j++){
      const shard=group(g,j*.41,.28,0)
      shard.rotation.z=-j*.38
      drum(shard,gold,0,.48,0,.26,.32,1.35-j*j*.5,6)
      drum(shard,light(honey),0,1.27-.25*j*j,0,.01,.27,.286,6)
      drum(shard,light(0xffec98),0,.58,0,.292,.3,.09,6)
    }
    return bakeStatic(g)
  })
  const focus={value:new T.Vector3()}
  cameraCutaway(focus)(structures)
  return {items,planet,beam,focus,turnDish}
}
export function expedition(player,renderer,ui){
  const scene=new T.Scene()
  const {items,planet,beam,focus,turnDish}=landscape(scene)
  const shadow=drum(scene,new T.MeshBasicMaterial({color:0x231c51,transparent:true,opacity:.38}),0,0,0,.72,.72,.018)
  const camera=new T.PerspectiveCamera(59,1,.06,300)
  const prints=[relic(scene,0),relic(scene,1)]
  let lift=0,vy=0,angle=PI,step=0,t=0,printing=0
  let current=-1
  function reset(q){
    constrainMoon(q)
    lift=vy=step=printing=0;angle=PI
    scene.add(player.body)
    player.body.visible=true
  }
  function print(i){current=i;printing=2.65}
  function advance(s,dt,keys,motion,u,v){
    t+=dt
    const down=k=>+keys.has(k)
    s.yaw+=(down('ArrowLeft')-down('ArrowRight'))*dt*2.3
    const q=s.story
    for(let i=0;i<veins.length;i++)q.cooldowns[i]=max(0,q.cooldowns[i]-dt)
    if(printing>0){
      printing=max(0,printing-dt)
      if(!printing){
        ui.chord([523,659,784,1046])
        ui.toast(legends[current][0]+' · impressão concluída')
      }
    }
    u+=down('KeyD')-down('KeyA')
    v+=down('KeyS')-down('KeyW')+down('ArrowDown')-down('ArrowUp')
    const d=hypot(u,v)
    if(d>.09){
      const a=s.yaw+atan2(u,v),r=dt*min(d,1)*(has(q.gear,0)?7.2:6)
      angle+=atan2(sin(a-angle),cos(a-angle))*(1-Math.exp(-12*dt))
      const x=q.mx,z=q.mz
      q.mx+=r*sin(a);q.mz+=r*cos(a)
      constrainMoon(q)
      const distance=hypot(q.mx-x,q.mz-z)
      motion.moving=min(1,d)*min(1,distance/max(.0001,r))
      step+=dt*8*motion.moving
    }else motion.moving=0
    if(motion.jumpRequest&&lift===0){vy=has(q.gear,1)?6.4:5.5;ui.chord([294,587])}
    motion.jumpRequest=false
    vy-=gravity*dt
    lift=max(0,lift+vy*dt)
    if(lift===0)vy=0
  }
  const near=q=>veins.findIndex(([x,z],i)=>!q.cooldowns[i]&&hypot(x-q.mx,z-q.mz)<2.67)
  function use(q){
    if(lift>1.55)return
    if(hypot(q.mx,q.mz)<3.96)return ui.open()
    const id=near(q)
    if(id>=0&&extract(q,id)){
      ui.chord([659,880,1175])
      ui.toast('+2 de Filamento Dourado',1.8)
      ui.save()
    }
  }
  function draw(s,motion){
    const q=s.story,x=q.mx,z=q.mz,y=lunarFloor(x,z)
    const yaw=s.yaw,pitch=max(.095,s.pitch)
    // Na chegada, enquadrar o pórtico e a mesa acima da cabeça de Guss.
    const hub=max(0,min(1,(15-hypot(x,z))/8))
    const r=s.zoom+hub*2.8
    player.body.position.set(x,y+lift,z)
    player.body.rotation.set(0,angle,0)
    turnDish(t)
    player.animate(t,step,motion.moving,lift>0,false,false,0,0,0,vy,0,0,0)
    ui.look(s)
    shadow.position.set(x,y+.066,z)
    shadow.scale.setScalar(1/(1+lift*.24))
    planet.rotation.y=t*.045
    beam.material.opacity=.49+.22*sin(4*t)
    items.forEach((g,i)=>g.visible=!q.cooldowns[i])
    prints.forEach((g,i)=>{
      g.visible=printing>0&&i===current
      if(g.visible){
        const f=1-printing/2.65
        g.position.set(0,2.68+f*.43,0)
        g.rotation.y=t*4
        g.scale.set(1.4,f*1.4,1.4)
      }
    })
    camera.aspect=innerWidth/innerHeight
    camera.fov=camera.aspect<.85?74:65
    camera.updateProjectionMatrix()
    camera.position.set(x+r*sin(yaw)*cos(pitch),y+lift+1.94+r*sin(pitch),z+r*cos(yaw)*cos(pitch))
    camera.lookAt(x,y+lift+1.52+hub*.97,z)
    camera.updateMatrixWorld()
    focus.value.set(x,y+lift+1.2,z).applyMatrix4(camera.matrixWorldInverse)
    renderer.render(scene,camera)
    const dist=hypot(x,z),atBase=dist<3.96
    const label=atBase?'Impressora lunar':near(q)>=0?'Extrair filamento':''
    ui.prompt(lift<1.55?label:'')
    const bearing=atan2(-x,-z)-yaw
    const arrow=['↓','↘','→','↗','↑','↖','←','↙'][(Math.round(bearing*4/PI)%8+8)%8]
    $('moonRoute').textContent=printing?'Imprimindo…':atBase?'Estação Aurora':arrow+' Oficina · '+Math.round(dist)+' m'
    $('moonGold').textContent=q.gold+(q.gold===1?' dourado':' dourados')
  }
  const sound={
    get time(){return t}, get step(){return step},
    get lift(){return lift}, get printing(){return printing}
  }
  return {reset,advance,use,draw,print,sound,sky:{sun:0,weather:''},dispose:()=>{player.body.removeFromParent();disposeOwned(scene)}}
}
