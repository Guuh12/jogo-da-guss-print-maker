import { produce, productionInfo } from './Production.js'
import { SHELF, syncShelf } from '../collection/Figures.js'
import { powered, BLUBI } from '../companions/companions.js'
import * as T from 'three'
import { EDGE, ground, SEA, ship, onPad } from '../world/terrain.js'
import { DAY } from '../world/expedition.js'
import { blocks, structure, solid } from './modules.js'
import { capacity, names } from '../inventory/survival.js'
import { icon } from '../inventory/ItemArt.js'
import { piece } from './BuildArt.js'
import { group } from '../graphics/models.js'
import { disposeOwned } from '../core/resources.js'
const $ = (id) => document.getElementById(id)
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

export function Building(scene, map, get, api) {
  const { close, toast, saveSoon, refresh, station, islands, collision } = api
  const fixed = map.solids.slice()
  const blocked = [...map.pickupSites, ...map.obstacles, ...fixed]
  const built = group(scene)
  const models = new Map()
  let placing = -1, rotation = 0, ghost = null, site, can = false, steep = false
  const m = () => get().maker
  const stock = () => get().bag.units

  function render(menu, summary, button, target, openPrinter) {
    const data = m(), s = get(), u = stock()
    if (menu === 'plan') {
      const touch = document.documentElement.classList.contains('touch')
      const stockIds = [...new Set(blocks.map(([, , id]) => id))]
      const hasFloor = data.base.some((b) => b.k === 0 || b.k === 4)
      summary.innerHTML =
        (touch
          ? 'Escolha uma peça e arraste o cenário para mirar. Toque em Girar para ajustar e em Construir para confirmar.'
          : 'Escolha a peça e mire com a câmera. R gira, E confirma.') +
        ' A peça continua na mão até você trocar ou guardar.' +
        ' Paredes, portas, janelas e tetos precisam de piso.' +
        '<div class="buildStock">' +
        stockIds.map((id) => '<span>' + icon(id) + '<b>' + u[id] + '</b><small>' + names[id] + '</small></span>').join('') +
        '</div>'
      blocks.forEach(([name, info, id], i) => {
        const card = button('', () => {
          close()
          preview(i)
        }, u[id] < 1 || data.base.length >= 100)
        card.className = 'buildCard'
        card.innerHTML =
          '<span class="pieceThumb">' + piece(i) + '</span>' +
          '<div><strong>' + name + '</strong><span>' + info +
          ([1, 2, 3, 4].includes(i) && !hasFloor ? ' · precisa de piso' : '') +
          '</span><small>' + icon(id) + '1 ' + names[id] + ' · você tem ' + u[id] + '</small></div>'
      })
    } else if (menu === 'block') {
      const b = data.base[target],
        k = b.k
      summary.textContent = blocks[k][0] + ' · ' + blocks[k][1]
      if (k === 5)
        for (let i = 0; i < 11; i++) {
          if (!u[i] && !b.store[i]) continue
          button(
            'Guardar ' + names[i] + ' · ' + u[i],
            () => {
              b.store[i]++
              u[i]--
            },
            !u[i],
          )
          button(
            'Retirar ' + names[i] + ' · ' + b.store[i],
            () => {
              b.store[i]--
              u[i]++
            },
            !b.store[i] || u[i] >= capacity(s.bag),
          )
        }
      if (k === SHELF) {
        const model=models.get(b)
        syncShelf(model,data)
        const front=document.createElement('canvas')
        front.id='shelfView'
        front.setAttribute('aria-label','Vista frontal da coleção Guss3D')
        summary.parentElement.querySelector('h1').textContent=blocks[k][0]
        const count=data.figures.length-data.stored.length
        summary.textContent=count ? count+'/10 em exibição' : 'Procure as pistas na aba Coleção da mochila.'
        summary.append(front)
        api.viewShelf(front,model)
        button('Organizar coleção',()=>{ close(); api.album() })
      }
      if (k === 6)
        button('Dormir 12 horas', () => {
          s.time += DAY / 2
          s.bag.energy = 100
          s.bag.winded = false
          close()
        })
      if (k === 11) button('Abrir fabricação', openPrinter)
      if (k === 12)
        button('Definir como ponto de retorno', () => {
          data.home = { x: b.x, z: b.z }
          summary.textContent = 'Retorno definido'
          close()
          toast('Garagem definida como ponto de retorno')
        })
      if ([9, 13, 14].includes(k)) summary.textContent += ' · '+productionInfo(s,b)
      if (k === 7 || k === 8)
        summary.textContent += power() ? ' · Rede ativa' : ' · Aguardando o dia'
      if ([7, 8, 10, 13, 14].includes(k) && data.atBase.includes(BLUBI))
        summary.textContent += ' · Blubi conectado · energia contínua'
      const id = blocks[k][2]
      const locked =
        (k === 5 && b.store.some(Boolean)) ||
        u[id] >= capacity(s.bag) ||
        (k === 0 && data.base.some((o) => o !== b && dist(o, b) < 2))
      button(
        locked
          ? 'Esvazie o baú, libere espaço ou remova peças acima'
          : 'Desmontar e recuperar ' + names[id],
        () => {
          u[id]++
          data.base.splice(target, 1)
          if (k === 12 && data.home && dist(b, data.home) === 0) data.home = null
          rebuild()
          close()
          toast('Material recuperado')
        },
        locked,
      )
    }
  }

  const power = () => powered(get())

  // A peça da partida é a chave. Só instanciamos ou descartamos as diferenças.
  function rebuild() {
    const active = new Set(m().base)
    for (const [piece, object] of models) {
      if (active.has(piece)) continue
      map.visibility.untrack(object)
      disposeOwned(object)
      models.delete(piece)
    }
    map.solids = [...fixed]
    for (const piece of active) {
      if (!models.has(piece)) {
        const object = structure(piece)
        map.cutaway?.(object)
        models.set(piece, object)
        built.add(object)
        map.visibility.track(object, 6, 112)
      }
      map.solids.push(...solid(piece))
    }
    map.physics = collision()
  }

  function cancel() {
    placing = -1
    if (ghost) disposeOwned(ghost)
    ghost = null
    $('blueprint').hidden = true
  }
  function held() {
    const [name, , id] = blocks[placing]
    $('held').innerHTML = piece(placing) + '<div><strong>' + name + '</strong><span>' +
      icon(id) + stock()[id] + ' ' + names[id] + '</span></div>'
  }
  // A rotação se mantém ao trocar de peça.
  function preview(k) {
    cancel()
    placing = k
    held()
    ghost = structure({ x: 0, y: 0, z: 0, k, r: 0 }, true)
    const tint = new T.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false })
    ghost.traverse(o => {
      if (o.isMesh) o.material = tint
      if (o.isLight) o.visible = false
    })
    scene.add(ghost)
    $('blueprint').hidden = false
  }
  function position() {
    const s = get(),
      k = placing
    const x = Math.round((s.x - 4.2 * Math.sin(s.yaw)) / 3) * 3,
      z = Math.round((s.z - 4.2 * Math.cos(s.yaw)) / 3) * 3
    const floor = m().base.find((b) => b.x === x && b.z === z && b.k === 0)
    const wall = k > 0 && k < 4
    let lo = Infinity,
      hi = -Infinity
    for (const dx of [-1.45, 0, 1.45])
      for (const dz of [-1.45, 0, 1.45]) {
        const h = ground(x + dx, z + dz)
        lo = Math.min(lo, h)
        hi = Math.max(hi, h)
      }
    const y = hi
    steep = !floor && hi - lo > 0.48 && !onPad(x, z)
    site = {
      x: x + (wall ? [0, 1.5, 0, -1.5][rotation] : 0),
      z: z + (wall ? [1.5, 0, -1.5, 0][rotation] : 0),
      y: floor ? floor.y + 0.19 + (k === 4 ? 3.14 : 0) : y,
      k,
      r: rotation,
      last: s.time,
      store: Array(11).fill(0),
    }
    can =
      !!stock()[blocks[k][2]] &&
      dist(site, s) > 1.65 &&
      Math.hypot(x, z) < EDGE - 3 &&
      lo > SEA + 0.35 &&
      Math.abs(s.y - y) < 6 &&
      !steep &&
      ((!wall && k !== 4) || !!floor)
    if (
      (x === 0 && z === 9) ||
      dist({ x, z }, station) < 5 ||
      (m().parked && dist({ x,z },m().parked) < 4) ||
      dist({ x, z }, ship) < 9 ||
      islands.some(([a, h, c, r]) => Math.hypot(x - a, z - c) < r + 2)
    )
      can = false
    if (
      blocked.some(
        (o) => dist(o, { x, z }) < 2.15 + (o.scale || o.r || 0),
      )
    )
      can = false
    if (
      m().base.some(
        (o) =>
          dist(site, o) < 1.25 &&
          !(o === floor && k !== 0) &&
          !(k === 4 && o.k > 4 && o.k !== 12) &&
          !(o.k === 4 && k > 4 && k !== 12),
      )
    )
      can = false
    ghost.position.set(site.x, site.y, site.z)
    ghost.rotation.y = (rotation * Math.PI) / 2
    ghost.traverse((o) => {
      if (o.isMesh) o.material.color.set(can ? 0x6dffbe : 0xff3659)
    })
    $('placeIt').disabled = !can
    $('placeIt').textContent = can
      ? document.documentElement.classList.contains('touch')
        ? 'Construir'
        : 'Construir · E'
      : (wall || k === 4) && !floor
        ? 'Mire em um piso'
        : steep
          ? 'Terreno irregular'
          : 'Local ocupado'
  }
  function place() {
    if (!ghost) return
    position()
    if (!can) return
    const id = blocks[placing][2]
    stock()[id]--
    m().base.push(site)
    rebuild()
    refresh()
    saveSoon()
    api.knock()
    // A peça só sai da mão quando não dá para colocar outra igual.
    if (m().base.length >= 100) {
      cancel()
      toast('Limite de 100 peças alcançado')
    } else if (!stock()[id]) {
      cancel()
      toast('Acabou: ' + names[id] + ' · colete mais ou escolha outra peça')
    } else {
      held()
      position()
    }
  }
  $('cancelIt').onclick = cancel
  $('placeIt').onclick = place
  $('swapIt').onclick = () => api.choose()
  $('rotate').onclick = () => (rotation = (rotation + 1) % 4)

  function update(s) {
    produce(s)
  }

  function draw(s) {
    const data = m()
    let near = null
    const powered = power()
    if (ghost) position()
    let best = 5.4
    data.base.forEach((b, i) => {
      const obj = models.get(b),
        d = dist(b, s)
      if (obj.door) obj.door.scale.y = d < 2.5 ? 0.015 : 1
      if (b.k === SHELF) syncShelf(obj,data)
      if (b.k === 10)
        obj.children.forEach((o) => {
          if (o.isLight) o.visible = powered
        })
      const rank = d + ([0, 4].includes(b.k) ? (b.k === 0 ? 2 : 1.9) : 0)
      if (d < 3.3 && rank < best && Math.abs(b.y - s.y) < 5) {
        best = rank
        near = { kind: 'block', id: i, label: blocks[b.k][0] }
      }
    })
    return { near, best }
  }

  return { render, update, draw, cancel, place, rebuild, placing: () => !!ghost }
}
