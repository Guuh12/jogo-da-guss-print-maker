import * as T from 'three'
import {group,ball,ring,box,drum,mesh,light,bakeStatic} from '../graphics/models.js'
import {parts,has} from './StoryData.js'

const navy=0x22234b, trim=0x505985, milk=0xfff7e6, red=0xff5218
const half=Math.PI/2
export function component(parent,i) {
  const g=group(parent), glow=light(parts[i].color)
  if(i===0) {
    drum(g,navy,0,-.26,0,.14,.3,.62)
    const dish=group(g,0,.16,0)
    dish.rotation.x=.83
    drum(dish,milk,0,0,0,.68,.19,.34)
    drum(dish,glow,0,.18,0,.53,.53,.03)
    drum(dish,navy,0,.35,0,.034,.064,.41)
    ball(dish,glow,0,.56,0,.115)
  } else if(i===1) {
    box(g,navy,0,0,0,1.23,.72,.72,.18)
    for(const a of [-1,1]){
      ball(g,milk,a*.31,.03,.27,.292)
      ball(g,glow,a*.31,.03,.4,.217)
    }
    box(g,red,0,.38,0,.74,.11,.48,.04)
  } else if(i===2) {
    for (const [color,z,r1,r2,h] of [[navy,0,.43,.56,1.38],[red,.45,.49,.49,.27],[milk,.8,.22,.43,.47],[glow,-.72,.48,.48,.05]])
      drum(g,color,0,0,z,r1,r2,h).rotation.x=half
    ring(g,trim,0,0,-.73,.52,.09)
  } else if(i===3) {
    ball(g,glow,0,0,0,.47)
    for(let k=0;k<3;k++) ring(g,navy,0,0,0,.52,.07).rotation.y=k*Math.PI/3
    ring(g,milk,0,0,0,.62,.055).rotation.x=half
  } else {
    mesh(g,new T.OctahedronGeometry(.78),glow).scale.set(.58,1,.58)
    ring(g,milk,0,0,0,.65,.09).rotation.x=half
    for(const k of [-1,1])drum(g,navy,0,k*.57,0,.18,.25,.18,6)
  }
  return bakeStatic(g)
}
// Mesmo casco na superfície, na órbita e no projetor.
export function starship(parent,damaged=false) {
  const hull=group(parent), g=group(hull), neon=light(0x58faff)
  ball(g,milk,0,0,0,2.04,1.85,4.86,24)
  ball(g,navy,0,-.56,.06,2,1.43,4.53)
  ball(g,red,0,.08,3.13,1.48,1.23,1.84)
  ball(g,navy,0,1.02,.55,1.54,1.42,2.24)
  ball(g,0x176294,0,1.18,.62,1.46,1.36,2.14)
  ball(g,0x66e4ff,-.5,1.97,1.24,.66,.51,1.05)
  box(g,red,0,1.93,-2.89,.31,3.63,1.98,.12).rotation.x=-.37
  box(g,milk,0,3.32,-3.47,.35,.41,1.86,.1).rotation.x=-.37
  for(const k of [-1,1]){
    const wing=group(g,k*2.87,-.13,-.53)
    wing.rotation.y=k*.34
    box(wing,red,0,0,0,3.5,.39,2.57,.16)
    box(wing,milk,k*.15,.07,0,3.15,.3,1.95,.12)
    box(wing,navy,k*1.62,.28,0,.25,.87,2,.1).rotation.z=-k*.4
    box(wing,neon,k*1.62,.7,0,.22,.12,1.5)
    drum(g,navy,k*1.21,.03,-3.73,.91,.91,2.5).rotation.x=half
    drum(g,red,k*1.21,.03,-4.3,.94,.94,.47).rotation.x=half
    ring(g,neon,k*1.21,.03,-4.99,.72,.074)
    ball(g,neon,k*1.21,.03,-4.98,.54,.54,.12)
    for(let j=0;j<3;j++) ball(g,navy,k*(1.63-j*.19),.26,2+j*.57,.228)
    box(g,trim,k*1.19,-1.47,.07,.35,1.33,1.27,.14)
    box(g,navy,k*1.19,-2,.07,.76,.33,1.92,.14)
  }
  bakeStatic(g)
  const fittings=[[-2.57,.58,0,1],[0,.55,4.69,.96],[3.22,.32,-.37,1.59],[0,1.33,2.97,1.08],[0,2.48,-1.36,1.1]]
  const sockets=fittings.map(([x,y,z,k],id)=>{
    const ok=component(hull,id)
    ok.position.set(x,y,z)
    ok.scale.setScalar(k)
    if(!damaged) return {ok}
    const scrap=group(hull,x,y-.15,z)
    box(scrap,0x4b3940,0,0,0,1,.55,1,.12)
    for(let j=-1;j<2;j++)box(scrap,j?trim:red,j*.28,.21,.17,.16,.56,.51).rotation.z=j*.41+.26
    scrap.rotation.z=.25
    return {ok,scrap:bakeStatic(scrap)}
  })
  let previous
  function repair(mask) {
    if(mask===previous || !damaged) return
    previous=mask
    sockets.forEach(({ok,scrap},i)=>{ok.visible=has(mask,i);scrap.visible=!ok.visible})
    const tilt=mask===31?0:1
    hull.rotation.set(.14*tilt,.05*tilt,-.18*tilt)
    hull.position.y=2.15-.85*tilt
  }
  repair(0)
  return {hull,repair}
}
export function hologram(parent) {
  const {hull}=starship(parent)
  const holo=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying float edge;
      void main(){vec4 p=modelViewMatrix*vec4(position,1.);
      edge=1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));
      gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying float edge;
      void main(){float s=step(.65,fract(gl_FragCoord.y/4.));
      gl_FragColor=vec4(.18,.9,1.,.12+.55*edge*edge+.13*s);}`
  })
  hull.traverse(o=>{if(o.isMesh)o.material=holo})
  return hull
}
export function portable(parent) {
  const g=group(parent)
  for(const k of [-1,1]){
    box(g,navy,0,k*.34,0,.94,.16,.63,.05)
    box(g,milk,k*.375,0,0,.088,.69,.45)
  }
  box(g,red,0,.195,.03,.23,.18,.41,.025)
  box(g,light(0x56ffff),0,-.14,.06,.35,.24,.34,.05)
  ring(g,red,-.28,.44,0,.14,.052)
  return bakeStatic(g)
}
