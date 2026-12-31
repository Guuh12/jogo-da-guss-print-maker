import * as T from 'three'
import { group, box, drum, ring, bakeStatic, light } from '../graphics/models.js'
import { BOARD, BUGGY, wheels, rayHeight, suspension } from './Drive.js'
import { dayLight } from '../world/expedition.js'

const dark=0x161e3a, blue=0x2067ed, ice=0xe3f3ff, steel=0x647895, gold=0xff962b
const cyan=light(0x51fff9), white=light(0xfff4bd), red=light(0xff364a)
function board(root) {
  box(root,dark,0,-.125,0,1.12,.23,2.58,.112)
  box(root,blue,0,-.06,0,1.19,.12,2.46,.055)
  for(const side of [-1,1]) {
    box(root,cyan,side*.59,-.082,0,.044,.055,2.19,.02)
    box(root,ice,0,-.022,side*.87,1.1,.06,.57,.03)
    box(root,dark,0,0,side*.32,.91,.04,.47,.02)
    for(let k=-2;k<=2;k++) box(root,steel,k*.14,.023,side*.32,.048,.012,.34)
    const pod=group(root,side*.55,-.115,-.72)
    drum(pod,blue,0,0,0,.17,.17,.94).rotation.x=Math.PI/2
    drum(pod,cyan,0,0,-.48,.12,.12,.09).rotation.x=Math.PI/2
    ring(pod,ice,0,0,-.43,.16,.032)
    box(root,gold,side*.115,.013,.9,.085,.022,.31).rotation.y=-side*.83
  }
}
function chassis(p, dynamic=false) {
  box(p,dark,0,.55,0,1.93,.45,3.36,.17)
  box(p,blue,0,.85,0,1.91,.4,3.25,.15)
  box(p,ice,0,1.08,1.13,1.83,.32,.92,.13)
  box(p,blue,0,1.24,1.17,.58,.05,.73,.022)
  box(p,gold,0,1.274,1.12,.16,.04,.44)
  box(p,dark,0,1.24,-.59,1.09,.97,.26,.12)
  box(p,steel,0,1.1,-.08,1.05,.18,.92,.07)
  box(p,dark,0,1.19,-1.16,1.71,.68,.84,.085)
  box(p,gold,0,1.51,-1.16,1.76,.15,.9,.065)
  box(p,cyan,0,1.26,-1.6,.36,.08,.05)
  for(const side of [-1,1]) {
    box(p,steel,side*.56,1.25,-1.18,.105,.74,.92,.04)
    box(p,ice,side*.89,1.05,0,.21,.4,1.65,.088)
    box(p,cyan,side*1,.86,0,.055,.09,1.38)
    box(p,blue,side*.79,1.52,-.62,.13,1.1,.16,.06).rotation.x=-.18
    box(p,gold,side*.79,2,-.714,.15,.25,.16,.06)
    box(p,white,side*.61,1.025,1.602,.43,.185,.087,.04)
    if (!dynamic) box(p,red,side*.65,.862,-1.63,.39,.123,.089,.035)
    for(const end of [-1,1]){
      box(p,steel,0,.56,end*1.719,1.99,.16,.19,.06)
      box(p,blue,side*1.027,1.077,end*1.11,.57,.166,1.21,.078)
      box(p,gold,side*1.027,1.145,end*1.11,.47,.052,.42,.024)
    }
  }
  if(!dynamic) steeringWheel(p)
}
function steeringWheel(p) {
  const pivot=group(p,0,1.48,.48)
  pivot.rotation.x=-.47
  const wheel=group(pivot)
  ring(wheel,dark,0,0,0,.32,.046)
  box(wheel,steel,0,0,0,.61,.047,.035)
  box(wheel,gold,0,.32,0,.071,.095,.1,.016)
  box(wheel,blue,0,0,0,.16,.14,.081,.03)
  return wheel
}
function wheel(p,side) {
  drum(p,dark,0,0,0,.449,.449,.42,20).rotation.z=Math.PI/2
  for(let i=0;i<16;i++){
    const t=i*Math.PI/8
    box(p,0x27304a,0,.444*Math.cos(t),.444*Math.sin(t),.455,.058,.107).rotation.x=t
  }
  for(const [col,r,x] of [[steel,.333,.217],[blue,.27,.245],[cyan,.125,.272]])
    drum(p,col,side*x,0,0,r,r,.055).rotation.z=Math.PI/2
  ring(p,ice,side*.277,0,0,.21,.023).rotation.y=Math.PI/2
}
export function miniature(part,id) {
  const g=group(part)
  if(id===BOARD) board(g)
  else {
    chassis(g)
    for(const [x,z] of wheels) wheel(group(g,x,.47,z),x)
  }
  g.rotation.y=1.45
  g.scale.setScalar(id===BOARD?.57:.408)
  if(id===BOARD) g.rotation.x=.37
}

