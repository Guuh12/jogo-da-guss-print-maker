import { group, ball, drum, ring, box, bake, mat, light } from '../graphics/models.js'

export const slots = [
  ['Capacete', 'Sem capacete', 'Orbital', 'Boné Maker', 'Coroa solar'],
  ['Traje', 'Original', 'Oceano', 'Magma', 'Nebulosa'],
  ['Mochila', 'Padrão', 'Expedição', 'Bateria', 'Felina'],
  ['Acessório', 'Nenhum', 'Lenço', 'Asas', 'Órbita'],
]
export const tones = [
  ['#afbed8','#77ebff','#388bfa','#ffca4a'],
  ['#fff9ef','#21daca','#ff5738','#9b63fc'],
  ['#afbed8','#ff9332','#52f3d2','#ff88c4'],
  ['#afbed8','#f73757','#c0edff','#ffbf40'],
]
const navy=0x17274b, white=0xf3faff, gold=0xffae22, cyan=light(0x69fffb)
function helmet(p,n){
  if(n===1){
    const cap=ball(p,white,0,.025,-.15,.823,.818,.69,28)
    cap.scale.z=.718
    ball(p,navy,0,.51,.005,.689,.336,.629)
    ball(p,white,0,.563,-.02,.676,.309,.603)
    box(p,navy,0,.652,.532,.39,.18,.16,.06).rotation.x=-.26
    box(p,cyan,0,.653,.624,.26,.067,.03,.014)
    for(const side of [-1,1]){
      for(const [color,x,r,h] of [[navy,.765,.312,.17],[gold,.85,.251,.11],[white,.91,.185,.075],[cyan,.961,.112,.052]])
        drum(p,color,side*x,.04,0,r,r,h,24).rotation.z=Math.PI/2
    }
    drum(p,navy,-.787,.51,0,.029,.036,.72)
    ball(p,cyan,-.787,.9,0,.092)
  } else if(n===2) {
    ball(p,0x2365d9,0,.494,0,.746,.46,.711)
    drum(p,navy,0,.436,0,.75,.75,.088,32).scale.z=.96
    ball(p,0x2e86ff,0,.436,.551,.68,.059,.56).rotation.x=.09
    ball(p,gold,0,.945,0,.088,.058,.088)
    box(p,white,0,.664,.657,.304,.231,.07,.04).rotation.x=-.28
    box(p,0x1b3466,0,.67,.708,.15,.109,.025,.01)
  } else {
    drum(p,0xe16c16,0,.559,0,.564,.521,.155,24)
    for(const y of [.489,.632]) ring(p,0xffdc54,0,y,0,.544,.043).rotation.x=Math.PI/2
    for(let i=0;i<8;i++){
      const t=i*Math.PI/4,x=Math.sin(t)*.522,z=Math.cos(t)*.522
      drum(p,0xffb627,x,.765,z,.022,.18,.38,5)
      ball(p,i%2?cyan:0xff516f,x,.961,z,.072)
    }
  }
}
function luggage(p,n){
  const color=[0,0xff8024,0x1da197,0xff80b9][n]
  box(p,navy,0,0,0,.92,.937,.48,.135)
  box(p,color,0,0,-.12,.843,.85,.48,.122)
  if(n===1){
    box(p,0xf3b14e,0,.195,-.335,.86,.33,.165,.065)
    for(const k of [-1,1]) {
      box(p,0x653448,k*.245,.022,-.39,.095,.67,.06,.02)
      box(p,white,k*.245,.04,-.433,.15,.11,.04,.012)
    }
    drum(p,0x50e3cf,0,.502,0,.154,.154,1.02).rotation.z=Math.PI/2
    for(const k of [-1,1]) drum(p,navy,k*.287,.502,0,.165,.165,.08).rotation.z=Math.PI/2
  } else if(n===2) {
    box(p,navy,0,0,-.359,.58,.69,.096,.045)
    for(let j=0;j<4;j++) box(p,cyan,0,-.212+j*.141,-.419,.432,.086,.04,.018)
  } else {
    for(const k of [-1,1]){
      drum(p,color,k*.318,.465,-.19,.018,.18,.35,5)
      ball(p,navy,k*.185,.04,-.355,.056,.087,.03)
      ball(p,white,k*.07,-.088,-.362,.098,.074,.03)
    }
    ball(p,navy,0,-.046,-.384,.047,.034,.028)
  }
  for(const k of [-1,1]){
    drum(p,navy,k*.437,-.15,0,.12,.135,.62)
    drum(p,cyan,k*.437,-.466,0,.102,.106,.066)
  }
}
function accessory(p,n){
  if(n===1){
    ring(p,0xef2447,0,1.056,0,.49,.113).rotation.x=Math.PI/2
    for(const k of [-1,1]){
      box(p,0xe72045,.567,.869,k*.118,.151,.5,.156,.056).rotation.z=.29
      box(p,0xffc245,.614,.726,k*.118,.162,.071,.16,.026).rotation.z=.29
    }
  } else if(n===2) {
    for(const k of [-1,1])for(let j=0;j<3;j++){
      const x=k*(.907-j*.07)
      ball(p,j===1?0x77cdff:white,x,1.058-.222*j,-.433,.58-.084*j,.141,.136,12).rotation.z=k*(.62-.208*j)
    }
  } else {
    const orbit=group(p,0,2.81,0)
    orbit.rotation.z=.18
    ring(orbit,0xffad13,0,0,0,.526,.031).rotation.x=Math.PI/2
    ball(orbit,cyan,.425,0,.315,.115)
    ball(orbit,0xff9655,-.403,0,-.343,.078)
  }
}

// A malha original já está combinada por material. Alteramos só referências
// das peças do traje. O branco da cabeça e os demais modelos não são afetados.
export function wardrobe({head,torso,suit,limbs}) {
  const variants=[[],[],[],[]]
  for(let n=1;n<=3;n++){
    const h=group(head), b=group(torso,0,.788,-.54), a=group(torso)
    helmet(h,n)
    luggage(b,n)
    accessory(a,n)
    for(const [k,g] of [[0,h],[2,b],[3,a]]) {
      variants[k][n]=bake(g)
      g.visible=false
    }
  }
  const palettes=[[0xfff9ef,0xff601b],[0x21daca,0xf5ed9f],[0xff5738,0xffc124],[0x9b63fc,0x6af7ff]]
  const dye=[]
  for(const node of [suit,...limbs.flatMap(o=>[o.arm,o.leg])]){
    for(const mesh of node.children){
      const tint=palettes[0].indexOf(mesh.material.color.getHex())
      if(tint>=0) dye.push([mesh,tint])
    }
  }
  const last=[-1,-1,-1,-1]
  return function apply(outfit,riding=false){
    for(let k=0;k<4;k++){
      const n=riding && k===2?0:outfit[k]
      if(last[k]===n) continue
      if(k===1) for(const [mesh,index] of dye) mesh.material=mat(palettes[n][index])
      else for(let j=1;j<=3;j++) variants[k][j].visible=j===n
      last[k]=n
    }
  }
}
