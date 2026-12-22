import { petMotion } from './PetMotion.js'
import * as T from 'three'
import { companion } from '../workshop/modules.js'
import { group, ball, ring, box, bake, drum, light } from '../graphics/models.js'
import { EDGE, ground, SEA } from '../world/terrain.js'
import {
  species, baseAnchor, AURA, PYRON, FROSTY, BLUBI, CAT, SHELL, DOG,
  caches, detected, thermal, claim, dist, bearing, hasFood, tame, tracked,
} from './companions.js'

const $ = id => document.getElementById(id)
const turn = Math.PI * 2

function aura(root, color) {
  const g = group(root)
  const mat = new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.48, depthWrite: false })
  ring(g, mat, 0, 0.14, 0, AURA, 0.026).rotation.x = Math.PI / 2
  for (let n = 0; n < 18; n++) {
    const angle = n * turn / 18
    const x = Math.cos(angle) * AURA, z = Math.sin(angle) * AURA
    drum(g, mat, x, 0.22, z, 0.018, 0.05, 0.3, 4)
    ball(g, mat, x, 0.49, z, 0.072, 0.105, 0.072, 6)
  }
  bake(g)
  g.visible = false
  return g
}

// Uma instância por espécie, um modelo combinado e o mesmo ciclo para todas.
// O estado persistido usa somente identificadores, sem objetos Three.js.
export class Creature {
  constructor(id, scene, visibility, station) {
    this.id = id
    this.spec = species[id]
    this.station = station
    this.step = 0
    this.walk = 0
    this.model = companion(id)
    this.position = this.model.position
    scene.add(this.model)
    this.halo = [FROSTY, PYRON].includes(id)
      ? aura(this.model, id === FROSTY ? 0x8cffff : 0xffaf40) : null
    this.link = null
    if ([BLUBI, PYRON].includes(id)) {
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(17 * 3), 3))
      this.link = new T.Line(geometry, new T.LineBasicMaterial({color: id === BLUBI ? 0x65ffff : 0xffcb53}))
      this.link.frustumCulled = false
      this.link.visible = false
      scene.add(this.link)
    }
    visibility.track(this.model, this.halo ? 6 : 3, 92)
  }

  update(s, dt = 0, physics = null) {
    const { id, spec, model, station, position } = this
    const m = s.maker, t = s.time
    const arrived = this.following !== true
    this.following = m.pet === id
    this.working = m.atBase.includes(id)
    this.owned = m.friends.includes(id)
    // O relógio do percurso para durante os onze segundos de descanso.
    const local = t + 13*id, cycle = local % 60
    const awake = t - Math.floor(local/60)*11 - Math.max(0,cycle-49)
    const nap = this.following || this.working ? 0 : Math.max(0,Math.min(1,(cycle-49)*2,(60-cycle)*2))
    const phase = awake * .42 + id * 3
    let x = spec.x + 1.1 * Math.sin(phase)
    let z = spec.z + 1.1 * Math.cos(phase)
    let angle = phase + Math.PI / 2
    let anchor
    if (this.following) {
      // O destino usa somente X/Z. Nem salto, nem jato, nem veículo
      // transmite a altura de Guss às patas do companheiro.
      const wide = m.ride === 7 ? 2.8 : 1.66
      const back = m.ride >= 6 ? 2.15 : 1.24
      const tx = s.x + wide * Math.cos(s.dir) - back * Math.sin(s.dir)
      const tz = s.z - wide * Math.sin(s.dir) - back * Math.cos(s.dir)
      const free = (x,z) => Math.hypot(x,z)<EDGE-.2 &&
        (!physics || physics.clearAt({x,z,y:ground(x,z)+.24},.43,1.14))
      const dx = tx-position.x, dz = tz-position.z, d = Math.hypot(dx,dz)
      x = position.x
      z = position.z
      angle = model.rotation.y
      const far = dist(s,position)>10
      if (arrived || far) {
        for(let n=0;n<16;n++){
          const a = Math.atan2(tx-s.x,tz-s.z)+n*Math.PI/8
          const nx=s.x+Math.sin(a)*Math.hypot(wide,back), nz=s.z+Math.cos(a)*Math.hypot(wide,back)
          if (free(nx,nz)) {x=nx;z=nz;break}
        }
        angle=s.dir
        this.walk=0
      } else if (d>.22 && dt>0) {
        const towards=Math.atan2(dx,dz)
        const step=Math.min(d, dt*Math.min(22,2.3+5*d))
        for(const offset of [0,.53,-.53,1,-1,1.5,-1.5]){
          const nx=x+step*Math.sin(towards+offset), nz=z+step*Math.cos(towards+offset)
          if(!free(nx,nz))continue
          x=nx;z=nz
          angle+=Math.atan2(Math.sin(towards+offset-angle),Math.cos(towards+offset-angle))*(1-Math.exp(-14*dt))
          break
        }
      }
      const moved = Math.hypot(x-position.x,z-position.z)
      this.walk += (Math.min(1,moved/Math.max(.001,dt*1.8))-this.walk)*(1-Math.exp(-16*dt))
      if (!arrived && !far) this.step += Math.min(dt*20,moved*(id===SHELL ? 3.8 : 4.9))
    } else if (this.working) {
      anchor = baseAnchor(m, id, station)
      const a = [0.75, 1.65, 2.55, 4.82, 3.75, 5.97][id]
      x = anchor.x + Math.sin(a) * 2.75
      z = anchor.z + Math.cos(a) * 2.75
      angle = Math.atan2(anchor.x - x, anchor.z - z)
    }
    const base = ground(x,z), wet = base < SEA
    const y = wet ? SEA-.27 : base
    position.set(x,y,z)
    model.rotation.y = angle
    const stride = this.following ? this.walk : this.working ? 0 : .38*(1-nap)
    const step = this.following ? this.step : awake*3.6
    petMotion(model,id,t,step,stride,nap,wet)
    if (this.halo) {
      this.halo.visible = this.following || this.working
      this.halo.rotation.y = t * 0.4 - angle
      this.halo.position.y = y - position.y
    }
    if (this.link) {
      this.link.visible = this.working && dist(s, position) < 65
      if (this.link.visible) {
        const pos = this.link.geometry.attributes.position
        for (let n = 0; n <= 16; n++) {
          const f = n / 16
          const wave = Math.sin(f * Math.PI)
          pos.setXYZ(n,
            x + f * (anchor.x - x) + 0.08 * wave * Math.sin(33 * f + 12 * t),
            position.y + 0.7 + f * ((anchor.y ?? 0) - position.y) + wave * (0.62 + 0.1 * Math.sin(30 * f - 14 * t)),
            z + f * (anchor.z - z))
        }
        pos.needsUpdate = true
      }
    }
  }

  protects(s) {
    return (this.following || this.working) &&
      Math.hypot(s.x - this.position.x, s.y - this.position.y, s.z - this.position.z) <= AURA
  }
}

