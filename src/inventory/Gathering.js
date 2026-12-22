import { capacity, supplies } from './survival.js'
import { pickups } from '../world/expedition.js'
import { suppliesDelay } from '../core/Balance.js'

const prefixes={gem:'c',sample:'s',supply:'p'}
export function gather(s,type,i) {
  const b=s.bag
  const id=type==='gem' ? 4 : type==='sample' ? 5+pickups[i].type : supplies[i].type
  const key=prefixes[type]+i
  if(b.timers[key]>s.time) return 'waiting'
  const full=b.units[id]>=capacity(b)
  if (type==='sample' && !s.loot.includes(i)) {
    s.loot.push(i)
    // Mantém a descoberta para a missão sem apagar o recurso do chão.
    if(full) return 'recorded'
  }
  if(full) return 'full'
  b.units[id]++
  b.timers[key]=s.time+suppliesDelay[type]
  if(type==='gem' && !s.gems.includes(i)) s.gems.push(i)
  return 'collected'
}

// Escolhe primeiro os recursos que cabem na mochila. Uma pilha cheia
// não pode impedir a coleta vizinha nem bloquear o acesso a um terminal.
export function closestResource(s,crystals) {
  const b=s.bag, limit=capacity(b)
  let best=null
  function check(p,type,i,item,radius,vertical) {
    const dx=s.x-p.x,dz=s.z-p.z,d2=dx*dx+dz*dz
    if(d2>=radius*radius || Math.abs(s.y-p.y)>=vertical || b.timers[prefixes[type]+i]>s.time)return
    const full=b.units[item]>=limit
    const record=full && type==='sample' && !s.loot.includes(i)
    const rank=full ? (record ? 1 : 2) : 0
    if(!best || rank<best.rank || (rank===best.rank && d2<best.d2))
      best={type,i,item,d2,rank}
  }
  for(let i=0;i<supplies.length;i++)check(supplies[i],'supply',i,supplies[i].type,2.59,2.1)
  for(let i=0;i<crystals.length;i++)check(crystals[i].position,'gem',i,4,2.59,2.45)
  for(let i=0;i<pickups.length;i++)check(pickups[i],'sample',i,5+pickups[i].type,2.66,2.5)
  return best
}
