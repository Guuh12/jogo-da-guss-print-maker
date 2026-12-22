import { tints } from './survival.js'

// Silhuetas desenhadas na mesma grade para a mochila, o cinto e as receitas.
const art = [
  '<path fill="#27965f" d="M13 26C3 25 1 15 4 9Q16 11 15 24Z"/><path fill="#8bf052" d="M12 24Q8 7 29 3Q29 25 12 24"/><path fill="#47bf64" d="M12 24 29 3Q29 25 12 24"/><path d="M8 29 23 11M12 24 7 15" stroke="#d3ff8a" stroke-width="2" fill="none"/>',
  '<path fill="#2380ed" d="M16 2Q28 15 27 20a11 10 0 1 1-22 0Q5 14 16 2"/><path fill="#48ecff" d="M16 2Q25 14 24 18a9 8 0 0 1-18 0Q8 12 16 2"/><path stroke="#e0ffff" stroke-width="3" d="M10 18 14 11"/>',
  '<path fill="#ae6638" d="M11 2H21V9H11z"/><path fill="#ffca71" d="M11 2h10v3H11z"/><path fill="#c7efff" d="M9 6H23V10H21V12a11 10 0 1 1-10 0v-2H9Z"/><path fill="#ff335c" d="M8 17Q13 14 18 17L24 16A9 8.5 0 1 1 8 17"/><path stroke="white" stroke-width="3" d="M16 19v6m-3-3h6"/>',
  '<path fill="#72789d" d="M2 21 9 9 19 5 29 16 30 23 21 28 6 26Z"/><path fill="#acb8db" d="M2 21 9 9 19 5 23 15 14 23Z"/><path fill="#eff1ff" d="M9 9 19 5 15 13 5 18Z"/><path fill="#929aba" d="M14 23 23 15 29 16 21 27Z"/>',
  '<path fill="#007af5" d="M16 1 27 9 24 24 15 31 5 23 4 10Z"/><path fill="#57fcff" d="M16 1 27 9 19 13 10 12 4 10Z"/><path fill="#13caff" d="M10 12 19 13 15 31Z"/><path fill="#afffff" d="M4 10 10 12 15 31 5 23Z"/><path fill="white" d="M10 12 16 1 19 13Z"/>',
  '<path fill="#b75e38" d="M4 16 18 3C24 0 33 10 28 16L14 29Z"/><path fill="#f4ab60" d="M4 16 18 3Q21 2 24 5L11 19Z"/><path stroke="#713630" d="m14 22 12-11" stroke-width="2"/><ellipse cx="10" cy="22" rx="7.4" ry="8" transform="rotate(-40 10 22)" fill="#ffce87" stroke="#89402c" stroke-width="2"/><circle fill="#dc8446" cx="10" cy="22" r="3.4"/>',
  '<path fill="#47aaff" d="M3 9 17 3 29 9 28 24 14 30 3 24Z"/><path fill="#b7faff" d="M3 9 17 3 29 9 14 16Z"/><path fill="#82ccff" d="M3 9 14 16 14 30 3 24Z"/><path d="M6 17 11 21M22 15 18 22M26 16 21 24" stroke="white" stroke-width="2"/>',
  '<path fill="#9a3d2a" d="M2 18 7 11 21 6 30 15 30 21 13 28 2 23Z"/><path fill="#ff9951" d="M2 18 7 11 17 15 13 23Z"/><path fill="#ffc18a" d="M7 11 21 6 29 10 17 15Z"/><path fill="#eb632b" d="M17 15 29 10 30 16 13 23Z"/>',
  '<path fill="#8251ce" d="M2 24 5 8 12 15 18 2 23 15 29 11 28 26 15 30Z"/><path fill="#462588" d="M5 8 13 21 15 30 3 25ZM18 2 23 15 15 30ZM29 11 28 26 15 30Z"/><path fill="#db9cff" d="M9 22 18 2 16 17ZM5 8 6 19 3 23Z"/>',
  '<path fill="#c0bdff" d="M12 15 21 14 24 27Q16 31 9 27Z"/><path fill="#148697" d="M2 18Q3 5 16 5Q28 5 30 18Q18 24 2 18Z"/><path fill="#55f7b4" d="M2 18Q3 4 16 4Q28 4 30 18Q16 13 2 18Z"/><g fill="#f2ffdc"><circle cx="11" cy="10" r="3"/><circle cx="22" cy="12" r="2"/></g>',
  '<circle fill="#bf92e2" cx="16" cy="17" r="13"/><circle fill="#ffe0e6" cx="15" cy="15" r="11"/><circle fill="#fff9ec" cx="13" cy="13" r="8"/><path fill="#fff" d="M24 1 26 7 31 9 26 11 24 16 22 11 17 9 22 7Z"/>',
  '<path fill="#ff9a1e" d="M16 2 21 11 31 13 24 20 25 30 16 26 6 30 8 20 1 13 11 11Z"/><path fill="#ffdf43" d="M16 2 21 11 31 13 24 18 25 26 16 22 6 26 8 18 1 13 11 11Z"/><path fill="#fffac0" d="M16 2 16 16 1 13 11 11Z"/>',
  '<path fill="#fa416b" d="M16 29C-13 11 8-5 16 8C24-5 45 11 16 29"/><path stroke="#ffa8b6" stroke-width="3" d="M6 12Q6 8 10 8"/>',
  '<path fill="#ffe35e" d="M18 1 4 19H14L11 31 29 11H19L24 1Z"/>',
]
export const icon = i => '<svg aria-hidden="true" viewBox="0 0 32 32" style="color:'+
  (tints[i] || (i===12?'#ff627d':'#ffdf46'))+';stroke:none" stroke-linecap="round">'+art[i]+'</svg>'
