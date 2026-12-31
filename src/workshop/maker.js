import { secrets } from '../collection/Figures.js'
import { encounters } from '../companions/Creature.js'
import { renderCompanions, renderShell } from '../companions/CompanionMenu.js'
import { SHELL } from '../companions/companions.js'
import { Printer3D } from './Printer3D.js'
import { Building } from './Building.js'
import { version } from '../core/version.js'

const $ = (id) => document.getElementById(id)
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function maker(scene, map, get, api) {
  const { open, close, toast, save, refresh, pickups } = api
  const printer = Printer3D(scene, map, api)
  const wildlife = encounters(scene, map, api)
  const collectibles = secrets(scene,map,api)
  const building = Building(scene, map, get, { ...api, choose: () => display('plan') })
  const { cancel, place, rebuild } = building
  let menu = '', target = -1, near = null
  const m = () => get().maker
  const button = (label, fn, disabled = false) => {
    const b = document.createElement('button')
    b.textContent = label
    b.disabled = disabled
    b.onclick = () => {
      fn()
      refresh()
      save()
      if (!$('fabricate').hidden) render()
    }
    $('options7').append(b)
    return b
  }
  function display(name, index = -1) {
    menu = name
    target = index
    open('fabricate')
  }
  function render() {
    const s = get()
    const title = {
      print: 'Impressora 3D',
      plan: 'Construção',
      pet: 'Companheiros',
      shell: 'Casco do TerraShell',
      block: 'Base',
    }[menu]
    const panel = $('fabricate')
    panel.dataset.menu = menu
    panel.innerHTML =
      '<small>GUSS • MAKERVERSE</small><h1>' +
      title +
      '</h1><div id="summary7"></div><div id="options7"></div>'
    const summary = $('summary7')
    if (menu === 'print') {
      printer.render(summary, button, s)
    } else if (menu === 'plan' || menu === 'block') {
      building.render(menu, summary, button, target, () => { menu = 'print' })
    } else if (menu === 'pet') {
      renderCompanions(s, wildlife.creatures, panel, {
        save, refresh, close, redraw: render,
        shell() { menu = 'shell'; render(); panel.parentElement.scrollTop = 0 },
      })
    } else if (menu === 'shell') renderShell(s,panel,save,refresh)
    const back = document.createElement('button')
    back.className = 'gold'
    back.textContent = 'Voltar'
    back.onclick = menu === 'shell' && target !== 1
      ? () => { menu = 'pet'; render(); panel.parentElement.scrollTop = 0 }
      : close
    panel.append(back)
  }
  $('openShell').onclick = () => {
    if (m().pet === SHELL) display('shell', 1)
  }
  $('build').hidden = version < 6
  $('pets').hidden = version < 7
  // Fechar a lista sem escolher mantém a peça que já está na mão.
  $('build').onclick = () => display('plan')
  $('pets').onclick = () => {
    cancel()
    display('pet')
  }
  function key(code) {
    if (building.placing() && code === 'Escape') {
      cancel()
      return true
    }
    if (building.placing() && code === 'KeyR') {
      $('rotate').click()
      return true
    }
    if (code === 'KeyB' && version >= 6) {
      $('build').click()
      return true
    }
    if (code === 'KeyP' && version >= 7) {
      $('pets').click()
      return true
    }
    return false
  }
  function prefer(distance) {
    if (!near || near.kind === 'figure') return
    if (near.kind === 'block' && (!m().base[near.id] || distance < dist(get(), m().base[near.id]))) near = null
    else if (near.kind !== 'block' && distance < near.distance) near = null
  }
  function use() {
    if (building.placing()) {
      place()
      return true
    }
    if (!near) return false
    const choice = near
    near = null
    if (choice.kind === 'block') display('block', choice.id)
    else if(choice.kind==='figure') collectibles.take(get(),choice.id)
    else wildlife.use(get(), choice)
    return true
  }
  function update(s, dt) {
    wildlife.update(s, dt)
    printer.update(s, dt)
    building.update(s)
  }
  function draw(s, dt) {
    printer.draw(s, dt)
    near = wildlife.draw(s, collectibles.find(s,building.draw(s)), dt)
  }
  return {
    draw,
    update,
    key,
    use,
    prefer,
    render,
    watch: printer.watch,
    leave: printer.leave,
    reset() {
      near = null
      collectibles.reset(get())
      wildlife.reset()
      printer.reset()
      cancel()
      rebuild()
    },
    print: () => display('print'),
    hint() {
      return building.placing() ? '' : near?.label
    },
    placing: building.placing,
  }
}
