import { regions, regionAt } from '../world/terrain.js'
import { atmosphere } from '../world/expedition.js'
import { total } from '../story/StoryData.js'
const $=id=>document.getElementById(id)
const glyph=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>'

export const helpGroups=[
  ['Movimento',[
    ['Andar e nadar','W A S D','Arraste o controle esquerdo'],
    ['Correr ou nadar rápido','Shift','Leve o controle até a borda'],
    ['Pular','Espaço','Toque na seta'],
    ['Voar com o jato','Segure Espaço','Segure a seta'],
    ['Girar a câmera','Arraste ou use ← →','Arraste o cenário'],
    ['Ajustar o zoom','Roda do mouse','Junte ou afaste dois dedos'],
  ]],
  ['Exploração',[
    ['Interagir ou coletar','E','Toque no aviso da ação'],
    ['Diário e oficina lunar','J','Toque na missão'],
    ['Mapa da ilha','M','Toque no minimapa'],
    ['Construir e girar','B / R','Construir e Girar'],
    ['Companheiros','P','Toque em Pets'],
    ['Pausar e voltar','Esc','Pausa ou fechar'],
  ]],
  ['Mochila e veículos',[
    ['Mochila e poções','I','Toque na mochila'],
    ['Atalhos de itens','1 a 9','Abra a mochila'],
    ['Usar poção','3 no início','Toque no frasco'],
    ['Garagem','V','Toque em Garagem'],
    ['Montar e sair','E','Toque no aviso da ação'],
    ['Porta-malas e faróis','C / F','Carga e Faróis'],
  ]],
]

export function progressSummary(s) {
  if(!s)return null
  const story=s.story
  return {
    place:story?.lunar?'Lua de Baixa Gravidade':regions[regionAt(s.x,s.z)],
    clock:atmosphere(s.time,s.x,s.z).clock,
    parts:total(story?.installed??0),
    figures:s.maker?.figures?.length??0,
  }
}
function summary(node,s){
  const info=progressSummary(s)
  node.hidden=!info
  if(!info) return
  node.innerHTML='<div class="where">'+glyph('pin13')+info.place+'<b>'+info.clock+'</b></div>'+
    '<div class="milestones"><span>'+glyph('ship13')+info.parts+'/5 peças instaladas</span>'+
    '<span>'+glyph('cubeIcon')+info.figures+'/10 miniaturas</span></div>'
}
function guide(mode){
  for(const b of $('helpMode').children)b.setAttribute('aria-pressed',String(mode===b.dataset.help))
  $('helpGrid').innerHTML=helpGroups.map(([name,entries])=>
    '<div><h2>'+name+'</h2>'+entries.map(([action,keys,touch])=>
      '<div class="binding"><span>'+action+'</span>'+(mode==='touch'?'<b>'+touch+'</b>':'<kbd>'+keys+'</kbd>')+'</div>'
    ).join('')+'</div>'
  ).join('')
}
export function interfacePanels(){
  $('helpMode').onclick=e=>{
    const b=e.target.closest('[data-help]')
    if(b)guide(b.dataset.help)
  }
  const meter=()=>{ $('senseValue').textContent=$('sense').value+'%' }
  $('sense').addEventListener('input',meter)
  const qualityHelp=()=>{
    const quality=Number($('quality').value)
    $('qualityHelp').textContent=quality<1?'Sombras simplificadas e menos detalhes à distância.':
      quality>1.25?'Maior resolução em telas de alta densidade.':'Sombras dinâmicas e detalhes completos.'
  }
  $('quality').addEventListener('change',qualityHelp)
  const dialog=$('modal').querySelector('article')
  return (name,s,touch)=>{
    $('hud').inert=!!name
    if(!name)return
    if(name==='paused')summary($('pauseInfo'),s)
    if(name==='transfer')summary($('saveInfo'),s)
    if(name==='controls')guide(touch?'touch':'keys')
    if(name==='config'){meter();qualityHelp()}
    const title=$(name).querySelector('h1')?.textContent||'Guss Makerverse'
    dialog.setAttribute('aria-label',title)
    dialog.dataset.page=name
    const initial=name==='paused'?$('paused').querySelector('.back'):$('closebtn')
    initial.focus({preventScroll:true})
  }
}
