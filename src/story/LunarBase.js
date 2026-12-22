import { group, box, drum, ball, ring, light, bakeStatic } from '../graphics/models.js'
import { MOON_EDGE, veins } from './StoryData.js'

const {sin,cos,hypot,PI,max,min} = Math
const hull=0xd5e4f9, trim=0x536292, navy=0x192042, orange=0xff7421
const ice=light(0x65ffff), amber=light(0xffc646), glass=0x185d9b
const towers=[-4.6,4.6], arrays=[11,16.6], back=-6
const dish={x:-11,z:-4}, dome={x:9,z:-15}, apron={x:-4,z:21}

// Raios medidos até o centro de Guss, já incluindo a folga do personagem.
export const footprints=[
  {x:0,z:0,r:2.24}, ...towers.map(x=>({x,z:back,r:1.67})),
  {...dish,r:2.63}, {...dome,r:4.15},
  ...arrays.map(x=>({x,z:-3,r:1.87,span:1.64})),
  {x:apron.x-3.75,z:apron.z-.6,r:.8},
]
export function constrainMoon(q) {
  const scale=max(1,hypot(q.mx,q.mz)/MOON_EDGE)
  q.mx/=scale
  q.mz/=scale
  for(const {x,z,r,span=0} of footprints) {
    const center=x+max(-span,min(span,q.mx-x))
    const dx=q.mx-center,dz=q.mz-z,d=hypot(dx,dz)
    if(d>=r)continue
    q.mx=center+(d?dx*r/d:0)
    q.mz=z+(d?dz*r/d:r)
  }
}

