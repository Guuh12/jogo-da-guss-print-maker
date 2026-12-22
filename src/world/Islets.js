import { group, box, drum, ball, light, bakeStatic } from '../graphics/models.js'
import { ground, islets } from './terrain.js'

const navy = 0x283058, white = 0xffefcd, coral = 0xff542c
const { sin, cos, PI } = Math

function lighthouse(g, solid) {
  drum(g, navy, 0,.22,0, 1.8,2.04,.9,12)
  for (let i=0;i<5;i++) {
    const r=1.45-.14*i
    drum(g, i%2 ? coral : white, 0,1.2+i*1.12,0, r-.14,r,1.13,12)
  }
  for (const side of [-1,1]) {
    box(g,navy,0,1.58,side*1.31,.91,1.84,.32,.14)
    box(g,light(0x89ffff),0,1.96,side*1.48,.58,.36,.06)
  }
  drum(g,navy,0,6.37,0,1.57,1.18,.42,12)
  drum(g,light(0xffed77),0,7.27,0,.88,.88,1.4,12)
  for(let i=0;i<6;i++){
    const a=i*PI/3
    drum(g,navy,.94*sin(a),7.28,.94*cos(a),.071,.071,1.46,6)
  }
  drum(g,navy,0,8,0,1.26,1.28,.16,12)
  drum(g,coral,0,8.5,0,.24,1.28,.94,12)
  ball(g,light(0xffec5c),0,9.1,0,.26)
  solid(0,0,1.98,0,.68)
  solid(0,0,1.38,.68,9.26)
}

function arch(g, solid) {
  const cyan=light(0x59fff7)
  for(const side of [-1,1]){
    const x=2.86*side
    box(g,navy,x,.48,0,1.85,1.54,2,.2)
    box(g,0x804ea9,x,2.98,0,1.4,4.4,1.54,.18)
    for(const s of [-1,1])box(g,cyan,x,3.1,s*.77,.18,2.82,.055)
    box(g,cyan,x,1.28,0,1.56,.14,1.63)
    solid(x,0,1.04,0,5.8)
  }
  box(g,navy,0,5.46,0,7.79,1.15,2,.28)
  box(g,0xba6cdb,0,6.02,0,8.2,.34,2.3,.14)
  for(const side of [-1,1]){
    box(g,cyan,0,5.45,side*1.01,6.81,.13,.035)
    box(g,0xffac31,0,5.45,side*1.035,1,1,.21,.08).rotation.z=PI/4
    box(g,cyan,0,5.45,side*1.15,.6,.6,.05).rotation.z=PI/4
  }
  solid(0,0,0,4.87,6.19,4.1,1.15)
}

export function buildIslets(scene, visibility, solids) {
  for (const p of islets) {
    const base=ground(p.x,p.z)
    const g=group(scene,p.x,base,p.z)
    function solid(dx,dz,r,lo,hi,halfX=0,halfZ=0) {
      solids.push({x:p.x+dx,z:p.z+dz,r,bottom:base+lo-.3,top:base+hi,halfX,halfZ})
    }
    if(p.name==='Farol') lighthouse(g,solid)
    else arch(g,solid)
    for (const side of [-1,1]) {
      const x=side*4,z=-2.4,y=ground(p.x+x,p.z+z)-base
      const palm=group(g,x,y,z)
      palm.scale.y=side===1?1.16:.83
      drum(palm,0x633b67,0,1.35,0,.17,.34,3.12,7)
      solid(x,z,.32,y,y+3.4*palm.scale.y)
      for(let i=0;i<7;i++){
        const a=i*2*PI/7
        const leaf=ball(palm,i%2?0x4bd6ba:0x3389aa,sin(a)*.84,2.86,cos(a)*.84,.48,.19,1.24,8)
        leaf.rotation.set(.27+i%2*.31,a,0,'YXZ')
      }
      for(let i=0;i<3;i++)
        ball(palm,0xff993c,.32*sin(i*2.1),2.45,.32*cos(i*2.1),.23,.31,.23,7)
    }
    visibility.track(bakeStatic(g),12,100)
  }
}
