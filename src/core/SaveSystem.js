import { restoreStory } from '../story/StoryData.js'
import { EDGE } from '../world/terrain.js'
import { restore } from './workshopState.js'
import { GAME_VERSION, version } from './version.js'
import { validate } from '../inventory/survival.js'
import { pickups, kinds } from '../world/expedition.js'

// As chaves não mudam com a versão. O Mundo 1 também lê as partidas antigas.
export const WORLDS = 3
export const SAVE_KEY = 'guss.makerverse.mundo1'
const keyOf = slot => 'guss.makerverse.mundo' + (slot + 1)
const ACTIVE = 'guss.makerverse.mundo-atual'
export const MAX_BYTES = 256 * 1024
const LEGACY = [
  '1.6.1','1.6.1.backup',
  '1.6','1.6.backup',
  '1.5','1.5.backup',
  '1.4','1.4.backup',
  '1.3','1.3.backup',
  '1.2','1.2.backup','1.1','1.1.backup','1.0','1.0.backup','9.1','9.1.backup',
  '8.0-veiculos','9.0','8.0','7.2','7',
].map(edition=>'guss.makerverse.save.v'+edition)
const INTERVAL = 120_000
const GAME = 'GUSS-Makerverse'

// Detecta corrupção acidental. Não é assinatura nem proteção contra adulteração.
function checksum(data) {
  const text = JSON.stringify(data)
  let hash = 2166136261
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 16777619)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

const cleanName = name => typeof name === 'string' ? name.replace(/\s+/g, ' ').trim().slice(0, 20) : ''
// O nome do mundo fica fora do progresso e não entra na soma de verificação.
export function saveName(raw) {
  try { return cleanName(JSON.parse(raw).name) } catch { return '' }
}

export function exportSave(progress, pretty = true, name = '') {
  const file = {
    game: GAME, name: cleanName(name) || undefined, version, gameVersion: GAME_VERSION, formatVersion: 1,
    savedAt: new Date().toISOString(), checksum: checksum(progress), progress,
  }
  return JSON.stringify(file, null, pretty ? 2 : 0)
}

export function importSave(raw) {
  const fail = () => { throw Error('Partida incompatível ou corrompida') }
  if (typeof raw !== 'string' || raw.length > MAX_BYTES) fail()
  const data = JSON.parse(raw)
  if (!data || typeof data !== 'object') fail()
  const wrapped = ['game', 'version', 'progress', 'formatVersion', 'checksum'].some(k => k in data)
  if (wrapped) {
    if (data.game !== GAME || ![3, 4, 5, 6, 7, 8, 9, 10, 11, 12].includes(data.version) || data.version > version) fail()
    if ('formatVersion' in data || 'checksum' in data || 'gameVersion' in data) {
      if (data.formatVersion !== 1 || data.checksum !== checksum(data.progress)) fail()
    }
  }
  const s = wrapped ? data.progress : data
  if (!s || typeof s !== 'object' || Array.isArray(s)) fail()
  const check = (a, n) => {
    if (
      !Array.isArray(a) ||
      new Set(a).size !== a.length ||
      a.some((i) => !Number.isInteger(i) || i < 0 || i >= n)
    )
      fail()
    return [...a]
  }
  const result = {}
  for (const key of ['x', 'y', 'z', 'dir', 'yaw', 'pitch', 'zoom', 'time', 'fuel']) {
    if (!Number.isFinite(s[key]) || Math.abs(s[key]) > 1e9) fail()
    result[key] = s[key]
  }
  if (
    Math.hypot(s.x, s.z) > EDGE + 0.01 ||
    s.y < -4 ||
    s.y > 32 ||
    s.time < 0 ||
    s.fuel < 0 ||
    s.fuel > 1 ||
    s.pitch < -0.16 ||
    s.pitch > 1.07 ||
    s.zoom < 3.8 ||
    s.zoom > 10.1 ||
    typeof s.jet !== 'boolean'
  )
    fail()
  result.jet = s.jet
  result.gems = check(s.gems, 14)
  result.stars = check(s.stars, 3)
  result.loot = check(s.loot ?? [], pickups.length)
  result.rescue = s.rescue === true
  if (
    (s.jet && s.gems.length < 3 && !s.maker) ||
    (!s.jet && s.stars.length) ||
    (result.rescue && (result.stars.length !== 3 || kinds(result) < 6))
  )
    fail()
  if (s.bag !== undefined) {
    if (!s.bag || Array.isArray(s.bag.timers)) fail()
    result.bag = validate(s.bag)
    delete result.bag.food
    delete result.bag.water
  }
  if (s.maker !== undefined) {
    if (!s.maker || typeof s.maker !== 'object' || Array.isArray(s.maker)) fail()
    result.maker = restore(s.maker)
    if (version < 7 && result.maker.friends.length) fail()
    if (s.jet && result.maker.queue.some(q => q.id === 0)) fail()
  }
  if (s.story !== undefined) {
    result.story = restoreStory(s.story)
    if (result.story.lunar && result.maker?.ride !== -1) fail()
  }
  return result
}

