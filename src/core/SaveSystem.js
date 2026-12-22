import { restoreStory } from '../story/StoryData.js'
import { EDGE } from '../world/terrain.js'
import { restore } from './workshopState.js'
import { GAME_VERSION, version } from './version.js'
import { validate } from '../inventory/survival.js'
import { pickups, kinds } from '../world/expedition.js'

export const SAVE_KEY = 'guss.makerverse.save.v' + GAME_VERSION
export const MAX_BYTES = 256 * 1024
const BACKUP = SAVE_KEY + '.backup'
const LEGACY = [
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

export function exportSave(progress, pretty = true) {
  const file = {
    game: GAME, version, gameVersion: GAME_VERSION, formatVersion: 1,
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
export class SaveSystem {
  elapsed = 0
  recovered = false
  constructor(storage = () => globalThis.localStorage) {
    this.storage = storage
  }

  load() {
    for (const key of [SAVE_KEY, BACKUP, ...LEGACY]) {
      try {
        const raw = this.storage().getItem(key)
        if (!raw) continue
        const progress = importSave(raw)
        this.recovered = key === BACKUP
        return progress
      } catch {
        // Tenta a próxima cópia sem sobrescrever dados válidos.
      }
    }
    return null
  }

  commit(progress) {
    try {
      const store = this.storage()
      const next = exportSave(progress, false)
      importSave(next)
      const old = store.getItem(SAVE_KEY)
      if (old) {
        let valid = false
        try { importSave(old); valid = true } catch { /* mantém o backup */ }
        if (valid) store.setItem(BACKUP, old)
      }
      store.setItem(SAVE_KEY, next)
      return store.getItem(SAVE_KEY) === next
    } catch {
      return false
    }
  }

  advance(milliseconds, save) {
    this.elapsed += milliseconds
    if (this.elapsed < INTERVAL) return
    this.elapsed %= INTERVAL
    save()
  }
}
