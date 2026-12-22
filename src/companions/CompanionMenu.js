import { tracked, bearing, hasFood, assign, packShell, unpackShell, SHELL, STACK, PYRON, BLUBI } from './companions.js'
import { icon } from '../inventory/Inventory.js'
import { names } from '../inventory/survival.js'
import { regions } from '../world/terrain.js'

function portrait(id) {
  const extra = [
    '<path fill="#924832" d="M10 21Q-2 24 4 43Q10 49 14 34 M54 21Q66 24 60 43Q54 49 50 34"/>',
    '<path fill="currentColor" d="M10 29L11 6L31 20L52 6L55 30Z"/><path fill="#ffd2ee" d="M14 22L15 13L25 21 M40 21L49 13L50 23"/>',
    '<ellipse fill="#23715f" cx="32" cy="36" rx="31" ry="21"/><rect x="17" y="5" width="30" height="16" rx="4" fill="#ffab45"/><path d="M23 5V20 M41 5V20" stroke="#453355" stroke-width="4"/>',
    '<path fill="#ffb337" d="M9 29L6 5L23 20L33 1L42 19L58 5L55 29Z"/>',
    '<path fill="#ceffff" d="M14 22L17 6L26 14L32 1L39 14L48 7L51 23Z"/>',
    '<circle fill="#a6fffc" cx="40" cy="9" r="6"/><circle fill="#7efbff" cx="54" cy="5" r="3"/>'
  ]
  const face = id === 4 ? '#212943' : 'currentColor'
  return '<svg aria-hidden="true" class="petArt" viewBox="0 0 64 64">' + extra[id] +
    '<rect fill="' + face + '" x="10" y="17" width="44" height="38" rx="18"/>' +
    (id === 5 ? '' : '<ellipse cx="32" cy="42" rx="16" ry="11" fill="#fff1d8"/>') +
    '<path d="M21 33v3 M43 33v3" stroke="#121634" stroke-width="6" stroke-linecap="round"/>' +
    '<path d="M19.9 32h.1 M42 32h.1" stroke="white" stroke-width="2.2" stroke-linecap="round"/>' +
    '<path d="M28 42Q32 47 36 42" fill="none" stroke="#27233e" stroke-width="2.4" stroke-linecap="round"/>' +
    '<path d="M16 41h3 M45 41h3" stroke="#ff86a1" stroke-width="3" stroke-linecap="round"/></svg>'
}

function action(row, label, run, type = '') {
  const b = document.createElement('button')
  b.type = 'button'
  b.className = type
  b.textContent = label
  b.onclick = run
  row.append(b)
  return b
}

export function renderCompanions(s, creatures, panel, api) {
  const m = s.maker
  const list = panel.querySelector('#options7')
  const status = []
  if (m.atBase.includes(BLUBI)) status.push('Blubi · energia contínua')
  if (m.atBase.includes(PYRON)) status.push('Pyron · impressão 2×')
  panel.querySelector('#summary7').textContent = m.friends.length + '/6 domesticados · ' +
    (status.join('   •   ') || 'Um segue você. Vários podem trabalhar na base.')
  const change = (id, mode) => {
    if (!assign(s,id,mode)) return
    api.save()
    api.refresh()
    if (mode !== 'base') api.close()
    else api.redraw()
  }
  for (const { id, spec, position } of creatures) {
    const owned = m.friends.includes(id), working = m.atBase.includes(id), follows = id === m.pet
    const card = document.createElement('div')
    card.dataset.species = id
    card.className = 'petCard' + (follows || working ? ' engaged' : '')
    card.style.setProperty('--pet', '#' + spec.color.toString(16).padStart(6,'0'))
    const state = follows ? 'Com você' : working ? 'Na base' : owned ? 'Descansando' : regions[spec.region]
    card.innerHTML = '<div class="petName">' + portrait(id) + '<div><strong>' + spec.name +
      '</strong><span>' + state + '</span></div></div><div class="petPower">' + spec.ability + '</div>'
    const row = document.createElement('div')
    row.className = 'petActions'
    if (!owned) {
      const ready = hasFood(s,id)
      const food = document.createElement('div')
      food.className = 'treat' + (ready ? ' ready' : '')
      const goal = tracked(s,id)
      food.textContent = spec.food + (ready ? ' ✓' : ' · ' + bearing(s,goal))
      card.append(food)
      action(row, m.tracking === id ? 'Parar rastreio' : ready ? 'Rastrear ' + spec.name + ' · ' + bearing(s,position) : 'Rastrear alimento', () => {
        m.tracking = m.tracking === id ? -1 : id
        api.save()
        api.close()
      },'track')
    } else {
      action(row, follows ? 'Descansar' : 'Chamar', () => change(id,follows ? 'rest' : 'follow'),'call')
      action(row, working ? 'Tirar da base' : 'Deixar na base', () => change(id,working ? 'rest' : 'base'),'park')
      if (id === SHELL && follows) action(row,'Abrir casco',api.shell,'shell')
    }
    card.append(row)
    list.append(card)
  }
  const hint = document.createElement('div')
  hint.className = 'petHelp'
  hint.textContent = 'Rastreie para encontrar primeiro o alimento e depois a criatura. Aproxime-se e use E ou toque no aviso. Os cinco novos petiscos ficam nesta tela e não ocupam a mochila.'
  list.append(hint)
}

export function renderShell(s, panel, save, refresh) {
  const m = s.maker
  const grid = panel.querySelector('#options7')
  const summary = panel.querySelector('#summary7')
  function show(note = '') {
    summary.textContent = m.cargo.filter(Boolean).length + '/12 ocupados · Até ' + STACK + ' por pilha'
    grid.replaceChildren()
    const help = document.createElement('div')
    help.className = 'petHelp'
    help.textContent = note || 'Toque em um item para transferir uma pilha entre a mochila e o casco.'
    grid.append(help)
    for (const fromShell of [true, false]) {
      const title = document.createElement('strong')
      title.textContent = fromShell ? 'Casco · retirar' : 'Mochila · guardar'
      const cells = document.createElement('div')
      cells.className = 'cargoGrid'
      grid.append(title,cells)
      for (let i=0; i<12; i++) {
        const pile = fromShell ? m.cargo[i] : { item:i, count:s.bag.units[i] }
        const b = action(cells, '', () => {
          const n = fromShell ? unpackShell(s,i) : packShell(s,i)
          if (n) { save(); refresh() }
          show(n ? n + ' × ' + names[pile.item] + (fromShell ? ' na mochila' : ' no casco')
            : fromShell ? 'Mochila cheia para este item.' : 'Casco cheio para este item.')
        })
        b.disabled = !pile?.count
        b.dataset.slotId = i
        b.innerHTML = pile ? icon(pile.item) + '<b>' + pile.count + '</b><span>' + names[pile.item] + '</span>'
          : '<span>Vazio ' + (i+1) + '</span>'
      }
    }
  }
  show()
}
