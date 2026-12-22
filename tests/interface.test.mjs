import test from 'node:test'
import assert from 'node:assert/strict'
import { icon } from '../src/inventory/ItemArt.js'
import { notes, nextSlot, bagActions } from '../src/inventory/BagUI.js'
import { helpGroups, progressSummary } from '../src/ui/Interface.js'
import { brew, capacity, initial, names, upgrade } from '../src/inventory/survival.js'
import { exportSave, SaveSystem, SAVE_KEY } from '../src/core/SaveSystem.js'
import { newStory } from '../src/story/StoryData.js'
import { restore } from '../src/core/workshopState.js'

const start=()=>initial({gems:[],loot:[],stars:[]})

test('Todos os itens têm desenho próprio e descrição em português',()=>{
  assert.equal(notes.length,names.length)
  const pictures=names.map((_,i)=>icon(i))
  assert.equal(new Set(pictures).size,12)
  pictures.forEach((pic,i)=>{
    assert.match(pic,/^<svg.*<\/svg>$/)
    assert(!pic.includes('undefined'))
    assert(notes[i].length>12)
  })
})

test('A navegação pela grade de doze espaços é reversível e não captura outras teclas',()=>{
  for(let i=0;i<12;i++){
    assert.equal(nextSlot(nextSlot(i,'ArrowRight'),'ArrowLeft'),i)
    assert.equal(nextSlot(nextSlot(i,'ArrowDown'),'ArrowUp'),i)
    assert.equal(nextSlot(i,'Enter'),i)
  }
  assert.equal(nextSlot(0,'ArrowUp'),8)
  assert.equal(nextSlot(11,'ArrowRight'),0)
})

test('A mochila exibe as mesmas exigências que a fabricação e a ampliação',()=>{
  for(const shell of [false,true])for(const level of [0,1,2])for(const stock of [0,1,2,3,5]){
    const b={...start(),shell,level}
    for(const i of [0,1,3,5,7]) b.units[i]=stock
    for(const count of [0,capacity(b)-1,capacity(b)]){
      b.units[2]=count
      const before=structuredClone(b)
      const [mix,grow]=bagActions(b)
      assert.equal(!mix.disabled,brew(structuredClone(b)))
      assert.equal(!grow.disabled,upgrade(structuredClone(b)))
      for(const p of [...mix.parts,...grow.parts])assert.equal(p.missing,Math.max(0,p.need-b.units[p.id]))
      assert.deepEqual(b,before)
    }
  }
})

test('O resumo da pausa separa peças instaladas, descobertas e miniaturas guardadas',()=>{
  const s={x:0,z:0,time:0,story:{...newStory(),found:31,installed:5},maker:{figures:[1,2,7],stored:[7]}}
  assert.deepEqual(progressSummary(s),{place:'Floresta Cristalina',clock:'12h00',parts:2,figures:3})
  s.story.lunar=true
  assert.equal(progressSummary(s).place,'Lua de Baixa Gravidade')
  assert.equal(progressSummary(null),null)
})

test('Os dois guias de controles descrevem as mesmas dezoito ações',()=>{
  const rows=helpGroups.flatMap(([,list])=>list)
  assert.equal(rows.length,18)
  assert(rows.every(row=>row.length===3&&row.every(x=>x.length>0)))
})

test('A 1.6.1 restaura a ordem da mochila, o visual e a cópia antiga da 1.2',()=>{
  const s={x:0,y:0,z:9,yaw:0,dir:0,pitch:.24,zoom:6,time:126,jet:false,
    gems:[],stars:[],loot:[],rescue:false,fuel:1,maker:restore(),story:newStory(),bag:start()}
  s.bag.slots.reverse()
  s.maker.outfit=[1,2,1,0]
  s.maker.figures=[1,6]
  const file=JSON.parse(exportSave(s))
  file.gameVersion='1.2'
  const key='guss.makerverse.save.v1.2', raw=JSON.stringify(file)
  const data=new Map([[key,'{'],[key+'.backup',raw]])
  const saves=new SaveSystem(()=>({getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}))
  const progress=saves.load()
  assert.deepEqual(progress.bag.slots,s.bag.slots)
  assert.deepEqual(progress.maker.outfit,s.maker.outfit)
  assert.deepEqual(progress.maker.figures,s.maker.figures)
  assert(saves.commit(progress))
  assert.equal(data.get(key+'.backup'),raw)
  assert.equal(JSON.parse(data.get(SAVE_KEY)).gameVersion,'1.6.1')
})
