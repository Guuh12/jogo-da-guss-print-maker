// Gera www/, a pasta que o Capacitor coloca dentro do app Android.
import { build } from 'esbuild'
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { privacyHtml } from './src/platform/privacy.js'
const version = 12
const read = (p) => readFileSync(p, 'utf8')
const fontFile = (n, w) =>
  'node_modules/@fontsource/' + n + '/files/' + n + '-latin-' + w + '-normal.woff2'
// Marca usada no CSS: arquivo de origem e nome dentro do app.
const assets = {
  __TITLE__: [fontFile('titan-one', 400), 'titan-one.woff2'],
  __BODY__: [fontFile('nunito', 900), 'nunito.woff2'],
  __COVER__: ['src/assets/capa.png', 'capa.png'],
}
let css = ['style', 'MainMenu', 'Story', 'Interface']
  .map((name) => read('src/styles/' + name + '.css'))
  .join('\n')
for (const [mark, [, name]] of Object.entries(assets)) css = css.replaceAll(mark, name)

const licenses = ['three', '@fontsource/titan-one', '@fontsource/nunito', '@capacitor/core', '@capacitor/app']
  .map((p) => read('node_modules/' + p + '/LICENSE'))
  .join('\n')
const result = await build({
  entryPoints: ['src/game.js'],
  define: { __VERSION__: String(version) },
  write: false,
  bundle: true,
  format: 'iife',
  minify: true,
  target: 'es2020',
})

rmSync('www', { recursive: true, force: true })
mkdirSync('www')
writeFileSync('www/game.css', css)
writeFileSync('www/game.js', '/*\n' + licenses + '\n*/\n' + result.outputFiles[0].text)
writeFileSync(
  'www/index.html',
  read('src/index.html').replace('<!-- PRIVACIDADE -->', () => privacyHtml(read('PRIVACIDADE.md'))),
)
copyFileSync('src/platform/atualize.html', 'www/atualize.html')
for (const [path, name] of Object.values(assets)) copyFileSync(path, 'www/' + name)