function foodModel(id) {
  const g = new T.Group(), color = species[id].color
  ring(g, light(color), 0, 0.07, 0, 0.63, 0.033).rotation.x = Math.PI / 2
  const p = group(g)
  if (id === CAT) {
    ball(p, 0xff67ac, 0, 0.52, 0, 0.37, 0.41, 0.37)
    drum(p, 0xff67ac, 0, 0.84, 0, 0.088, 0.31, 0.35)
    for (let i = -1; i <= 1; i++) ball(p, 0xffdd83, i * 0.145, 0.57, 0.34, 0.033)
  } else if (id === SHELL) {
    drum(p, 0x38b868, 0, 0.46, 0, 0.044, 0.055, 0.81)
    for (const k of [-1,1]) for (const j of [-1,1])
      ball(p, light(0x84ff96), 0.18*k, 0.8 + 0.18*j, 0, 0.23, 0.24, 0.12, 8)
    ball(p, 0xffca43, 0, 0.8, 0.12, 0.105)
  } else if (id === PYRON) {
    for (let j = 0; j < 6; j++) {
      const size = 0.08 + 0.043 * j
      ball(p, j < 2 ? 0xff9b2b : 0xfa341a, 0.19 - 0.014*j*(9-j), 0.21 + 0.13*j, 0, size, 0.18, size)
    }
  } else if (id === FROSTY) {
    for (const k of [-1,1]) for (const j of [-1,1]) {
      ball(p, 0x6373ff, k * 0.166, 0.71, j * 0.166, 0.203)
      ball(p, 0x97defe, k * 0.118, 0.45, j * 0.118, 0.173)
    }
    ball(p, 0x5347bf, 0, 0.26, 0, 0.158)
  } else {
    drum(p, 0xe8fffa, 0, 0.27, 0, 0.35, 0.34, 0.14)
    drum(p, light(color), 0, 0.56, 0, 0.27, 0.35, 0.47)
    drum(p, 0x934fbd, 0, 0.826, 0, 0.33, 0.33, 0.13)
    box(p, 0x362971, 0, 0.55, 0.32, 0.26, 0.19, 0.02, 0.01)
  }
  if (id !== SHELL) {
    for (const k of [-1,1])
      ball(p, 0x9aff74, 0.13*k, 1.01, 0, 0.22, 0.084, 0.12).rotation.z = 0.42*k
  }
  return bake(g)
}

