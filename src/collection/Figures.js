import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ground } from '../world/terrain.js'
import { box, ball, drum, ring, group, light, bake } from '../graphics/models.js'
import { share } from '../core/resources.js'

export const SHELF=15
export const figures=[
  ['Guss Piloto','Procure atrás da nave caída, do lado noroeste.',-20,-19,0xffba13],
  ['AstroDog','Entre na gruta a oeste e olhe para a parede esquerda.',-64,6,0xb96330],
  ['CosmoCat','Vasculhe as dunas no nordeste do Deserto Vermelho.',64,-44.5,0xad66f2],
  ['Frosty','Suba até a borda da cachoeira das montanhas.',-46,-50,0x293c66,7.66],
  ['Pyron','Explore a borda sul da cratera do vulcão.',-53.5,56.5,0xff4924],
  ['Blubi','Na gruta da Floresta Fluorescente, olhe para a esquerda.',52.5,54.5,0x2ddbd8],
  ['Lumi','A leste da queda-d’água da floresta que brilha.',56.5,13.5,0xff609c],
  ['TerraShell','Entre o cristal mais ao sul do centro e a sombra de uma ilha.',0,26,0x6ac968],
  ['Pixel','Voe até a ilha flutuante do sul e procure na borda sul.',3,35,0xe3f4ff,9],
  ['Guss Solar','Voe até a ilha flutuante do nordeste e olhe atrás da estrela.',12,-18.7,0xffc629,6],
].map(([name,hint,x,z,color,y],id)=>({id,name,hint,x,z,color,y:y??ground(x,z)}))

const ink=0x11162e,milk=0xfff3dc,aqua=0x3ffbfa,orange=0xff7816,gold=0xffbd2a
const materials=share(new T.MeshLambertMaterial({vertexColors:true}))
const molds=new Map()
// Uma geometria por miniatura com cores por vértice. A prateleira, a
// galeria e o objeto coletável compartilham a mesma geometria imutável.
function mold(id){
  const g=new T.Group(),c=figures[id].color
  const B=(...args)=>box(g,...args)
  const D=(...args)=>drum(g,...args)
  const O=(color,x,y,z,w,h=w,d=w)=>ball(g,color,x,y,z,w,h,d,12)
  const duck=id===0||id===9
  D(ink,0,.047,0,.425,.448,.094,24)
  D(id===9?gold:aqua,0,.096,0,.414,.42,.034,24)
  D(0x38395b,0,.126,0,.4,.414,.038,24)
  B(duck?milk:c,0,.394,0,.451,.46,.375,.124)
  B(id===8?ink:milk,0,.407,.178,.265,.247,.058,.026)
  B(duck?gold:aqua,0,.434,.216,.142,.061,.036,.011)
  for(const k of [-1,1]){
    B(duck?ink:c,.148*k,.223,.043,.198,.183,.282,.056)
    O(duck?milk:c,.246*k,.391,0,.092,.159,.104)
  }
  B(c,0,.906,0,.918,.723,.687,.209)
  if(id===1 || id===2 || id===7 || id===3) O(milk,0,.826,.312,.331,.182,.084)
  if(id===8 || id===0) B(ink,0,.95,.335,.848,.323,.078,.13)
  if(id===6){
    B(milk,0,.877,.029,.796,.551,.69,.167)
    O(c,0,1.205,0,.542,.257,.416)
    for(let j=-1;j<=1;j++) O(milk,j*.258,1.26,.357-Math.abs(j)*.038,.08,.061,.057)
  }
  for(const k of [-1,1]){
    if(id===0) O(ink,.456*k,.934,0,.113,.182,.183)
    if(id===1) {
      O(0x672f24,k*.447,.972,.041,.136,.29,.223).rotation.z=.16*k
      O(0x79382c,k*.212,1.02,.342,.126,.133,.039)
    }
    if(id===2 || id===4) {
      D(id===4?orange:c,k*.307,1.318,0,.012,.185,.373,5).rotation.z=-k*.28
      O(id===4?gold:0xff9fce,k*.306,1.313,.107,.067,.098,.054)
    }
    if(id===3) O(0x79e4ff,k*.242,1.205,0,.083,.215,.119).rotation.z=-.29*k
    if(id===5) O(0x81fff9,.166*k,1.298,0,.105,k===1?.16:.091,.104)
    if(id===7) O(0x216853,k*.229,.512,-.16,.197,.281,.209)
    if(id===8) B(0x4285df,k*.476,.947,0,.111,.31,.33,.043)
    const x=k*.212, eye=id===8?aqua:ink
    O(eye,x,.956,.375,.092,.113,.049)
    O(0xffffff,x-.023,.993,.418,.026,.029,.015)
    O(0xff8e93,k*.294,.816,.358,.055,.027,.022)
  }
  if(duck){
    O(orange,0,.798,.393,.163,.076,.126)
    O(0xff9836,0,.831,.411,.176,.047,.125)
    if(id===0){
      O(0x2961bd,0,1.228,0,.44,.211,.348)
      O(ink,0,1.192,.22,.427,.038,.296)
      O(gold,0,1.444,0,.065)
    }else{
      D(gold,0,1.269,0,.331,.315,.128)
      for(let j=-2;j<=2;j++)D(0xffdb48,j*.133,1.41,.083,.007,.081,.268,5)
      O(0x41dafa,0,1.306,.312,.063)
    }
  }else if(id===8){
    D(ink,0,1.352,0,.031,.032,.237)
    O(orange,0,1.482,0,.092)
  }else {
    O(id===3?orange:ink,0,.835,.397,.064,.04,.042)
    if(id===3||id===4)D(id===4?gold:0x96f8ff,0,1.316,0,.011,.137,.393,6)
  }
  const parts=[]
  g.updateMatrixWorld(true)
  g.traverse(o=>{
    if(!o.isMesh)return
    const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
    geo.applyMatrix4(o.matrixWorld)
    const colors=new Float32Array(geo.attributes.position.count*3)
    for(let i=0;i<colors.length;i+=3) o.material.color.toArray(colors,i)
    geo.setAttribute('color',new T.BufferAttribute(colors,3))
    parts.push(geo)
  })
  const geometry=share(mergeGeometries(parts))
  for(const p of parts) p.dispose()
  molds.set(id,geometry)
}
export function miniature(id){
  if(!molds.has(id)) mold(id)
  return new T.Mesh(molds.get(id),materials)
}

