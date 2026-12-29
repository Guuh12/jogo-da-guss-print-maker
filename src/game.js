import { exportFile, onBack, worldFiles } from './platform/android.js'
import { interfacePanels } from './ui/Interface.js'
import { newStory, total, objective, has } from './story/StoryData.js'
import { sites, encounter } from './story/Ruins.js'
import { expedition } from './story/Moon.js'
import { cinema } from './story/Cinema.js'
import { journal } from './story/Journal.js'
import { Resolution } from './graphics/Resolution.js'
import { mainMenu } from './ui/MainMenu.js'
import { worldCards } from './ui/Worlds.js'
import { collectionBook, lookbook } from './collection/Lookbook.js'
import { Vehicles } from './vehicles/Vehicles.js'
import { CameraRig } from './graphics/CameraRig.js'
import { footsteps } from './graphics/Effects.js'
import { SaveSystem, importSave, exportSave, saveName, MAX_BYTES } from './core/SaveSystem.js'
import { version, GAME_VERSION } from './core/version.js'
import { maker } from './workshop/maker.js'
import { restore } from './core/workshopState.js'
import { disposeOwned } from './core/resources.js'
import { lowBattery, suppliesDelay } from './core/Balance.js'
import { gather, closestResource } from './inventory/Gathering.js'
import { initial, names, supplies } from './inventory/survival.js'
import { Inventory } from './inventory/Inventory.js'
import { Player } from './player/Player.js'
import { wake, provisions } from './player/swim.js'
import {
  samples,
  pickups,
  expeditionTarget,
  kinds,
  count,
} from './world/expedition.js'
import { cartography } from './ui/cartography.js'
import { gameAudio, sliders } from './audio/Audio.js'
import { ship } from './world/terrain.js'
import * as T from 'three'
import { duck } from './graphics/models.js'
import { World, station, shadow, distance, islands, deposits } from './world/world.js'
import { ground, SEA } from './world/terrain.js'
import { collisionWorld } from './world/physics.js'
const { cos, sin, sqrt, hypot, atan2, min, max, abs, PI } = Math
const clamp = (x, a, b) => min(b, max(a, x))
const $ = (id) => document.getElementById(id)
const select = (q) => document.querySelector(q)
const show = (id, visible) => {
  const node = $(id)
  if (node.hidden === !!visible) node.hidden = !visible
}
const icon = (id, name) => {
  const use = $(id).querySelector('use')
  if (use.getAttribute('href') !== '#' + name) use.setAttribute('href', '#' + name)
}
const coarse = matchMedia('(pointer:coarse)')
const detectTouch = () =>
  coarse.matches || (navigator.maxTouchPoints > 0 && matchMedia('(hover:none)').matches)
const touch = () => document.documentElement.classList.contains('touch')
const fingers = new Map()
const gap = () => {
  const [a, b] = fingers.values()
  return hypot(a.x - b.x, a.y - b.y)
}
let ruins, film, moon, logbook
let workshop, rig, trail, vehicles, looks
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
function resetVisuals() {
  rig.reset()
  trail.reset()
  Object.assign(motion, { vx: 0, vz: 0, airPose: 0, blocked: false, sprinting: false, bank: 0, launch: 0, impact: 0, justLanded: false })
}
const saves = new SaveSystem(undefined, worldFiles)
const SET = 'guss.makerverse.prefs'
let iconTimer, importRequest = 0
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}
function write(key, o) {
  try {
    localStorage.setItem(key, JSON.stringify(o))
  } catch {
    // O navegador pode bloquear preferências locais.
  }
}
const resolution = new Resolution()
const settings = {
  adaptive: true,
  ...sliders,
  music: true,
  sound: true,
  sense: 100,
  quality: 2,
  controlsMode: 'auto',
  ...read(SET),
}
function configureInput() {
  const enabled =
    settings.controlsMode === 'touch' || (settings.controlsMode === 'auto' && detectTouch())
  document.documentElement.classList.toggle('touch', enabled)
  $('controlsMode').value = settings.controlsMode
  $('prompt').dataset.last = ''
}
configureInput()
$('controlsMode').onchange = () => {
  settings.controlsMode = $('controlsMode').value
  configureInput()
  clearInput()
  write(SET, settings)
}
coarse.addEventListener('change', configureInput)
$('heal').onclick = () => {
  if (active()) inventory.use(state.bag.slots.indexOf(2))
}
function defaults() {
  return {
    x: ship.x, y: .6, z: ship.z+6.3, dir: PI,
    story: newStory(),
    yaw: 0,
    pitch: 0.245,
    zoom: 6.1,
    time: 0,
    jet: false,
    gems: [],
    loot: [],
    rescue: false,
    stars: [],
    fuel: 1,
  }
}
let saved = saves.load(),
  state = defaults(),
  game = false,
  stack = [],
  ready = false
let renderer, scene, camera, map, player, spot
let toastTimer = 0, nearby = null
const inventory = Inventory(() => state, save, toast)
const keys = new Set()
let stickX = 0,
  stickZ = 0,
  stickId = null,
  jumpId = null
