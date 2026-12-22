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

// Botão Voltar. handler devolve false quando não há nada para fechar no jogo.
export function onBack(handler) {
  App.addListener('backButton', () => {
    if (!handler()) App.minimizeApp()
  })
}
