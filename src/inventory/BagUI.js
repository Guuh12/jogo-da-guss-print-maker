import { icon } from './ItemArt.js'
import { capacity, cost, names } from './survival.js'

export const notes=[
  'Combine com essência para criar uma poção. Também alimenta o AstroDog.',
  'Combine com uma erva solar para criar uma poção.',
  'Recupera até 55 pontos de vida.',
  'Use em construções, na mochila e nos filamentos branco e cinza.',
  'Três cristais rendem uma bobina azul para o jato ou os veículos.',
  'Use na base, na mochila e para produzir filamento verde.',
  'Amostra das montanhas congeladas para a missão de resgate.',
  'Melhora a impressora e produz filamento vermelho.',
  'Material vulcânico usado para produzir filamento roxo.',
  'Amostra da floresta fluorescente para a missão de resgate.',
  'Encontrada no litoral. Produz filamento dourado para o propulsor solar.',
  'Colete três estrelas nas ilhas flutuantes para a missão de resgate.',
]

export function requirements(b,recipe){
  return recipe.map(([id,need])=>({id,need,have:b.units[id],missing:Math.max(0,need-b.units[id])}))
}
export function bagActions(b){
  const full=b.units[2]>=capacity(b)
  const potion=requirements(b,[[0,1],[1,1]])
  const pack=b.level===2?[]:requirements(b,cost(b))
  return [
    {id:'brew', title:full?'Poções no limite':'Criar poção',parts:potion,blocked:full},
    {id:'upgrade',title:pack.length?'Ampliar mochila':'Capacidade máxima',parts:pack,blocked:!pack.length},
  ].map(a=>({...a,disabled:a.blocked||a.parts.some(p=>p.missing)}))
}
export function actionView(b){
  for(const {id,title,parts,disabled} of bagActions(b)){
    const btn=document.getElementById(id)
    const label=parts.map(p=>names[p.id]+' '+p.have+' de '+p.need).join(', ')
    btn.disabled=disabled
    btn.setAttribute('aria-label',title+(label?' · '+label:''))
    btn.title=label
    btn.innerHTML='<strong>'+title+'</strong><span>'+(
      parts.map(p=>'<i class="'+(p.missing?'short':'enough')+'" title="'+names[p.id]+'">'+
        icon(p.id)+p.have+'/'+p.need+'</i>').join('') || capacity(b)+' por espaço')+'</span>'
  }
}
export function vitals(b){
  return ['Vida','Estamina'].map((name,i)=>{
    const n=Math.ceil(i?b.energy:b.hp)
    return '<div class="gauge">'+icon(12+i)+'<span>'+name+'</span><b>'+n+'</b><i><u style="width:'+n+'%"></u></i></div>'
  }).join('')
}
export function nextSlot(index,code){
  const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4}[code]
  return delta===undefined?index:(index+delta+12)%12
}
