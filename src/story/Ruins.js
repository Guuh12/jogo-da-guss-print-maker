import * as T from 'three'
import {group,drum,ring,box,light,bakeStatic} from '../graphics/models.js'
import {parts,has,dock} from './StoryData.js'
import {ground,ship,SEA} from '../world/terrain.js'
import {component,hologram} from './Starship.js'
const {PI,sin,cos,hypot}=Math

function consoleModel(parent,x,y,z,glass) {
  const terminal=group(parent,x,y,z)
  box(terminal,0x293652,0,.56,0,.53,1.24,.48,.09)
  const pad=group(terminal,0,1.26,0)
  pad.rotation.x=-.52
  box(pad,0xe3e7ff,0,0,0,1.04,.82,.19,.1)
  box(pad,0x10172f,0,0,.08,.94,.72,.11,.04)
  for(let k=0;k<4;k++)box(pad,glass,-(k%2)*.11,.21-k*.14,.145,.7-(k%2)*.22,.056,.024)
  return bakeStatic(terminal)
}
export function sanctuary(parent,p) {
  const root=group(parent,p.x,p.y,p.z),stone=group(root)
  const glass=light(p.color)
  for(const sign of [-1,1]){
    const h=sign<0?4.65:3.4, x=sign*1.97
    const base=ground(p.x+x,p.z-1.16)-p.y
    const pillar=group(stone,x,base,-1.16)
    box(pillar,0x46466e,0,h*.5-.25,0,.89,h+.56,.97,.085)
    for(const y of [0,h*.71,h]){
      box(pillar,0x9294bf,0,y,0,1.09,.36,1.13,.06)
      box(pillar,glass,0,y-.28,0,1,.08,1)
    }
    box(pillar,glass,0,h*.38,.498,.12,h*.46,.03)
    box(pillar,0x231f4b,0,h*.74,.55,.62,.62,.13).rotation.z=.785
    box(pillar,glass,0,h*.74,.63,.31,.31,.05).rotation.z=.785
  }
  drum(stone,0x393955,0,-.16,0,1.03,1.25,.68,8)
  drum(stone,glass,0,.18,0,.94,.94,.07,8)
  drum(stone,0x161930,0,.245,0,.83,.88,.1,8)
  for(let j=0;j<9;j++){
    const a=(j-4)*.43
    box(stone,glass,1.15*sin(a),1.74+1.15*cos(a),-.63,.19,.19,.19).rotation.z=.785-a
  }
  bakeStatic(stone)
  consoleModel(root,1.28,ground(p.x+1.28,p.z+.56)-p.y,.56,glass)
  const piece=component(root,p.id)
  return {root,piece}
}
export function sites(scene,map) {
  const list=parts.map(p=>{
    const {root,piece}=sanctuary(scene,p)
    map.pickupSites.push({x:p.x,z:p.z,r:3.2})
    for(const x of [p.x-1.97,p.x+1.97]){
      const bottom=ground(x,p.z-1.16)
      map.solids.push({x,z:p.z-1.16,bottom:bottom-.6,top:bottom+(x<p.x?4.8:3.58),r:.57,halfX:0,halfZ:0})
    }
    map.cutaway?.(root)
    map.visibility.track(root,8,85)
    const y=Math.max(p.y,SEA)
    const signal=group(scene,p.x,y,p.z)
    const ray=new T.MeshBasicMaterial({color:p.color,transparent:true,opacity:.38,depthWrite:false,fog:false})
    drum(signal,ray,0,10,0,.036,.131,19)
    const pulse=ring(signal,ray,0,.67,0,1,.04)
    pulse.rotation.x=PI/2
    if(p.id===3){
      drum(signal,0xff5421,0,0,0,.75,.84,.84)
      drum(signal,light(p.color),0,.45,0,.58,.68,.24)
      drum(signal,0xfff6dc,0,.86,0,.19,.22,.74)
    }
    return {piece,signal,pulse,ray}
  })
  const console=group(scene,ship.x-1.88,.6,ship.z+4.46)
  consoleModel(console,0,0,0,light(0x67ffef))
  const projection=hologram(console)
  projection.position.y=2.1
  projection.scale.setScalar(.173)
  map.visibility.track(console,3,42)
  function update(s){
    projection.rotation.y=s.time*.8
    list.forEach(({piece,signal,pulse,ray},i)=>{
      const t=s.time+i
      piece.visible=!has(s.story.found,i)
      signal.visible=piece.visible
      if(!piece.visible)return
      piece.rotation.y=t
      piece.position.y=1.62+.13*sin(t*2.6)
      pulse.scale.setScalar(.6+(t%2)*1.24)
      ray.opacity=.25+.21*(1+sin(t*3))
    })
  }
  return {update,console}
}
export function encounter(s){
  const near=p=>hypot(s.x-p.x,s.z-p.z)
  if((near(dock)<3.55||near(ship)<6.45)&&s.y<6.6)return -1
  for(const p of parts) if(near(p)<3.4&&Math.abs(s.y-Math.max(SEA,p.y))<3.6)return p.id
  return null
}
