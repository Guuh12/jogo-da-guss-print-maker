// Miniaturas das peças, nas mesmas cores dos módulos 3D da base.
const navy = '#27335c',
  cream = '#fff6e5',
  orange = '#ff7928',
  ice = '#78ffff',
  ink = '#18244c'
const art = [
  // Piso
  '<ellipse cx="32" cy="50" rx="22" ry="6" fill="#0c1230" opacity=".45"/>' +
    '<path fill="' + navy + '" d="M8 34 32 22 56 34 32 46Z"/>' +
    '<path fill="#1b274f" d="M8 34 32 46 32 52 8 40Z"/>' +
    '<path fill="#141c3d" d="M56 34 32 46 32 52 56 40Z"/>' +
    '<path fill="' + cream + '" d="M12 34 32 24 52 34 32 44Z"/>' +
    '<path fill="' + orange + '" d="M15 33.5 18 32 18 41.5 15 43Z"/>' +
    '<path fill="' + orange + '" d="M49 33.5 46 32 46 41.5 49 43Z"/>',
  // Parede
  '<rect x="10" y="10" width="44" height="46" rx="3" fill="' + navy + '"/>' +
    '<rect x="14" y="16" width="36" height="16" fill="' + cream + '"/>' +
    '<rect x="14" y="36" width="36" height="16" fill="' + cream + '"/>' +
    '<rect x="10" y="8" width="44" height="7" rx="2" fill="' + orange + '"/>' +
    '<rect x="10" y="10" width="6" height="46" fill="#1d274c"/>' +
    '<rect x="48" y="10" width="6" height="46" fill="#1d274c"/>',
  // Porta
  '<rect x="10" y="8" width="44" height="48" rx="3" fill="' + navy + '"/>' +
    '<rect x="10" y="8" width="44" height="7" rx="2" fill="' + orange + '"/>' +
    '<rect x="16" y="16" width="32" height="40" rx="2" fill="' + cream + '"/>' +
    '<rect x="20" y="22" width="24" height="8" rx="2" fill="' + ice + '"/>' +
    '<circle cx="42" cy="38" r="2.2" fill="' + orange + '"/>' +
    '<rect x="12" y="16" width="3" height="38" fill="' + ice + '" opacity=".85"/>' +
    '<rect x="49" y="16" width="3" height="38" fill="' + ice + '" opacity=".85"/>',
  // Janela
  '<rect x="10" y="10" width="44" height="46" rx="3" fill="' + navy + '"/>' +
    '<rect x="10" y="8" width="44" height="7" rx="2" fill="' + orange + '"/>' +
    '<rect x="14" y="16" width="36" height="12" fill="' + cream + '"/>' +
    '<rect x="14" y="42" width="36" height="10" fill="' + cream + '"/>' +
    '<rect x="16" y="29" width="32" height="12" rx="2" fill="#84efff" opacity=".9"/>' +
    '<rect x="20" y="31" width="12" height="2.4" rx="1" fill="#e9ffff"/>' +
    '<rect x="10" y="10" width="6" height="46" fill="#1d274c"/>' +
    '<rect x="48" y="10" width="6" height="46" fill="#1d274c"/>',
  // Teto
  '<ellipse cx="32" cy="50" rx="22" ry="6" fill="#0c1230" opacity=".45"/>' +
    '<path fill="' + orange + '" d="M8 30 32 16 56 30 32 44Z"/>' +
    '<path fill="#d85f16" d="M8 30 32 44 32 49 8 35Z"/>' +
    '<path fill="#b84c10" d="M56 30 32 44 32 49 56 35Z"/>' +
    '<path fill="' + cream + '" d="M14 30 32 20 50 30 32 40Z"/>' +
    '<path fill="' + navy + '" d="M18 30 32 23 46 30 32 37Z"/>',
  // Baú
  '<ellipse cx="32" cy="52" rx="18" ry="5" fill="#0c1230" opacity=".4"/>' +
    '<rect x="12" y="28" width="40" height="22" rx="4" fill="' + orange + '"/>' +
    '<rect x="12" y="20" width="40" height="12" rx="4" fill="' + navy + '"/>' +
    '<rect x="18" y="30" width="6" height="18" fill="' + navy + '"/>' +
    '<rect x="40" y="30" width="6" height="18" fill="' + navy + '"/>' +
    '<rect x="28" y="30" width="8" height="7" rx="2" fill="' + ice + '"/>',
  // Cama
  '<ellipse cx="32" cy="52" rx="20" ry="5" fill="#0c1230" opacity=".4"/>' +
    '<rect x="10" y="34" width="44" height="14" rx="4" fill="' + navy + '"/>' +
    '<rect x="12" y="26" width="40" height="12" rx="3" fill="' + cream + '"/>' +
    '<rect x="14" y="28" width="24" height="10" rx="3" fill="#6c59dc"/>' +
    '<rect x="38" y="24" width="14" height="10" rx="3" fill="' + cream + '"/>' +
    '<rect x="12" y="46" width="5" height="6" fill="#1d274c"/>' +
    '<rect x="47" y="46" width="5" height="6" fill="#1d274c"/>',
  // Painel solar
  '<ellipse cx="32" cy="52" rx="16" ry="4" fill="#0c1230" opacity=".4"/>' +
    '<rect x="29" y="30" width="6" height="20" rx="2" fill="' + navy + '"/>' +
    '<path fill="' + cream + '" d="M10 28 46 16 56 28 20 40Z"/>' +
    '<path fill="#294db4" d="M16 28 28 24 32 29 20 33Z"/>' +
    '<path fill="#294db4" d="M30 23 42 19 46 24 34 28Z"/>' +
    '<path fill="#3d67d6" d="M22 33 34 29 38 34 26 38Z"/>' +
    '<path fill="#3d67d6" d="M36 28 48 24 52 29 40 33Z"/>',
  // Gerador
  '<ellipse cx="32" cy="52" rx="18" ry="5" fill="#0c1230" opacity=".4"/>' +
    '<rect x="12" y="30" width="40" height="20" rx="4" fill="' + navy + '"/>' +
    '<rect x="12" y="26" width="40" height="8" rx="2" fill="' + cream + '"/>' +
    '<rect x="18" y="16" width="10" height="16" rx="4" fill="' + orange + '"/>' +
    '<rect x="36" y="16" width="10" height="16" rx="4" fill="' + orange + '"/>' +
    '<rect x="17" y="14" width="12" height="4" rx="2" fill="' + cream + '"/>' +
    '<rect x="35" y="14" width="12" height="4" rx="2" fill="' + cream + '"/>' +
    '<rect x="22" y="38" width="20" height="4" rx="2" fill="' + ice + '"/>',
  // Horta
  '<ellipse cx="32" cy="52" rx="20" ry="5" fill="#0c1230" opacity=".4"/>' +
    '<rect x="10" y="34" width="44" height="16" rx="4" fill="#89402e"/>' +
    '<rect x="13" y="32" width="38" height="6" rx="2" fill="#4c2d45"/>' +
    '<path fill="#56d778" d="M18 32c0-8 6-12 6-12s2 8-2 12Z"/>' +
    '<path fill="#56d778" d="M30 32c0-9 6-13 6-13s2 9-2 13Z"/>' +
    '<path fill="#56d778" d="M42 32c0-8 6-12 6-12s2 8-2 12Z"/>' +
    '<circle cx="22" cy="22" r="3.2" fill="#ff5774"/>' +
    '<circle cx="34" cy="20" r="3.2" fill="#ff5774"/>' +
    '<circle cx="46" cy="22" r="3.2" fill="#ff5774"/>',
  // Luminária
  '<ellipse cx="32" cy="52" rx="12" ry="4" fill="#0c1230" opacity=".4"/>' +
    '<rect x="29" y="28" width="6" height="22" rx="2" fill="' + navy + '"/>' +
    '<rect x="24" y="46" width="16" height="5" rx="2" fill="' + navy + '"/>' +
    '<ellipse cx="32" cy="22" rx="12" ry="10" fill="' + ice + '"/>' +
    '<ellipse cx="32" cy="22" rx="7" ry="6" fill="#e9ffff"/>' +
    '<rect x="24" y="12" width="16" height="5" rx="2" fill="' + navy + '"/>',
  // Bancada
  '<ellipse cx="32" cy="52" rx="18" ry="5" fill="#0c1230" opacity=".4"/>' +
    '<rect x="12" y="32" width="40" height="18" rx="4" fill="' + navy + '"/>' +
    '<rect x="10" y="28" width="44" height="8" rx="2" fill="' + cream + '"/>' +
    '<rect x="16" y="14" width="32" height="16" rx="3" fill="' + orange + '"/>' +
    '<rect x="20" y="18" width="24" height="9" rx="2" fill="' + navy + '"/>' +
    '<rect x="24" y="21" width="16" height="3" rx="1" fill="' + ice + '"/>',
  // Garagem
  '<ellipse cx="32" cy="52" rx="22" ry="5" fill="#0c1230" opacity=".4"/>' +
    '<rect x="10" y="22" width="6" height="28" fill="' + navy + '"/>' +
    '<rect x="48" y="22" width="6" height="28" fill="' + navy + '"/>' +
    '<rect x="8" y="14" width="48" height="10" rx="2" fill="' + cream + '"/>' +
    '<rect x="8" y="22" width="48" height="4" fill="' + orange + '"/>' +
    '<ellipse cx="32" cy="48" rx="12" ry="4.2" fill="' + ice + '"/>' +
    '<ellipse cx="32" cy="48" rx="7.4" ry="2.3" fill="#141a38"/>',
  // Laboratório
  '<ellipse cx="32" cy="52" rx="18" ry="5" fill="#0c1230" opacity=".4"/>' +
    '<rect x="12" y="32" width="40" height="18" rx="4" fill="' + navy + '"/>' +
    '<rect x="10" y="28" width="44" height="8" rx="2" fill="' + cream + '"/>' +
    '<rect x="18" y="14" width="10" height="16" rx="4" fill="#ff3480"/>' +
    '<rect x="36" y="14" width="10" height="16" rx="4" fill="#ff3480"/>' +
    '<rect x="17" y="12" width="12" height="4" rx="2" fill="' + cream + '"/>' +
    '<rect x="35" y="12" width="12" height="4" rx="2" fill="' + cream + '"/>' +
    '<rect x="22" y="38" width="20" height="4" rx="2" fill="' + ice + '"/>',
  // Extrusora
  '<ellipse cx="32" cy="52" rx="18" ry="5" fill="#0c1230" opacity=".4"/>' +
    '<rect x="12" y="32" width="40" height="18" rx="4" fill="' + navy + '"/>' +
    '<rect x="10" y="28" width="44" height="8" rx="2" fill="' + cream + '"/>' +
    '<rect x="18" y="14" width="10" height="16" rx="4" fill="#56d778"/>' +
    '<rect x="36" y="14" width="10" height="16" rx="4" fill="#56d778"/>' +
    '<rect x="17" y="12" width="12" height="4" rx="2" fill="' + cream + '"/>' +
    '<rect x="35" y="12" width="12" height="4" rx="2" fill="' + cream + '"/>' +
    '<rect x="22" y="38" width="20" height="4" rx="2" fill="' + ice + '"/>',
  // Prateleira
  '<ellipse cx="32" cy="52" rx="18" ry="5" fill="#0c1230" opacity=".4"/>' +
    '<rect x="12" y="10" width="40" height="42" rx="4" fill="' + ink + '"/>' +
    '<rect x="12" y="10" width="6" height="42" fill="' + cream + '"/>' +
    '<rect x="46" y="10" width="6" height="42" fill="' + cream + '"/>' +
    '<rect x="16" y="22" width="32" height="4" fill="#405581"/>' +
    '<rect x="16" y="36" width="32" height="4" fill="#405581"/>' +
    '<circle cx="24" cy="18" r="3" fill="#ffba13"/>' +
    '<circle cx="32" cy="18" r="3" fill="#b96330"/>' +
    '<circle cx="40" cy="18" r="3" fill="#ad66f2"/>' +
    '<circle cx="24" cy="32" r="3" fill="#2ddbd8"/>' +
    '<circle cx="32" cy="32" r="3" fill="#ff609c"/>' +
    '<circle cx="40" cy="32" r="3" fill="#6ac968"/>' +
    '<rect x="16" y="46" width="32" height="3" fill="' + ice + '"/>',
]
export const piece = (k) =>
  '<svg class="pieceArt" aria-hidden="true" viewBox="0 0 64 64" stroke="none">' + art[k] + '</svg>'