const { motion, move } = Player(keys, toast, chord)
const active = () => game && !stack.length && !film
function save(automatic = false) {
  if (!game) return
  saved = structuredClone(state)
  const ok = saves.commit(saved)
  const message = ok ? 'Partida salva neste aparelho · Automático a cada 2 min' : 'Falha ao salvar. Exporte o JSON pelo menu de pausa.'
  $('storage').classList.toggle('failed', !ok)
  $('storage').textContent = message
  if (automatic === true || !ok) {
    const badge = $('saveBadge')
    badge.classList.toggle('failed', !ok)
    badge.title = message
    $('saveResult').textContent = ok ? 'Salvo' : 'Falha ao salvar'
    badge.hidden = false
    clearTimeout(iconTimer)
    iconTimer = setTimeout(() => show('saveBadge', false), ok ? 2200 : 5000)
  }
}
const audio = gameAudio(settings,station)
let charts, imported, importedName = '', doomed = null, reaching = 0
function chord(...args) { audio.chord(...args) }
for(const event of ['pointerdown','keydown','click'])
  document.addEventListener(event,audio.unlock,{capture:true,passive:true})

function syncAudio(){
  for(const id of Object.keys(sliders)){
    const input=$(id)
    input.value=Number.isFinite(settings[id]) ? settings[id] : sliders[id]
    $(id+'Value').textContent=input.value+'%'
    input.disabled=!settings.sound || (id==='musicVolume' && !settings.music)
  }
}
for(const id of Object.keys(sliders)){
  $(id).oninput=()=>{
    settings[id]=Number($(id).value)
    syncAudio()
    audio.configure()
    write(SET,settings)
  }
  $(id).onchange=()=>audio.preview(id)
}
const menu = mainMenu({ getProgress: () => saved, start, open: openPanel, reduced: reducedMotion })
const openBook = collectionBook(id => {
  // Uma coleção vazia não inicializa WebGL. As cartas encontradas usam o mesmo
  // estúdio 3D do inventário, mesmo antes da primeira entrada no mundo.
  try {
    initPreview()
    return looks.picture(id)
  } catch {
    return null
  }
}, save)
function sync() {
  syncAudio()
  $('music').checked = settings.music
  $('checksound').checked = settings.sound
  $('sense').value = settings.sense
  $('quality').value = settings.quality
  $('adaptive').checked = settings.adaptive
  icon('sound', settings.sound ? 'audio' : 'mute')
  $('sound').title = settings.sound ? 'Desativar som' : 'Ativar som'
  $('sound').setAttribute('aria-pressed', settings.sound)
  $('sound').setAttribute('aria-label', settings.sound ? 'Som ligado' : 'Som desligado')
  const pauseSound = $('pauseSound')
  pauseSound.querySelector('use').setAttribute('href', settings.sound ? '#audio' : '#mute')
  pauseSound.lastChild.textContent = settings.sound ? 'Som ligado' : 'Som desligado'
  pauseSound.setAttribute('aria-pressed', settings.sound)
  menu.update()
}
sync()
function toggleSound() {
  settings.sound = !settings.sound
  audio.configure()
  if(settings.sound)audio.unlock()
  sync()
  if (!game) menu.soundNotice(settings.sound)
  write(SET, settings)
  chord([523, 784])
}
$('sound').onclick = $('checksound').onchange = toggleSound
$('pauseSound').onclick = toggleSound
$('music').onchange = () => {
  settings.music = $('music').checked
  syncAudio()
  audio.configure()
  if(settings.music)audio.preview('musicVolume')
  write(SET, settings)
}
$('sense').oninput = () => {
  settings.sense = +$('sense').value
  write(SET, settings)
}
$('adaptive').onchange = () => {
  settings.adaptive = $('adaptive').checked
  resolution.reset()
  write(SET, settings)
  resize()
}
$('quality').onchange = () => {
  resolution.reset()
  settings.quality = +$('quality').value
  write(SET, settings)
  resize()
}
document.addEventListener('click', (e) => {
  if (e.target.closest('button') && !e.target.closest('#sound')) chord([465], 0.065, 0.025)
})
function clearInput() {
  keys.clear()
  fingers.clear()
  stickX = stickZ = 0
  stickId = jumpId = null
  motion.jumpRequest = motion.blocked = false
  motion.vx = motion.vz = 0
  select('#stick div').style.transform = ''
}
const updatePanels=interfacePanels()
const listWorlds = worldCards($('worldList'), {
  play(slot) {
    if (game && slot === saves.slot) { stack = []; panel(); return }
    save()
    saves.select(slot)
    saved = saves.load()
    start(false)
  },
  create(slot) {
    save()
    saves.select(slot)
    start(true)
  },
  rename: (slot, name) => saves.rename(slot, name),
  erase(slot) {
    doomed = saves.read(slot)
    if (!doomed) return
    openPanel('reset')
    $('resetInfo').textContent = doomed.name
  },
  dump(slot) {
    if (game && slot === saves.slot) save()
    exportWorld(saves.read(slot), 'worldExport')
  },
})
function panel() {
  if(!active()) audio.pause()
  const name = stack.at(-1)
  show('modal', !!name)
  $('intro').inert = $('corner').inert = !!name
  $('view').tabIndex = game && !name ? 0 : -1
  document.querySelectorAll('article section').forEach((s) => (s.hidden = s.id !== name))
  $('modal').querySelector('article').scrollTop = 0
  sync()
  if (!name && game) $('view').focus({ preventScroll: true })
  if (name === 'worlds') listWorlds(saves.list(), saves.slot, game)
  updatePanels(name, saved, touch())
}
function openPanel(name) {
  clearInput()
  save()
  const s = state
  if (name === 'garage') vehicles.render()
  if (name === 'chart') {
    charts(s, true)
    $('legend').innerHTML = samples
      .map(
        (a, k) =>
          '<span><b style="background:' +
          a.color +
          '">' +
          (k + 1) +
          '</b>' +
          a.name +
          (count(s, k) ? ' ✓' : '') +
          '</span>',
      )
      .join('')
  }
  if (name === 'transfer') {
    importRequest++
    $('description').textContent = saved
      ? 'Guarde um arquivo JSON para continuar em outro aparelho.'
      : 'Escolha uma partida do Makerverse em formato JSON.'
    $('download').disabled = !saved
    $('checkfile').textContent = ''
    show('confirmLoad', false)
    imported = null
  }
  if (name === 'inventory') {
    $('inventory').toggleAttribute('data-preview', !game)
    if (game) {
      inventory.open()
      looks.open()
    } else {
      $('bagtitle').textContent = 'Coleção Guss3D'
      $('inventory').dataset.tab = 'album'
      openBook(saved?.maker ?? restore(), true)
    }
  }
  if (name === 'fabricate') workshop.render()
  stack.push(name)
  panel()
}
function back() {
  stack.pop()
  if (stack.at(-1) === 'inventory') { inventory.open(); looks.show() }
  panel()
}
document
  .querySelectorAll('[data-show]')
  .forEach((b) => (b.onclick = () => openPanel(b.dataset.show)))
