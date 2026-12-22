import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { GAME_VERSION } from '../src/core/version.js'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('O app não pede permissões, não aceita HTTP e não copia a partida para a nuvem', () => {
  const manifest = read('android/app/src/main/AndroidManifest.xml')
  const permissions = manifest.match(/<uses-permission[^>]*>/g) ?? []
  assert.ok(permissions.every(tag => tag.includes('tools:node="remove"')))
  assert.match(manifest, /usesCleartextTraffic="false"/)
  assert.match(manifest, /allowBackup="false"/)
  const target = Number(read('android/variables.gradle').match(/targetSdkVersion = (\d+)/)[1])
  assert.ok(target >= 36)
})

test('A página só carrega arquivos do próprio app', () => {
  const page = read('src/index.html')
  assert.match(page, /Content-Security-Policy" content="default-src 'none'; script-src 'self';/)
  assert.ok(!/<script>|<script[^>]+https?:|<link[^>]+https?:|\son\w+="/.test(page))
})

test('O identificador e a versão são os mesmos em todos os arquivos', () => {
  const { appId } = JSON.parse(read('capacitor.config.json'))
  assert.equal(appId, 'com.gussprintmaker.makerverse')
  assert.ok(read('android/app/build.gradle').includes('applicationId "' + appId + '"'))
  assert.equal(JSON.parse(read('package.json')).version, GAME_VERSION)
})
