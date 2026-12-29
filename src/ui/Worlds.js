import { progressSummary } from './Interface.js'

const glyph = (name) => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>'
const when = (time) => time
  ? 'Salvo em ' + new Date(time).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
  : 'Partida de uma versão anterior'

// Um cartão por espaço. O nome vem do jogador ou de um arquivo importado,
// por isso entra como valor do campo e nunca como HTML.
export function worldCards(list, { play, create, rename, erase, dump }) {
  function button(label, className, action) {
    const node = document.createElement('button')
    node.innerHTML = label
    node.className = className
    node.onclick = action
    return node
  }
  function filled(world, current, playing) {
    const { slot, progress, name, savedAt } = world
    const card = document.createElement('div')
    card.className = 'world' + (current ? ' current' : '')
    const info = progressSummary(progress)
    card.innerHTML =
      '<span>' + glyph('pin13') + info.place + '</span>' +
      '<span>' + glyph('ship13') + info.parts + '/5 peças instaladas</span>' +
      '<span>' + glyph('cubeIcon') + info.figures + '/10 miniaturas</span>' +
      '<small>' + (current && playing ? 'Jogando agora' : when(savedAt)) + '</small>'
    const title = document.createElement('input')
    Object.assign(title, { value: name, maxLength: 20, autocomplete: 'off', enterKeyHint: 'done' })
    title.setAttribute('aria-label', 'Nome do mundo ' + (slot + 1))
    title.onchange = () => {
      title.value = title.value.trim() || 'Mundo ' + (slot + 1)
      rename(slot, title.value)
    }
    title.onkeydown = (e) => { if (e.key === 'Enter') title.blur() }
    const actions = document.createElement('div')
    const dumpBtn = button('Exportar', 'dump', () => dump(slot))
    dumpBtn.setAttribute('aria-label', 'Exportar ' + name)
    const remove = button('Apagar', 'erase', () => erase(slot))
    remove.setAttribute('aria-label', 'Apagar ' + name)
    actions.append(button(glyph('play') + (current && playing ? 'Continuar' : 'Jogar'), 'play', () => play(slot)), dumpBtn, remove)
    card.prepend(title)
    card.append(actions)
    return card
  }
  function empty(slot) {
    const card = document.createElement('div')
    card.className = 'world empty'
    card.append('Espaço ' + (slot + 1) + ' vazio', button(glyph('newIcon') + 'Criar mundo', 'create', () => create(slot)))
    return card
  }
  return (worlds, active, playing) => {
    list.replaceChildren(...worlds.map((world, slot) =>
      world ? filled(world, slot === active, playing) : empty(slot)))
  }
}
