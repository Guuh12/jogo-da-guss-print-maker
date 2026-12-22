import { ground } from '../world/terrain.js'
import { DOG, CAT, SHELL, PYRON, FROSTY, BLUBI } from './companions.js'
const {sin,cos,max,min,abs} = Math

export function petMotion(model,id,time,phase,stride,nap,wet) {
  const {body,neck,eyes,feet,fins,tail,bubbles} = model.userData
  const {x,y,z} = model.position
  const co=cos(model.rotation.y), si=sin(model.rotation.y)
  const t=time+id*1.7, sway=sin(phase)*stride, beat=cos(phase)*stride
  const rest=nap*nap*(3-2*nap), awake=1-rest
  const bob=wet ? .052*sin(t*4) : .041*abs(beat)
  const breathe=sin(t*3.2), paddle=wet ? sin(t*7) : beat
  for (const foot of feet) {
    foot.visible=!wet
    if (wet) continue
    const {offset,diagonal}=foot.userData
    const lx=foot.position.x, lz=offset+diagonal*sway*(id===FROSTY ? .113 : .155)
    const level=ground(x+co*lx+si*lz,z-si*lx+co*lz)-y
    const lift=max(0,diagonal*beat)
    foot.position.z=lz
    foot.position.y=.165+max(-.18,min(.18,level))+.137*lift
    foot.rotation.x=-.34*diagonal*sway*lift
  }
  const squash=id===BLUBI ? .125*beat+.05*breathe : .019*breathe
  const stretch=1+squash-.34*rest
  const width=id===BLUBI ? 1/Math.sqrt(stretch) : 1+.064*rest
  body.scale.set(width,stretch,width)
  body.position.y=id===BLUBI && !wet ? -.02*stretch : bob
  body.rotation.z=(id===FROSTY ? .146 : .047)*sway + .055*rest
  neck.position.z=id===SHELL ? .51+.05*breathe-.2*rest : .25
  neck.rotation.set(.034*breathe+.22*rest+(id===SHELL ? .09*beat : 0),
    (id===BLUBI ? .045 : .21)*sin(t*1.4)*(1-.77*stride)*awake,
    -.54*body.rotation.z+.065*cos(t*1.25)*awake)
  const blink=max(0,1-abs(t%4.1-2.35)*10)
  eyes.scale.y=.085+.915*(1-blink)*awake
  if (id===DOG || id===CAT) {
    tail.rotation.y=awake*(id===DOG ? .89*sin(10*t) : .61*sin(t*2.9)+.12*sin(7*t))
    tail.rotation.x=.15*sin(t*3)-.87*rest
  }
  for (const fin of fins) {
    const side=Math.sign(fin.position.x)
    if (id===DOG) fin.rotation.z=side*(.09+.34*abs(beat))
    if (id===PYRON) fin.rotation.z=side*(.52+.1*breathe+.48*paddle-.62*rest)
    if (id===FROSTY) {
      fin.rotation.z=side*((wet ? 1.19 : .23)+.22*paddle)
      fin.rotation.x=side*.52*sway
    }
  }
  if (bubbles) {
    bubbles.position.y=1.16+.082*sin(t*4.5)
    bubbles.rotation.y=.66*sin(t*2)
  }
}
