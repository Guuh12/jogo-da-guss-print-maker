import { copperCost, queueSize } from '../core/Balance.js'
import { printRate } from '../companions/companions.js'
export const spools = ['Verde','Branco','Azul','Vermelho','Roxo','Dourado','Cinza']
export const hues = [0x45e598,0xfffcdf,0x33ccff,0xff5943,0xbb6fff,0xffca3e,0xb2c5e3]
export const raw = [5,3,4,7,8,10,3]
export const costs = [1,1,3,1,1,1,2]
export const sources = ['Floresta Cristalina','Rochas pelo mapa','Cristais pelo mapa','Deserto Vermelho','Região Vulcânica','Litoral e ilhas','Rochas pelo mapa']
export const plans = [
  ['Mochila a jato','Segure o pulo para voar.',1,[2],2.8],
  ['Botas orbitais','Corra 30% mais rápido.',1,[0],6],
  ['Amortecedor','Reduz o dano de queda pela metade.',2,[1],6],
  ['Tanque extra','Dobra a autonomia do jato e da prancha.',2,[3],6],
  ['Regenerador','Recupera estamina até durante a corrida.',3,[4],6],
  ['Propulsor solar','Aumenta o impulso vertical em 30%.',3,[5],6],
  ['Hoverboard','Flutue a 0,6 m do solo ou da água com velocidade de 2,5×. Usa a carga da mochila.',2,[2],7],
  ['Buggy Espacial','Explore por terra com suspensão independente, faróis e 16 espaços de carga.',3,[6,2],10],
].map(([name,desc,level,colors,time],id)=>({name,desc,level,colors,time,id}))
export function recipeState(s,id){
  const m=s.maker, plan=plans[id]
  const made=id===0?s.jet:m.gear.includes(id)
  const queued=m.queue.some(q=>q.id===id)
  const locked=m.level<plan.level
  const parts=plan.colors.map(color=>{
    const item=raw[color],stock=s.bag.units[item],cost=costs[color]
    const roll=m.rolls[color]
    return {color,item,stock,cost,roll,missing:roll?0:Math.max(0,cost-stock)}
  })
  const missing=parts.some(p=>p.missing)
  const full=m.queue.length>=queueSize
  return {made,queued,locked,parts,missing,full,ready:!(made||queued||locked||missing||full)}
}
export function extrude(s,color){
  const cost=costs[color],item=raw[color]
  if(!cost || s.bag.units[item]<cost || s.maker.rolls[color]) return false
  s.bag.units[item]-=cost
  s.maker.rolls[color]++
  return true
}
export function enqueue(s,id){
  if(!plans[id]) return false
  const {ready,parts}=recipeState(s,id)
  if(!ready) return false
  for(const {color,item,cost,roll} of parts) {
    if(roll) s.maker.rolls[color]--
    else s.bag.units[item]-=cost
  }
  s.maker.queue.push({id,left:plans[id].time})
  return true
}

export function improvePrinter(s) {
  const price=copperCost[s.maker.level]
  if (!price || s.bag.units[7]<price) return false
  s.bag.units[7]-=price
  s.maker.level++
  return true
}

// O tempo salvo é trabalho restante em velocidade básica. Só a estimativa
// usa a velocidade atual, inclusive ao chamar Pyron durante uma impressão.
export function queueEstimates(m) {
  const speed=printRate(m)
  let work=0
  return m.queue.map(job=>{
    work+=job.left
    return Math.max(0,Math.ceil(work/speed-1e-8))
  })
}

export function advanceQueue(s,dt,complete) {
  const m=s.maker
  let work=dt*printRate(m)
  while (m.queue.length) {
    const q=m.queue[0]
    if (q.left>work+1e-8) {
      q.left-=work
      return
    }
    work=Math.max(0,work-q.left)
    m.queue.shift()
    if (q.id===0) {
      s.jet=true
      s.fuel=1
    } else m.gear.push(q.id)
    if(q.id>=6 && m.ride===-1 && !m.parked) m.vehicle=q.id
    complete(q.id)
  }
}
