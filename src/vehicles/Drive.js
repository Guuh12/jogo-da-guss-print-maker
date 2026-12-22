import { boardCharge } from '../core/Balance.js'
import { Ray, Vector3, Plane } from 'three'
import { SEA, SIZE, STEPS, elevations, ground, surface } from '../world/terrain.js'
import { capacity, tick } from '../inventory/survival.js'

export const BOARD = 6, BUGGY = 7
export const vehicleName = id => id === BOARD ? 'Hoverboard' : 'Buggy Espacial'
export const radius = id => id === BOARD ? 1.33 : 2.04
const {sin,cos,max,min,hypot,atan2,abs,PI} = Math
const ray = new Ray(new Vector3(), new Vector3(0,-1,0))
const ocean = new Plane(new Vector3(0,1,0),-SEA)
const a = new Vector3(), b = new Vector3(), c = new Vector3(), hit = new Vector3()
const cell = SIZE / STEPS, stride = STEPS + 1

// Um raio vertical só pode atingir uma célula da malha de terreno.
// A diagonal é a mesma da malha renderizada. Não há varredura do mapa.
export function rayHeight(x,z,water = false) {
  const u = (x/SIZE + .5)*STEPS, v = (z/SIZE + .5)*STEPS
  const i = Math.floor(u), j = Math.floor(v), k = i + j*stride
  if (i<0 || j<0 || i>=STEPS || j>=STEPS) return SEA
  const x0=i*cell-SIZE/2, z0=j*cell-SIZE/2
  ray.origin.set(x,64,z)
  a.set(x0+cell,elevations[k+1],z0)
  b.set(x0,elevations[k+stride],z0+cell)
  if (u-i+v-j<=1) c.set(x0,elevations[k],z0)
  else c.set(x0+cell,elevations[k+stride+1],z0+cell)
  const y=ray.intersectTriangle(a,b,c,false,hit) ? hit.y : ground(x,z)
  return water && y < SEA ? ray.intersectPlane(ocean,hit).y : y
}

export const wheels = [[-1,1.15],[1,1.15],[-1,-1.15],[1,-1.15]]
export function suspension(x,z,dir,heights) {
  const co=cos(dir), si=sin(dir)
  let total=0
  for(let i=0;i<4;i++){
    const [right,front]=wheels[i]
    heights[i]=rayHeight(x+right*co+front*si,z-right*si+front*co)
    total+=heights[i]
  }
  return total/4
}
export function canDrive(p,id,physics) {
  const y=rayHeight(p.x,p.z,id===BOARD)
  if(id===BUGGY && y < SEA+.02) return false
  if(!physics.clearAt({x:p.x,z:p.z,y:y+(id===BOARD?.28:.16)},radius(id),3.05,true)) return false
  if(id===BUGGY) {
    const co=cos(p.dir), si=sin(p.dir)
    for(const [r,f] of wheels) {
      const h=rayHeight(p.x+r*co+f*si,p.z-r*si+f*co)
      if(h<SEA || abs(h-y)>.94) return false
    }
  }
  return true
}

// Verifica o caminho inteiro até os pés do jogador, inclusive altura da
// cabeça e largura do corpo. Uma posição livre atrás da parede é inválida.
export function walkablePath(from,to,physics) {
  const n=Math.ceil(hypot(to.x-from.x,to.z-from.z)/.13)
  let prev=surface(from.x,from.z)
  for(let j=0;j<=n;j++) {
    const f=j/(n||1), x=from.x+(to.x-from.x)*f,z=from.z+(to.z-from.z)*f
    const y=surface(x,z)
    if(abs(y-prev)>.29 || !physics.clearAt({x,y,z},.72,2.56,true)) return false
    prev=y
  }
  return true
}
export function safeExit(p,id,physics) {
  const d=radius(id)+.88
  for(const side of [4,-4,3,-3,5,-5,2,-2,6,-6,0,8,1,-1,7,-7]){
    const ang=p.dir+side*PI/8, x=p.x+sin(ang)*d,z=p.z+cos(ang)*d
    const y=surface(x,z)
    if(abs(y-surface(p.x,p.z))>1.25 || !walkablePath(p,{x,z},physics)) continue
    const out={x,y,z}
    if(physics.floorAt(out,.25)>y+.01) continue
    return out
  }
  return null
}
export function resetMotion(motion){
  Object.assign(motion,{vx:0,vz:0,blocked:false,moving:0,vy:0,bank:0,grounded:true,flight:false,jumpRequest:false,
    landing:0,launch:0,airTilt:0,airPose:0,swimBlend:0,sprinting:false,impact:0,speed:0})
}
export function rideHeight(s,id) {
  return rayHeight(s.x,s.z,id===BOARD)+(id===BOARD?.6:0)
}
export function steer(s,motion,physics,dt,u,v,turn) {
  const id=s.maker.ride
  s.yaw+=turn*dt*2.3
  const d=hypot(u,v), amount=d<.12?0:min(1,d)
  const target=amount?s.yaw+atan2(u,v):s.dir
  const delta=atan2(sin(target-s.dir),cos(target-s.dir))
  const dir=s.dir+delta*(1-Math.exp(-(id===BOARD?15:8)*dt))
  const speed=amount*(id===BOARD?5.05*2.5:16)
  motion.speed+=(speed-motion.speed)*(1-Math.exp(-(speed?9:15)*dt))
  if(motion.speed<.01) motion.speed=0
  const travel=motion.speed*dt
  const p={x:s.x+sin(dir)*travel,z:s.z+cos(dir)*travel,dir}
  p.y=rideHeight(p,id)
  if(abs(p.y-s.y)<.4 && canDrive(p,id,physics)) Object.assign(s,p)
  else {
    // Permite virar mesmo quando o veículo parou diante de um obstáculo.
    if(canDrive({...s,dir},id,physics)) s.dir=dir
    motion.speed=0
  }
  motion.bank+=(-max(-.38,min(.38,delta*.62))*min(1,motion.speed/5)-motion.bank)*(1-Math.exp(-9*dt))
  motion.sprinting=motion.speed>6
  motion.jumpRequest=false
  tick(s.bag,dt,false,false)
  if(id===BOARD) s.fuel=boardCharge(s.fuel,dt,motion.speed,s.maker.gear.includes(3))
  else s.fuel=min(1,s.fuel+dt*.62)
}
export function transfer(s,index,withdraw=false) {
  const m=s.maker, bag=s.bag, trunk=m.trunk
  if(!m.gear.includes(BUGGY)) return 0
  if(withdraw) {
    const pile=trunk[index]
    if(!pile) return 0
    const n=min(pile.count,capacity(bag)-bag.units[pile.item])
    if(n<=0) return 0
    bag.units[pile.item]+=n
    pile.count-=n
    if(!pile.count) trunk[index]=null
    return n
  }
  if(!bag.units[index]) return 0
  let slot=trunk.findIndex(o=>o?.item===index && o.count<64)
  if(slot<0) slot=trunk.indexOf(null)
  if(slot<0) return 0
  const pile=trunk[slot]??={item:index,count:0}
  const n=min(64-pile.count,bag.units[index])
  bag.units[index]-=n
  pile.count+=n
  return n
}