document.querySelectorAll('.back,#closebtn').forEach((b) => (b.onclick = back))
$('modal').onclick = (e) => {
  if (e.target === $('modal')) back()
}
$('radar').onclick = () => openPanel('chart')
async function exportWorld(world, notice) {
  if (!world) return
  try {
    await exportFile(
      'GUSS-' + world.name.replace(/[^\p{L}\p{N}]+/gu, '-') + '-' + GAME_VERSION + '.json',
      exportSave({ ...defaults(), ...world.progress }, true, world.name),
    )
  } catch {
    $(notice).textContent = 'Não foi possível exportar a partida. Tente outra pasta.'
  }
}
$('download').onclick = () => exportWorld(saves.read(saves.slot), 'checkfile')
$('keepCopy').onclick = () => exportWorld(doomed, 'resetInfo')
$('upload').onclick = () => {
  $('loadfile').value = ''
  $('loadfile').click()
}
$('loadfile').onchange = async () => {
  const request = ++importRequest
  const file = $('loadfile').files[0]
  if (!file) return
  imported = null
  show('confirmLoad', false)
  try {
    if (file.size > MAX_BYTES) throw Error()
    const raw = await file.text()
    const progress = importSave(raw)
    if (request !== importRequest || stack.at(-1) !== 'transfer') return
    imported = progress
    importedName = saveName(raw)
    const spare = saves.free()
    $('checkfile').textContent =
      progress.stars.length +
      ' de 3 estrelas e ' +
      kinds(progress) +
      ' de 6 materiais. ' + (progress.maker?.figures?.length ?? 0) + ' de 10 miniaturas.' +
      (progress.story ? ' Nave com '+total(progress.story.installed)+'/5 peças.' : '') +
      (spare >= 0 ? ' A partida vai para um espaço vazio e não apaga nada.'
        : ' Os três espaços estão ocupados. Ao confirmar, você substituirá o mundo “' + saves.read(saves.slot).name + '”.')
    show('confirmLoad', true)
  } catch {
    if (request !== importRequest) return
    $('checkfile').textContent = 'Arquivo inválido. Escolha uma partida exportada do Makerverse.'
  }
}
$('confirmLoad').onclick = () => {
  if (imported) {
    const spare = saves.free()
    if (spare >= 0) saves.select(spare)
    saved = imported
    imported = null
    start(false)
    if (importedName) saves.rename(saves.slot, importedName)
    toast('Partida importada')
  }
}
function leave(next = []) {
  game = false
  stack = next
  panel()
  show('hud', false)
  show('intro', true)
  show('corner', true)
}
$('erase').onclick = () => {
  if (!doomed) return
  const { slot } = doomed
  if (!saves.remove(slot)) {
    $('resetInfo').textContent = 'Não foi possível apagar este mundo.'
    return
  }
  doomed = null
  if (slot !== saves.slot) return back()
  // O mundo aberto deixou de existir. Sai sem salvar, para não recriá-lo.
  game = false
  saved = saves.load()
  leave(['worlds'])
}
$('homebtn').onclick = () => {
  save()
  leave()
}
$('prompt').onclick = () => interact()
function toast(str, seconds = 3) {
  $('toast').textContent = str
  show('toast', true)
  toastTimer = seconds
}
function resize() {
  if (!renderer) return
  renderer.shadowMap.enabled = settings.quality >= 1
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.setDrawingBufferSize(innerWidth, innerHeight, resolution.ratio(devicePixelRatio, settings.quality))
  camera.aspect = innerWidth / innerHeight
  camera.fov = camera.aspect < 0.9 ? 72 : 59
  camera.updateProjectionMatrix()
  if (ready && game && !film) draw()
}
addEventListener('resize', resize)
function initPreview() {
  if (looks) return
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(59, 1, 0.08, 305)
  renderer = new T.WebGLRenderer({
    canvas: $('view'),
    antialias: settings.quality >= 1,
    powerPreference: 'high-performance',
  })
  resize()
  player = duck(scene)
  looks = lookbook(renderer, player, () => state, save, openBook)

}
function promptAction(action) {
  show('prompt', !!action)
  if (action && $('prompt').dataset.last !== action) {
    $('prompt').dataset.last = action
    $('prompt').innerHTML = (touch() ? '' : '<kbd>E</kbd>') + action
  }
}
function play(kind){
  clearInput()
  show('hud',false)
  audio.pause()
  spot.visible=false
  map.ripple.visible=false
  film=cinema(kind,{scene,map,renderer,player,s:state,sound:audio.film,quality:settings.quality,ruins})
  film.tick(0)
  $('skipStory').focus({preventScroll:true})
  previous=performance.now()
}
function finishFilm(){
  if(!film)return
  const kind=film.kind
  audio.endFilm()
  film.dispose()
  film=null
  show('hud',true)
  clearInput()
  resetVisuals()
  if(kind==='end'){
    state.story.completed=true
    save()
  }
  refresh()
  draw()
  $('view').focus({preventScroll:true})
  if(kind==='dive') logbook('log',3)
  if(kind==='end') logbook('dock')
  if(kind==='start') toast('Siga o sinal até a Ruína A',3.4)
  previous=performance.now()
}
$('skipStory').onclick=finishFilm
function travel(enabled,loading=false){
  if(!state.story.completed && enabled) return
  state.story.lunar=enabled
  $('hud').classList.toggle('lunar',enabled)
  clearInput()
  resetVisuals()
  motion.moving=0
  if(enabled){
    if(!loading){state.yaw=0;state.pitch=.26;state.story.mx=0;state.story.mz=6}
    moon??=expedition(player,renderer,{
      chord,toast,save,prompt:promptAction,open:()=>logbook('moon'),
      look:looks.apply
    })
    moon.reset(state.story)
  }else{
    scene.add(player.body)
  }
  if (!loading) {
    refresh()
    draw()
    save()
    toast(enabled ? 'Lua de Baixa Gravidade · Extraia os veios dourados' : 'De volta a Órbita', 3)
  }
}
function diary(){
  if (!active() || workshop.placing()) return
  const atShip = encounter(state) === -1 && state.maker.ride === -1
  logbook(state.story.lunar ? 'moon' : atShip ? 'dock' : 'journal')
}
$('quest').onclick=diary
function init() {
  initPreview()
  map = World(scene)
  ruins = sites(scene,map)
  logbook = journal(renderer,()=>state,{
    open:openPanel, close:back, save, refresh, toast, draw, travel, play,
    print:i=>moon.print(i), ding:()=>chord([523,659,784,1046]),
    rescue:()=>openPanel('rescue')
  })
  rig = CameraRig(camera, station)
  trail = footsteps(scene)
  map.wake = wake(scene)
  map.provisions = provisions(scene, map)
  map.physics = collisionWorld(map, station, islands)
  map.ripple = new T.Mesh(
    new T.RingGeometry(0.73, 0.766, 48),
    new T.MeshBasicMaterial({
      color: 0xc3ffff,
      transparent: true,
      opacity: 0.74,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  map.ripple.rotation.x = -PI / 2
  scene.add(map.ripple)
  charts = cartography(station, islands, deposits)
  player.body.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true
      o.receiveShadow = true
    }
  })
  renderer.localClippingEnabled = true
  workshop = maker(scene, map, () => state, {
    renderer, shadow,
    ding(){ chord([523,659,784,1046],.12) },
    album(){ openPanel('inventory'); looks.open('album') },
    viewShelf:looks.shelf,
    open: openPanel,
    close: back,
    save,
    refresh,
    toast,
    station,
    islands,
    pickups,
    meow:audio.meow, companionSound:audio.companion,
    collision: () => collisionWorld(map, station, islands),
  })
  vehicles = Vehicles(scene,map,()=>state,motion,keys,{save,toast,open:openPanel,close:back,refresh})
  spot = shadow(scene)
  ready = true
}
function start(reset) {
  const fresh = reset || !saved
  if (!ready) {
    try {
      init()
    } catch (e) {
      console.error(e)
      openPanel('error')
      return
    }
  }
  state = { ...defaults(), ...(!reset && saved ? structuredClone(saved) : {}) }
  if (!state.bag) {
    state.bag = initial(state)
    if (version >= 6) {
      state.bag.units[3] = 5
      state.bag.units[5] += 6
      state.bag.units[7] += 3
    }
    state.gems.forEach((i) => (state.bag.timers['c' + i] = state.time + suppliesDelay.gem))
    state.loot.forEach((i) => (state.bag.timers['s' + i] = state.time + suppliesDelay.sample))
  }
  motion.stroke = motion.swimBlend = 0
  delete state.bag.food
  delete state.bag.water
  state.maker = restore(state.maker)
  travel(state.story.lunar,true)
  saves.elapsed = 0
  show('saveBadge', false)
  workshop.reset()
  resetVisuals()
  game = true
  stack = []
  clearInput()
  panel()
  motion.airTilt = motion.vy = motion.step = motion.moving = toastTimer = 0
  motion.flight = false
  nearby = null
  show('intro', false)
  show('corner', false)
  show('hud', true)
  show('toast', false)
  resources(state)
  map.stars.forEach((o, i) => (o.visible = !state.stars.includes(i)))
  map.update(camera, state.time, state)
  vehicles.reset()
  motion.grounded = state.maker.ride !== -1 || map.physics.restore(state)
  reaching = motion.landing = 0
  chord([330, 495, 660], 0.18)
  save()
  refresh()
  draw()
  if (fresh) play('start')
  if (saves.recovered && !reset) toast('Partida recuperada da cópia de segurança', 4)
  saves.recovered = false
  previous = performance.now()
}
addEventListener('keydown', (e) => {
  if(film){
    if(['Escape','Enter','Space'].includes(e.code)){e.preventDefault();if(!e.repeat)finishFilm()}
    return
  }
  if (e.code==='KeyJ' && !e.repeat) {
    if(stack.at(-1)==='journal')back()
    else diary()
    return
  }
  if(active() && state.story.lunar && /^(Key[BPVCFM]|Digit|Numpad)/.test(e.code))return
  if (active() && workshop.watch(state) && e.code !== 'KeyE') {
    workshop.leave()
    if (e.code === 'Escape') return
  }
  if (active() && !e.repeat && !workshop.placing() && vehicles.key(e.code)) return
  if (active() && state.maker.ride !== -1 && e.code === 'KeyB') return
  if (active() && !e.repeat && workshop.key(e.code)) return
  if (e.code === 'Escape') {
    e.preventDefault()
    if (!e.repeat) {
      if (stack.length) back()
      else if (game) openPanel('paused')
    }
    return
  }
  if (e.code === 'KeyP' && stack.at(-1) === 'fabricate' && !e.repeat) {
    back()
    return
  }
  if (e.code === 'KeyM' && stack.at(-1) === 'chart' && !e.repeat) {
    back()
    return
  }
  if (e.code === 'KeyI' && stack.at(-1) === 'inventory' && !e.repeat) {
    back()
    return
  }
  if (!active()) {
    if (e.code === 'Enter' && !game && !stack.length && document.activeElement === document.body)
      $('start').click()
    return
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code))
    e.preventDefault()
  keys.add(e.code)
  if (e.repeat) return
  if (/^(Digit|Numpad)[1-9]$/.test(e.code)) inventory.use(Number(e.code.at(-1)) - 1)
  if (e.code === 'Space') motion.jumpRequest = true
  if (e.code === 'KeyE') interact()
  if (e.code === 'KeyM') openPanel('chart')
  if (e.code === 'KeyI') openPanel('inventory')
})
addEventListener('keyup', (e) => keys.delete(e.code))
addEventListener('blur', () => {
  clearInput()
  if (active()) openPanel('paused')
})
addEventListener('pagehide', event => {
  save()
  // A página em cache pode voltar sem recriar o contexto WebGL.
  if (event.persisted) return
  if(!renderer){audio.dispose();return}
  game = ready = false
  clearTimeout(iconTimer)
  film?.dispose()
  if(moon){moon.dispose();scene.add(player.body)}
  looks?.dispose()
  disposeOwned(scene, true)
  renderer.dispose()
  audio.dispose()
})
document.addEventListener('visibilitychange', () => {
  audio.visible(!document.hidden)
  if (!document.hidden) return
  // O Android pode encerrar o app em segundo plano sem aviso.
  if (active()) openPanel('paused')
  else save()
})
// No celular, Voltar faz o mesmo que Esc no teclado.
onBack(() => {
  if (!game && !stack.length) return false
  dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', cancelable: true }))
  return true
})
$('view').onpointerdown = (e) => {
  if (!active() || fingers.size >= 2 || (e.pointerType === 'mouse' && e.button !== 0)) return
  workshop.leave()
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  $('view').setPointerCapture(e.pointerId)
}
$('view').onpointermove = (e) => {
  const a = fingers.get(e.pointerId)
  if (!a || !active()) return
  const pinch = fingers.size === 2,
    old = pinch ? gap() : 0
  const dx = e.clientX - a.x,
    dy = e.clientY - a.y
  a.x = e.clientX
  a.y = e.clientY
  if (pinch) {
    state.zoom = clamp(state.zoom + (old - gap()) * 0.024, 3.86, 10)
    return
  }
  const f = settings.sense * (e.pointerType === 'touch' ? 0.00008 : 0.000053)
  state.yaw -= dx * f
  state.pitch = clamp(state.pitch + dy * f, -0.15, 1.06)
}
$('view').onwheel = (e) => {
  if (active()) workshop.leave()
  if (active()) {
    e.preventDefault()
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1
    state.zoom = clamp(state.zoom + clamp(e.deltaY * unit * .005, -1.1, 1.1), 3.86, 10)
  }
}
$('view').oncontextmenu = (e) => e.preventDefault()
function joystick(e) {
  if (stickId !== e.pointerId) return
  const rect = $('stick').getBoundingClientRect(),
    r = rect.width * 0.35
  const x = e.clientX - rect.x - rect.width * 0.5,
    z = e.clientY - rect.y - rect.height * 0.5,
    d = max(r, hypot(x, z))
  stickX = x / d
  stickZ = z / d
  select('#stick div').style.transform = 'translate(' + stickX * r + 'px,' + stickZ * r + 'px)'
}
$('stick').onpointerdown = (e) => {
  if (!active() || stickId !== null) return
  workshop.leave()
  stickId = e.pointerId
  $('stick').setPointerCapture(stickId)
  joystick(e)
}
$('stick').onpointermove = joystick
$('leap').onpointerdown = (e) => {
  if (!active() || jumpId !== null) return
  workshop.leave()
  jumpId = e.pointerId
  $('leap').setPointerCapture(jumpId)
  motion.jumpRequest = true
}
function release(e) {
  fingers.delete(e.pointerId)
  if (jumpId === e.pointerId) jumpId = null
  if (stickId === e.pointerId) {
    stickId = null
    stickX = stickZ = 0
    select('#stick div').style.transform = ''
  }
}
addEventListener('pointerup', release)
addEventListener('pointercancel', release)
addEventListener('lostpointercapture', release)
addEventListener('orientationchange', clearInput)
function keepLandscape() {
  screen.orientation?.lock?.('landscape').catch(() => {})
}
keepLandscape()
addEventListener('pointerdown', keepLandscape, { once: true })
function resources(s) {
  map.provisions(s)
  map.crystals.forEach((c, i) => (c.visible = !(s.bag.timers['c' + i] > s.time)))
}
function gems() {
  return state.maker.rolls[2] || state.maker.queue.some((q) => q.id === 0) ? 3 : state.bag.units[4]
}
function interact() {
  if (!active()) return
  if(state.story.lunar)return moon.use(state.story)
  if (state.maker.ride !== -1) return vehicles.interact(state)
  const hit=encounter(state)
  if (!workshop.placing() && hit!==null && !workshop.hint() && !nearby){
    if(hit===3)return play('dive')
    return logbook(hit===-1?'dock':'log',hit)
  }
  if (workshop.use()) return
  if (!nearby) return vehicles.interact(state)
  const { type, i } = nearby,
    s = state
  nearby = null
  reaching = 0.48
  const b = s.bag
  if (['gem', 'sample', 'supply'].includes(type)) {
    const result=gather(s,type,i)
    if(result==='waiting') return
    if(result==='full') {
      const item=type==='gem' ? 4 : type==='sample' ? 5+pickups[i].type : supplies[i].type
      toast('Espaço cheio · '+names[item],1.7)
      return
    }
    if(result==='recorded'){
      toast('Amostra registrada · libere espaço para recolher '+pickups[i].name,2.7)
      chord([587,880],.105)
      save()
      refresh()
      return
    }
  }
  if (type === 'supply') {
    chord([523, 784])
    toast('+1 ' + names[supplies[i].type], 1.4)
    map.provisions(s)
  } else if (type === 'sample') {
    chord([587, 880, 1174], 0.105)
    toast('+1 ' + pickups[i].name + ' · ' + kinds(s) + ' de 6 materiais', 2.1)
  } else if (type === 'gem') {
    map.crystals[i].visible = false
    chord([698, 1046], 0.13)
    toast(
      !s.jet && gems() === 3 ? 'Cristais suficientes! Volte à impressora.' : '+1 cristal azul',
      2,
    )
  } else if (type === 'star') {
    s.stars.push(i)
    s.bag.units[11]++
    map.stars[i].visible = false
    chord([523, 659, 784, 1046], 0.17)
    if (s.stars.length === 3) openPanel('finish')
    else toast('Estrela coletada!   ' + s.stars.length + ' / 3', 2)
  } else workshop.print()
  save()
  refresh()
}
function refresh() {
  const s = state
  const q=s.story
  if(q.lunar || q.target!==-2){
    const n=total(q.installed)
    icon('quest',q.lunar?'star':'home')
    select('#quest small').textContent=q.lunar?'LUA  •  0,22 G':'DIÁRIO  •  '+n+'/5  '+(touch()?'›':'[J]')
    select('#quest strong').textContent=q.lunar?'Oficina e retorno':q.completed?'Expedição lunar':n===5?'Decolar para órbita':total(q.found)===5?'Restaurar a nave':total(q.found)===0?'Siga até a Ruína A':total(q.found)+'/5 peças encontradas'
    return
  }
  icon('quest', s.jet ? 'star' : gems() < 3 ? 'gem' : 'bag')
  select('#quest small').textContent = s.jet ? 'ILHAS FLUTUANTES' : 'PRIMEIRA IMPRESSÃO'
  select('#quest strong').textContent = s.jet
    ? s.stars.length === 3
      ? 'Exploração livre'
      : 'Pegue as estrelas  ·  ' + s.stars.length + ' / 3'
    : gems() < 3
      ? 'Colete cristais  ·  ' + gems() + ' / 3'
      : 'Imprima a mochila a jato'
  if (s.stars.length === 3) {
    icon('quest', s.rescue ? 'star' : 'home')
    select('#quest small').textContent = s.rescue ? 'SINAL ENVIADO' : 'SINAL DE RESGATE'
    select('#quest strong').textContent = s.rescue
      ? 'Exploração livre'
      : kinds(s) < 6
        ? 'Materiais · ' + kinds(s) + ' / 6'
        : 'Volte à nave'
  }
}
function proximity() {
  const s = state
  nearby = closestResource(s,map.crystals)
  if (distance(s, station) < 3.52 && s.y < 2.9) nearby = { type: 'printer' }
  if (s.jet)
    for (let i = 0; i < islands.length; i++) {
      const o = map.stars[i]
      if (o.visible && distance(o.position, s) < 2.53 && abs(o.position.y - s.y - 1.07) < 2.55)
        nearby = { type: 'star', i }
    }

  const hit=encounter(s)
  if (nearby?.rank===2 && (hit!==null || workshop.hint() || vehicles.hint(s))) nearby=null
  if (nearby) workshop.prefer(Math.sqrt(nearby.d2 ?? 0))
  const storyHint=hit===null?'':hit===-1?'Terminal da nave':hit===3?'Mergulhar na ruína':has(s.story.found,hit)?'Ler registro':'Examinar ruína'
  const action = s.maker.ride !== -1 ? vehicles.hint(s) : workshop.placing()
    ? ''
    : workshop.hint() ||
      (nearby
        ? nearby.rank===2 ? 'Sem espaço · '+names[nearby.item]
          : nearby.rank===1 ? 'Registrar '+pickups[nearby.i].name
          : nearby.type === 'supply'
          ? 'Coletar ' + names[supplies[nearby.i].type]
          : nearby.type === 'sample'
            ? 'Coletar ' + pickups[nearby.i].name
            : { gem: 'Coletar cristal', printer: 'Usar impressora', star: 'Pegar estrela' }[nearby.type]
        : storyHint || vehicles.hint(s))
  promptAction(action)
}
const target = new T.Vector3()
// Só lemos o layout quando muda o tamanho dos painéis ou a orientação.
const panels = ['quest','location','meters','tools','buddy7','radar'].map($)
let bounds = null
const invalidateLayout = () => {
  bounds = null
  delete $('beacon').dataset.inset
}
if (window.ResizeObserver) {
  const observer = new ResizeObserver(invalidateLayout)
  panels.forEach(panel => observer.observe(panel))
}
addEventListener('resize', invalidateLayout)
function waypoint() {
  const s = state
  let label, point, kind
  const plot = objective(s.story)
  const goal = plot || expeditionTarget(s)
  if (goal) {
    point = goal
    label = goal.name
    kind = goal.type === undefined ? 'home' : 'bag'
  } else if (!s.jet && gems() >= 3) {
    point = { x: station.x, y: 4, z: station.z }
    kind = 'home'
    label = 'Impressora'
  } else {
    let best = Infinity
    const objects = s.jet ? map.stars : map.crystals
    for (const obj of objects) {
      if (!obj.visible) continue
      const d = distance(s, obj.position)
      if (d < best) {
        best = d
        point = obj.position
      }
    }
    kind = s.jet ? 'star' : 'gem'
    label = s.jet ? 'Estrela' : 'Cristal'
    if (!s.jet && best < 11) point = null
  }
  if (!point || (!plot && (state.maker.queue.some(q => q.id === 0) || nearby)) || (plot && distance(s,point)<3.5)) {
    show('beacon', false)
    return
  }
  const dist = hypot(distance(s, point), point.y - 1.5 - s.y)
  target.set(point.x, point.y + (kind === 'home' ? 0 : 1.92), point.z).project(camera)
  const behind = target.z > 1
  let left = behind ? (target.x < 0 ? innerWidth : 0) : (target.x + 1) * innerWidth * 0.5
  let top = behind ? innerHeight * 0.46 : (1 - target.y) * innerHeight * 0.5
  let arrow =
    left < 64
      ? ' ◀︎'
      : left > innerWidth - 64
        ? ' ▶︎'
        : top > innerHeight * 0.72
          ? ' ▼'
          : top < 0
            ? ' ▲'
            : ''
  show('beacon', true)
  icon('beacon', kind)
  if (toastTimer > 0 && top < innerHeight * 0.33) top = innerHeight * 0.34
  const badge = $('beacon')
  const message = label + '  ' + Math.round(dist) + ' m' + arrow
  const span = badge.querySelector('span')
  if (span.textContent !== message || !badge.dataset.inset) {
    span.textContent = message
    badge.dataset.inset = Math.ceil(badge.offsetWidth * 0.5) + 12
  }
  const inset = Number(badge.dataset.inset)
  left = clamp(left, inset, innerWidth - inset)
  bounds ??= panels.map(panel => panel.getBoundingClientRect())
  let floor = innerHeight * .18 + 9
  for (const box of bounds) {
    if (box.width && box.left < left + inset && box.right > left - inset &&
        box.top < innerHeight * .5) floor = Math.max(floor, box.bottom + 24)
  }
  top = clamp(top, Math.min(floor, innerHeight * .72), innerHeight * .72)
  const x = Math.round(left) + 'px', y = Math.round(top) + 'px'
  if (badge.style.left !== x) badge.style.left = x
  if (badge.style.top !== y) badge.style.top = y
}
const normal = new T.Vector3()
const forward = new T.Vector3(0, 0, 1)
function draw(dt = 0) {
  const s = state,
    t = s.time
  if(s.story.lunar){
    moon.draw(s,motion)
    inventory.draw()
    if(active()) audio.frame(s,motion,moon.sky,0,moon.sound)
    return
  }
  ruins.update(s)
  const pos = player.body.position
  pos.set(s.x, s.y, s.z)
  player.body.rotation.y = s.dir
  player.animate(
    t,
    motion.step,
    motion.moving,
    !motion.grounded,
    motion.flight,
    s.jet && s.maker.ride !== 7,
    motion.swimBlend,
    reaching,
    motion.landing,
    motion.vy,
    motion.stroke,
    motion.bank,
    motion.launch,
    s.maker.ride,
    s.maker.ride >= 0 ? motion.speed : Math.hypot(motion.vx, motion.vz),
    motion.airPose,
  )
  looks.apply(s)
  vehicles.draw(s,player.body,dt)
  const floor = map.physics.floorAt(s)
  trail.update(s, motion, floor, dt, settings.quality < 1)
  const floating = motion.grounded && s.y < SEA - 0.02
  map.wake(s, floating, motion.moving, motion.stroke)
  inventory.draw()
  map.ripple.visible = floating
  if (floating) {
    map.ripple.position.set(s.x, SEA + 0.02, s.z)
    map.ripple.scale.setScalar(1 + 0.13 * sin(t * 5))
    pos.y += 0.065 * sin(motion.stroke * 2) + 0.07 * motion.moving
  }
  spot.visible = floor >= SEA
  spot.position.set(s.x, floor + 0.053, s.z)
  spot.material.opacity = 0.8 / (1 + 0.23 * (s.y - floor))
  const slope = floor >= SEA && floor === ground(s.x, s.z)
  if (slope) normal.set(
        ground(s.x - 0.5, s.z) - ground(s.x + 0.5, s.z),
        1,
        ground(s.x, s.z - 0.5) - ground(s.x, s.z + 0.5),
      ).normalize()
  else normal.set(0, 1, 0)
  spot.quaternion.setFromUnitVectors(forward, normal)
  // A pose segue a inclinação local, sem deslocar o corpo de colisão.
  if (slope && motion.grounded && s.maker.ride === -1 && motion.swimBlend < .04) {
    const across = normal.x * cos(s.dir) - normal.z * sin(s.dir)
    const along = normal.x * sin(s.dir) + normal.z * cos(s.dir)
    for (const {leg,s:side} of player.limbs) {
      const reach = leg.position.z + .08 - .39 * sin(leg.rotation.x)
      leg.position.y += clamp(-(across * side * .224 + along * reach) / normal.y, -.19, .19)
      leg.rotation.z -= clamp(atan2(across,normal.y),-.36,.36) * (1 - .5 * motion.moving)
    }
  }
  if (workshop.placing() || (motion.moving > 0.85 && keys.size)) workshop.leave()
  const watching = workshop.watch(s)
  const close = rig.update(s, motion, dt, watching, reducedMotion.matches, map.physics)
  player.body.visible = close < 0.32
  if (!player.body.visible) spot.visible = false
  $('hud').classList.toggle('studio', watching)
  show('leaveStudio', watching)
  const sky = map.update(camera, t, s, dt, close > 0.25, settings.quality < 1)
  charts(s)
  if(active()) audio.frame(s,motion,sky,floor)

  workshop.draw(s, dt)
  proximity()
  waypoint()
  show('fuel', s.maker.ride === 6 || ((s.jet || s.maker.gear.includes(6)) && s.fuel < 0.999))
  const gauge=select('#fuel div')
  gauge.style.width = s.fuel * 100 + '%'
  gauge.classList.toggle('reserve',s.fuel<=lowBattery)
  map.visibility.update(camera, settings.quality)
  renderer.render(scene, camera)
}
// O menu espera a leitura dos arquivos: começar um mundo antes dela poderia
// gravar por cima de uma partida que o Android acabou de devolver.
$('intro').inert = true
worldFiles.read().then((copies) => {
  if (saves.restore(copies) && !saved) saved = saves.load()
  sync()
}).finally(() => { $('intro').inert = stack.length > 0 })
const autoSave = () => save(true)
let previous = performance.now()
function frame(now) {
  const elapsed = Math.max(0, now - previous)
  const dt = clamp(elapsed * 0.001, 0, 0.1)
  previous = now
  requestAnimationFrame(frame)
  if(film){
    if(!document.hidden && film.tick(Math.min(.18,elapsed*.001)))finishFilm()
    return
  }
  if (!active()) return

  if (settings.adaptive && resolution.sample(elapsed)) {
    const ratio = resolution.ratio(devicePixelRatio, settings.quality)
    if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio)
  }
  if(state.story.lunar){
    if (toastTimer > 0 && (toastTimer -= dt) <= 0) show('toast', false)
    moon.advance(state,dt,keys,motion,stickX,stickZ)
    draw(dt)
    saves.advance(elapsed,autoSave)
    return
  }
  state.time += dt
  resources(state)
  reaching = max(0, reaching - dt)
  motion.landing = max(0, motion.landing - dt)
  if (toastTimer > 0 && (toastTimer -= dt) <= 0) show('toast', false)
  workshop.update(state, dt)
  const slices = Math.ceil(dt * 100)
  for (let i = 0; i < slices; i++) {
    if (state.maker.ride !== -1) vehicles.move(state,dt/slices,stickX,stickZ)
    else move(state, map.physics, dt / slices, stickX, stickZ, jumpId)
  }
  if (state.bag.hp <= 0) {
    const bag = state.bag
    Object.assign(bag, { hp: 100, energy: 100, winded: false })
    Object.assign(state, { x: 0, z: 9, y: 0, yaw: 0, dir: -0.43, fuel: 1 })
    if (state.maker.home) {
      Object.assign(state, state.maker.home)
      state.y = ground(state.x, state.z)
    }
    state.maker.heat = state.maker.cold = 0
    state.maker.ride = -1
    state.maker.parked = null
    vehicles.reset()
    refresh()
    resetVisuals()
    motion.grounded = true
    motion.vy = 0
    motion.flight = false
    clearInput()
    motion.swimBlend = 0
    save()
    toast('Resgate automático · você voltou à base com seus itens.', 4)
  }
  draw(dt)
  saves.advance(elapsed, autoSave)
}
requestAnimationFrame(frame)
