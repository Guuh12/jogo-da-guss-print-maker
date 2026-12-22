// Gerador local. Os sons curtos compartilham uma única amostra de ruído.
// O relógio do Web Audio controla os envelopes mesmo em quadros demorados.
export const MAX_VOICES = 28
const floor = .00001

export function synth(ctx) {
  const voices = new Set(), loops = []
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const values = noise.getChannelData(0)
  for (let i=0; i<values.length; i++) values[i] = Math.random()*2-1
  const gain = (output, value=0) => {
    const n=ctx.createGain()
    n.gain.value=value
    n.connect(output)
    return n
  }
  const master=gain(ctx.destination)
  const music=gain(master), ambience=gain(master), effects=gain(master)
  const scene=gain(effects), air=gain(ambience), score=gain(music)
  const outputs={music,ambience,effects,scene,air,score}
  const previous=new WeakMap()
  function set(param,value,time=.032) {
    if (previous.get(param)===value) return
    previous.set(param,value)
    param.setTargetAtTime(value,ctx.currentTime,time)
  }
  function panner(output) {
    if (!ctx.createStereoPanner) return null
    const pan=ctx.createStereoPanner()
    pan.connect(output)
    return pan
  }
  function source(type,hz) {
    if (type==='noise') {
      const node=ctx.createBufferSource()
      node.buffer=noise
      node.loop=true
      const filter=ctx.createBiquadFilter()
      filter.type='bandpass'
      filter.Q.value=.72
      filter.frequency.value=hz
      node.connect(filter)
      return {node,tail:filter,pitch:filter.frequency}
    }
    const node=ctx.createOscillator()
    node.type=type
    node.frequency.value=hz
    return {node,tail:node,pitch:node.frequency}
  }
  function loop(channel,type,stereo=false) {
    const {node,tail,pitch}=source(type,220)
    const bus=outputs[channel]
    const pan=stereo ? panner(bus) : null
    const level=gain(pan||bus)
    tail.connect(level)
    if (type==='noise') node.start(0,loops.length*.217)
    else node.start()
    loops.push(node)
    return (volume,hz,side=0,lag=.085) => {
      set(level.gain,volume,lag)
      if (volume>0) {
        set(pitch,hz,lag)
        if(pan) set(pan.pan,side,.08)
      }
    }
  }
  function play(channel,type,hz,end,duration,volume,delay=0,attack=.009,side=0,tag='world'){
    if (voices.size>=MAX_VOICES || volume<=floor) return
    const {node,tail,pitch}=source(type,hz)
    const start=ctx.currentTime+delay
    const bus=outputs[channel], pan=side ? panner(bus) : null
    if (pan) pan.pan.value=side
    const level=gain(pan||bus)
    tail.connect(level)
    pitch.setValueAtTime(hz,start)
    if (end!==hz) pitch.exponentialRampToValueAtTime(end,start+duration)
    const env=level.gain
    env.setValueAtTime(0,start)
    env.linearRampToValueAtTime(volume,start+attack)
    env.exponentialRampToValueAtTime(floor,start+duration)
    const voice={node,env,tag}
    voices.add(voice)
    node.onended=()=>{
      voices.delete(voice)
      node.disconnect()
      if (node!==tail) tail.disconnect()
      level.disconnect()
      pan?.disconnect()
    }
    if (type==='noise') node.start(start,Math.random())
    else node.start(start)
    node.stop(start+duration+.01)
    return pitch
  }
  function cancel(tag) {
    const t=ctx.currentTime
    for (const v of voices) {
      if (tag && tag!==v.tag) continue
      const amplitude=v.env.value
      v.env.cancelScheduledValues(t)
      v.env.setValueAtTime(amplitude,t)
      v.env.linearRampToValueAtTime(0,t+.015)
      v.node.stop(t+.02)
    }
  }
  function mix(volume,active) {
    set(master.gain,volume.main,.012)
    for (const key of ['music','ambience','effects']) set(outputs[key].gain,volume[key])
    for (const key of ['scene','air','score']) set(outputs[key].gain,active ? 1 : 0,.019)
  }
  function dispose() {
    cancel()
    for (const node of loops) { node.stop(); node.disconnect() }
    master.disconnect()
  }
  return {mix,loop,play,cancel,dispose}
}
