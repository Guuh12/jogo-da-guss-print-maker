import { falls, ground, SEA, regionAt } from '../world/terrain.js'
import { printRate } from '../companions/companions.js'
import { plans } from '../workshop/Recipes.js'
import { BOARD, BUGGY } from '../vehicles/Drive.js'

const {sin,cos,hypot,min,max,abs,PI}=Math
const unit=x=>min(1,max(0,x))
// Frequência do vento, intensidade, grão do passo, altura do toque e
// variação da melodia. O último ambiente pertence à expedição lunar.
export const habitats=[
  [690,.044,1320,142,1],      // Floresta Cristalina
  [1130,.058,3100,98,.75],    // Montanhas Congeladas
  [480,.081,1720,92,.667],    // Deserto Vermelho
  [167,.134,620,83,.5],       // Cratera Vulcânica
  [810,.049,1090,127,1.5],    // Floresta Fluorescente
  [550,.108,2310,112,.75],    // Oceano
  [120,.014,475,68,.5],       // Lua
]
const melody=[247,370,494,554,440,370,293.66,0,220,329.63,440,494,370,277.18,329.63,0]
export function direction(x,z,yaw) {
  // A câmera está atrás do jogador, olhando para -Z quando yaw vale zero.
  return (x*cos(yaw)-z*sin(yaw))/max(2,hypot(x,z))
}
export function fallMix(x,z,yaw) {
  let level=0,pan=0
  for (const [fx,fz] of falls) {
    const dx=fx-x,dz=fz-z
    const f=unit(1-hypot(dx,dz)/23)
    if(f>level){level=f;pan=direction(dx,dz,yaw)}
  }
  return {level,pan}
}
export function driveMix(ride,speed,flight) {
  if(ride===BOARD) return [126+speed*13,.028+speed*.002,1230+speed*53,speed*.004]
  if(ride===BUGGY) return [61+speed*5.1,.064+speed*.002,310+speed*37,.043+speed*.006]
  if(flight) return [186,.041,985,.173]
  return [0,0,0,0]
}
function accent(play,id,night) {
  const side=Math.random()*1.4-.7
  const air=(type,f,end,d,v,delay=0)=>play('air',type,f,end,d,v,delay,.035,side)
  switch(id){
    case 0:
      if(night) {
        air('sine',645,520,.53,.028)
        air('sine',524,482,.68,.023,.29)
      } else {
        air('sine',1330,2040,.23,.023)
        air('sine',1650,1170,.3,.021,.18)
      }
      break
    case 1: air('sine',1109,1106,1.55,.018);air('sine',1662,1660,.95,.013,.16);break
    case 2: air('noise',1780,380,1.65,.116);break
    case 3: air('noise',384,90,.85,.24);air('sine',103,38,.7,.076);break
    case 4:
      for(let i=0;i<3;i++) air('sine',740+i*185,1046+i*185,.41,.02,i*.145)
      break
    case 5: air('noise',475,1070,2.1,.151);break
    case 6: air('sine',330,331,2.4,.019);air('sine',660,659,1.8,.011,.34)
  }
}
export function soundscape(engine,station) {
  const {loop,play}=engine
  const wind=loop('air','noise')
  const stream=loop('air','noise',true)
  const motor=loop('scene','triangle'), rush=loop('scene','noise')
  const servo=loop('scene','triangle',true)
  let beat,stroke,wet,ride,grounded,lunar,job,layer
  let nextMix=0,nextMusic=0,nextAccent=0,nextStorm=0,index=0,nextStep=0
  function reset(){
    beat=stroke=wet=ride=grounded=lunar=job=layer=undefined
    nextMix=nextStep=nextMusic=0
    nextAccent=nextStorm=0
    wind(0);stream(0);motor(0);rush(0);servo(0)
  }
  function update(now,s,m,sky,floor,moon,vol) {
    const onMoon=!!moon
    if (lunar!==onMoon) {
      reset()
      lunar=onMoon
      nextAccent=now+1.25
    }
    const x=onMoon?s.story.mx:s.x, z=onMoon?s.story.mz:s.z
    const id=onMoon ? 6 : regionAt(x,z)
    const [cutoff,bed,grain,thud,key]=habitats[id]
    const night=onMoon || sky.sun<.28
    const vehicle=onMoon ? -1 : s.maker.ride
    const contact=onMoon ? moon.lift===0 : m.grounded
    const water=!onMoon && contact && vehicle===-1 && s.y<SEA-.02
    const step=Math.floor((onMoon ? moon.step : m.step)/PI+.5)
    const pull=Math.floor(m.stroke/PI)
    const printing=onMoon ? moon.printing>0 : s.maker.queue[0]
    const dx=(onMoon?0:station.x)-x, dz=(onMoon?0:station.z)-z
    const near=unit(1-hypot(dx,dz,onMoon?moon.lift:s.y)/15)
    const progress=!printing ? 0 : onMoon ? 1-moon.printing/2.65 : 1-printing.left/plans[printing.id].time
    const pass=Math.floor(unit(progress)*36)
    if (vol.effects>0) {
      const landed=grounded===false && contact
      if (vehicle===-1 && contact && now>=nextStep) {
        if (water && (wet===false || (pull!==stroke && stroke!==undefined && m.moving>.2))) {
          const splash=wet===false
          play('scene','noise',1980,346,splash ? .54:.28,splash ? .32:.13,0,.019,pull%2 ? .2:-.2)
          play('scene','sine',241,496,.144,.025,.07)
          nextStep=now+.12
        } else if(!water && (landed || (beat!==undefined && step!==beat && m.moving>.23))) {
          const solid=!onMoon && abs(ground(x,z)-floor)>.13
          const power=landed?1.65:m.sprinting?1.07:.84
          const shift=step%2 ? .952 : 1.04
          const base=solid ? 184 : thud
          play('scene','sine',base*shift,base*.43,landed ? .27:.147,.065*power)
          play('scene','noise',(solid ? 820 : grain)*shift,grain*.41,
            landed ? .29:.154,.098*power,0,.007,step%2?-.09:.09)
          nextStep=now+.085
        }
      }
      if (ride!==undefined && ride!==vehicle) {
        play('scene','triangle',vehicle<0?440:112,vehicle<0?116:478,.38,.057)
      }
      if (printing && near>0 && (pass!==layer || job!==printing)) {
        play('scene','sine',pass%2?530:630,387,.084,near*.038,0,.005,direction(dx,dz,s.yaw))
      }
    }
    job=printing;layer=pass;beat=step;stroke=pull;wet=water;ride=vehicle;grounded=contact
    // O movimento usa os quadros da simulação. Automação contínua limitada a 20 Hz.
    if(now<nextMix)return
    nextMix=now+.05
    const t=onMoon?moon.time:s.time
    const rain=sky.weather==='Chuva', snow=sky.weather==='Neve'
    const storm=sky.weather==='Tempestade espacial'
    if(vol.ambience>0){
      const river=onMoon ? null : fallMix(x,z,s.yaw)
      const shore=water || (!onMoon && ground(x,z)<SEA)
      const swell=1+.21*sin(t*.93)
      wind((bed+(rain ? .127:snow ? .029:0)+(shore ? .047:0))*swell,
        rain?2170:snow?817:cutoff*(1+.19*sin(t*.53)),0,.39)
      stream((river?.level||0)*.19,1420,river?.pan||0,.19)
      if(storm && now>=nextStorm){
        play('air','noise',1350,137,1.22,.18,0,.15,.55)
        nextStorm=now+3.4
      }
      if(now>=nextAccent){
        accent(play,id,night)
        nextAccent=now+3.6+Math.random()*4
      }
    }
    const [hz,power,friction,hiss]=driveMix(vehicle,m.speed||0,!onMoon&&m.flight)
    motor(power,hz*(1+.014*sin(t*25)))
    rush(hiss,friction)
    const rate=onMoon || !printing ? 1 : printRate(s.maker)
    servo(printing ? near*.045 : 0, (169+rate*31+53*sin(progress*PI*36)),direction(dx,dz,s.yaw),.037)
    if(vol.music>0 && now>=nextMusic) {
      const f=melody[index]
      if(f) {
        const pitch=f*key
        play('score','sine',pitch,pitch,2.5,.042,0,.17)
        play('score','sine',pitch*2,pitch*2,.94,.012,.018,.061)
        if(index%4===0){
          play('score','sine',f/2,f/2,4.1,.049,0,.32)
          play('score','sine',f*.75,f*.75,3.6,.027,.16,.36)
        }
      }
      index=(index+1)%melody.length
      nextMusic=now+(night ? .85:.62)
    }
  }
  return {reset,update}
}
