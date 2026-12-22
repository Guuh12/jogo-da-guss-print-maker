import {regalia} from '../story/Moon.js'
import * as T from 'three'
import { slots, tones, wardrobe } from '../player/Equipment.js'
import { figures, miniature, toggleExhibit, SHELF } from './Figures.js'
const $=id=>document.getElementById(id)
const paths=[
  'M3 15V11a9 9 0 0 1 18 0v5h-4l-2 5H8l-2-6z M6 10h12v5H6z',
  'M8 3 3 5 1 12l4 2 2-3v10h10V11l2 3 4-2-2-7-5-2a4 4 0 0 1-8 0Z M10 12h4',
  'M8 6V4q0-2 4-2t4 2v2 M4 20V9q0-3 4-3h8q4 0 4 3v11q0 2-2 2H6q-2 0-2-2Z M8 19v-6h8v6Z M9 9h6',
  'M12 2 15 9 22 10 17 15 18 22 12 18 6 22 7 15 2 10 9 9Z',
]
const symbol=i=>'<svg viewBox="0 0 24 24"><path d="'+paths[i]+'" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8"/></svg>'
const number=i=>String(i+1).padStart(2,'0')

// Uma prévia 3D sob demanda. As poses da cena de jogo continuam intactas.
// Compartilhamos o renderer, materiais e geometrias do personagem.
function studio(renderer,body){
  const scene=new T.Scene(), pose=body.clone()
  const sources=[], copies=[]
  body.traverse(o=>sources.push(o))
  pose.traverse(o=>copies.push(o))
  const key=new T.DirectionalLight(0xfff8e5,2.28)
  key.position.set(-3,6,5)
  const rim=new T.DirectionalLight(0x68dfff,2.3)
  rim.position.set(4,3,-4)
  const under=new T.HemisphereLight(0xfffaff,0xb6a3ed,1.94)
  scene.add(key,rim,under)
  const camera=new T.OrthographicCamera(-1.84,1.84,1.84,-1.84,.1,30)
  camera.position.set(0,2.18,7)
  camera.lookAt(0,1.46,0)
  const previews=new Map()
  let target
  const size=428,pixels=new Uint8Array(size*size*4)
  function draw(canvas,object){
    const old=renderer.getRenderTarget(),bg=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
    target??=new T.WebGLRenderTarget(size,size,{samples:2})
    target.texture.colorSpace=T.SRGBColorSpace
    scene.add(object)
    try{
      renderer.setClearColor(0,0)
      renderer.setRenderTarget(target)
      renderer.render(scene,camera)
      renderer.readRenderTargetPixels(target,0,0,size,size,pixels)
    } finally {
      renderer.setRenderTarget(old)
      renderer.setClearColor(bg,alpha)
      scene.remove(object)
    }
    const ctx=canvas.getContext('2d')
    canvas.width=canvas.height=size
    const output=ctx.createImageData(size,size)
    for(let i=0;i<size;i++) output.data.set(pixels.subarray(i*size*4,(i+1)*size*4),(size-i-1)*size*4)
    ctx.putImageData(output,0,0)
  }
  function portrait(angle){
    for(let i=1;i<copies.length;i++) {
      copies[i].visible=sources[i].visible
      if(copies[i].isMesh) copies[i].material=sources[i].material
    }
    pose.visible=true
    pose.rotation.y=angle
    draw($('gussModel'),pose)
  }
  function picture(id){
    if(!previews.has(id)){
      const el=document.createElement('canvas'),figure=miniature(id)
      figure.scale.setScalar(1.95)
      figure.rotation.y=-.31
      draw(el,figure)
      previews.set(id,el.toDataURL())
    }
    return previews.get(id)
  }
  function shelf(canvas,model){
    // A prateleira da base permanece no mundo. A cópia utiliza as mesmas malhas.
    const exhibit=model.clone()
    exhibit.rotation.set(0,-.077,0)
    exhibit.position.set(0,-.112,0)
    exhibit.scale.setScalar(1.13)
    draw(canvas,exhibit)
  }
  return {portrait,picture,shelf,dispose:()=>target?.dispose()}
}
// Leitura no menu inicial, organização das prateleiras dentro da partida.
export function collectionBook(picture, save) {
  let m, selected=0, preview=false
  function album(){
    const count=m.figures.length, f=figures[selected]
    const found=m.figures.includes(selected),hidden=m.stored.includes(selected)
    const grid=$('albumGrid')
    grid.innerHTML=figures.map(({id,name,color})=>{
      const ok=m.figures.includes(id)
      const image=ok ? picture(id) : null
      const badge=image ? '<img src="'+image+'" alt="">' : '<div class="secretArt">'+(ok?'★':'?')+'</div>'
      return '<button data-figure="'+id+'" class="'+(ok?'found':'hiddenArt')+'" aria-pressed="'+(selected===id)+
        '" style="--tint:#'+color.toString(16).padStart(6,'0')+'"><em>#'+number(id)+'</em>'+badge+'<b>'+(ok?name:'Secreta')+'</b></button>'
    }).join('')
    $('albumProgress').textContent=count===10?'Série completa!':count+' de 10 encontradas'
    $('albumBar').style.width=count*10+'%'
    $('albumDetail').innerHTML='<div><b>#'+number(selected)+' · '+(found?f.name:'Pista de exploração')+'</b><span>'+
      (found?(hidden?'Guardada no álbum':m.base.some(b=>b.k===SHELF)?'Exposta na base':'Pronta para exibir'):f.hint)+
      '</span></div>'+(found && !preview?'<button id="toggleFig">'+(hidden?'Expor':'Guardar')+'</button>':'')
    if(found && !preview)$('toggleFig').onclick=()=>{toggleExhibit(m,selected);save();album()}
  }
  $('albumGrid').onclick=e=>{
    const b=e.target.closest('[data-figure]')
    if(b){
      selected=Number(b.dataset.figure)
      album()
      $('albumGrid').querySelector('[aria-pressed=true]').focus({preventScroll:true})
    }
  }
  return function openBook(maker, readOnly=false) {
    m=maker
    preview=readOnly
    selected=m.figures.at(-1)??0
    album()
  }
}