// Duas fitas de geometria fixa, atualizadas com o percurso real da prancha.
function trail(scene,sign) {
  const geo=new T.BufferGeometry(), n=28
  const pos=new T.BufferAttribute(new Float32Array(n*6),3).setUsage(T.DynamicDrawUsage)
  const colors=[], index=[]
  for(let i=0;i<n;i++){
    const f=(1-i/n)**1.5
    for(let j=0;j<2;j++) colors.push(.07*f,.98*f,f)
    const k=i*2
    if(i) index.push(k-2,k-1,k,k,k-1,k+1)
  }
  geo.setAttribute('position',pos)
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(index)
  const strip=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,
    blending:T.AdditiveBlending,depthWrite:false,fog:false}))
  strip.frustumCulled=false
  strip.visible=false
  scene.add(strip)
  const jet=new T.Vector3(), last=new T.Vector3()
  let count=0
  return (deck,speed)=>{
    if(speed<=.35) {strip.visible=false;count=0;return}
    // A primeira faixa acompanha o motor mesmo em telas de alta frequência.
    // O histórico avança a cada 14 cm, independentemente da taxa de quadros.
    jet.set(sign*.55,-.115,-1.2).applyQuaternion(deck.quaternion).add(deck.position)
    const distance=jet.distanceTo(last)
    if(distance>2) count=0
    if(!count) {
      last.copy(jet)
      count=1
    } else if(distance>=.14) {
      const samples=Math.floor(distance/.14)
      for(let k=0;k<samples;k++){
        pos.array.copyWithin(6,0,(n-1)*6)
        last.lerp(jet,.14/(distance-.14*k))
        for(let j=0;j<2;j++){
          const offset=(j-.5)*.175
          pos.setXYZ(2+j,last.x+offset*deck.matrix.elements[0],
            last.y+offset*deck.matrix.elements[1],last.z+offset*deck.matrix.elements[2])
        }
        count=Math.min(count+1,n)
      }
    }
    for(let j=0;j<2;j++){
      const offset=(j-.5)*.175
      pos.setXYZ(j,jet.x+offset*deck.matrix.elements[0],
        jet.y+offset*deck.matrix.elements[1],jet.z+offset*deck.matrix.elements[2])
    }
    strip.material.opacity=Math.min(1,(speed-.35)/3.5)
    pos.needsUpdate=true
    geo.setDrawRange(0,6*(count-1))
    strip.visible=count>1
  }
}
const clamp=(v,limit)=>Math.max(-limit,Math.min(limit,v))
export function makeRovers(scene) {
  const deck=group(scene), buggy=group(scene), frame=group(buggy)
  board(deck);bakeStatic(deck)
  chassis(frame,true);bakeStatic(frame)
  const steering=bakeStatic(steeringWheel(frame))
  const brake=light(0xff364a)
  for(const side of [-1,1]) box(frame,brake,side*.65,.862,-1.63,.39,.123,.089,.035)
  const tires=wheels.map(([x,z])=>{const g=group(buggy,x,.47,z);wheel(g,x);return bakeStatic(g)})
  const lamps=[-1,1].map(side=>{
    const l=new T.SpotLight(0xffedb3,0,24,.51,.58,1.14)
    frame.add(l)
    l.position.set(side*.61,1.03,1.69)
    l.target=group(frame,side*1.16,.04,9)
    return l
  })
  const tracks=[trail(scene,-1),trail(scene,1)], h=new Float32Array(4)
  let previous=-1, previousRide=-1, lastX=0, lastZ=0, lastSpeed=0, lastTime=-1
  let load=0, pitch=0, roll=0
  return function draw(s,body,motion,dt=0){
    const m=s.maker, riding=m.ride>=0
    const p=riding?s:m.parked, id=p?m.vehicle:-1
    deck.visible=id===BOARD
    buggy.visible=id===BUGGY
    body.rotation.set(0,s.dir,0,'YXZ')
    const speed=riding ? motion.speed : 0, turn=riding ? motion.bank : 0
    const distance=p ? Math.hypot(p.x-lastX,p.z-lastZ) : 0
    const reset=id!==previous || previousRide!==m.ride || distance>2 ||
      s.time<lastTime || s.time-lastTime>.4
    const response=reset ? 1 : 1-Math.exp(-dt*15)
    if(reset) load=0
    else if(dt>0) load+=(clamp((speed-lastSpeed)/dt/65,1)-load)*response
    previous=id
    previousRide=m.ride
    lastTime=s.time
    lastSpeed=speed
    lastX=p?.x
    lastZ=p?.z
    if(id===BOARD) {
      const co=Math.cos(p.dir), si=Math.sin(p.dir)
      const front=rayHeight(p.x+si,p.z+co,true), rear=rayHeight(p.x-si,p.z-co,true)
      const left=rayHeight(p.x-.55*co,p.z+.55*si,true), right=rayHeight(p.x+.55*co,p.z-.55*si,true)
      const targetPitch=clamp(Math.atan2(rear-front,2),.48)-.053*load-.032*Math.min(1,speed/5)
      const targetRoll=clamp(Math.atan2(right-left,1.1),.32)+turn
      pitch+=(targetPitch-pitch)*response
      roll+=(targetRoll-roll)*response
      deck.position.set(p.x,rayHeight(p.x,p.z,true)+.6,p.z)
      deck.rotation.set(pitch,p.dir,roll,'YXZ')
      deck.updateMatrix()
      if(riding) {
        body.position.copy(deck.position)
        body.rotation.copy(deck.rotation)
      }
    }
    for(const render of tracks) {
      if(reset) render(deck,0)
      if(id===BOARD) render(deck,speed)
    }
    if(id!==BUGGY) return
    const base=suspension(p.x,p.z,p.dir,h)
    buggy.position.set(p.x,base,p.z)
    buggy.rotation.y=p.dir
    const grade=Math.atan2(h[2]+h[3]-h[0]-h[1],4.6)
    const cross=Math.atan2(h[1]+h[3]-h[0]-h[2],4)
    pitch+=(grade-.057*load-pitch)*response
    roll+=(cross+.23*turn-roll)*response
    frame.rotation.set(pitch,0,roll,'YXZ')
    steering.rotation.z=turn*1.42
    brake.color.setHex(load<-.12 ? 0xff8773 : 0xcb1833)
    const spin=reset || !riding || !dt ? 0 : distance/.47
    for(let i=0;i<4;i++) {
      const tire=tires[i]
      tire.position.y=.47+h[i]-base
      tire.rotation.set((tire.rotation.x+spin)%(2*Math.PI),i<2 ? -turn : 0,0,'YXZ')
    }
    const on=m.lights??(dayLight(s.time)<.18)
    for(const l of lamps) l.intensity=on?76:0
    if(riding){
      body.position.set(0,.827,-.06).applyQuaternion(frame.quaternion)
        .applyQuaternion(buggy.quaternion).add(buggy.position)
      body.rotation.set(pitch,p.dir,roll,'YXZ')
    }
  }
}
