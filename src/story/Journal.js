import * as T from 'three'
import { disposeOwned } from '../core/resources.js'
import { parts, has, total, recover, install, legends, forge } from './StoryData.js'
import { hologram } from './Starship.js'
import { kinds } from '../world/expedition.js'
const $=id=>document.getElementById(id)
const stamp=i=>String.fromCharCode(65+i)
const color=p=>'#'+p.color.toString(16).padStart(6,'0')

// Um único quadro 3D por sessão. O terminal não cria um segundo contexto WebGL.
function scan(renderer){
  const stage=new T.Scene(),model=hologram(stage)
  const camera=new T.OrthographicCamera(-7,7,4.25,-4.25,.1,100)
  camera.position.set(8,6,10)
  camera.lookAt(0,.52,0)
  const width=364,height=220,canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const target=new T.WebGLRenderTarget(width,height)
  const prev=renderer.getRenderTarget(),bg=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
  const data=new Uint8Array(width*height*4)
  try{
    renderer.setClearColor(0x0c2242,1)
    renderer.setRenderTarget(target)
    renderer.render(stage,camera)
    renderer.readRenderTargetPixels(target,0,0,width,height,data)
    const ctx=canvas.getContext('2d')
    ctx.putImageData(new ImageData(new Uint8ClampedArray(data.buffer),width,height),0,0)
  } finally {
    renderer.setRenderTarget(prev)
    renderer.setClearColor(bg,alpha)
    target.dispose()
    disposeOwned(model)
  }
  return canvas
}
export function journal(renderer,get,ui){
  const panel=$('journal')
  let image
  const button=(a,b,style='',disabled=false)=>'<button data-act="'+a+'" class="'+style+'" '+(disabled?'disabled':'')+'>'+b+'</button>'
  function render(mode,id){
    const s=get(),q=s.story
    const byPrinter=Math.hypot(q.mx,q.mz)<3.96
    const header=(k,t)=>'<small>'+k+'</small><h1>'+t+'</h1>'
    const docking=mode==='dock', full=q.installed===31
    if(mode==='log'){
      const p=parts[id],found=has(q.found,id)
      panel.innerHTML=header('ARQUIVO '+stamp(id)+' &nbsp; / &nbsp; '+p.region.toUpperCase(),p.title)+
        '<blockquote>“'+p.log+'”</blockquote><h3>'+p.name+'</h3>'+
        (found?button('back','Voltar'):button('take','Recuperar peça','gold'))
    }else if(mode==='moon'){
      panel.innerHTML=header('OFICINA LUNAR  /  '+q.gold+' DE FILAMENTO DOURADO','Equipamentos lendários')+
        (byPrinter?'':'<aside>Aproxime-se da impressora no feixe azul para fabricar os equipamentos.</aside>')+
        '<div class="recipes">'+legends.map(([title,cost,detail],i)=>
          '<div><strong>'+title+'</strong><div>'+detail+'</div>'+
          button('forge'+i,has(q.gear,i)?'Equipado':'Imprimir · '+cost+' dourados','gold',!byPrinter||has(q.gear,i)||q.gold<cost)+'</div>').join('')+
        '</div><aside>Estação Aurora · Os 10 veios se renovam em 45 segundos. Os dois equipamentos funcionam também no planeta.</aside>'+
        button('return','Voltar ao planeta')
    }else{
      const remaining=total(q.found)-total(q.installed)
      const opening=!q.found
      const mission=q.completed?'Expedição lunar':full?'Pronta para decolar':remaining?remaining+(remaining===1?' peça na mochila':' peças na mochila'):opening?'Siga até a Ruína A':'Localize os sinais'
      panel.innerHTML=header(docking?'GUSS  /  NAVE 01':'DIÁRIO DE BORDO',docking?'Terminal da nave':'Ecos de Órion')+
        '<div class="repairs"><div><div class="projection"></div><strong>'+total(q.installed)+' / 5 instaladas</strong><div class="brief">'+mission+'</div>'+
        button('track-1',q.target===-1?'Nave marcada':'Marcar nave')+'</div><div class="sockets">'+
        parts.map(p=>{
          const i=p.id,done=has(q.installed,i),taken=has(q.found,i)
          return '<div style="--part:'+color(p)+'"><b>'+(done?'✓':stamp(i))+'</b><div><strong>'+p.name+'</strong><span>'+p.region+'</span></div>'+
            (taken?(docking&&!done?button('fit'+i,'Instalar','gold'):button('read'+i,done?'Ler log':'Na mochila')):button('track'+i,q.target===i?'Marcada':'Marcar',q.target===i?'marked':''))+'</div>'
        }).join('')+'</div></div>'+
        (docking?(q.completed?button('go','Viajar à Lua de Baixa Gravidade','gold'):button('launch','Decolar para Órbita','gold',!full)):
          '<aside>'+(opening?'A Ruína A já está marcada na Floresta Cristalina. Siga o sinal amarelo até lá.':'Marque outra ruína e siga o sinal. Use o terminal da nave para instalar as peças em qualquer ordem.')+'</aside>')+
        '<div class="side">'+button('track-2',s.rescue?'Exploração livre':'Rastrear missão de resgate')+
        (docking&&!s.rescue?button('rescue','Transmitir · '+s.stars.length+'/3 ★ e '+kinds(s)+'/6 amostras','',s.stars.length!==3||kinds(s)!==6):'')+'</div>'
      image??=scan(renderer)
      panel.querySelector('.projection').append(image)
    }
    panel.closest('article').scrollTop=0
    panel.onclick=e=>{
      const action=e.target.closest('button')?.dataset.act
      if(!action)return
      if(action.startsWith('track')){
        q.target=+action.slice(5)
        ui.close()
      }else if(action==='take'){
        if(recover(q,id))ui.toast(parts[id].name+' · '+total(q.found)+'/5 recuperadas',3)
        ui.close()
      }else if(action.startsWith('fit')){
        if(docking&&install(q,+action.slice(3))) {ui.ding();ui.draw();render(mode)}
      }else if(action.startsWith('read')){
        render('log',+action.slice(4))
        panel.closest('article').scrollTop=0
    panel.onclick=e=>{if(e.target.closest('button'))render(mode)}
      }else if(action==='back')ui.close()
      else if(action==='rescue'&&docking&&kinds(s)===6&&s.stars.length===3){
        s.rescue=true;ui.close();ui.rescue()
      }else if(action==='launch'&&docking&&full){ui.close();ui.play('end')}
      else if(action==='go'&&docking&&q.completed){ui.close();ui.travel(true)}
      else if(action==='return'){ui.close();ui.travel(false)}
      else if(action.startsWith('forge')&&byPrinter&&forge(q,+action.slice(5))){
        ui.ding();ui.close();ui.print(+action.slice(5))
      }
      ui.refresh();ui.save()
    }
  }
  return (mode,id)=>{render(mode,id);ui.open('journal')}
}
