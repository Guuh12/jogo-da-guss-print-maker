import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
const read = (p) => readFileSync(p, 'utf8')
function data(path, type) {
  return 'data:' + type + ';base64,' + readFileSync(path).toString('base64')
}
const font = (n, w) =>
  data(
    'node_modules/@fontsource/' + n + '/files/' + n + '-latin-' + w + '-normal.woff2',
    'font/woff2',
  )
const css = (read('src/styles/style.css') + '\n' + read('src/styles/MainMenu.css') + read('src/styles/Story.css') + read('src/styles/Interface.css'))
  .replace('__TITLE__', font('titan-one', 400))
  .replace('__BODY__', font('nunito', 900))
  .replaceAll('__COVER__', data('src/assets/capa.png', 'image/png'))
const licenses = ['three', '@fontsource/titan-one', '@fontsource/nunito']
  .map((p) => read('node_modules/' + p + '/LICENSE'))
  .join('\n')
for (const v of [12]) {
  const release = '1.6.1'
  const result = await build({
    entryPoints: ['src/game.js'],
    define: { __VERSION__: String(v) },
    write: false,
    bundle: true,
    format: 'iife',
    minify: true,
    target: 'es2020',
  })
  const html = read('src/index.html')
    .replace('__CSS__', () => css)
    .replace(
      '__JS__',
      () =>
        '/*\n' +
        licenses +
        '\n*/\n' +
        result.outputFiles[0].text.replaceAll('</script', '<\\/script'),
    )
  writeFileSync('GUSS-Makerverse-' + release + '.html', html)
}
