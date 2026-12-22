import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { volumes, gameAudio } from '../src/audio/Audio.js'
import { direction, driveMix, fallMix, habitats, soundscape } from '../src/audio/Soundscape.js'
import { MAX_VOICES, synth } from '../src/audio/Synth.js'
import { weatherSystem } from '../src/world/climate.js'
import { falls, ground, SEA } from '../src/world/terrain.js'
import { restore } from '../src/core/workshopState.js'
import { initial } from '../src/inventory/survival.js'
import { SaveSystem, SAVE_KEY, exportSave } from '../src/core/SaveSystem.js'

const station={x:-4.6,z:1}
function track(){
  const loops=[],events=[]
  const audio=soundscape({
    loop(channel,type,pan){
      const log={channel,type,pan,values:[]}
      loops.push(log)
      return (...v)=>log.values.push(v)
    },
    play:(channel,type,hz,end,time,volume)=>events.push({channel,type,hz,end,time,volume}),
  },station)
  const s={x:0,z:0,y:0,yaw:0,time:3,maker:restore()}
  const m={step:0,stroke:0,moving:1,grounded:true}
  const sky={weather:'',sun:1}
  const v=volumes({})
  const tick=(time,moon)=>audio.update(time,s,m,sky,ground(s.x,s.z),moon,v)
  return {s,m,loops,events,sky,v,tick}
}
test('Preferências antigas, mudo e ajustes fora do intervalo são seguros',()=>{
  assert.deepEqual(volumes({music:false}),{main:.86,music:0,effects:.85,ambience:.78})
  assert.deepEqual(volumes({sound:false,musicVolume:0,ambientVolume:180,effectsVolume:-8}),
    {main:0,music:0,ambience:1,effects:0})
  assert.equal(volumes({ambientVolume:NaN}).ambience,.78)
})

test('A distância atenua as cachoeiras e girar a câmera inverte o estéreo',()=>{
  const [x,z]=falls[0]
  const near=fallMix(x-3,z,0)
  assert(near.pan>0 && near.level>fallMix(x-16,z,0).level)
  assert.equal(fallMix(x-3,z,Math.PI).pan,-near.pan)
  assert.equal(fallMix(0,0,0).level,0)
  assert.equal(direction(0,0,0),0)
})

test('Os seis biomas e a Lua têm ambientes distintos',()=>{
  const {s,tick,loops}=track()
  const tones=new Set()
  for(const [i,[x,z]] of [[0,9],[-10,-44],[52,-20],[-36,42],[27,44],[0,92]].entries()){
    Object.assign(s,{x,z})
    tick(i)
    tones.add(loops[0].values.at(-1)[1])
  }
  s.story={mx:0,mz:6}
  tick(8,{step:0,lift:0,time:0,printing:0})
  tones.add(loops[0].values.at(-1)[1])
  assert.equal(tones.size,habitats.length)
  assert.equal(loops[1].values.at(-1)[0],0)
})

test('A neve e a tempestade preservam a animação e a chuva altera o som',()=>{
  const {s,tick,loops,events,sky}=track()
  const weather=weatherSystem(new Scene(),null)
  tick(0)
  const base=loops[0].values.at(-1)[0]
  for(const [i,name] of ['Chuva','Neve','Tempestade espacial'].entries()){
    weather(i+1,s,name)
    sky.weather=name
    tick(i+.2)
    if(!i)assert(loops[0].values.at(-1)[0]>base)
  }
  assert(events.some(e=>e.channel==='air' && e.end===137))
})

test('Há um som por apoio, sem passos no ar nem no hoverboard',()=>{
  const {tick,m,s,events}=track()
  const steps=()=>events.filter(e=>e.channel==='scene' && e.type==='noise').length
  tick(0)
  m.step=1.62;tick(.2);tick(.3)
  assert.equal(steps(),1)
  m.step+=Math.PI;m.grounded=false;tick(.4)
  assert.equal(steps(),1)
  m.grounded=true;tick(.6)
  assert.equal(steps(),2)
  s.maker.ride=6;m.step+=Math.PI;tick(.8)
  assert.equal(steps(),2)
})

