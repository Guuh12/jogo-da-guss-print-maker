import { productionPeriod } from '../core/Balance.js'
import { capacity, brew } from '../inventory/survival.js'
import { powered } from '../companions/companions.js'

// A reserva vale apenas para as máquinas. O jogador sempre pode usar a
// última unidade em uma receita manual ou para domesticar o AstroDog.
export function productionBlock(s,k,energy) {
  const {bag:b,maker:m}=s
  if (k===9) return b.units[0]>=capacity(b) ? 'Sem espaço para ervas' : ''
  if (!energy) return 'Sem energia · use gerador, painel solar ou Blubi'
  if (k===13) {
    if (b.units[2]>=capacity(b)) return 'Poções no limite'
    if (b.units[0]<2 || b.units[1]<2) return 'Requer 2 ervas e 2 essências para manter a reserva'
  }
  if (k===14) {
    if (m.gear.includes(1) || m.queue.some(q=>q.id===1)) return 'Botas já fabricadas ou na fila'
    if (m.rolls[0]>0) return 'Bobina verde pronta'
    if (b.units[5]<2) return 'Requer 2 madeiras para manter a reserva'
  }
  return ''
}

export function productionInfo(s,b) {
  const reason=productionBlock(s,b.k,powered(s))
  const remaining=Math.max(0,Math.ceil(productionPeriod-s.time+b.last))
  const status=reason || 'Próxima produção em '+remaining+' s'
  if (b.k===13) return status+' · Usa 1 erva e 1 essência. Reserva uma de cada.'
  if (b.k===14) return status+' · Usa 1 madeira e deixa outra na mochila.'
  return status
}

export function produce(s){
  let energy
  for (const b of s.maker.base) {
    if (b.k!==9 && b.k!==13 && b.k!==14) continue
    const elapsed=s.time-b.last
    if (elapsed<productionPeriod-1e-8) continue
    // Dormir ou retomar um save antigo pode atravessar vários ciclos.
    // Processamos no máximo um por máquina, sem consumir o estoque de uma vez.
    if (b.k!==9) energy??=powered(s)
    if (productionBlock(s,b.k,energy)) {
      // Verifique de novo em um segundo. A falta de material não precisa
      // consultar toda a rede elétrica a cada quadro.
      b.last=Math.max(0,s.time-productionPeriod+1)
      continue
    }
    if (b.k===9) s.bag.units[0]++
    if (b.k===13) brew(s.bag)
    if (b.k===14) {
      s.maker.rolls[0]++
      s.bag.units[5]--
    }
    b.last=elapsed>productionPeriod+.101 ? s.time : b.last+productionPeriod
  }
}
