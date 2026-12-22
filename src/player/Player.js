import { jetCharge, coldFactor, coldLimit, stamina } from '../core/Balance.js'
import { FROSTY, PYRON, BLUBI } from '../companions/companions.js'
import { tick, fall } from '../inventory/survival.js'
import { SEA, ground, zone } from '../world/terrain.js'
const { min, max, hypot, sin, cos, atan2 } = Math
const clamp = (x, a, b) => min(b, max(a, x))

export function Player(keys, toast, chord) {
  const motion = {
    airTilt: 0, airPose: 0, vy: 0, grounded: true, moving: 0, step: 0, flight: false,
    sprinting: false, bank: 0, launch: 0, impact: 0, justLanded: false,
    vx: 0, vz: 0, blocked: false,
    stroke: 0, swimBlend: 0, landing: 0, jumpRequest: false,
  }
  const down = key => Number(keys.has(key))
  function move(s, physics, dt, stickX, stickZ, jumpId) {
    s.yaw += (down('ArrowLeft') - down('ArrowRight')) * dt * 2.3
    let u = down('KeyD') - down('KeyA') + stickX,
      v = down('KeyS') - down('KeyW') + down('ArrowDown') - down('ArrowUp') + stickZ
    const d = hypot(u, v),
      sprint = down('ShiftLeft') || down('ShiftRight') || hypot(stickX, stickZ) > 0.82
    const swimming = motion.grounded && s.y < SEA - 0.02
    const running = sprint && !s.bag.winded
    const gear = s.maker.gear
    const sprinting = !!running && d >= .12 && motion.grounded && !swimming
    motion.launch = max(0, motion.launch - dt)
    const wasGrounded = motion.grounded
    const wasWinded = s.bag.winded
    motion.swimBlend += (Number(swimming) - motion.swimBlend) * (1 - Math.exp(-10 * dt))
    motion.stroke += dt * (2.35 + motion.moving * 5.25 + (running ? 1.75 : 0))
    let speed = d < 0.12 ? 0 : (running ? 8.6 : 5.05) * min(d, 1)
    if (s.maker.cold >= coldLimit && s.maker.pet !== FROSTY) speed *= coldFactor
    if (running && gear.includes(1)) speed *= 1.3
    if ((s.story?.gear & 1) && !swimming) speed *= 1.2
    if (s.maker.pet === PYRON && zone(s.x, s.z) === 3) speed *= 1.4
    if (s.jet && !motion.grounded && speed) speed = max(speed, 7.2)
    speed *= 1 - .26 * motion.swimBlend
    // Suavização independente da taxa de quadros. Ao soltar o controle
    // a frenagem é curta para que Guss possa parar na borda de uma ilha.
    const angle = speed ? s.yaw + atan2(u, v) : s.dir
    const vx = sin(angle) * speed, vz = cos(angle) * speed
    const reverse = motion.vx * vx + motion.vz * vz < 0
    const response = swimming ? (speed ? 10 : 14) : !speed ? 34 : reverse ? 26 : 17
    const mix = 1 - Math.exp(-response * dt)
    motion.vx += (vx - motion.vx) * mix
    motion.vz += (vz - motion.vz) * mix
    if (!speed && hypot(motion.vx,motion.vz) < .035) motion.vx = motion.vz = 0
    const dx = motion.vx * dt, dz = motion.vz * dt
    const delta = atan2(sin(angle - s.dir), cos(angle - s.dir))
    s.dir += delta * (1 - Math.exp(-(swimming ? 11 : 17) * dt))
    const bank = -clamp(delta * .71, -.36, .36) * motion.moving * (running ? 1 : .74)
    motion.bank += (bank - motion.bank) * (1 - Math.exp(-10 * dt))
    if (motion.jumpRequest && motion.grounded && (s.bag.energy >= stamina.jump || (s.jet && s.fuel > 0))) {
      s.bag.energy = max(0, s.bag.energy - stamina.jump)
      motion.launch = 0.23
      motion.vy = 7.86
      motion.grounded = false
      chord([287, 428], 0.08)
    }
    motion.jumpRequest = false
    const thrust = s.jet && (keys.has('Space') || jumpId !== null)
    motion.flight = thrust && s.fuel > 0
    if (motion.flight) {
      motion.vy = min(gear.includes(5) ? 11 : 8.5, motion.vy + dt * 36)
    } else motion.vy = max(-19, motion.vy - dt * 19)
    const fromX = s.x, fromZ = s.z
    const result = physics.advance(s, dx, dz, motion.vy, dt, motion.grounded)
    // Os passos medem o deslocamento efetivo. A componente barrada por uma
    // parede não se acumula na velocidade nem alimenta a animação de corrida.
    const movedX = s.x - fromX, movedZ = s.z - fromZ
    const travel = min(hypot(movedX, movedZ), hypot(dx, dz))
    const pace = travel / max(dt, .00001)
    motion.blocked = !!speed && pace < .06
    const bonus = (gear.includes(4) ? 9 : 0) + ((s.story?.gear & 2) ? 7 : 0)
      + (s.maker.pet===FROSTY && zone(s.x,s.z)===1 ? 18 : 0)
    tick(s.bag,dt,running && wasGrounded && d>=.12 && !motion.blocked,swimming,pace>.06,bonus)
    if (!wasWinded && s.bag.winded) toast('Sem fôlego · corrida volta com '+stamina.resume+' de estamina',1.5)
    motion.sprinting = sprinting && pace > 4.5
    if (dt > 0 && (Math.abs(movedX - dx) > .00001 || Math.abs(movedZ - dz) > .00001)) {
      const factor = min(1, hypot(dx, dz) / max(.000001, hypot(movedX, movedZ)))
      motion.vx = movedX * factor / dt
      motion.vz = movedZ * factor / dt
    }
    if (result.grounded && !swimming) motion.step += travel * (1.93 - .27 * clamp((pace-5)/3.6,0,1))
    motion.moving += (min(1, pace / 4.8) - motion.moving) * (1 - Math.exp(-(pace ? 22 : 40) * dt))
    if (result.grounded && !motion.grounded && motion.vy < -4) {
      const damage = fall(s.bag, -motion.vy, s.y <= SEA + 0.05, s.jet)
      if (damage) toast('Queda · −' + damage + ' de vida', 1.7)
      motion.landing = 0.29
      motion.launch = 0
      motion.justLanded = true
      if (s.y > SEA + 0.05) motion.impact = clamp((-motion.vy - 11.8) / 7, 0, 1)
      chord([116, 85], 0.068, 0.02)
    }
    // Transição apenas visual, independente da duração de cada quadro.
    motion.airPose += (Number(!result.grounded)-motion.airPose)*(1-Math.exp(-23*dt))
    motion.grounded = result.grounded
    motion.vy = result.vy
    s.fuel = jetCharge(s.fuel,dt,motion.flight,motion.grounded,gear.includes(3),
      s.rescue,s.maker.pet===BLUBI && (!thrust || motion.flight))
    if (s.y > 27) {
      s.y = 27
      motion.vy = 0
    }
    const lift = clamp((s.y - max(SEA, ground(s.x, s.z)) - 2) / 12, 0, 1)
    motion.airTilt += (lift * 0.475 - motion.airTilt) * (1 - Math.exp(-3.65 * dt))
  }
  return { motion, move }
}