// As duas plataformas usam o mesmo perfil no terreno visível e na caminhada.
export function gradeFloor(x,z,height) {
  const d=min(hypot(x,z)-5.4,hypot(x-apron.x,z-apron.z)-4.7)
  const f=max(0,min(1,d/1.65))
  return .13+(height-.13)*f*f*(3-2*f)
}
export function clearSite(x,z) {
  return hypot(x,z)<5.6 || hypot(x-apron.x,z-apron.z)<4.85 ||
    (z>0 && z<21 && Math.abs(x-z*apron.x/apron.z)<1.7) ||
    footprints.some(p=>hypot(x-p.x,z-p.z)<p.r+(p.span||0)) ||
    veins.some(([a,b])=>hypot(x-a,z-b)<1.34)
}
function disk(g,c,y,r,h=.1) {
  drum(g,c,0,y,0,r,r,h,48)
}
function pad(parent,x,z,r) {
  const g=group(parent,x,0,z)
  disk(g,navy,.065,r,.17)
  disk(g,trim,.11,r-.28)
  disk(g,navy,.12,r-.68)
  for(const radius of [r-.26,r-.68])
    ring(g,ice,0,.159,0,radius,.039).rotation.x=PI/2
  for(let i=0;i<32;i++){
    const a=i*PI/16
    box(g,i%4? hull:amber,(r-.47)*sin(a),.17,(r-.47)*cos(a),i%4?.067:.54,.025,.32).rotation.y=a
  }
  return g
}
function gantry(g){
  const hub=pad(g,0,0,4.81)
  disk(hub,trim,.13,2.24)
  for(let i=0;i<8;i++){
    const guide=group(hub)
    guide.rotation.y=i*PI/4
    for(const s of [-1,1])
      box(guide,i%2?hull:amber,s*.2,.186,3.25,.54,.02,.16).rotation.y=-s*.64
  }
  for(const x of towers){
    const p=group(g,x,0,back)
    drum(p,navy,0,.28,0,.96,1.21,1.48,8)
    drum(p,orange,0,1.07,0,.9,.98,.48,8)
    box(p,hull,0,4.5,0,1.26,6.77,1.31,.17)
    for(const s of [-1,1]){
      box(p,navy,0,4.54,.64*s,.83,5.72,.14,.057)
      box(p,ice,0,4.64,.73*s,.18,4.49,.06)
      for(let j=0;j<3;j++)box(p,amber,0,1.89+.16*j,.73*s,.56,.087,.04)
    }
    box(p,orange,0,8.07,0,1.64,1.65,1.73,.25)
    drum(p,navy,0,9,0,.24,.38,.31)
    ball(p,amber,0,9.26,0,.225)
  }
  // O vão livre supera o salto máximo com a Auréola Solar.
  box(g,hull,0,8.32,back,9,1.2,1.36,.24)
  box(g,ice,0,7.71,back,7.91,.099,.43)
  box(g,navy,0,8.52,back,5.62,1.79,1.59,.22)
  const glyphs=['1111 1001 1111 1111','1000 1001 1000 1000','1011 1001 1111 1111','1001 1001 0001 0001','1111 1111 1111 1111']
  for(const s of [-1,1]) glyphs.forEach((row,j)=>{
    for(let i=0;i<row.length;i++)if(row[i]==='1')
      box(g,i<4?amber:ice,s*(i-9)*.25,8.52+(2-j)*.24,back+s*.808,.239,.231,.04)
  })
}
function solar(g,x,y){
  const base=group(g,x,y,-3)
  drum(base,navy,0,.12,0,.94,1.12,1.1,8)
  drum(base,hull,0,1.5,0,.25,.4,1.89,8)
  drum(base,orange,0,1.6,0,.36,.39,.36,8)
  const panel=group(base,0,2.63,0)
  panel.rotation.x=-.78
  box(panel,hull,0,0,0,5,3,.21,.1)
  for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
    const x=.962*i,y=.93*j
    box(panel,navy,x,y,.116,.93,.89,.05)
    box(panel,(i+j)%2?0x334ecd:glass,x,y,.15,.84,.81,.04)
    box(panel,ice,x,y,.18,.023,.81,.018)
  }
}
function observatory(g,y){
  const foot=group(g,dish.x,y,dish.z)
  drum(foot,navy,0,.23,0,1.64,2,1.56,12)
  drum(foot,hull,0,1.71,0,.92,1.58,1.59,12)
  drum(foot,orange,0,1.15,0,1.51,1.59,.32,12)
  drum(foot,navy,0,2.71,0,.77,.94,.68,12)
  drum(foot,ice,0,2.72,0,.93,.94,.13,12)
}
function antenna(parent,y){
  const swing=group(parent,dish.x,y+3.32,dish.z)
  const bowl=group(swing)
  bowl.rotation.x=.83
  ball(bowl,trim,0,0,0,.76,.63,.76,10)
  drum(bowl,hull,0,.56,0,2.3,.76,1.06,32)
  drum(bowl,glass,0,1.11,0,2.21,2.22,.058,32)
  ring(bowl,ice,0,1.17,0,2.23,.075).rotation.x=PI/2
  for(const r of [.72,1.46])ring(bowl,trim,0,1.15,0,r,.044).rotation.x=PI/2
  for(let i=0;i<3;i++){
    const strut=group(bowl)
    strut.rotation.y=2*PI*i/3
    drum(strut,hull,0,1.93,.94,.045,.08,2.41,6).rotation.x=-.89
  }
  ball(bowl,orange,0,2.74,0,.36,.29,.36,10)
  ball(bowl,amber,0,2.99,0,.17)
  return bakeStatic(swing)
}
function habitat(g,y){
  const h=group(g,dome.x,y,dome.z)
  disk(h,navy,.18,3.55,1.96)
  disk(h,orange,1.28,3.42,.27)
  disk(h,glass,1.99,3.28,1.21)
  ball(h,hull,0,2.49,0,3.49,2.56,3.49,24)
  disk(h,ice,2.46,3.5,.14)
  for(let i=0;i<12;i++){
    const a=i*PI/6
    box(h,trim,3.28*sin(a),1.92,3.28*cos(a),.16,1.03,.18).rotation.y=a
  }
  disk(h,navy,4.93,1.34,.37)
  disk(h,ice,5.16,.91,.12)
  drum(h,trim,.61,5.94,0,.045,.081,1.62,6)
  ball(h,amber,.61,6.77,0,.15)
}
function landing(g,floor){
  const p=pad(g,apron.x,apron.z,4.1)
  for(const s of [-1,1])box(p,hull,s*.97,.181,0,.55,.018,3.6)
  box(p,hull,0,.181,0,1.42,.018,.56)
  drum(p,trim,-3.75,2.1,-.6,.076,.12,4.12)
  ball(p,amber,-3.75,4.23,-.6,.17)
  box(p,orange,-4.78,3.53,-.6,2.06,1.17,.07)
  box(p,navy,-4.79,3.56,-.6,.77,.77,.09).rotation.z=PI/4
  box(p,ice,-4.79,3.56,-.6,.44,.44,.11).rotation.z=PI/4
  for(let z=6;z<=16;z+=2) for(const s of [-1,1]){
    const x=z*apron.x/apron.z+s*1.23,y=floor(x,z)
    drum(g,navy,x,y,z,.15,.19,.35,6)
    drum(g,ice,x,y+.2,z,.145,.16,.12,6)
  }
}

export function lunarBase(parent,floor) {
  const g=group(parent)
  gantry(g)
  const y=floor(dish.x,dish.z)
  observatory(g,y)
  habitat(g,floor(dome.x,dome.z))
  for(const x of arrays)solar(g,x,floor(x,-3))
  landing(g,floor)
  bakeStatic(g)
  const moving=antenna(parent,y)
  return t=>{moving.rotation.y=.58+sin(.34*t)*.94}
}
