// Ligação do jogo com o Android.
import { registerPlugin } from '@capacitor/core'
import { App } from '@capacitor/app'

// Implementado em android/app/src/main/java/.../SaveFilePlugin.java
const SaveFile = registerPlugin('SaveFile')

// O jogador escolhe a pasta na tela do próprio Android, sem permissão de arquivos.
// Devolve false se ele cancelar.
export async function exportFile(name, text) {
  const { saved } = await SaveFile.save({ name, text })
  return saved
}

// Cópia dos mundos em arquivos do app, a única parte que entra no backup do Android.
// O jogo continua normalmente se a cópia falhar.
const Worlds = registerPlugin('Worlds')
const quiet = (task) => task.catch(() => {})
export const worldFiles = {
  write: (slot, text) => { quiet(Worlds.write({ slot, text })) },
  remove: (slot) => { quiet(Worlds.remove({ slot })) },
  // Fora do Android, ou se o app não responder, o jogo abre só com o que já tem.
  read: () => Promise.race([
    Worlds.read().then(({ worlds }) => worlds),
    new Promise((done) => setTimeout(done, 2000, [])),
  ]).catch(() => []),
}

// Botão Voltar. handler devolve false quando não há nada para fechar no jogo.
export function onBack(handler) {
  App.addListener('backButton', () => {
    if (!handler()) App.minimizeApp()
  })
}
