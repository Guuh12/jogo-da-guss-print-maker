// Usado só pelo build: põe o texto de PRIVACIDADE.md dentro do jogo.
// Aceita o que a política usa: títulos, parágrafos, negrito, código e links https.
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

const inline = (text) => escape(text)
  .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
  .replace(/`(.+?)`/g, '<code>$1</code>')
  .replace(/\[(.+?)\]\((https:[^)"]+)\)/g, '<a href="$2">$1</a>')

// O título principal fica de fora, porque o painel já tem o seu.
export function privacyHtml(markdown) {
  return markdown.replaceAll('\r', '').trim().split(/\n{2,}/)
    .filter((block) => !block.startsWith('# '))
    .map((block) => block.startsWith('## ')
      ? '<h2>' + inline(block.slice(3)) + '</h2>'
      : '<p>' + inline(block.replaceAll('\n', ' ')) + '</p>')
    .join('\n')
}
