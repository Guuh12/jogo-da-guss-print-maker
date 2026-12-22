import { stamina } from '../core/Balance.js'
import { SHELL } from '../companions/companions.js'
import { names, tints, capacity, upgrade, brew, consume } from './survival.js'
import { icon } from './ItemArt.js'
import { actionView, notes, vitals, nextSlot } from './BagUI.js'
export { icon }
const $ = (id) => document.getElementById(id)
export function Inventory(get, save, toast) {
  let chosen = -1,
    drag = -1,
    stamp = ''
  const stats = ['hp', 'energy']
  $('meters').innerHTML = stats
    .map(
      (k, j) =>
        '<div title="' +
        ['Vida', 'Estamina'][j] +
        '">' +
        icon(12+j) +
        '<i><b id="' +
        k +
        'bar"></b></i><span id="' +
        k +
        'value"></span></div>',
    )
    .join('')
  const energyMeter=$('energybar').parentElement
  energyMeter.style.setProperty('--resume',stamina.resume+'%')
  function slot(i, b, large) {
    const id = b.slots[i]
    return (
      '<button type="button" data-slot="' +
      i +
      '" draggable="' +
      large +
      '" class="cell ' +
      (!b.units[id] ? 'empty ' : '') +
      (chosen === i && large ? 'chosen' : '') +
      '" style="--tone:'+tints[id]+'" aria-label="'+names[id]+', '+b.units[id]+' unidades, espaço '+(i+1)+'" '+
      (large?'aria-pressed="'+(chosen===i)+'" ':'')+'title="' +
      names[id] +
      '"><em>' +
      (i < 9 ? i + 1 : '') +
      '</em>' +
      icon(id) +
      '<b>' +
      b.units[id] +
      '</b>' +
      (large ? '<span>' + names[id] + '</span>' : '') +
      '</button>'
    )
  }
  function render(msg = '') {
    const s = get(),
      b = s.bag
    $('openShell').hidden = s.maker.pet !== SHELL
    $('bagtitle').textContent = 'Mochila'
    $('packLevel').textContent = 'Nv. ' + (b.level + 1)
    const focus = document.activeElement?.closest('#items [data-slot]')?.dataset.slot
    $('items').innerHTML = b.slots.map((_, i) => slot(i, b, true)).join('')
    if(focus!=null) $('items').children[focus]?.focus({preventScroll:true})
    $('packinfo').textContent = capacity(b)+' por espaço'+(s.jet?'  ·  Jato equipado':'')
    const id=b.slots[chosen]
    const hint=$('baghint')
    if(chosen>=0){
      hint.innerHTML=icon(id)+'<div><b>'+names[id]+' · '+b.units[id]+'/'+capacity(b)+'</b><span>'+notes[id]+'</span></div>'
    } else hint.textContent='Selecione um item para ver o uso. Para trocar posições, escolha dois espaços.'
    if(msg)hint.textContent=msg
    $('useitem').hidden=id!==2
    $('useitem').textContent=b.hp>=100?'Vida cheia':b.units[2]?'Usar poção':'Sem poções'
    $('useitem').disabled=!b.units[2]||b.hp>=100
    $('vitals').innerHTML=vitals(b)
    actionView(b)
    $('brew').onclick = () => {
      if (brew(b)) {
        save()
        render('Poção criada! Agora você tem '+b.units[2]+(b.units[2]===1?' poção.':' poções.'))
      }
    }
  }
  function use(i, inside = false) {
    const b = get().bag
    const msg = consume(b, b.slots[i])
    save()
    if (inside) render(msg)
    else toast(msg, 1.45)
  }
  function swap(i, j) {
    const a = get().bag.slots
    ;[a[i], a[j]] = [a[j], a[i]]
    chosen = -1
    save()
    render(i===j?'':'Posições trocadas.')
  }
  $('items').onkeydown = e => {
    const i=idx(e), next=nextSlot(i,e.code)
    if(i>=0 && next!==i){
      e.preventDefault()
      $('items').children[next].focus()
    }
  }
  const idx = (e) => Number(e.target.closest('[data-slot]')?.dataset.slot)
  $('items').ondragstart = (e) => {
    drag = idx(e)
    e.dataTransfer.setData('text/plain', String(drag))
  }
  $('items').ondragover = (e) => e.preventDefault()
  $('items').ondragend = () => (drag = -1)
  $('items').ondrop = (e) => {
    e.preventDefault()
    if (drag >= 0 && idx(e) >= 0) swap(drag, idx(e))
    drag = -1
  }
  $('items').onclick = (e) => {
    const i = idx(e)
    if (!(i >= 0)) return
    if(chosen===i){ chosen=-1; render() }
    else if (chosen >= 0) swap(chosen, i)
    else {
      chosen = i
      render()
    }
  }
  $('upgrade').onclick = () => {
    if (upgrade(get().bag)) {
      save()
      render('Capacidade ampliada!')
    }
  }
  $('useitem').onclick = () => use(chosen, true)
  $('belt').onclick = (e) => {
    if (idx(e) >= 0) use(idx(e))
  }
  return {
    open() {
      chosen = -1
      render()
    },
    use,
    draw() {
      const b = get().bag
      energyMeter.classList.toggle('winded',b.winded)
      stats.forEach((key, j) => {
        const v = Math.ceil(b[key]),
          bar = $(key + 'bar')
        const value = $(key + 'value')
        if (value.textContent === String(v)) return
        bar.style.width = v + '%'
        bar.style.background = v <= 20 ? '#ff4e62' : ['#ff647e', '#ffda53', '#83e984', '#46cfff'][j]
        value.textContent = v
      })
      const code = b.slots.join() + ':' + b.units.join()
      if (stamp !== code) {
        $('belt').innerHTML = b.slots
          .slice(0, 9)
          .map((_, i) => slot(i, b, false))
          .join('')
        $('doses').textContent = b.units[2]
        stamp = code
      }
    },
  }
}
