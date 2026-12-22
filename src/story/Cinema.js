import * as T from 'three'
import {group,ball,box,drum,light,mesh,bakeStatic} from '../graphics/models.js'
import {orbit,stream,exhaust,cloudbank} from './Orbit.js'
import {starship,portable} from './Starship.js'
import {ship,ground,SEA} from '../world/terrain.js'
import {parts,has} from './StoryData.js'
import {sanctuary} from './Ruins.js'
import {disposeOwned} from '../core/resources.js'

const $=id=>document.getElementById(id)
const {sin,cos,PI,min,max}=Math
const phase=(t,a,b)=>min(1,max(0,(t-a)/(b-a)))
const ease=(t,a,b)=>{const u=phase(t,a,b);return u*u*(3-2*u)}
const cues={
  start:[
    [0,'CORREDOR ESTELAR  •  07','Guss a bordo. Só mais uma entrega antes de voltar pra casa.',[220,330,494,659]],
    [4,'ALERTA DE PROXIMIDADE','Uma chuva de meteoros?! Desviar para estibordo!',[440,330,440,330]],
    [6.8,'IMPACTO','Perdi o controle! Segura firme, impressorinha!',[95,65,43]],
    [10,'PLANETA ÓRBITA','A gravidade está nos puxando. Vou tentar pousar na floresta.',[196,147,98]],
    [14.7,'SINAL PERDIDO','',[84,49,36]],
    [16,'FLORESTA CRISTALINA','Ainda bem que a minha impressora portátil sobreviveu.',[330,392,523]],
    [20,'ECOS DE ÓRION','Cinco sinais… Será que alguém encontrou as peças da nave?',[392,494,587,784]]
  ],
  end:[
    [0,'PREPARAÇÃO DE VOO','Cinco sistemas online. Órbita, obrigado por cuidar de mim.',[294,440,587]],
    [3.3,'CONTAGEM REGRESSIVA','Três… dois… um… Ignição!',[220,330,440,660]],
    [6.5,'DECOLAGEM','Rota de saída confirmada. Até logo, floresta!',[98,147,196,294]],
    [10.5,'ALTA ATMOSFERA','Espere… o comunicador está recebendo uma mensagem.',[587,784,587]],
    [14,'TRANSMISSÃO GALÁCTICA  /  POVO DE ÓRBITA','“Guss, ouvimos sua impressora pelas raízes. Olhe para a lua.”',[440,554,659,880]],
    [18.7,'TRANSMISSÃO GALÁCTICA  /  POVO DE ÓRBITA','“Deixamos o último fio para você. O que vai criar com ele?”',[330,440,554]],
    [23,'FIM DO CAPÍTULO','',[262,392,523,659,784]]
  ],
  dive:[[0,'OCEANO ALIENÍGENA','Mergulho guiado • Siga o pulso do núcleo até o fundo.',[330,247,165]],
    [3,'ARQUIVO SUBMERSO','Conexão estabelecida. Lendo o terminal…',[523,659,784]]]
}
export const lengths={start:24,end:28,dive:5.6}
function dive(stage,body,cam,s){
  const p=parts[3],y=p.y
  const {piece}=sanctuary(stage,p)
  piece.visible=!has(s.story.found,3)
  const seaBed=new T.PlaneGeometry(40,40,44,44)
  seaBed.rotateX(-PI/2)
  const coords=seaBed.attributes.position
  for(let i=0;i<coords.count;i++)coords.setY(i,ground(p.x+coords.getX(i),p.z+coords.getZ(i))-y)
  seaBed.computeVertexNormals()
  mesh(stage,seaBed,0x3188aa,p.x,y,p.z)
  const coral=group(stage)
  for(let i=0;i<64;i++){
    const a=i*2.4,r=4+4*sin(i*5)**2,x=p.x+r*sin(a),z=p.z+r*cos(a)
    for(let j=-1;j<=1;j++)drum(coral,i%3?0x33eac1:0xff7691,x+j*.19,ground(x,z)+.4,z,.07,.19,1.3+j*.36,5).rotation.z=-j*.4
  }
  bakeStatic(coral)
  stage.background=new T.Color(0x106597)
  stage.fog=new T.FogExp2(0x08618b,.088)
  stage.add(new T.HemisphereLight(0xecffff,0x8dbdee,2.42))
  const lamp=new T.PointLight(0x83ffcb,25)
  lamp.position.set(p.x,y+2,p.z+1);stage.add(lamp,body)
  const bubbles=stream(stage,170,0x9eefff,.06,(v,u,i)=>v.set(p.x+sin(55*i)*5,y+u*11,p.z+3+cos(i*12)*3))
  return t=>{
    const u=ease(t,0,4.35)
    body.position.set(p.x-1,SEA-1.5+(y-SEA+2.08)*u,p.z+3.7-2*u)
    body.rotation.y=2.42
    body.visible=true
    piece.rotation.y=t;piece.position.y=1.6+.15*sin(3*t)
    bubbles(t*.18)
    cam.position.set(p.x+3.5-3*u,y+8-5.6*u,p.z+8.3-1.9*u+max(0,1/cam.aspect-1)*3.2)
    cam.lookAt(p.x,y+4.5-3.1*u,p.z+1)
  }
}
function airlock(parent){
  const entry=group(parent,ship.x,1.23,ship.z+5.36)
  const neon=light(0x62fff2)
  box(entry,0x29325b,0,1.27,-.27,2.36,2.93,1,.34)
  box(entry,neon,0,1.29,.19,2.09,2.77,.17,.08)
  box(entry,0x10132f,0,1.31,.25,1.93,2.61,.16,.07)
  const ramp=group(entry,0,-.04,.23)
  ramp.rotation.x=.254
  box(ramp,0x4d526d,0,0,1.38,1.93,.14,2.95,.05)
  for(let j=0;j<8;j++)box(ramp,0x7988a2,0,.075,j*.34+.21,1.55,.045,.15)
  for(const sign of [-1,1])box(ramp,neon,sign*.9,.08,1.38,.096,.07,2.91)
  return bakeStatic(entry)
}