function cacheModel(capsule) {
  const g = new T.Group(), navy = 0x192347
  if (capsule) {
    const glass = light(0x64faff)
    drum(g, glass, 0, 0.64, 0, 0.35, 0.35, 0.7, 10)
    for (const h of [0.22, 1.04]) {
      drum(g, navy, 0, h, 0, 0.45, 0.45, 0.3, 10)
      drum(g, 0xfbf7ff, 0, h, 0, 0.457, 0.457, 0.17, 10)
    }
    for (const side of [-1,1]) box(g, navy, side*0.36, 0.64, 0, 0.12, 0.76, 0.12)
    ball(g, glass, 0, 1.21, 0, 0.16, 0.11, 0.16)
  } else {
    box(g, 0xc47229, 0, 0.37, 0, 1.18, 0.73, 0.82, 0.07)
    box(g, 0xffbf32, 0, 0.78, 0, 1.2, 0.28, 0.84, 0.078)
    for (const sign of [-1,1]) box(g, navy, 0.39 * sign, 0.48, 0, 0.125, 0.92, 0.86, 0.03)
    for (const sign of [-1,1]) box(g, light(0xfdfaa9), 0, 0.574, 0.44*sign, 0.22, 0.24, 0.08, 0.024)
  }
  return bake(g)
}

