import { synth } from './Synth.js'
import { soundscape } from './Soundscape.js'

export const sliders={musicVolume:65,ambientVolume:78,effectsVolume:85}
export function volumes(settings) {
  function read(key){
    const n=settings[key]
    return Math.max(0,Math.min(100,Number.isFinite(n)?n:sliders[key]))/100
  }
  return {
    main:settings.sound===false ? 0 : .86,
    music:settings.music===false ? 0 : read('musicVolume'),
    ambience:read('ambientVolume'), effects:read('effectsVolume')
  }
}

export function gameAudio(settings,station,create=()=>{
  const Context=globalThis.AudioContext || globalThis.webkitAudioContext
  return Context && new Context()
}){
  let ctx,engine,world,active=false,hidden=false,unavailable=false
  let vol=volumes(settings)
  function configure(){
    vol=volumes(settings)
    if(engine){
      engine.mix(vol,active)
      if(!vol.main) engine.cancel()
    }
  }
  function unlock(){
    if(!vol.main || hidden || unavailable) return
    try {
      if(!ctx){
        ctx=create()
        if(!ctx) { unavailable=true; return }
        engine=synth(ctx)
        configure()
      }
      if(ctx.state==='suspended'||ctx.state==='interrupted') ctx.resume()?.catch(()=>{})
    } catch {
      // O navegador pode bloquear o dispositivo de áudio. A simulação continua.
      unavailable=true
      ctx?.close?.()?.catch(()=>{})
      ctx=engine=world=null
    }
  }
  function pause(){
    if(!active) return
    active=false
    engine?.mix(vol,false)
    engine?.cancel('world')
    world?.reset()
  }
  function frame(s,m,sky,floor,moon=null){
    if(!engine || !vol.main || hidden || ctx.state!=='running')return
    if(!active){
      world ??= soundscape(engine,station)
      active=true
      engine.mix(vol,true)
    }
    world.update(ctx.currentTime,s,m,sky,floor,moon,vol)
  }
  function visible(flag){
    hidden=!flag
    if(hidden){
      pause()
      ctx?.suspend()?.catch(()=>{})
    } else if(ctx && vol.main) unlock()
  }
  function chord(pitches,duration=.14,gain=.046,tag='action'){
    if(!engine || !vol.main || !vol.effects || hidden)return
    pitches.forEach((hz,i)=>engine.play('effects','sine',hz,hz,duration*1.85,gain,
      i*duration*.64,.012,0,tag))
  }
  function preview(key){
    if(!vol.main)return
    unlock()
    if(!engine)return
    engine.cancel('preview')
    if(key==='musicVolume' && vol.music){
      for(const [i,hz] of [370,494,554].entries())
        engine.play('music','sine',hz,hz,.82,.064,.13*i,.04,0,'preview')
    } else if(key==='ambientVolume' && vol.ambience){
      engine.play('ambience','noise',625,1660,.9,.156,0,.14,0,'preview')
      engine.play('ambience','sine',1330,2040,.25,.024,.14,.02,.18,'preview')
    } else if(key==='effectsVolume')chord([523,784],.135,.067,'preview')
  }
  function meow(){
    if(!engine || hidden || !vol.main || !vol.effects)return
    const t=ctx.currentTime
    for(const h of [1,2]){
      const f=engine.play('scene',h===1?'triangle':'sine',370*h,292*h,.56,.086/h,0,.052)
      if(!f)continue
      f.cancelScheduledValues(t)
      f.setValueAtTime(370*h,t)
      f.exponentialRampToValueAtTime(710*h,t+.12)
      f.exponentialRampToValueAtTime(490*h,t+.27)
      f.exponentialRampToValueAtTime(292*h,t+.54)
    }
  }
  function companion(id){
    if(id===1)return meow()
    const tones=[[294,440,294],[],[165,220],[147,294,440],[784,988],[392,659,988]]
    chord(tones[id],.11,.054)
  }
  function film(kind,cue,notes){
    if(!engine || !vol.main || hidden)return
    if(vol.music)notes.forEach((f,i)=>engine.play('music','sine',f,f,.89,.052,.175*i,.052,0,'film'))
    if(!vol.effects)return
    const effect=(type,a,b,d,v,attack=.02,delay=0,pan=0)=>
      engine.play('effects',type,a,b,d,v,delay,attack,pan,'film')
    if(kind==='start'){
      if(cue===1){
        effect('noise',2300,180,1.4,.24,.21,0,-.6)
        effect('noise',3150,230,1.55,.21,.19,1.1,.66)
      } else if(cue===2 || cue===4) {
        effect('sine',154,39,1.36,.186)
        effect('noise',1682,89,1.6,.35)
      } else if(cue===3)effect('noise',370,1730,4.9,.23,3.95)
    } else if(kind==='end' && (cue===1 || cue===2)){
      effect('noise',180,1530,4.35,.28,1.74)
      effect('triangle',48,156,3.52,.071,1.5)
    } else if(kind==='dive'){
      effect('noise',1760,257,2.2,.22,.09)
      effect('sine',770,769,1.8,.045,.03,.18)
    }
  }
  function dispose(){
    engine?.dispose()
    ctx?.close()?.catch(()=>{})
    ctx=world=engine=null
    active=false
  }
  return {unlock,configure,frame,pause,visible,chord,meow,companion,preview,film,
    endFilm(){engine?.cancel('film')},dispose}
}