function shower(stage){
  const rock=new T.IcosahedronGeometry(.64,0),embers=light(0xffb841)
  const line=light(0xfff6ad)
  const trail=new T.MeshBasicMaterial({color:0xff6634,transparent:true,opacity:.49,depthWrite:false})
  const objects=Array.from({length:31},(_,i)=>{
    const g=group(stage)
    mesh(g,rock,embers)
    drum(g,line,0,3.2,0,.01,.5,6.5,8)
    drum(g,trail,0,4.45,0,.01,.85,9,8)
    g.rotation.x=.76
    g.scale.setScalar(i?.42+.44*sin(i*57)**2:1.27)
    return g
  })
  return t=>objects.forEach((o,i)=>{
    const v=i?((t*.6+i*.231)%1-.5)*40:(6.8-t)*10
    o.visible=t>3.3 && t<9.6 && (i!==0||v>-.2)
    o.position.set(i?-1-i%5*5:2.8,v+1,v*.95-.48)
  })
}

export function cinema(kind,{scene,map,renderer,player,s,sound,quality,ruins}){
  const stage=new T.Scene(),groundFX=group(scene)
  const cam=new T.PerspectiveCamera(48,1,.06,350)
  const body=player.body, isEnd=kind==='end'
  let t=0,last=-1,sequence
  $('cinema').hidden=false
  $('credits').hidden=true
  if(kind==='dive'){
    const descend=dive(stage,body,cam,s)
    sequence=()=>{
      player.animate(t,8*t,.65,false,false,false,1,0,0,0,6*t,0,0)
      descend(t)
      renderer.render(stage,cam)
    }
  }else{
    const {sky,planet}=orbit(stage)
    const {hull}=starship(stage)
    const thrust=exhaust(hull)
    const meteors=isEnd?null:shower(stage)
    const clouds=cloudbank(stage)
    const printer=isEnd?null:portable(body)
    ruins.console.visible=false
    const sparks=group(stage,2.8,.6,0)
    const burst=stream(sparks,290,0xff9840,.19,(v,u,i)=>{
      const f=(t-6.8)*u*11
      v.set(f*cos(i*23),f*sin(i*23)-f*.37,f*sin(i*45))
    })
    const dust=group(groundFX,ship.x,.68,ship.z)
    const grit=stream(dust,520,0xffca83,.17,(v,u,i)=>{
      const r=2+u*9
      v.set(cos(i*32)*r,3.7*sin(u*PI)*sin(i*73)**2,sin(i*32)*r)
    })
    const flash=new T.PointLight(0xff7126,0,26)
    flash.position.set(4,4,2);stage.add(flash)
    const xx=ship.x, zz=ship.z
    const entry=airlock(groundFX)
    const fill=new T.PointLight(0xffe5c4,23,14)
    fill.position.set(xx+3,5.2,zz+9)
    groundFX.add(fill)
    function surface(wide){
      const walk=isEnd?1-ease(t,0,3.35):ease(t,15.4,19.85)
      const flying=isEnd?t>3.35:t<14.7
      entry.visible=isEnd?t<3.35:t>15.5
      body.visible=isEnd?t<3.14:t>15.57
      body.position.set(xx+.15*walk,1.29-.64*walk,zz+5.76+2.42*walk)
      body.rotation.y=isEnd?PI:.19+.25*sin(t*2)
      player.animate(t,t*8,walk>.97?0:.78,false,false,false,0,0,0,0,0,0,0)
      body.scale.multiplyScalar(isEnd?1-ease(t,2.93,3.14):ease(t,15.53,15.84))
      if(printer){
        printer.position.set(0,.88+.025*sin(t*7),.76)
        for(const arm of player.limbs){arm.arm.rotation.x=-1.44;arm.arm.rotation.z=.08*arm.s}
      }
      map.wreck.visible=!flying
      dust.visible=isEnd?t>4.7:t>=14.65&&t<17.3
      if(dust.visible)grit(t*.92)
      if(flying){
        if(hull.parent!==groundFX)groundFX.add(hull)
        const f=isEnd?phase(t,5,8.5)**2:phase(14.7-t,0,2.7)
        hull.position.set(xx,2.75+f*23,zz-(isEnd?0:f*14))
        hull.rotation.set(isEnd?-ease(t,5.35,8.3)*1.27:.58*f,0,isEnd?0:-.2)
        thrust(t,isEnd?ease(t,3.75,5.2):.17)
      }else if(hull.parent===groundFX)stage.add(hull)
      if(!isEnd&&t<15.55){
        const a=phase(t,12,14.7)
        cam.position.set(xx+6*wide,5+8*(1-a),zz+13*wide)
        cam.lookAt(xx,2.75+(1-a)*19,zz-11*(1-a))
      }else if(isEnd&&t>=3.35){
        const y=hull.position.y
        cam.position.set(xx+10*wide,y+2,zz-10*wide)
        cam.lookAt(xx,y,zz)
      }else{
        const a=isEnd?phase(t,0,3.35):phase(t,15.55,24)
        const distance=(isEnd?7.6+a*4:10.6-a*5.25)*Math.sqrt(wide)
        cam.position.set(xx+(isEnd?4:2.4-2.8*a),isEnd?4.4:3.04,zz+8.05+distance)
        cam.lookAt(xx+.22,isEnd?2.59:2.35-.6*a,zz+5.56+2.52*walk)
      }
      cam.updateMatrixWorld()
      map.update(cam,s.time+t,s,.033,true,quality<1)
      map.visibility.update(cam,quality,true)
      renderer.render(scene,cam)
    }
    sequence=()=>{
      const wide=Math.max(1,1.08/cam.aspect)
      if(isEnd?t<8.5:t>=12){surface(wide);return}
      if(hull.parent!==stage)stage.add(hull)
      body.visible=false
      const altitude=isEnd?ease(t,8.5,14):1-ease(t,9,12)
      sky.visible=altitude>.24
      sky.rotation.y=sin(t*.17)*.17
      planet.rotation.y=.045*t
      clouds.visible=altitude<.998
      clouds.position.y=isEnd?5-26*(t-8.5):-91+31*(t-9)
      stage.background.set(0x819ae9)
      const cloudFade=1-altitude
      $('mist').style.opacity=String(.64*cloudFade)
      if(isEnd){
        const a=ease(t,10.9,16.5),exit=ease(t,21,28)
        hull.rotation.set(-1.27+1.12*a,.3*a,.18*sin(t))
        hull.position.set(0,.61*sin(t)+exit*7,exit*20)
        cam.position.set((14+4*a)*wide,(-5+11*a)*wide,(-9-1.5*a)*wide)
        cam.lookAt(0,exit*5,exit*12)
        planet.position.set(-58,-52,28)
        planet.scale.setScalar(49)
        thrust(t,1-a*.46)
      }else{
        const hit=ease(t,6.76,7.28),fall=ease(t,7,11.5)
        hull.rotation.set(.08*sin(t)+fall*.94,0,-.14+.16*cos(t)-hit*.53+.37*fall)
        hull.position.set(0,.45*sin(t),0)
        const a=ease(t,0,6.7)
        cam.position.set((16-3*a)*wide,(4+1.9*sin(.88*t))*wide,(-11+17*a)*wide)
        cam.lookAt(0,0,0)
        meteors(t)
        sparks.visible=t>=6.8&&t<8.4
        if(sparks.visible)burst(t)
        flash.intensity=190*max(0,1-Math.abs(t-6.86)*3)
        thrust(t,.8-.72*hit)
      }
      renderer.render(stage,cam)
    }
    if(printer) groundFX.userData.printer=printer
  }
  function tick(dt){
    t+=dt
    if(t>=lengths[kind])return true
    const cue=cues[kind].findLastIndex(c=>c[0]<=t)
    if(cue!==last){
      const [,label,caption,notes]=cues[kind][cue]
      $('shotLabel').textContent=label
      $('subtitle').textContent=caption
      sound(kind,cue,notes)
      last=cue
    }
    cam.aspect=innerWidth/innerHeight
    cam.updateProjectionMatrix()
    $('filmProgress').style.transform='scaleX('+t/lengths[kind]+')'
    $('credits').hidden=!isEnd||t<23
    const flash=kind==='start'?max(0,1-Math.abs(t-14.75)*1.36, .49-Math.abs(t-6.8)*2):0
    $('mist').style.opacity=String(flash)
    sequence()
    return false
  }
  function dispose(){
    if(groundFX.userData.printer)disposeOwned(groundFX.userData.printer)
    scene.add(body)
    body.scale.setScalar(1)
    body.visible=map.wreck.visible=ruins.console.visible=true
    disposeOwned(groundFX)
    disposeOwned(stage)
    $('cinema').hidden=true
  }
  return {kind,tick,dispose}
}