export function lookbook(renderer,player,get,save,openBook){
  const equip=wardrobe(player)
  const legendary=regalia(player)
  const viewer=studio(renderer,player.body)
  let slot=0,angle=-.39,tab='items'
  const panel=$('inventory')
  function apply(s,preview=false){
    legendary(s.story?.gear??0)
    equip(s.maker.outfit,!preview && s.maker.ride===7)
    player.jet.visible=s.jet && s.maker.outfit[2]===0 && (preview||s.maker.ride!==7)
  }
  function showGuss(){
    apply(get(),true)
    viewer.portrait(angle)
  }
  const narrow=matchMedia('(max-width:740px)')
  function controls(){
    const outfit=get().maker.outfit
    $('gearSlots').innerHTML=slots.map(([title,...names],i)=>
      '<button data-gear="'+i+'" aria-pressed="'+(slot===i)+'" style="--tint:'+tones[i][outfit[i]]+'">'+symbol(i)+
      '<div><span>'+title+'</span><b>'+names[outfit[i]]+'</b></div></button>').join('')
    $('looks').innerHTML=slots[slot].slice(1).map((name,n)=>
      '<button data-look="'+n+'" aria-pressed="'+(outfit[slot]===n)+'" style="--tint:'+tones[slot][n]+'"><i></i>'+name+'</button>').join('')
    $('lookTitle').textContent=slots[slot][0]
    showGuss()
  }
  $('gearSlots').onclick=e=>{
    const b=e.target.closest('[data-gear]')
    if(!b) return
    slot=Number(b.dataset.gear)
    angle=slot===2?Math.PI-.36:-.39
    controls()
    $('gearSlots').children[slot].focus({preventScroll:true})
  }
  $('looks').onclick=e=>{
    const b=e.target.closest('[data-look]')
    if(!b)return
    get().maker.outfit[slot]=Number(b.dataset.look)
    controls()
    $('looks').children[Number(b.dataset.look)].focus({preventScroll:true})
    save()
  }
  $('rotateLeft').onclick=()=>{angle-=Math.PI/3;showGuss()}
  $('rotateRight').onclick=()=>{angle+=Math.PI/3;showGuss()}
  const canvas=$('gussModel')
  let lastX
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);lastX=e.clientX}
  canvas.onpointermove=e=>{
    if(!canvas.hasPointerCapture(e.pointerId)||Math.abs(e.clientX-lastX)<5)return
    angle+=(e.clientX-lastX)*.019
    lastX=e.clientX
    showGuss()
  }
  function show(next='items'){
    tab=next
    panel.dataset.tab=tab
    $('albumCount').textContent=get().maker.figures.length+'/10'
    for(const b of panel.querySelectorAll('[data-page]'))
      b.setAttribute('aria-pressed',b.dataset.page===tab?'true':'false')
    if(tab==='album') openBook(get().maker)
    else if(tab==='style'||!narrow.matches) controls()
  }
  narrow.addEventListener('change',()=>{
    if(!panel.hidden && tab!=='album'){
      if(!narrow.matches)show('items')
      else if(tab==='style')controls()
    }
  })
  $('bagTabs').onclick=e=>{
    const b=e.target.closest('[data-page]')
    if(b)show(b.dataset.page)
  }
  return {apply,show,picture:viewer.picture,shelf:viewer.shelf,open(next){
    slot=0;angle=-.39
    show(next)
  },dispose:viewer.dispose}
}
