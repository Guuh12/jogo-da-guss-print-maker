import { Vector3, MathUtils } from 'three'
import { SEA, ground } from '../world/terrain.js'

const ease = (speed, dt) => 1 - Math.exp(-speed * dt)
const { sin, cos, atan2, max, min } = Math
const { lerp } = MathUtils

// A direção e o comprimento do braço são suavizados separadamente. Assim uma
// volta de 180° não faz a câmera cortar caminho por dentro do personagem.
export function CameraRig(camera, station) {
  const target = new Vector3(), eye = new Vector3(), focus = new Vector3()
  const offset = new Vector3(), desired = new Vector3(), aim = new Vector3()
  let ready = false, extra = 0, shake = 0, elapsed = 0, close = 0
  let bankLift = 0, yaw = 0, pitch = 0, radius = 0, reach = 0, height = 0
  function update(s, motion, dt, watch, reduced = false, physics = null) {
    const snap = !ready || target.distanceToSquared(s) > 900
    ready = true
    const ride = s.maker?.ride
    const distance = ride === 7 ? 2.1 : ride === 6 ? 1 : 0
    const headroom = ride === 7 ? .65 : ride === 6 ? .14 : 0
    const follow = snap ? 1 : ease(17,dt)
    const orbit = snap ? 1 : ease(21,dt)
    extra = lerp(extra, motion.sprinting && !reduced ? .9 : 0, ease(4.4,dt))
    height = lerp(height, headroom, snap ? 1 : ease(10,dt))
    target.x = lerp(target.x,s.x,follow)
    target.z = lerp(target.z,s.z,follow)
    target.y = lerp(target.y,s.y,snap ? 1 : ease(motion.grounded ? 13 : 17,dt))
    yaw += atan2(sin(s.yaw-yaw), cos(s.yaw-yaw)) * orbit
    pitch = lerp(pitch, min(1.19,s.pitch+motion.airTilt),orbit)
    radius = lerp(radius, s.zoom+distance+extra, snap ? 1 : ease(13,dt))
    offset.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))
    focus.copy(target)
    focus.y += 1.94 + height
    desired.copy(focus).addScaledVector(offset,radius)
    const free = physics?.sight(focus,desired,radius) ?? radius
    // Encurta imediatamente diante de um bloqueio e recupera o zoom aos
    // poucos. Perto demais do rosto, o recorte do cenário preserva a visão.
    const limit = max(min(radius,4.12+distance*.76),free)
    reach = snap || limit < reach ? limit : lerp(reach,limit,ease(7,dt))
    // Em barrancos, o limite mínimo do zoom pode colocar a câmera atrás
    // da margem. Verifica a linha até o peito, além da posição do olho.
    let lift = 0
    if (free < reach && !watch) {
      const span = reach*cos(pitch)
      const base = target.y + 1.04 + height
      const count = Math.ceil(span/.22)
      for (let i=1;i<=count;i++) {
        const d = span*i/count
        const top = ground(target.x+sin(yaw)*d, target.z+cos(yaw)*d) + .38
        if (top > base) lift = max(lift,atan2(top-base,d)-pitch)
      }
    }
    bankLift = snap || lift > bankLift ? lift : lerp(bankLift,lift,ease(8,dt))
    if (bankLift > .001) {
      const up = min(1.47,pitch+bankLift*1.24)
      offset.set(sin(yaw)*cos(up),sin(up),cos(yaw)*cos(up))
    }
    eye.copy(focus).addScaledVector(offset,reach)
    // Mantém os pés no quadro quando a câmera se aproxima do cenário.
    focus.y -= min(.48, max(0, 5.65 + distance - reach) * .29)
    close = lerp(close, watch ? 1 : 0, ease(watch ? 10 : 12,dt))
    if (close < .001) close = 0
    if (close > 0) {
      const dist = camera.aspect < .9 ? max(3.6,2.68/camera.aspect) : 4.35
      eye.lerp(desired.set(station.x + .245*dist,2.28,station.z+dist),close)
      focus.lerp(aim.set(station.x,1.89,station.z+.1),close)
    }
    eye.y = max(eye.y, max(SEA,ground(eye.x,eye.z)) + .68)
    if (motion.impact > 0 && !reduced) {
      shake = motion.impact
      elapsed = 0
    }
    motion.impact = 0
    camera.position.copy(eye)
    if (shake > 0 && elapsed < .32 && !reduced) {
      const intensity = shake * (1 - elapsed / .32) ** 2
      camera.position.x += intensity * .048 * sin(elapsed * 102)
      camera.position.y += intensity * .105 * cos(elapsed * 75)
      elapsed += dt
    }
    camera.lookAt(focus)
    camera.updateMatrixWorld()
    return close
  }
  return {
    update,
    reset() { ready = false; close = extra = shake = 0 },
  }
}
