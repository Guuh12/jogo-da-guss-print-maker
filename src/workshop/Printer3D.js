import { PYRON, printRate } from '../companions/companions.js'
import { PrintStudio } from './PrintStudio.js'
import { plans, hues, spools, enqueue, advanceQueue } from './Recipes.js'
import { thumbnails, showWorkshop } from './WorkshopUI.js'
const $ = id => document.getElementById(id)

export function Printer3D(scene, map, { renderer, station, refresh, save, toast, close, ding }) {
  const studio = PrintStudio(map.machine, plans.map(plan => hues[plan.colors[0]]))
  let selected = 0, viewing = false, hold = 0
  const near = s => Math.hypot(s.x - station.x, s.z - station.z) < 3.7 && s.y < 3
  const leave = () => { viewing = false }
  $('leaveStudio').onclick = leave
  const watch = s => viewing && near(s)

  const preview = thumbnails(renderer,studio)
  let choice = 0
  function render(summary, button, s) {
    const m=s.maker
    const paint=()=>showWorkshop(s,choice,preview,{
      near:near(s), crystals:map.crystals,
      pick(id){ choice=id; paint() },
      commit(){ refresh(); save(); paint() },
      project(){
        selected=choice
        hold=0
        viewing=true
        close()
      },
      print(){
        if(!enqueue(s,choice)) return
        if(m.queue.length===1){
          selected=choice
          hold=0
          viewing=near(s)
        }
        close()
        refresh()
        save()
        if(!viewing) toast('Na fila · '+plans[choice].name,1.7)
      },
    })
    paint()
  }

  function complete(id) {
    ding()
    selected=id
    refresh()
    if (id>=6) toast(plans[id].name+' pronto · Abra Garagem ou use E em área livre',3)
    else if (!viewing) toast('Item equipado · '+plans[id].name,2)
  }

  function update(s, dt) {
    const data = s.maker
    if (!near(s)) leave()
    if (hold > 0) {
      hold = Math.max(0, hold - dt)
      if (!hold) {
        leave()
        const next = plans.findIndex((_, i) => i ? !data.gear.includes(i) : !s.jet)
        if (next >= 0) selected = next
      }
    }
    const count=data.queue.length
    if (count) advanceQueue(s,dt,complete)
    s.bag.cushion = data.gear.includes(2)
    if (data.queue.length<count) {
      if (!data.queue.length) hold=.95
      save()
    }
  }

  function draw(s, dt) {
    const data = s.maker, q = data.queue[0]
    const id = q ? q.id : selected
    // A câmera de detalhe não interfere na fila, nem deixa o jogador preso.
    if (viewing && !near(s)) leave()
    const f = q ? Math.max(0, 1 - q.left / plans[q.id].time) : hold ? 1 : 0
    const level = studio.draw(id, f, s.time, dt)
    const panel = $('queue7')
    panel.hidden = !q && !watch(s)
    if (!panel.hidden) {
      const status = q ? 'Camada ' + level + '/36 · ' + Math.floor(f * 100) + '% · ' + Math.ceil(q.left/printRate(data)) + ' s · Fila ' + data.queue.length
        : hold ? 'Impressão concluída' : 'Holograma · ' + plans[id].colors.map(i=>spools[i]).join(' + ')
      const label = (q && data.atBase.includes(PYRON) ? 'Pyron 2× · ' : '') + plans[id].name + ' • ' + status
      if (panel.textContent !== label) panel.textContent = label
    }
  }
  function reset() {
    selected = choice = 0
    hold = 0
    leave()
    studio.reset()
  }
  return { render, update, draw, watch, leave, reset }
}
