import { figures } from '../collection/Figures.js'

export function menuStatus(progress) {
  const found = progress?.maker?.figures?.length ?? 0
  return {
    primary: progress ? 'Continuar' : 'Iniciar Aventura',
    count: found + '/' + figures.length,
    summary: (progress?.stars?.length ?? 0) + '/3 estrelas  •  ' + found + '/' + figures.length + ' miniaturas',
  }
}

// Efeitos independentes da cena WebGL. A camada de fundo usa a arte original.
function sky(layer) {
  const fragment = document.createDocumentFragment()
  function particle(kind, x, y, size, seconds) {
    const dot = document.createElement('i')
    dot.className = kind
    Object.assign(dot.style, {
      left: x+'%', top: y+'%', width: size+'px', height: size+'px',
      animationDuration: seconds+'s', animationDelay: -Math.random()*seconds+'s',
    })
    fragment.append(dot)
    return dot
  }
  const small = matchMedia('(pointer: coarse)').matches
  for (let i = 0; i < (small ? 8 : 16); i++) {
    particle('twinkle', Math.random()*100, Math.random()*43, 1+Math.random()*2, 3+Math.random()*4)
  }
  // Flor laranja, vegetação lilás e cristais nas bordas do penhasco.
  const patches = [[35,97],[50,91],[78,96],[90,79],[97,93]]
  const colors = ['#7bffff','#ffce69','#ffa6ed','#c3ffff']
  for (let i = 0; i < (small ? 11 : 20); i++) {
    const [x,y] = patches[i%patches.length]
    const dot = particle('spore', x+Math.random()*12-6, y+Math.random()*6-3,
      2+Math.random()*3, 4+Math.random()*5)
    dot.style.color = colors[i%colors.length]
    dot.style.setProperty('--drift', (Math.random()-.5)*8+'vw')
    dot.style.setProperty('--rise', -(12+Math.random()*24)+'vh')
  }
  layer.append(fragment)
}

export function mainMenu({ getProgress, start, open, reduced }) {
  const el = id => document.getElementById(id)
  const intro = el('intro')
  const nav = intro.querySelector('nav')
  const art = el('coverArt'), logo = el('logoLayer')
  sky(el('stardust'))
  let timer
  function update() {
    const {primary, count, summary} = menuStatus(getProgress())
    el('start').querySelector('span').textContent = primary
    el('figureCount').textContent = count
    el('resetInfo').textContent = summary
  }
  function soundNotice(enabled) {
    const label = el('soundFeedback')
    label.textContent = enabled ? 'Som ligado' : 'Som desligado'
    clearTimeout(timer)
    timer = setTimeout(() => { label.textContent = '' }, 1550)
  }
  el('start').onclick = () => start(false)
  el('newGame').onclick = () => getProgress() ? open('reset') : start(true)
  el('loadGame').onclick = () => {
    open('transfer')
    el('upload').click()
  }
  el('showCollection').onclick = () => open('inventory')
  el('keepCopy').onclick = () => el('download').click()

  // CSS interpola os alvos sem um segundo loop de animação no menu.
  function move(x, y) {
    function place(node, depth) {
      node.style.transform = 'translate3d(' + (depth*x).toFixed(2) + 'px,' +
        (depth*y*.72).toFixed(2) + 'px,0)'
    }
    place(art,-6)
    place(logo,10)
    place(nav,4)
  }
  const center = () => move(0,0)
  intro.addEventListener('pointermove', e => {
    if (reduced.matches || e.pointerType !== 'mouse' || e.buttons) return
    move(2*e.clientX/innerWidth-1, 2*e.clientY/innerHeight-1)
  })
  intro.addEventListener('pointerleave', center)
  reduced.addEventListener('change', center)
  return { update, soundNotice }
}