export function encounters(scene, map, api) {
  const { station, pickups, toast, save, refresh, meow } = api
  const creatures = species.map((_,id) => new Creature(id, scene, map.visibility, station))
  // Sombra de contato acompanha o chão, separada da altura do jogador.
  const footprints = creatures.map(()=>api.shadow(scene))
  const normal = new T.Vector3(), forward = new T.Vector3(0,0,1)
  const points = []
  function register(model, x, z, kind, id) {
    model.position.set(x, ground(x,z), z)
    scene.add(model)
    map.visibility.track(model, 2, 58)
    map.pickupSites.push({x, z, r: kind === 'food' ? .38 : .57})
    points.push({kind, id, model})
  }
  species.forEach(({plant},id) => {
    if (plant) register(foodModel(id), ...plant, 'food', id)
  })
  for (const c of caches) register(cacheModel(c.capsule), c.x, c.z, 'cache', c.id)
  let lastPing = -1, pingDelay = 0, message = '', ping = null
  function update(s, dt) {
    const m = s.maker
    message = thermal(s, dt, id => m.pet === id || (m.atBase.includes(id) && creatures[id].protects(s)))
    s.bag.shell = m.pet === SHELL
    pingDelay = Math.max(0,pingDelay-dt)
    ping = null
    if (m.pet === CAT) {
      for (const c of caches) {
        if (detected(s,c) && (!ping || dist(s,c) < dist(s,ping))) ping = c
      }
    }
    if (!ping) lastPing = -1
    else if (ping.id !== lastPing && pingDelay === 0) {
      lastPing = ping.id
      pingDelay = 3
      meow()
      toast('Miau! ' + ping.name + ' · ' + bearing(s,ping), 2.5)
    }
  }

  function draw(s, closest, dt) {
    const m = s.maker
    let {near, best} = closest
    function candidate(position, radius, kind, id, label) {
      const d = dist(position, s)
      if (d < Math.min(best, radius) && Math.abs(position.y - s.y) < 2.8) {
        best = d
        near = {kind, id, label, distance:d}
      }
    }
    for (const creature of creatures) {
      creature.update(s,dt,map.physics)
      const {x,y,z}=creature.position
      const spot=footprints[creature.id]
      spot.visible=y>SEA && dist(s,creature.position)<30
      if(spot.visible){
        spot.position.set(x,y+.032,z)
        spot.material.opacity=.67
        spot.scale.setScalar(.83)
        normal.set(ground(x-.3,z)-ground(x+.3,z),.6,ground(x,z-.3)-ground(x,z+.3)).normalize()
        spot.quaternion.setFromUnitVectors(forward,normal)
      }
      if (!creature.owned) {
        const {id,spec} = creature
        const label = hasFood(s,id) ? 'Oferecer ' + spec.food : 'Falta ' + spec.food
        candidate(creature.position, 3.3, 'pet', id, label + ' · ' + spec.name)
      }
    }
    for (const {model,kind,id} of points) {
      const p = model.position
      if (kind === 'food') {
        model.visible = !m.friends.includes(id) && !m.treats.includes(id)
        if (!model.visible) continue
        model.rotation.y = 0.43 * Math.sin(s.time * 1.33)
        candidate(p, 2.65, kind, id, 'Coletar ' + species[id].food)
      } else {
        model.visible = !m.opened.includes(id) && dist(s,p) < 5.2
        if (model.visible) candidate(p, 2.65, kind, id, 'Abrir ' + caches[id].name)
      }
    }
    const buddy = $('buddy7')
    let msg = m.pet < 0 ? '' : species[m.pet].name
    if (m.pet === DOG || m.pet === CAT) {
      if (m.pet === CAT && ping && !m.opened.includes(ping.id)) {
        msg += ' · ' + (ping.capsule ? 'Cápsula' : 'Baú') + ' ' + bearing(s,ping)
      } else {
        const list = m.pet === DOG ? map.crystals : pickups
        let nearest = null
        for (let i = 0; i < list.length; i++) {
          const o = list[i]
          if (m.pet === DOG ? !o.visible : o.type !== 5 || s.bag.timers['s' + i] > s.time) continue
          const point = m.pet === DOG ? o.position : o
          if (!nearest || dist(s,point) < dist(s,nearest)) nearest = point
        }
        if (nearest) msg += ' · ' + (m.pet === CAT ? 'Pérola' : 'Cristal') + ' ' + bearing(s,nearest)
      }
    }
    if (m.pet === SHELL) msg += ' · Casco ' + m.cargo.filter(Boolean).length + '/12'
    const target = tracked(s)
    if (target) msg = target.label + ' · ' + bearing(s,target)
    if (message) msg += (msg ? '\n' : '') + message
    buddy.hidden = !msg
    if (buddy.textContent !== msg) buddy.textContent = msg
    return near
  }

  function use(s, near) {
    const {id, kind} = near
    if (kind === 'pet') {
      if (tame(s,id)) {
        api.companionSound(id)
        toast(species[id].name + ' agora acompanha você!')
      }
      else toast('Procure ' + species[id].food + ' · Abra Pets para ver a direção.')
    } else if (kind === 'food') {
      if (!s.maker.treats.includes(id) && !s.maker.friends.includes(id)) s.maker.treats.push(id)
      toast(species[id].food + ' · Leve para ' + species[id].name)
    } else if (kind === 'cache') toast(claim(s,caches[id]))
    refresh()
    save()
  }
  return { creatures, update, draw, use,
    reset() { for(const c of creatures) c.following=false; lastPing = -1; ping = null; message = ''; pingDelay = 0 } }
}
