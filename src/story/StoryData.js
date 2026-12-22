import { ground, ship, SEA } from '../world/terrain.js'

// A ordem identifica as peças no arquivo. A exploração pode seguir qualquer rota.
export const parts = [
  ['Comunicador Intergaláctico','Floresta Cristalina',-56,-23,0x65ffee,'As raízes',
    'Enterramos o primeiro fio sob os cristais. À noite, as árvores repetiram nossas vozes. Foi assim que aprendemos a falar com a lua.'],
  ['Sistema de Navegação','Deserto Vermelho',50,-27,0xffbb48,'A rota',
    'O vento apagou as estradas. Gravamos uma rota em cada grão de areia. Todos os caminhos apontam para a mesma oficina, além do céu.'],
  ['Motor de Propulsão','Montanhas Congeladas',-27,-58,0x97dfff,'O êxodo',
    'Na última nevasca, nossas cidades levantaram voo. Deixamos os motores auxiliares no gelo para quem ficasse para trás.'],
  ['Núcleo de Energia','Fundo do Oceano',73,65,0x89ff78,'A sentinela',
    'O coração da maré ainda bate. Quando uma nave cai, os guardiões recolhem as peças e as consertam nos cinco santuários.'],
  ['Cristal de Dobra Espacial','Cratera Vulcânica',-47,55,0xff7b66,'O convite',
    'Se você leu isto, sobreviveu à queda. Nossa gente vive na lua. Siga o fio dourado e imprima algo que nunca existiu.'],
].map(([name,region,x,z,color,title,log],id)=>({id,name,region,x,z,color,title,log,y:ground(x,z)}))
export const dock = {x:ship.x, z:ship.z+4.6, y:2.4, name:'Nave'}
export const MOON_EDGE = 28
export const veins = [[-6,4],[7,2],[11,-9],[-14,-10],[2,16],[18,7],[-19,7],[1,-18],[-24,-11],[23,13]]
export const legends = [
  ['Botas de Órion',3,'20% mais velocidade em terra e na Lua.'],
  ['Auréola Solar',5,'Recupera 7 de estamina por segundo e aumenta o salto lunar.'],
]
export function newStory() {
  return {found:0, installed:0, target:0, completed:false, lunar:false,
    mx:0, mz:6, gold:0, gear:0, cooldowns:veins.map(()=>0)}
}
export const has = (mask,i)=> !!(mask & (1<<i))
export const total = mask => parts.filter(p=>has(mask,p.id)).length
export function restoreStory(raw) {
  if (raw===undefined) return newStory()
  const err=()=>{throw Error('Progresso da história inválido')}
  const data=newStory()
  for(const k of Object.keys(data)) data[k]=raw?.[k]
  // Até a 1.6 havia oito veios. Só os novos começam sem tempo de espera.
  if(Array.isArray(data.cooldowns) && data.cooldowns.length===8)
    data.cooldowns=[...data.cooldowns,0,0]
  const {found,installed,target,completed,lunar,mx,mz,gear,gold,cooldowns}=data
  const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
  if (!int(found,0,31)||!int(installed,0,31)||(installed & ~found)||!int(target,-2,4)||
      typeof completed!=='boolean'||typeof lunar!=='boolean'||(completed&&installed!==31)||
      !int(gear,0,3)||!int(gold,0,9999)||!Number.isFinite(mx)||!Number.isFinite(mz)||
      Math.hypot(mx,mz)>MOON_EDGE+.001||!Array.isArray(cooldowns)||cooldowns.length!==veins.length||
      cooldowns.some(t=>!Number.isFinite(t)||t<0||t>45)||
      (!completed&&(lunar||gear||gold||cooldowns.some(Boolean)))) err()
  return data
}
export function recover(q,id) {
  if (!parts[id]||has(q.found,id)) return false
  q.found|=1<<id
  if(q.target===id || q.found===31) q.target=parts.find(p=>!has(q.found,p.id))?.id??-1
  return true
}
export function install(q,id) {
  if(!parts[id]||!has(q.found,id)||has(q.installed,id)) return false
  q.installed|=1<<id
  if(q.target===-1 && q.installed===q.found) q.target=parts.find(p=>!has(q.found,p.id))?.id??-1
  return true
}
export function objective(q) {
  if (!q||q.target===-2) return null
  if(q.target===-1||has(q.found,q.target)) return dock
  const p=parts[q.target]
  return {...p,y:Math.max(p.y,SEA)+2,name:p.id===3?'Boia':'Ruína '+String.fromCharCode(65+p.id)}
}
export function extract(q,i) {
  if(!q.lunar || q.cooldowns[i]!==0 || q.gold>=9999) return false
  q.gold=Math.min(9999,q.gold+2)
  q.cooldowns[i]=45
  return true
}
export function forge(q,i) {
  if(!q.lunar||!legends[i]||has(q.gear,i)||q.gold<legends[i][1]) return false
  q.gold-=legends[i][1]
  q.gear|=1<<i
  return true
}