test('A entrada na água e as braçadas usam o ciclo do nado',()=>{
  const {s,m,tick,events}=track()
  tick(0)
  s.z=92;s.y=SEA-.35;tick(.4)
  m.stroke=3.2;tick(.8);tick(1)
  m.moving=0;m.stroke=6.5;tick(1.3)
  assert.equal(events.filter(e=>e.channel==='scene'&&e.end===346).length,2)
})

test('Motor, prancha e jato têm alturas distintas e respondem à velocidade',()=>{
  assert.deepEqual(driveMix(-1,5,false),[0,0,0,0])
  for(const id of [6,7]){
    const slow=driveMix(id,1,false),fast=driveMix(id,12,false)
    assert(fast[0]>slow[0] && fast[3]>slow[3])
  }
  assert.equal(new Set([driveMix(6,10)[0],driveMix(7,10)[0],driveMix(-1,0,true)[0]]).size,3)
})

test('O bico da impressora reage às camadas e a Pyron e fica inaudível à distância',()=>{
  const {s,tick,loops,events}=track()
  Object.assign(s,station)
  s.maker.queue=[{id:1,left:6}]
  tick(0);tick(.11)
  const servo=loops.at(-1)
  const hz=servo.values.at(-1)[1]
  s.maker.atBase.push(3);tick(.33)
  assert(servo.values.at(-1)[1]>hz)
  s.maker.queue[0].left=5.8;tick(.5)
  assert.equal(events.filter(e=>e.end===387).length,2)
  s.x=30;tick(.8)
  assert.equal(servo.values.at(-1)[0],0)
})

test('Desligar a música preserva os sons do ambiente e dos passos',()=>{
  const {v,tick,m,events}=track()
  v.music=0
  tick(0);m.step=1.8;tick(2)
  assert(events.some(e=>e.channel==='scene'))
  assert(events.some(e=>e.channel==='air'))
  assert(!events.some(e=>e.channel==='score'))
})

test('A automação dos motores não cresce com a taxa de quadros',()=>{
  const {tick,loops}=track()
  for(let i=0;i<240;i++) tick(i/240)
  assert(loops[2].values.length<=21)
})

test('Dispositivo de som ausente não interrompe a partida',()=>{
  let starts=0
  const audio=gameAudio({},station,()=>{starts++;throw Error('indisponível')})
  audio.unlock();audio.unlock();audio.chord([440]);audio.frame();audio.pause()
  audio.film('end',1,[440]);audio.dispose()
  assert.equal(starts,1)
})

test('As vozes curtas têm limite, são desconectadas ao terminar e liberam espaço',()=>{
  const voices=[]
  const param=()=>({cancelScheduledValues(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}})
  const ctx={currentTime:0,sampleRate:100,createBuffer:()=>({getChannelData:()=>new Float32Array(200)}),
    createGain:()=>({gain:param(),connect(){},disconnect(){}}),
    createOscillator(){
      const voice={frequency:param(),start(){},stop(){},connect(){},disconnect(){this.done=true}}
      voices.push(voice)
      return voice
    }}
  const engine=synth(ctx)
  const sound=()=>engine.play('effects','sine',262,330,.1,.1)
  for(let i=0;i<100;i++)sound()
  assert.equal(voices.length,MAX_VOICES)
  for(const v of voices){v.onended();assert(v.done)}
  sound()
  assert.equal(voices.length,MAX_VOICES+1)
  engine.dispose()
})

test('A 1.6.1 prioriza o backup da 1.4 e mantém os volumes fora da partida',()=>{
  const s={x:0,z:0,y:0,dir:0,yaw:0,pitch:.25,time:23,zoom:6,fuel:1,
    jet:false,rescue:false,gems:[],stars:[],loot:[],maker:restore()}
  s.bag=initial(s)
  const file=JSON.parse(exportSave(s))
  file.gameVersion='1.4'
  const key='guss.makerverse.save.v1.4.backup',raw=JSON.stringify(file)
  const data=new Map([[key,raw],['guss.makerverse.save.v1.3',exportSave({...s,time:2})]])
  const saves=new SaveSystem(()=>({getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}))
  const progress=saves.load()
  assert.equal(progress.time,23)
  assert(saves.commit(progress))
  assert.equal(data.get(key),raw)
  assert.equal(JSON.parse(data.get(SAVE_KEY)).gameVersion,'1.6.1')
  assert(!data.get(SAVE_KEY).includes('Volume'))
})
