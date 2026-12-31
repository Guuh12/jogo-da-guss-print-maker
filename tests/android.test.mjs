import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { GAME_VERSION } from '../src/core/version.js'
import { privacyHtml } from '../src/platform/privacy.js'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('O app não pede permissões, não aceita HTTP e só os mundos entram no backup', () => {
  const manifest = read('android/app/src/main/AndroidManifest.xml')
  const permissions = manifest.match(/<uses-permission[^>]*>/g) ?? []
  assert.ok(permissions.every(tag => tag.includes('tools:node="remove"')))
  assert.match(manifest, /usesCleartextTraffic="false"/)
  assert.match(manifest, /android:screenOrientation="sensorLandscape"/)
  assert.match(manifest, /fullBackupContent="@xml\/backup_rules"/)
  assert.match(manifest, /dataExtractionRules="@xml\/data_extraction_rules"/)
  for (const [file, sections] of [['backup_rules', 1], ['data_extraction_rules', 2]]) {
    const rules = read('android/app/src/main/res/xml/' + file + '.xml').match(/<include[^>]*>/g)
    assert.deepEqual(rules, Array(sections).fill('<include domain="file" path="mundos/" />'))
  }
  assert.match(read('android/app/src/main/java/com/gussprintmaker/makerverse/WorldsPlugin.java'), /getFilesDir\(\), "mundos"/)
  const target = Number(read('android/variables.gradle').match(/targetSdkVersion = (\d+)/)[1])
  assert.ok(target >= 36)
})

test('A página só carrega arquivos do próprio app', () => {
  const page = read('src/index.html')
  assert.match(page, /Content-Security-Policy" content="default-src 'none'; script-src 'self';/)
  assert.ok(!/<script>|<script[^>]+https?:|<link[^>]+https?:|\son\w+="/.test(page))
})

test('O jogo começa na horizontal e com gráficos altos', () => {
  const page = read('src/index.html')
  const game = read('src/game.js')
  assert.match(page, /id="turnPhone"/)
  assert.match(page, /Vire o celular de lado/)
  assert.match(game, /quality: 2,/)
  assert.match(game, /screen\.orientation\?\.lock\?\.\('landscape'\)/)
  assert.match(read('src/styles/style.css'), /#turnPhone \{ display: flex \}/)
})

test('O início aponta só para a Ruína A, a Lua mantém mochila e barras, e som e mundos ficam à mão', () => {
  const page = read('src/index.html')
  const game = read('src/game.js')
  const css = read('src/styles/Story.css')
  assert.match(game, /Siga o sinal até a Ruína A/)
  assert.match(read('src/story/Journal.js'), /A Ruína A já está marcada/)
  assert.match(css, /#hud\.lunar :is\(#tools,#belt,#location,#radar,#fuel,#queue7,#buddy7,#beacon,#leaveStudio,#blueprint\)/)
  assert.doesNotMatch(css, /#hud\.lunar :is\([^)]*#meters/)
  assert.doesNotMatch(css, /#hud\.lunar :is\([^)]*#bagbtn/)
  assert.match(page, /id="pauseSound"/)
  assert.match(read('src/index.html'), /id="pauseSound"[\s\S]*data-show="worlds"/)
  assert.match(read('src/workshop/Building.js'), /buildCard/)
  assert.match(read('src/workshop/Building.js'), /pieceThumb/)
  assert.match(read('src/workshop/BuildArt.js'), /pieceArt/)
})

test('No celular deitado o HUD junta vida e local e mantém Pets no buggy', () => {
  const css = read('src/styles/style.css')
  assert.match(css, /\.touch #hud #statusGroup \{[^}]*display: grid/)
  assert.match(css, /\.touch #hud #location \{[^}]*flex-direction: column/)
  assert.match(css, /\.touch #tools:has\(#cargoBtn:not\(\[hidden\]\)\) #pets \{\s*display: flex/)
})

test('A política de privacidade aparece inteira dentro do jogo', () => {
  const page = read('src/index.html')
  assert.match(page, /data-show="privacy"/)
  assert.match(page, /<section id="privacy"[^]*?<!-- PRIVACIDADE -->[^]*?<\/section>/)
  const source = read('PRIVACIDADE.md')
  const html = privacyHtml(source)
  assert.equal(html.match(/<h2>/g).length, source.match(/^## /gm).length)
  assert.ok(html.includes('<a href="https://sites.google.com/view/polticadeprivacidadegussmakerv/in%C3%ADcio">'))
  // Nenhuma marca do Markdown pode sobrar no texto.
  assert.ok(!/\*\*|`|\]\(|^#/m.test(html))
  assert.equal(privacyHtml('a <b> & c'), '<p>a &lt;b&gt; &amp; c</p>')
})

test('O identificador e a versão são os mesmos em todos os arquivos', () => {
  const { appId } = JSON.parse(read('capacitor.config.json'))
  assert.equal(appId, 'com.gussprintmaker_makerverse')
  assert.ok(read('android/app/build.gradle').includes('applicationId "' + appId + '"'))
  assert.equal(JSON.parse(read('package.json')).version, GAME_VERSION)
  assert.match(read('src/index.html'), new RegExp('v' + GAME_VERSION.replaceAll('.', '\\.')))
})
