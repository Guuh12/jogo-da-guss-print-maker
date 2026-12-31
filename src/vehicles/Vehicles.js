import { lowBattery } from '../core/Balance.js'
import { SEA, ground } from '../world/terrain.js'
import { dayLight } from '../world/expedition.js'
import { BOARD, BUGGY, vehicleName, radius, rideHeight, walkablePath, safeExit, canDrive, steer, resetMotion, transfer } from './Drive.js'
import { makeRovers } from './Rovers.js'
import { icon } from '../inventory/Inventory.js'
import { names } from '../inventory/survival.js'
const $=id=>document.getElementById(id)
const dist=(s,p)=>Math.hypot(s.x-p.x,s.z-p.z)
const night=s=>dayLight(s.time)<.18

export function Vehicles(scene,map,get,motion,keys,{save,toast,open,close,refresh}) {
  const drawModels=makeRovers(scene)
  const owned=m=>m.gear.includes(BOARD)||m.gear.includes(BUGGY)
  const byCar=s=>s.maker.parked && dist(s,s.maker.parked)<radius(s.maker.vehicle)+1.9 &&
    Math.abs(s.y-rideHeight(s.maker.parked,s.maker.vehicle))<1.8 &&
    walkablePath(s,s.maker.parked,map.physics)
  const hasTrunk=s=>s.maker.ride===BUGGY || (s.maker.vehicle===BUGGY && byCar(s))
  let parkedBody=null,mode='garage'
  function parking(){
    const m=get().maker,p=m.parked
    parkedBody=null
    if(p && canDrive(p,m.vehicle,map.physics)){
      const y=rideHeight(p,m.vehicle)
      parkedBody={x:p.x,z:p.z,r:radius(m.vehicle),halfX:0,halfZ:0,
        bottom:y-.8,top:y+(m.vehicle===BOARD?.2:2.15)}
    } else m.parked=null
    map.physics.park(parkedBody)
  }
  function reset(){
    const s=get(),m=s.maker
    resetMotion(motion)
    if(m.ride!==-1){
      if(!canDrive(s,m.ride,map.physics) || !safeExit(s,m.ride,map.physics)) m.ride=-1
      else s.y=rideHeight(s,m.ride)
    }
    parking()
  }
  function enter(id,recall=false) {
    const s=get(),m=s.maker
    if(m.ride!==-1 || !m.gear.includes(id)) return
    const p=!recall && m.vehicle===id && byCar(s)?m.parked:s
    if(!motion.grounded || motion.flight || Math.abs(s.y-Math.max(SEA-.48,ground(s.x,s.z)))>1)
      return toast('Pouse no chão antes de montar.')
    if(id===BOARD && s.fuel<.08) return toast('Aguarde a recarga da mochila.')
    const test = p === s ? {...p,dir:s.yaw+Math.PI} : p
    if(!canDrive(test,id,map.physics) || !safeExit(test,id,map.physics))
      return toast('Procure um local plano e livre'+(id===BUGGY?' em terra.':'.'))
    s.x=p.x;s.z=p.z;s.dir=p===s?s.yaw+Math.PI:p.dir
    s.y=rideHeight(s,id)
    m.vehicle=m.ride=id
    m.parked=null
    parking()
    resetMotion(motion)
    save()
    toast(id===BOARD?'Hoverboard · 2,5× · E para sair':'Buggy Espacial · 16 espaços de carga')
  }
  function exit(empty=false) {
    const s=get(),m=s.maker,id=m.ride
    const out=safeExit(s,id,map.physics)
    if(!out) {toast('Saída bloqueada. Afaste-se do obstáculo.');return false}
    m.parked={x:s.x,z:s.z,dir:s.dir}
    m.ride=-1
    Object.assign(s,out)
    parking()
    resetMotion(motion)
    save()
    refresh()
    if(!empty) toast('Veículo estacionado',1)
    if(empty) toast('Carga esgotada · mochila recarregando')
    return true
  }
  function openMenu(name){
    mode=name
    open('garage')
  }
  function headlight(){
    const s=get(),m=s.maker
    if(m.ride!==BUGGY) return
    m.lights=!(m.lights??night(s))
    save()
    toast(m.lights?'Faróis ligados':'Faróis desligados')
  }
  $('garageBtn').onclick=()=>openMenu('garage')
  $('cargoBtn').onclick=()=>{if(hasTrunk(get())) openMenu('trunk')}
  $('lightBtn').onclick=headlight
  function render(note=''){
    const s=get(),m=s.maker,el=$('garage'),trunk=mode==='trunk' && hasTrunk(s)
    el.innerHTML='<small>GUSS • VEÍCULOS</small><h1>'+(trunk?'Porta-malas':'Garagem')+'</h1>'
    function button(parent,label,fn,disabled=false){
      const b=document.createElement('button')
      b.innerHTML=label;b.onclick=fn;b.disabled=disabled
      parent.append(b)
      return b
    }
    if(trunk){
      el.insertAdjacentHTML('beforeend','<div class="garageInfo">'+m.trunk.filter(Boolean).length+
        '/16 ocupados · 64 por pilha</div><div class="petHelp">'+(note||'Toque em uma pilha para transferir.')+'</div>')
      for(const withdraw of [true,false]){
        el.insertAdjacentHTML('beforeend','<strong>'+(withdraw?'Porta-malas · retirar':'Mochila · guardar')+'</strong>')
        const grid=document.createElement('div')
        grid.className='cargoGrid '+(withdraw?'unload':'load')
        el.append(grid)
        for(let i=0;i<(withdraw?16:12);i++){
          const pile=withdraw?m.trunk[i]:{item:i,count:s.bag.units[i]}
          button(grid,pile?icon(pile.item)+'<b>'+pile.count+'</b><span>'+names[pile.item]+'</span>':'Vazio '+(i+1),()=>{
            const n=transfer(s,i,withdraw)
            if(n){save();refresh()}
            const scroll=el.parentElement.scrollTop
            render(n?n+' × '+names[pile.item]+(withdraw?' na mochila':' no porta-malas'):'Sem espaço para este item')
            el.parentElement.scrollTop=scroll
          },!pile?.count)
        }
      }
    } else {
      el.insertAdjacentHTML('beforeend','<div class="petHelp">Em terreno livre, use E para montar ou sair. O último veículo fica estacionado até ser chamado novamente.</div>')
      for(const id of [BOARD,BUGGY]){
        const ready=m.gear.includes(id), parked=m.vehicle===id && m.parked
        const hint=!ready?'Impressora nível '+(id-4):m.ride===id?'Em uso':parked?'Estacionado · '+Math.round(dist(s,m.parked))+' m':'Pronto'
        button(el,vehicleName(id)+' · '+hint,()=>{close();enter(id,true)},!ready || m.ride!==-1).dataset.ride=id
      }
      if(m.parked) button(el,'Recolher veículo',()=>{m.parked=null;parking();save();close()})
      if(hasTrunk(s)) button(el,'Abrir porta-malas',()=>{mode='trunk';render()})
      if(m.ride===BUGGY) button(el,'Faróis · '+(m.lights===null?'Automático':m.lights?'Ligados':'Desligados'),()=>{
        m.lights=m.lights===null?true:m.lights?false:null
        save();render()
      })
    }
    button(el,'Voltar',close).className='gold'
  }
  function move(s,dt,x,z) {
    const button=k=>Number(keys.has(k))
    const u=x+button('KeyD')-button('KeyA')
    const v=z+button('KeyS')-button('KeyW')+button('ArrowDown')-button('ArrowUp')
    const {x:ox,y:oy,z:oz,dir}=s
    steer(s,motion,map.physics,dt,u,v,button('ArrowLeft')-button('ArrowRight'))
    if(!safeExit(s,s.maker.ride,map.physics)) {
      Object.assign(s,{x:ox,y:oy,z:oz,dir})
      motion.speed=0
    }
    if(s.maker.ride===BOARD && s.fuel<=0) exit(true)
  }
  function draw(s,body,dt){
    const m=s.maker, riding=m.ride!==-1
    map.physics.park(parkedBody)
    drawModels(s,body,motion,dt)
    $('garageBtn').hidden=!owned(m)
    $('cargoBtn').hidden=!hasTrunk(s)
    $('lightBtn').hidden=m.ride!==BUGGY
    $('lightBtn').classList.toggle('on',m.lights??night(s))
    $('hud').classList.toggle('driving',riding)
    if(riding) {
      $('quest').querySelector('small').textContent=vehicleName(m.ride).toUpperCase()
      $('quest').querySelector('strong').textContent=Math.round(motion.speed*3.6)+' km/h · '+
        (m.ride===BOARD?(s.fuel<=lowBattery?'Reserva ':'Carga ')+Math.ceil(s.fuel*100)+'%':'Carga '+m.trunk.filter(Boolean).length+'/16')
    }
  }
  function hint(s){
    const m=s.maker
    if(m.ride!==-1) return 'Sair · '+vehicleName(m.ride)
    if(m.vehicle===-1 || !motion.grounded) return ''
    if(m.parked && !byCar(s)) return ''
    return 'Montar · '+vehicleName(m.vehicle)
  }
  return {draw,render,move,reset,hint,
    interact(s){
      if(s.maker.ride!==-1){exit()}
      else if(hint(s)) enter(s.maker.vehicle)
    },
    key(code){
      const s=get()
      if(code==='KeyV' && owned(s.maker)) openMenu('garage')
      else if(code==='KeyC' && hasTrunk(s)) openMenu('trunk')
      else if(code==='KeyF' && s.maker.ride===BUGGY) headlight()
      else return false
      return true
    },
  }
}