// O relógio avança só enquanto o jogador controla o personagem.
// Salvamentos por evento não alteram o prazo do próximo automático.
// files recebe uma cópia de cada gravação: write(mundo, texto) e remove(mundo).
export class SaveSystem {
  elapsed = 0
  recovered = false
  slot = 0
  constructor(storage = () => globalThis.localStorage, files = null) {
    this.storage = storage
    this.files = files
    try {
      const slot = Number(storage().getItem(ACTIVE))
      if (Number.isInteger(slot) && slot >= 0 && slot < WORLDS) this.slot = slot
    } catch { /* sem armazenamento, segue no Mundo 1 */ }
  }

  read(slot) {
    const key = keyOf(slot)
    for (const name of [key, key + '.backup', ...(slot ? [] : LEGACY)]) {
      try {
        const raw = this.storage().getItem(name)
        if (!raw) continue
        const progress = importSave(raw)
        return {
          slot, progress, recovered: name === key + '.backup',
          name: saveName(raw) || 'Mundo ' + (slot + 1),
          savedAt: Date.parse(JSON.parse(raw).savedAt) || 0,
        }
      } catch {
        // Tenta a próxima cópia sem sobrescrever dados válidos.
      }
    }
    return null
  }

  list() {
    return Array.from({ length: WORLDS }, (_, slot) => this.read(slot))
  }

  // Primeiro espaço vazio, ou -1.
  free() {
    return this.list().indexOf(null)
  }

  select(slot) {
    this.slot = slot
    try { this.storage().setItem(ACTIVE, String(slot)) } catch { /* vale até fechar o jogo */ }
  }

  // Sem partida no mundo atual, passa para o jogado mais recentemente.
  load() {
    let world = this.read(this.slot)
    if (!world) {
      world = this.list().filter(Boolean).sort((a, b) => b.savedAt - a.savedAt)[0]
      this.select(world?.slot ?? 0)
    }
    this.recovered = !!world?.recovered
    return world?.progress ?? null
  }

  commit(progress) {
    try {
      const store = this.storage(), key = keyOf(this.slot)
      const old = store.getItem(key)
      let valid = false
      try { importSave(old); valid = true } catch { /* mantém o backup */ }
      const next = exportSave(progress, false, saveName(old) || saveName(store.getItem(key + '.backup')))
      importSave(next)
      if (valid) store.setItem(key + '.backup', old)
      store.setItem(key, next)
      if (store.getItem(key) !== next) return false
      this.files?.write(this.slot, next)
      return true
    } catch {
      return false
    }
  }

  rename(slot, name) {
    const world = this.read(slot)
    if (!world) return false
    try {
      const data = JSON.parse(exportSave(world.progress, false, name))
      if (world.savedAt) data.savedAt = new Date(world.savedAt).toISOString()
      const next = JSON.stringify(data)
      this.storage().setItem(keyOf(slot), next)
      this.files?.write(slot, next)
      return true
    } catch {
      return false
    }
  }

  remove(slot) {
    try {
      const store = this.storage(), key = keyOf(slot)
      for (const name of [key, key + '.backup', ...(slot ? [] : LEGACY)]) store.removeItem(name)
      this.files?.remove(slot)
      return true
    } catch {
      return false
    }
  }

  // Depois de reinstalar o app, os arquivos voltam pelo backup do Android.
  // Só preenche espaços vazios: a gravação local é sempre a mais nova.
  restore(copies) {
    let restored = 0
    for (const { slot, text } of copies) {
      if (!Number.isInteger(slot) || slot < 0 || slot >= WORLDS || this.read(slot)) continue
      try {
        importSave(text)
        this.storage().setItem(keyOf(slot), text)
        restored++
      } catch { /* arquivo inválido */ }
    }
    return restored
  }

  advance(milliseconds, save) {
    this.elapsed += milliseconds
    if (this.elapsed < INTERVAL) return
    this.elapsed %= INTERVAL
    save()
  }
}
