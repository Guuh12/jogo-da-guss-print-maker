// Os nós são criados uma única vez em duck(). A pose deriva do estado da
// simulação, inclusive em pausa, no provador, na Lua e nas cenas da campanha.
const { sin, cos, min, max, PI } = Math
const unit = n => max(0, min(1, n))
const mix = (a, b, weight) => a + (b - a) * weight
const pulse = (remaining, duration) => sin(PI * unit(remaining / duration))

export function characterMotion(body, torso, head, limbs, jet) {
  return function animate(time, step, speed, air, flying, hasJet, swim, reach, impact,
                          vy, stroke, bank, launch, ride = -1, pace = 0, airPose = Number(air)) {
    const board = ride === 6, driver = ride === 7, riding = board || driver
    const airborne = riding ? 0 : unit(airPose)
    const water = riding ? 0 : unit(swim)
    const land = riding ? 0 : pulse(impact, .29) * (1-water)
    const take = riding ? 0 : pulse(reach, .48) * (1-water)
    const jump = riding ? 0 : pulse(launch, .23) * (1-water)
    const fall = unit(-vy/7), rise = unit(vy/7)
    const walk = riding ? 0 : speed*(1-airborne)
    const run = unit((pace-5)/3.6) * walk
    const idle = riding ? 0 : (1-airborne)*(1-speed)*(1-water)*(1-take)
    const breath = sin(time*2.75), wave = pulse(time%11-9.45, 1.55)*idle
    const weight = sin(step)*walk, bounce = cos(step)**2 * walk
    const paddle = sin(stroke)
    const stretch = air ? .145*jump : -.105*land
    const width = 1 / Math.sqrt(1+stretch)
    body.scale.set(width, 1+stretch, width)
    jet.visible = hasJet

    let bob = .021*breath + (.064+.04*run)*bounce - .068*land - .09*take
    let lean = .08*walk + .107*run + .32*take + .145*land
    let twist = -.115*weight + .095*take
    let tilt = .073*weight + bank
    let look = .16*sin(time*1.28)*idle - .48*bank - .56*twist
    if (airborne > .001) {
      lean = mix(lean, flying ? .31 + .026*breath : .14*rise - .065*fall, airborne)
      tilt = mix(tilt, bank*.55, airborne)
    } else if (board) {
      bob = -.073 + .02*breath - .11*Math.abs(bank)
      lean = .08 + .087*unit(pace/10)
      twist = -.52
      tilt = -.53*bank + .022*breath
      look = .43 - .65*bank
    } else if (driver) {
      bob = .009*breath
      lean = .022
      tilt = -.21*bank
      look = -.7*bank
    }
    torso.scale.y = 1 - .045*land
    torso.position.set(0, mix(bob,.06+.14*speed+.032*cos(stroke*2),water),
      mix(-.27*lean, -.34, water))
    torso.rotation.set(
      mix(lean, .36+.35*speed+.06*cos(stroke*2), water),
      mix(twist, .19*paddle*speed, water),
      mix(tilt, .159*paddle*speed + .35*bank, water), 'YXZ')
    head.rotation.set(
      mix(.033*breath - .72*lean + .24*take + .08*fall - .095*rise,
          -.21-.27*speed, water),
      mix(look, -.11*paddle*speed, water),
      -.45*torso.rotation.z - .115*wave, 'YXZ')

    for (const {s,arm,leg,fire} of limbs) {
      // Alternância de apoio e avanço. No apoio a sola permanece plana.
      const forward = s*weight
      const lift = max(0,s*cos(step))*walk
      let footY = .464 + lift*(.158+.067*run)
      let footZ = forward*(.24+.078*run)
      let ankle = -lift*forward*.43, toe = .05*s
      let swing = forward*(.56+.26*run) - .1*run
      let spread = s*(.225+.045*breath+.1*run)
      let shoulder = .935, handZ = 0
      if (airborne > .001) {
        const tuck = .16+.54*rise-.13*fall+s*(.26+.19*jump)*(1-fall)
        if (air) ankle = mix(ankle, flying ? .68+s*.155*sin(time*5.4) : tuck, airborne)
        footY += .087*jump
        footZ = mix(footZ,-.09*rise,airborne)
        spread = mix(spread,s*(flying ? .71+.09*breath : .88+.42*fall+.25*jump),airborne)
        swing = mix(swing,flying ? .54 : -.52*rise+.26*fall,airborne)
      } else if (board) {
        footY = .493
        footZ = .30*s
        toe = -.53+.14*s
        swing = -.28+.31*s+.36*bank
        spread = s*(.82+.08*breath) + .78*bank
      } else if (driver) {
        footY = .51
        ankle = -1.28
        toe = 0
        swing = -1.03 + s*bank*.88
        spread = -.32*s
        shoulder += .11*s*bank
        handZ = .115
      } else if (s === 1) {
        spread += wave*(1.86+.22*sin(time*13))
        swing = mix(swing,-.43,wave)
      }
      swing = mix(swing, s===1 ? -1.28 : -.45,take)
      spread = mix(spread,.23*s,take)
      const pull = s*paddle, sweep = s*cos(stroke)
      leg.position.set(s*.224,mix(footY,.548,water),mix(footZ,-.39,water))
      leg.rotation.set(mix(ankle,1.18+pull*(.18+.42*speed),water),toe*(1-water),s*.31*water)
      arm.position.set(s*.465,mix(shoulder,.775+.165*sweep,water),mix(handZ,.21+.29*pull*speed,water))
      arm.rotation.set(mix(swing,-pull*(.49+.88*speed),water),0,
        mix(spread,s*(1.06+.51*sweep*speed+.12*paddle),water),'ZXY')
      fire.visible = flying && hasJet && !riding
      fire.scale.y = .91 + .22*sin(time*32+s) + .07*cos(time*19)
    }
  }
}
