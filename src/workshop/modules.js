import { SHELF, displayCase } from '../collection/Figures.js'
import { species } from '../companions/companions.js'
import * as T from 'three'
import { group, ball, box, drum, ring, light, bake, bakeStatic, wood, planks, stone, metal, gem, leafy, cloth } from '../graphics/models.js'
import { share } from '../core/resources.js'
const navy = 0x27335c,
  cream = 0xfff6e5,
  orange = 0xff7928,
  ice = share(light(0x78ffff)),
  leaf = 0x56d778,
  steel = metal(navy),
  panel = metal(cream)
export const blocks = [
  ['Piso', 'Plataforma modular', 5],
  ['Parede', 'Painel reforçado', 3],
  ['Porta', 'Passagem automática', 5],
  ['Janela', 'Painel panorâmico', 3],
  ['Teto', 'Cobertura', 5],
  ['Baú', 'Armazena materiais', 5],
  ['Cama', 'Avança 12 horas', 0],
  ['Painel solar', 'Gera energia de dia', 7],
  ['Gerador', 'Energia contínua', 3],
  ['Horta', 'Produz ervas', 0],
  ['Luminária', 'Ilumina a base', 4],
  ['Bancada', 'Acesso à fabricação', 5],
  ['Garagem', 'Abrigo com ponto de retorno', 7],
  ['Laboratório', 'Fabrica poções', 1],
  ['Extrusora', 'Fabrica filamento verde', 3],
  ['Prateleira de Exibição', 'Expõe 10 miniaturas Guss3D', 5],
]
export function structure(b, preview = false) {
  const g = new T.Group(),
    k = b.k
  const B = (...a) => box(g, ...a),
    D = (...a) => drum(g, ...a)
  if (k === SHELF) displayCase(g,preview)
  else if (k === 0 || k === 4) {
    B(steel, 0, 0.065, 0, 3, 0.15, 3)
    B(planks(0xf0c894), 0, 0.155, 0, 2.93, 0.08, 2.93)
    for (const s of [-1, 1]) B(orange, s * 1.36, 0.2, 0, 0.09, 0.02, 2.65)
  } else if (k < 4) {
    for (const s of [-1, 1]) B(steel, s * 1.38, 1.57, 0, 0.24, 3.14, 0.26)
    B(orange, 0, 2.98, 0, 2.86, 0.33, 0.26)
    if (k === 2) {
      for (const s of [-1, 1]) B(ice, s * 1.24, 1.53, 0, 0.04, 2.6, 0.09)
      const door = group(g)
      g.door = door
      box(door, planks(0xf0c894), 0, 1.4, 0, 2.45, 2.8, 0.13)
      box(door, ice, 0, 1.58, 0, 1.27, 0.15, 0.17)
    } else {
      B(panel, 0, 0.57, 0, 2.52, 1.14, 0.18)
      B(panel, 0, 2.58, 0, 2.52, 0.54, 0.18)
      B(
        k === 1
          ? panel
          : preview ? ice : new T.MeshBasicMaterial({ color: 0x84efff, transparent: true, opacity: 0.26 }),
        0,
        1.73,
        0,
        2.52,
        1.2,
        0.11,
      )
    }
  } else if (k === 5) {
    B(planks(0xd27a3c), 0, 0.5, 0, 1.84, 1, 1.21, 0.12)
    B(steel, 0, 0.88, 0, 1.9, 0.14, 1.25)
    for (const s of [-1, 1]) B(steel, s * 0.59, 0.58, 0, 0.17, 1.12, 1.24)
    B(ice, 0, 0.87, 0.66, 0.27, 0.23, 0.07)
  } else if (k === 6) {
    B(wood(0x9a5f3c), 0, 0.23, 0, 1.63, 0.46, 2.65, 0.1)
    B(cloth(cream), 0, 0.56, 0, 1.56, 0.25, 2.57, 0.1)
    B(cloth(0x6c59dc), 0, 0.72, 0.36, 1.55, 0.21, 1.78, 0.1)
    B(cloth(cream), 0, 0.79, -0.91, 1.25, 0.23, 0.58, 0.1)
  } else if (k === 7) {
    D(steel, 0, 0.63, 0, 0.16, 0.32, 1.26)
    const solar = group(g, 0, 1.42, 0)
    solar.rotation.x = 0.4
    box(solar, panel, 0, 0, 0, 2.55, 0.14, 1.86)
    for (let i = -2; i <= 2; i++)
      for (let j = -1; j <= 1; j++) box(solar, metal(0x294db4), i * 0.49, 0.08, j * 0.59, 0.46, 0.05, 0.56)
  } else if (k === 9) {
    B(planks(0x9c5233), 0, 0.24, 0, 2.27, 0.46, 1.86, 0.07)
    B(stone(0x4c2d45), 0, 0.48, 0, 2.08, 0.05, 1.72)
    for (let i = -1; i <= 1; i++)
      for (const s of [-1, 1]) {
        D(leafy(leaf), i * 0.63, 0.77, s * 0.42, 0.06, 0.21, 0.59, 6)
        ball(g, 0xff5774, i * 0.63, 0.98, s * 0.42, 0.16)
      }
  } else if (k === 10) {
    D(steel, 0, 1, 0, 0.1, 0.21, 2)
    D(ice, 0, 2.14, 0, 0.32, 0.32, 0.65)
    D(navy, 0, 2.5, 0, 0.16, 0.43, 0.13)
    const lamp = new T.PointLight(0x77ffff, 16, 7)
    lamp.position.y = 2.07
    g.add(lamp)
  } else if (k === 12) {
    for (let s of [-1, 1]) for (let t of [-1, 1]) B(steel, s * 1.33, 1.7, t * 1.33, 0.21, 3.4, 0.21)
    B(panel, 0, 3.45, 0, 3, 0.22, 3)
    B(orange, 0, 3.31, 1.49, 3, 0.23, 0.08)
    ring(g, ice, 0, 0.08, 0, 0.91, 0.04).rotation.x = Math.PI / 2
  } else {
    B(steel, 0, 0.53, 0, 1.86, 1.06, 1.32, 0.1)
    B(k === 11 ? planks(0xf0c894) : panel, 0, 1.07, 0, 2, 0.16, 1.48)
    B(ice, 0, 0.73, 0.68, 1.16, 0.12, 0.035)
    if (k === 11) {
      B(orange, 0, 1.59, -0.48, 1.71, 0.95, 0.2)
      B(navy, 0, 1.64, -0.35, 1.37, 0.65, 0.04)
      B(ice, 0, 1.64, -0.31, 0.9, 0.07, 0.015)
    } else
      for (const s of [-1, 1]) {
        D(k === 13 ? 0xff3480 : k === 8 ? orange : leaf, s * 0.47, 1.61, 0, 0.31, 0.31, 1)
        for (let y of [1.28, 2.1]) D(cream, s * 0.47, y, 0, 0.37, 0.37, 0.12)
      }
  }
  g.position.set(b.x, b.y, b.z)
  g.rotation.y = (b.r * Math.PI) / 2
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = true
  })
  return g
}
export function solid(b) {
  const { x, y, z, k, r } = b
  function rect(w, h, d, offset = 0, a = 0, c = 0) {
    return {
      x: x + a,
      z: z + c,
      bottom: y + offset,
      top: y + h + offset,
      halfX: (r % 2 ? d : w) / 2,
      halfZ: (r % 2 ? w : d) / 2,
      r: 0,
    }
  }
  if (k === SHELF) return [rect(2.98,2.78,.88)]
  if (k === 2) return [rect(3, 0.34, 0.25, 2.8)]
  if (k === 12)
    return [
      rect(3, 0.22, 3, 3.33),
      ...[-1, 1].flatMap((a) => [-1, 1].map((c) => rect(0.21, 3.4, 0.21, 0, a * 1.33, c * 1.33))),
    ]
  if (k === 0 || k === 4) return [rect(3, k === 0 ? 0.19 : 0.2, 3, k === 0 ? -0.01 : 0)]
  if (k < 4) return [rect(3, 3.14, 0.27)]
  const dims = [
    [1.9, 1.09, 1.22],
    [1.58, 0.86, 2.6],
    [2.54, 1.86, 1.84],
    [1.97, 2.18, 1.45],
    [2.26, 0.93, 1.86],
    [0.51, 2.56, 0.51],
  ]
  return [rect(...(dims[k - 5] || [1.96, 2, 1.48]))]
}
export const pets = species.map(s => [s.name, s.ability, s.x, s.z, s.color])
export function companion(i) {
  const g = new T.Group(), body = group(g), c = pets[i][4]
  const h = i === 2 ? .65 : i === 5 ? .52 : 1.01
  const z = i === 2 ? .51 : .25
  // Cada pivô contém somente as superfícies que giram juntas.
  const trunk = group(body), neck = group(body,0,h,z), face = group(neck)
  const eyes = group(neck,0,.04,.473), fins = [], feet = []
  let tail, bubbles
  ball(trunk,c,0,.49,0,.48,.42,.54)
  ball(face,i===4 ? navy : c,0,0,0,.55,.5,.51)
  if (i!==5) {
    ball(face,cream,0,-.09,.342,.41,.3,.2)
    ball(face,i===4 ? orange : navy,0,-.07,.554,.103,.067,.101)
  }
  for (const side of [-1,1]) {
    ball(eyes,navy,side*.19,0,0,.084,.11,.07,12)
    ball(eyes,ice,side*.19-.018,.033,.064,.026,.026,.026,8)
    if (i===1 || i===3)
      drum(face,i===1 ? c : orange,side*.32,.47,.01,.02,.24,.54,6)
    if (i===0 || i===3 || i===4) {
      const limb = i===0 ? group(neck,side*.49,.25,-.05)
        : group(body,side*.385,.78,i===3 ? -.18 : 0)
      if (i===0) ball(limb,0x70354b,0,-.22,0,.19,.39,.23)
      if (i===3) ball(limb,orange,side*.23,0,0,.39,.16,.46)
      if (i===4) ball(limb,navy,side*.055,-.21,0,.15,.36,.19)
      fins.push(limb)
    }
    if (i!==5) for (const fore of i===4 ? [0] : [-1,1]) {
      const offset = i===4 ? .12 : fore*.27
      const foot = group(g,side*.25,.165,offset)
      ball(foot,i===4 ? orange : c,0,0,0,.17,.165,i===4 ? .25 : .19,10)
      foot.userData = {offset, diagonal:side*(fore || 1)}
      feet.push(foot)
    }
  }
  if (i===0 || i===1) {
    tail = group(body,0,.54,-.42)
    ball(tail,c,0,.18,-.15,.13,.32,.118).rotation.x=-.64
    if (i===1) ball(tail,cream,0,.415,-.31,.115,.16,.108).rotation.x=-.4
    bakeStatic(tail)
  }
  if (i===1) {
    ring(trunk,0xffd662,0,.72,0,.45,.043).rotation.x=Math.PI/2
    ball(trunk,0xffd662,0,.66,.48,.1)
    for (const k of [-1,1]) ball(face,0xffaccf,k*.32,.52,.145,.091,.148,.061)
  } else if (i===2) {
    ball(trunk,0x267769,0,.67,-.08,.58,.43,.61)
    box(trunk,0xbd602b,0,1.135,-.14,.73,.36,.54,.06)
    box(trunk,0xffcb52,0,1.298,-.14,.76,.117,.58,.04)
    for (const k of [-1,1]) box(trunk,navy,k*.229,1.17,-.14,.08,.39,.61,.02)
    box(trunk,ice,0,1.17,-.43,.14,.15,.079)
  } else if (i===3) {
    for (let j=0;j<4;j++)
      drum(trunk,j%2 ? orange : 0xffcb50,0,1.33-j*.18,.05-j*.22,.018,.16,.5,5)
  } else if (i===4) {
    ring(trunk,0x75ebff,0,.82,.145,.504,.089).rotation.x=Math.PI/2
    for (const k of [-1,0,1]) drum(face,ice,.173*k,.54,-.07,.001,.12,k ? .34 : .55,5)
  } else if (i===5) {
    bubbles=group(body,0,1.16,.17)
    ball(bubbles,ice,.11,0,0,.16)
    ball(bubbles,ice,.31,.16,-.08,.08)
    bakeStatic(bubbles)
    for (const k of [-1,1]) ball(face,0xff8ca8,k*.337,-.085,.394,.09,.043,.047)
    ball(face,navy,0,-.08,.504,.071,.036,.035)
  }
  bakeStatic(trunk)
  bakeStatic(face)
  bakeStatic(eyes)
  g.userData = {body,neck,eyes,feet,fins,tail,bubbles}
  return g
}
