import { copperCost, queueSize } from '../core/Balance.js'
import * as T from 'three'
import { icon } from '../inventory/Inventory.js'
import { bearing, dist } from '../companions/companions.js'
import { pickups } from '../world/expedition.js'
import { names, supplies } from '../inventory/survival.js'
import { PYRON, printRate } from '../companions/companions.js'
import { plans, spools, hues, sources, recipeState, extrude, improvePrinter, queueEstimates } from './Recipes.js'

// Só a peça selecionada é renderizada. A miniatura fica em cache e a
// mesma geometria é usada na mesa. Nenhum contexto WebGL adicional.
export function thumbnails(renderer,studio){
  const cache=[]
  return id=>{
    if(cache[id]) return cache[id]
    const scene=new T.Scene(), target=new T.WebGLRenderTarget(480,300,{samples:2})
    target.texture.colorSpace=T.SRGBColorSpace
    const obj=studio.model(id).clone()
    obj.visible=true
    obj.position.set(0,0,0)
    obj.rotation.y=id>=6?-.55:-.54
    scene.add(obj)
    const sun=new T.DirectionalLight(0xfff3df,2.42)
    sun.position.set(-4,8,6)
    const rim=new T.DirectionalLight(0x62cfff,2.25)
    rim.position.set(5,3,-4)
    scene.add(sun,rim,new T.HemisphereLight(0xfffaff,0xb19afc,1.96))
    const box=new T.Box3().setFromObject(obj),size=box.getSize(new T.Vector3())
    obj.position.sub(box.getCenter(new T.Vector3()))
    const r=Math.max(size.x/1.6,size.y+.33*size.z)*.615
    const cam=new T.OrthographicCamera(-1.6*r,1.6*r,r,-r,.1,50)
    cam.position.set(0,2.25,6)
    cam.lookAt(0,0,0)
    const prev=renderer.getRenderTarget(),clip=renderer.localClippingEnabled
    const bg=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
    const px=new Uint8Array(480*300*4)
    try {
      renderer.localClippingEnabled=false
      renderer.setClearColor(0,0)
      renderer.setRenderTarget(target)
      renderer.render(scene,cam)
      renderer.readRenderTargetPixels(target,0,0,480,300,px)
    } finally {
      renderer.setRenderTarget(prev)
      renderer.setClearColor(bg,alpha)
      renderer.localClippingEnabled=clip
      target.dispose()
    }
    const canvas=document.createElement('canvas')
    canvas.width=480
    canvas.height=300
    const ctx=canvas.getContext('2d'),im=ctx.createImageData(480,300)
    for(let y=0;y<300;y++) im.data.set(px.subarray(y*1920,(y+1)*1920),(299-y)*1920)
    ctx.putImageData(im,0,0)
    cache[id]=canvas.toDataURL()
    return cache[id]
  }
}
const color=i=>'#'+hues[i].toString(16).padStart(6,'0')
function spool(i){
  return '<svg class="rollIcon" style="color:'+color(i)+'" viewBox="0 0 40 40"><rect fill="currentColor" x="8" y="8" width="24" height="24" rx="5"/><g fill="#8291b1" stroke="#bac8e6" stroke-width="1.4"><rect x="4" y="4" width="5" height="32" rx="2"/><rect x="31" y="4" width="5" height="32" rx="2"/></g><path d="M13 9V31M18 8V32M23 8V32M28 9V31" stroke="#141d4244" stroke-width="2"/></svg>'
}
export function showWorkshop(s,id,preview,api){
  const m=s.maker,project=plans[id],status=recipeState(s,id),list=document.getElementById('options7')
  const vehicles=id>=6, speed=printRate(m),rate=Number(speed.toFixed(1)).toLocaleString('pt-BR')
  const copper=s.bag.units[7],price=copperCost[m.level],upgrade=price>0
  const text=st=>st.made?'Concluído':st.queued?'Na fila':st.locked?'Bloqueado':st.full?'Fila cheia':st.missing?'Faltam itens':'Disponível'
  const rows=plans.filter(p=>(p.id>=6)===vehicles).map(p=>{
    const st=recipeState(s,p.id)
    return '<button data-plan="'+p.id+'" aria-pressed="'+(p.id===id)+'" class="plan '+(p.id===id?'chosen':'')+'">'+spool(p.colors[0])+
      '<div>'+p.name+'<span class="'+(st.ready?'yes':'')+'">'+(st.locked?'Nível '+p.level:text(st))+'</span></div></button>'
  }).join('')
  const nearby = item => {
    let best=null, earliest=Infinity
    function check(p,key) {
      if (s.bag.timers[key]>s.time) {earliest=Math.min(earliest,s.bag.timers[key]);return}
      if (!best || dist(s,p)<dist(s,best)) best=p
    }
    if (item===4) api.crystals.forEach((o,i)=>check(o.position,'c'+i))
    supplies.forEach((p,i)=>{ if(p.type===item) check(p,'p'+i) })
    pickups.forEach((p,i)=>{ if(p.type+5===item) check(p,'s'+i) })
    return best ? bearing(s,best) : Number.isFinite(earliest) ? 'Volta em '+Math.ceil(earliest-s.time)+' s' : 'Em reposição'
  }
  const locations = [4,3,7].map(i=>'<div>'+icon(i)+names[i]+'<b>'+nearby(i)+'</b></div>').join('')
  const eta=queueEstimates(m)
  const jobIndex=m.queue.findIndex(q=>q.id===id)
  const paid=status.made || status.queued
  const materials=status.parts.map(({color:i,item,cost,stock,roll,missing})=>{
    if(paid) return '<div class="material present processed">'+icon(item)+
      '<div><b>'+names[item]+'</b><span>Filamento '+spools[i].toLowerCase()+'</span></div>'+
      '<strong>✓ Utilizado</strong></div>'
    const action=roll?'✓ Pronto':missing?(missing===1?'Falta 1':'Faltam '+missing):'Extrudar'
    return '<div class="material '+(missing?'missing':'present')+'">'+icon(item)+'<div><b>'+names[item]+' <em class="'+(missing?'no':'yes')+'">'+stock+'/'+cost+
      '</em></b><span>'+sources[i]+'</span>'+(missing?'<span class="direction13">Mais perto · '+nearby(item)+'</span>':'')+'</div><div class="spool" style="color:'+color(i)+'">'+spool(i)+
      '<div>'+spools[i]+'<span>'+roll+' / 1 bobina</span></div></div><button data-spool="'+i+'" '+
      (roll||missing||status.made||status.queued?'disabled':'')+'>'+action+'</button></div>'
  }).join('')
  const costText=status.made?(vehicles?'Disponível na garagem':'Equipado'):status.queued?(jobIndex===0?'Imprimindo':'Projeto na fila'):
    status.locked?'Requer nível '+project.level:status.full?'Fila cheia':status.missing?'Colete os materiais':
    status.parts.some(p=>!p.roll)?'Extrudar e imprimir':'Imprimir'
  const q=m.queue.map((q,index)=>{
    const plan=plans[q.id]
    return '<label>'+plan.name+' · em '+eta[index]+' s <progress max="'+plan.time+'" value="'+Math.max(0,plan.time-q.left)+'"></progress></label>'
  }).join('')
  list.innerHTML=`
    <div class="machineTop">
      <div class="brand3d">GUSS <b>3D</b></div>
      <div><strong>Impressora 3D</strong><span>Nível ${m.level} · Velocidade ${rate}×${m.atBase.includes(PYRON)?' • Pyron':''}</span></div>
      <button id="improve" ${!upgrade||copper<price?'disabled':''}>${upgrade?'↑ Nível '+(m.level+1)+' · '+copper+'/'+price+' cobre':'Nível máximo'}</button>
    </div>
    <div class="printTabs"><button data-tab="0" aria-pressed="${!vehicles}" class="${vehicles?'':'chosen'}">Equipamentos</button><button data-tab="6" aria-pressed="${vehicles}" class="${vehicles?'chosen':''}">Veículos</button></div>
    <div class="printSplit">
      <div class="planList">${rows}${vehicles?'<aside class="sourceHints"><b>Onde coletar</b>'+locations+'<span>Distância e direção a partir do Guss.</span></aside>':''}</div>
      <div class="projectPane">
        <div class="renderPane"><img alt="${project.name}" src="${preview(id)}"><div class="printTag">NÍVEL ${project.level} · ${status.queued?'FALTAM '+eta[jobIndex]:Math.ceil(project.time/speed)} S</div>
          <button id="projectPreview" ${api.near&&!m.queue.length?'':'disabled'}>◇ Holograma</button></div>
        <strong class="planTitle">${project.name}</strong><span class="planDesc">${project.desc}</span>
        <div class="matHeader">MATERIAIS <span>${paid?'Já consumidos':'Na mochila / necessário'}</span></div>
        ${materials}
        <span class="printHelp">${status.locked?(copper<price?'Cobre · '+nearby(7)+' · Complete o estoque para melhorar a impressora.':'Use o cobre no botão de nível para liberar mais projetos.'):status.made?'Projeto concluído.':status.queued?'Posição '+(jobIndex+1)+' de '+m.queue.length+' · Pronto em '+eta[jobIndex]+' s de jogo.':status.full?'Espere uma peça terminar para liberar espaço.':'Cada linha rende uma bobina. Bobinas prontas são usadas primeiro.'}</span>
        <button class="gold" id="printbtn" ${status.ready?'':'disabled'}>${costText}</button>
      </div>
    </div>
    <div class="printQueue"><b>Fila ${m.queue.length}/${queueSize}</b> ${q||'Vazia'}<span>${m.queue.length?'Tempo até cada conclusão. Volte ao jogo para imprimir.':api.near?'Use Holograma para ver a peça na mesa.':'Hologramas na impressora central.'}</span></div>`
  for(const b of list.querySelectorAll('[data-tab],[data-plan]')) b.onclick=()=>{
    const key=b.dataset.plan===undefined?'tab':'plan'
    const value=b.dataset[key]
    api.pick(Number(value))
    list.querySelector('[data-'+key+'="'+value+'"]')?.focus({preventScroll:true})
  }
  for(const b of list.querySelectorAll('[data-spool]')) b.onclick=()=>{
    if(extrude(s,Number(b.dataset.spool))) api.commit()
  }
  list.querySelector('#improve').onclick=()=>{
    if(improvePrinter(s)) api.commit()
  }
  list.querySelector('#projectPreview').onclick=api.project
  list.querySelector('#printbtn').onclick=api.print
}
