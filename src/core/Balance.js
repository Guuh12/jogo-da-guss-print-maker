// Valores da simulação em segundos e unidades por segundo.
// A versão do jogo muda sem alterar o formato da partida.
export const stamina = Object.freeze({
  sprint:12.5, swim:13, walk:16, rest:20, paddle:9, float:12, resume:25, jump:7,
})
export const suppliesDelay = Object.freeze({gem:60, sample:60, supply:35})
export const copperCost = Object.freeze([0,1,3,0])
export const queueSize = 3
export const productionPeriod = 30
export const coldLimit = 15
export const coldFactor = .7
export const lowBattery = .15
export const clamp01 = x => Math.max(0,Math.min(1,x))

export function boardCharge(fuel,dt,speed,tank) {
  // Mesmo custo a plena velocidade. Desacelerar poupa a carga compartilhada.
  const rate=.003+.047*clamp01(speed/(5.05*2.5))
  return clamp01(fuel-rate*dt/(tank?2:1))
}

export function jetCharge(fuel,dt,firing,landed,tank,rescued,blubi){
  const drain=1/((rescued?9:4.5)*(tank?2:1))
  if(firing){
    // Blubi compensa metade do gasto, sem criar um ciclo de voo infinito.
    return clamp01(fuel-dt*drain*(blubi ? .5 : 1))
  }
  const recovery=landed ? .62 : 0
  const bonus=blubi ? (landed ? .13 : drain*.2) : 0
  return clamp01(fuel+dt*(recovery+bonus))
}
