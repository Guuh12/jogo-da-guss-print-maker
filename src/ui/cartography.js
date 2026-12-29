import {parts,has,objective} from '../story/StoryData.js'
import { species, caches, detected, tracked, CAT, dist, bearing } from '../companions/companions.js'
import { supplies, tints } from '../inventory/survival.js'
import { SEA, EDGE, islets, colors, ground, regions, regionAt, ship, falls, caves, plots } from '../world/terrain.js'
import { pickups, atmosphere, expeditionTarget } from '../world/expedition.js'
const { PI, sin, cos, min, max } = Math
export function cartography(station, islands, deposits) {
  const $ = (id) => document.getElementById(id)
  const base = document.createElement('canvas')
  const N = 540,
    scale = N / (EDGE * 2)
  base.width = base.height = N
  const ctx = base.getContext('2d'),
    im = ctx.createImageData(N, N)
  const palette = colors.map((c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16)))
  for (let i = 0; i < N * N; i++) {
    const px = i % N,
      pz = Math.floor(i / N),
      x = (px - N / 2) / scale,
      z = (pz - N / 2) / scale,
      h = ground(x, z)
    const c = h < SEA ? [37, 139, 190] : palette[regionAt(x, z)]
    const slope = h - ground(x - 1, z - 1)
    const k =
      h < SEA
        ? 0.75 + 0.23 * sin(x * 0.54 + z * 0.83) ** 12
        : 0.94 + max(-0.27, min(0.28, -slope * 0.19 + h * 0.022))
    for (let ch = 0; ch < 3; ch++) im.data[4 * i + ch] = c[ch] * k
    im.data[4 * i + 3] = 255
  }
  ctx.putImageData(im, 0, 0)
  function draw(s, full) {
    const canvas = $(full ? 'atlas' : 'mini'),
      c = canvas.getContext('2d'),
      n = canvas.width
    const radius = full ? EDGE + 5 : 32
    const u = n / (2 * radius),
      x = full ? 0 : s.x,
      z = full ? 0 : s.z
    const X = (a) => n / 2 + (a - x) * u,
      Y = (b) => n / 2 + (b - z) * u
    c.clearRect(0, 0, n, n)
    c.fillStyle = '#183c65'
    c.fillRect(0, 0, n, n)
    c.drawImage(base, X(-EDGE), Y(-EDGE), 2 * EDGE * u, 2 * EDGE * u)
    function dot(a, b, r, fill, line = '#152452') {
      c.beginPath()
      c.arc(X(a), Y(b), r, 0, PI * 2)
      c.fillStyle = fill
      c.fill()
      c.strokeStyle = line
      c.lineWidth = full ? 2 : 3
      c.stroke()
    }
    function text(str, a, b, color, size = 18) {
      c.fillStyle = color
      c.strokeStyle = '#162142'
      c.lineWidth = 5
      c.lineJoin = 'round'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = '900 ' + size + 'px Nunito,sans-serif'
      c.strokeText(str, X(a), Y(b))
      c.fillText(str, X(a), Y(b))
    }
    c.strokeStyle = '#ffd960'
    c.lineWidth = 2.5
    c.setLineDash([5, 7])
    c.beginPath()
    c.arc(X(0), Y(0), EDGE * u, 0, PI * 2)
    c.stroke()
    c.setLineDash([])
    if (full) {
      for (const [a, b, t] of [
        [-9, -77, 'GELO'],
        [55, -43, 'DESERTO'],
        [-54, 45, 'VULCÃO'],
        [46, 70, 'FLORESTA FLUORESCENTE'],
        [-9, 26, 'FLORESTA'],
        [0, 100, 'OCEANO'],
      ])
        text(t, a, b, '#fff', 18)
      for (const p of islets) text(p.name, p.x, p.z, '#ffe991', 15)
      for (const [a, b] of falls) text('Queda', a, b, '#c5ffff', 15)
      for (const [a, b] of caves) text('Gruta', a, b + 5, '#fddbbb', 15)
      for (const p of plots) text('BASE', p.x, p.z, '#9dffc8', 14)
    }
    if (!full)
      supplies.forEach((p, i) => {
        if (!(s.bag.timers['p' + i] > s.time)) dot(p.x, p.z, 5, tints[p.type])
      })
    deposits.forEach(([a, b], i) => {
      if (!(s.bag.timers['c' + i] > s.time)) dot(a, b, full ? 5 : 6, '#4beaff')
    })
    islands.forEach(([a, h, b, r], i) => {
      dot(a, b, r * u, '#ecd2e548', '#ffda8d')
      if (!s.stars.includes(i)) text('★', a, b, '#ffdf51', full ? 29 : 32)
    })
    for (const [i, o] of pickups.entries()) {
      if (s.bag.timers['s' + i] > s.time) continue
      dot(o.x, o.z, full ? 10 : 8, o.color)
      if (full) text(String(o.type + 1), o.x, o.z, 'white', 15)
    }
    for (const [p, label] of [
      [station, 'P'],
      [ship, 'N'],
    ]) {
      dot(p.x, p.z, full ? 13 : 14, '#1e234a', '#fff')
      text(label, p.x, p.z, 'white', 18)
    }
    const aim = expeditionTarget(s)
    if (aim) {
      c.strokeStyle = '#fffc94'
      c.lineWidth = 3
      c.beginPath()
      c.arc(X(aim.x), Y(aim.z), 18, 0, PI * 2)
      c.stroke()
    }
    const goal = tracked(s)
    if (full) {
      $('petKey').textContent = (goal ? goal.label + ' · ' + bearing(s,goal) + ' • ' : '') +
        'Patas indicam criaturas. Folhas indicam petiscos.' +
        (s.maker.pet === CAT ? ' Ouro marca baús e ciano marca cápsulas.' : '')
    }
    for (let id=0; id<species.length; id++) {
      const pet = species[id]
      if (s.maker.friends.includes(id)) continue
      const tint = '#' + pet.color.toString(16).padStart(6,'0')
      const r = full ? 12 : 14
      if (full || dist(s,pet) < radius + 2) {
        dot(pet.x,pet.z,r,tint,'#241c45')
        c.fillStyle = '#1a2040'
        for (const [dx,dy,sz] of [[0,0.25,0.37],[-0.44,-0.16,0.17],[0,-0.4,0.19],[0.44,-0.16,0.17]]) {
          c.beginPath()
          c.arc(X(pet.x)+dx*r,Y(pet.z)+dy*r,r*sz,0,PI*2)
          c.fill()
        }
        if (full) text(pet.name,pet.x,pet.z-7.4,tint,14)
      }
      if (pet.plant && !s.maker.treats.includes(id)) {
        const [a,b] = pet.plant
        c.beginPath()
        c.ellipse(X(a),Y(b),r*0.5,r*0.85,0.65,0,PI*2)
        c.fillStyle = '#9dff78'
        c.fill()
        c.lineWidth = 3
        c.strokeStyle = '#203558'
        c.stroke()
        c.beginPath()
        c.moveTo(X(a)-5,Y(b)+7); c.lineTo(X(a)+2,Y(b)-3); c.stroke()
      }
    }
    if (s.maker.pet === CAT) {
      for (const cache of caches) {
        if (!detected(s,cache)) continue
        const a = X(cache.x), b = Y(cache.z)
        const tint = cache.capsule ? '#70ffff' : '#ffcc4e'
        c.strokeStyle = '#14132d'
        c.fillStyle = tint
        c.lineWidth = 4
        c.beginPath()
        if (cache.capsule) {
          c.moveTo(a,b-15); c.lineTo(a+12,b); c.lineTo(a,b+15); c.lineTo(a-12,b); c.closePath()
        } else c.rect(a-13,b-10,26,20)
        c.fill(); c.stroke()
        c.fillStyle = '#151c45'
        c.fillRect(a-3,b-4,6,8)
        c.beginPath()
        c.arc(a,b,19 + 2 * Math.sin(s.time*6),0,2*PI)
        c.strokeStyle = tint
        c.lineWidth = 2.6
        c.stroke()
      }
    }
    if (goal) {
      const range = Math.max(1, full ? 1 : dist(s,goal) / 26)
      const a = X(s.x + (goal.x-s.x)/range), b = Y(s.z + (goal.z-s.z)/range)
      c.strokeStyle = '#fff7b0'
      c.lineWidth = 4
      c.beginPath()
      c.arc(a,b,18 + 2*Math.sin(s.time*4),0,PI*2)
      c.stroke()
    }
    const pin=objective(s.story)
    if(s.story)for(const p of parts){
      if(has(s.story.found,p.id))continue
      dot(p.x,p.z,full?12:10,'#10264d','#6effff')
      text(String.fromCharCode(65+p.id),p.x,p.z,'#76ffff',full?16:13)
    }
    if(pin){
      c.beginPath();c.arc(X(pin.x),Y(pin.z),19+2*sin(s.time*4),0,2*PI)
      c.strokeStyle='#fff183';c.lineWidth=3;c.stroke()
    }
    if(full)$('petKey').textContent='A–E indicam ruínas. N marca a nave. '+$('petKey').textContent
    c.save()
    c.translate(X(s.x), Y(s.z))
    c.rotate(-s.yaw)
    c.beginPath()
    c.moveTo(0, -20)
    c.lineTo(-12, 12)
    c.lineTo(0, 7)
    c.lineTo(12, 12)
    c.closePath()
    c.fillStyle = '#fff368'
    c.strokeStyle = '#171637'
    c.lineWidth = 4
    c.fill()
    c.stroke()
    c.restore()
  }
  let last = -1
  return function (s, full = false) {
    if (!full && Math.abs(s.time - last) < 0.075) return
    draw(s, full)
    if (full) return
    last = s.time
    const { clock, weather } = atmosphere(s.time, s.x, s.z)
    $('place').textContent = regions[regionAt(s.x, s.z)]
    $('clock').textContent = clock + (weather ? ' · ' + weather : '')
    $('direction').textContent =
      'Rumo ' +
      ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'][((Math.round((-s.yaw * 4) / PI) % 8) + 8) % 8]
  }
}