const glow=share(light(0x82fbff))
export function displayCase(g,preview=false){
  const frame=group(g)
  box(frame,0x18244c,0,1.281,-.312,2.926,2.52,.133,.055)
  for(const side of [-1,1]){
    box(frame,0xffe9c4,1.416*side,1.273,0,.147,2.545,.856,.057)
    box(frame,orange,1.417*side,1.277,.422,.116,2.33,.047,.022)
  }
  for(const y of [.19,1.268,2.346]){
    box(frame,0x405581,0,y,0,2.784,.128,.813,.042)
    box(frame,glow,0,y,.403,2.665,.037,.025)
  }
  box(frame,ink,0,.064,0,2.844,.137,.79,.044)
  box(frame,ink,0,2.588,-.006,2.973,.373,.872,.073)
  const glyphs=['11111000101110011111','101101101101111','111100111001111','111100111001111','000000000000000','111001111001111','110101101101110']
  let cursor=-13.5
  glyphs.forEach((rows,i)=>{
    const width=rows.length/5
    for(let k=0;k<rows.length;k++) if(rows[k]==='1')
      box(frame,i>4?gold:glow,(cursor+k%width)*.051,2.598+(2-Math.floor(k/width))*.051,.437,.052,.052,.023)
    cursor+=width+1
  })
  for(let i=0;i<10;i++){
    const x=(i%5-2)*.53,y=(i<5?1.332:.254)
    drum(frame,0x243058,x,y+.025,.02,.239,.239,.047,16)
    if(!preview){
      const fig=miniature(i)
      fig.scale.setScalar(.472)
      fig.position.set(x,y+.05,.025)
      fig.visible=false
      g.add(fig)
      ;(g.exhibits??=[]).push(fig)
    }
  }
  bake(frame)
}
export function syncShelf(obj,m){
  if(!obj.exhibits) return
  for(const [i,fig] of obj.exhibits.entries())
    fig.visible=m.figures.includes(i)&&!m.stored.includes(i)
}
export function collect(m,id){
  if(!figures[id]||m.figures.includes(id))return false
  m.figures.push(id)
  return true
}
export function toggleExhibit(m,id){
  if(!m.figures.includes(id))return
  if(m.stored.includes(id))m.stored=m.stored.filter(i=>i!==id)
  else m.stored.push(id)
}
export function secrets(scene,map,api){
  const items=figures.map(f=>{
    const root=group(scene,f.x,f.y+.012,f.z)
    const model=miniature(f.id)
    model.scale.setScalar(.79)
    root.add(model)
    ring(root,glow,0,.061,0,.386,.018).rotation.x=Math.PI/2
    const sparkle=group(root)
    for(let i=0;i<3;i++){
      const x=Math.sin(i*2.1)*.411,z=Math.cos(i*2.1)*.411
      box(sparkle,glow,x,i*.25+.583,z,.05,.162,.047,.019)
      box(sparkle,glow,x,i*.25+.583,z,.146,.045,.048,.019)
    }
    bake(sparkle)
    map.visibility.track(root,1.75,27)
    map.pickupSites.push({x:f.x, z:f.z, r:.33})
    return {root,model,sparkle}
  })
  function reset(s){
    items.forEach(({root},i)=>{root.visible=!s.maker.figures.includes(i)})
  }
  function find(s,closest){
    for(const f of figures){
      const {root,model,sparkle}=items[f.id]
      if(!root.visible)continue
      const dx=s.x-f.x,dz=s.z-f.z
      if(dx*dx+dz*dz>900)continue
      model.rotation.y=Math.sin(s.time*.9+f.id)*.35
      sparkle.rotation.y=s.time*1.4
      sparkle.position.y=Math.sin(s.time*3)*.11
      const d=Math.hypot(dx,dz)
      if(d>2.52 || Math.abs(s.y-f.y)>1.7 || d>closest.best)continue
      closest={best:d,near:{kind:'figure',id:f.id,label:'Coletar miniatura · '+f.name,distance:d}}
    }
    return closest
  }
  function take(s,id){
    if(!collect(s.maker,id))return
    items[id].root.visible=false
    api.ding()
    api.toast('Guss3D · '+figures[id].name+'  •  '+s.maker.figures.length+'/10',3)
    api.save()
  }
  return {find,take,reset}
}
