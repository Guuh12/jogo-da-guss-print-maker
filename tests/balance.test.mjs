import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, tick, fall, brew } from '../src/inventory/survival.js'
import { Player } from '../src/player/Player.js'
import { restore } from '../src/core/workshopState.js'
import { newStory } from '../src/story/StoryData.js'
import { exportSave, SAVE_KEY, SaveSystem } from '../src/core/SaveSystem.js'
import { produce, productionBlock } from '../src/workshop/Production.js'
import { advanceQueue, improvePrinter, enqueue, queueEstimates } from '../src/workshop/Recipes.js'
import { gather, closestResource } from '../src/inventory/Gathering.js'
import { thermal, BLUBI, PYRON } from '../src/companions/companions.js'
import { boardCharge, jetCharge } from '../src/core/Balance.js'

function game(){
  const s={x:0,y:0,z:0,pitch:.24,yaw:0,dir:0,zoom:6,time:0,fuel:1,
    jet:false,rescue:false,gems:[],stars:[],loot:[],maker:restore(),story:newStory()}
  s.bag=initial(s)
  return s
}
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} ≠ ${b}`)
const flat={advance(s,dx,dz){s.x+=dx;s.z+=dz;return {grounded:true,vy:0}}}

test('A corrida dura oito segundos a 30, 60 e 120 Hz e a recuperação respeita 25 pontos',()=>{
  for (const hz of [30,60,120]){
    const s=game(), keys=new Set(['KeyS','ShiftLeft'])
    const {move}=Player(keys,()=>{},()=>{})
    for(let i=0;i<hz*8;i++)move(s,flat,1/hz,0,0,null)
    assert.equal(s.bag.energy,0)
    assert(s.bag.winded)
    assert(s.z>68 && s.z<69)
    keys.clear()
    for(let i=0;i<hz;i++)move(s,flat,1/hz,0,0,null)
    assert(s.bag.winded)
    for(let i=0;i<hz*.4;i++)move(s,flat,1/hz,0,0,null)
    assert(!s.bag.winded)
  }
})
test('Nadar devagar recupera estamina e boiar recupera mais',()=>{
  const {bag}=game()
  tick(bag,8,true,true,true)
  tick(bag,2,false,true,true)
  close(bag.energy,18)
  tick(bag,1,false,true)
  close(bag.energy,30)
  assert(!bag.winded)
})
test('O bônus é aplicado junto com o gasto sem esgotamento falso',()=>{
  const {bag}=game()
  bag.energy=.04
  tick(bag,.01,true,false,true,18)
  assert(!bag.winded && bag.energy>.04)
  tick(bag,2,true,false,true,9)
  assert(bag.winded && bag.energy===0)
})
test('Quedas curtas são perdoadas e equipamentos reduzem o impacto alto',()=>{
  const {bag}=game()
  assert.equal(fall(bag,13,false),0)
  assert.equal(fall(bag,19,false),36)
  bag.cushion=true
  assert.equal(fall(bag,19,false),18)
  assert.equal(fall(bag,19,false,true),8)
  assert.equal(fall(bag,19,true),0)
})
test('A penalidade de frio é 30% e o indicador de calor só anuncia o dano real',()=>{
  const s=game()
  const {move,motion}=Player(new Set(['KeyS']),()=>{},()=>{})
  s.maker.cold=15
  for(let n=0;n<120;n++)move(s,flat,1/60,0,0,null)
  close(motion.vz,5.05*.7)
  s.x=-36;s.z=42
  assert.match(thermal(s,12,()=>false),/em 3 s/)
  assert.equal(s.bag.hp,100)
  for(let i=0;i<180;i++)thermal(s,1/60,()=>false)
  assert.equal(s.bag.hp,99)
})
test('O hoverboard poupa energia ao parar e conserva a autonomia em velocidade máxima',()=>{
  close(boardCharge(1,20,12.625,false),0)
  close(boardCharge(1,20,12.625,true),.5)
  assert(boardCharge(1,1,0,false)>boardCharge(1,1,5,false))
  assert(boardCharge(1,1,5,false)>boardCharge(1,1,12.625,false))
})
test('Blubi aumenta a autonomia do jato sem tornar a carga infinita',()=>{
  for(const tank of [true,false])for(const rescue of [true,false]){
    const duration=(tank?2:1)*(rescue?9:4.5)
    close(jetCharge(1,duration,true,false,tank,rescue,false),0)
    close(jetCharge(1,duration,true,false,tank,rescue,true),.5)
    close(jetCharge(1,duration*2,true,false,tank,rescue,true),0)
  }
  const s=game()
  s.jet=true;s.fuel=0;s.maker.pet=BLUBI
  const {move,motion}=Player(new Set(['Space']),()=>{},()=>{})
  motion.grounded=false
  const air={advance(){return {grounded:false,vy:-2}}}
  for(let n=0;n<90;n++) move(s,air,1/60,0,0,null)
  assert(!motion.flight && s.fuel===0)
})
test('Amostra com pilha cheia registra a descoberta e continua disponível',()=>{
  const s=game()
  s.bag.units[5]=8
  assert.equal(gather(s,'sample',0),'recorded')
  assert.equal(gather(s,'sample',0),'full')
  assert.deepEqual(s.loot,[0])
  assert.deepEqual(s.bag.timers,{})
  s.bag.units[5]--
  assert.equal(gather(s,'sample',0),'collected')
  assert.equal(s.bag.units[5],8)
  assert.equal(s.bag.timers.s0,60)
  assert.deepEqual(s.loot,[0])
})
test('Coleta prefere estoque disponível e respeita o prazo anterior do save',()=>{
  const s=game()
  s.x=3;s.z=7
  const rocks=[{position:{x:3.5,y:0,z:7}}]
  assert.equal(closestResource(s,rocks).type,'supply')
  s.bag.units[1]=8
  assert.equal(closestResource(s,rocks).type,'gem')
  s.bag.timers.c0=90
  s.time=70
  assert.equal(gather(s,'gem',0),'waiting')
  s.time=90
  assert.equal(gather(s,'gem',0),'collected')
  assert.equal(s.bag.timers.c0,150)
  s.bag.units[1]=0
  assert.equal(gather(s,'supply',1),'collected')
  assert.equal(s.bag.timers.p1,125)
})
test('A impressora exige um cobre além do estoque inicial sem gasto parcial',()=>{
  const s=game()
  s.bag.units[7]=3
  assert(improvePrinter(s))
  assert(!improvePrinter(s))
  assert.equal(s.bag.units[7],2)
  s.bag.units[7]++
  assert(improvePrinter(s))
  assert.equal(s.maker.level,3)
  assert.equal(s.bag.units[7],0)
  assert(!improvePrinter(s))
})
test('A previsão é cumulativa e reflete Pyron no meio da fila',()=>{
  const s=game(),m=s.maker
  m.level=3
  m.queue=[{id:0,left:2},{id:6,left:7},{id:7,left:10}]
  assert.deepEqual(queueEstimates(m),[1,5,10])
  m.atBase=[PYRON]
  assert.deepEqual(queueEstimates(m),[1,3,5])
  const completed=[]
  advanceQueue(s,.6,id=>completed.push(id))
  close(m.queue[0].left,6.6)
  assert(s.jet)
  advanceQueue(s,4.15,id=>completed.push(id))
  assert.deepEqual(completed,[0,6,7])
  assert.deepEqual(m.gear,[6,7])
  assert(!m.queue.length)
})
test('A produção protege a última erva, essência e madeira e permite receitas manuais',()=>{
  const s=game(),m=s.maker
  m.base=[{k:8,last:0},{k:13,last:0},{k:14,last:0}]
  s.bag.units[5]=2
  s.time=30
  produce(s)
  s.time=180
  produce(s)
  assert.deepEqual(s.bag.units.slice(0,3),[1,1,2])
  assert.equal(s.bag.units[5],1)
  assert.equal(m.rolls[0],1)
  assert(brew(s.bag))
  assert(enqueue(s,1))
  s.bag.units[5]=5
  produce(s)
  assert.equal(s.bag.units[5],5)
  assert(productionBlock(s,14,true))
})
test('Várias extrusoras respeitam a energia, o limite e as botas prontas',()=>{
  const s=game()
  s.bag.units[5]=7
  s.maker.base=[{k:14,last:0},{k:14,last:0}]
  s.time=120
  produce(s)
  assert.equal(s.bag.units[5],7)
  s.maker.atBase=[BLUBI]
  s.time++
  produce(s)
  assert.equal(s.maker.rolls[0],1)
  s.time+=30
  produce(s)
  assert.equal(s.bag.units[5],6)
  s.maker.rolls[0]=0;s.maker.gear=[1]
  s.time+=30
  produce(s)
  assert.equal(s.bag.units[5],6)
})
test('A migração da 1.5 preserva nível, fila e temporizadores sem cobrar cobre',()=>{
  const s=game()
  s.maker.level=3
  s.maker.queue=[{id:7,left:4.1}]
  s.bag.timers={s0:83,p1:40}
  const old=JSON.parse(exportSave(s))
  old.gameVersion='1.5'
  const key='guss.makerverse.save.v1.5',raw=JSON.stringify(old)
  const data=new Map([[key,raw]])
  const saves=new SaveSystem(()=>({getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}))
  const progress=saves.load()
  assert.deepEqual(progress.maker,s.maker)
  assert.deepEqual(progress.bag,s.bag)
  assert(saves.commit(progress))
  assert.equal(data.get(key),raw)
  assert.equal(JSON.parse(data.get(SAVE_KEY)).gameVersion,'1.6.1')
})
