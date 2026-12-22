import { Box3, BufferAttribute, DynamicDrawUsage, Vector3 } from 'three'

// Cada conjunto usa os vértices já existentes. Só a lista dos triângulos
// visíveis muda, sem recortes nos vértices de borda nem alterações na física.
export class SurfaceCulling {
  constructor(geometry, patches, distance = Infinity) {
    this.geometry = geometry
    this.patches = patches
    this.distance = distance
    const capacity = patches.reduce((total, patch) => total + patch.indices.length, 0)
    this.index = new BufferAttribute(new Uint32Array(capacity), 1).setUsage(DynamicDrawUsage)
    geometry.setIndex(this.index)
    geometry.setDrawRange(0, 0)
  }

  update(frustum, camera, factor) {
    let changed = false
    for (const patch of this.patches) {
      const visible = frustum.intersectsBox(patch.box) &&
        (this.distance === Infinity || patch.box.distanceToPoint(camera.position) <= this.distance * factor)
      // A malha fina continua integral perto de Guss. A faixa de 4 m evita
      // trocas repetidas ao mover a câmera sobre o limite de um setor.
      const coarse = !!(visible && patch.far && camera.position &&
        patch.box.distanceToPoint(camera.position) > (patch.coarse ? 32 : 36) * factor)
      if (visible !== patch.visible || coarse !== patch.coarse) {
        patch.coarse = coarse
        patch.visible = visible
        changed = true
      }
    }
    if (!changed) return
    let count = 0
    for (const patch of this.patches) {
      if (!patch.visible) continue
      const data = patch.coarse ? patch.far : patch.indices
      this.index.array.set(data, count)
      count += data.length
    }
    this.geometry.setDrawRange(0, count)
    if (!count) return
    this.index.clearUpdateRanges()
    this.index.addUpdateRange(0, count)
    this.index.needsUpdate = true
  }
}

// A cada bloco de 2×2 células preservamos a diagonal da superfície.
// Na borda, um leque mantém TODOS os vértices compartilhados com os
// setores vizinhos, mesmo quando eles estão no nível de detalhe máximo.
function farIndices(origin, stride, width, height) {
  if (width % 2 || height % 2) return null
  const ids = []
  for (let z = 0; z < height; z += 2) {
    for (let x = 0; x < width; x += 2) {
      const a = origin + x + z*stride, b = a + stride*2
      if (x && z && x+2 < width && z+2 < height) {
        ids.push(a,b,a+2, b,b+2,a+2)
        continue
      }
      const center = a+stride+1
      const edge = (i,j,split) => {
        if (split) ids.push(center,i,(i+j)/2,center,(i+j)/2,j)
        else ids.push(center,i,j)
      }
      edge(a,b,x===0)
      edge(b,b+2,z+2===height)
      edge(b+2,a+2,x+2===width)
      edge(a+2,a,z===0)
    }
  }
  return Uint32Array.from(ids)
}

export function groundPatches(geometry, steps, side = 16) {
  const positions = geometry.attributes.position
  const original = geometry.index.array
  const patches = []
  const point = new Vector3()
  for (let row = 0; row < steps; row += side) {
    for (let col = 0; col < steps; col += side) {
      const width = Math.min(side, steps - col), height = Math.min(side, steps - row)
      const indices = new Uint32Array(6 * width * height)
      const box = new Box3()
      for (let z = 0; z <= height; z++) {
        const start = ((row + z) * steps + col) * 6
        if (z < height) indices.set(original.subarray(start, start + width * 6), z * width * 6)
        for (let x = 0; x <= width; x++) {
          const id = (row + z) * (steps + 1) + col + x
          box.expandByPoint(point.fromBufferAttribute(positions, id))
        }
      }
      const far = farIndices(row*(steps+1)+col, steps+1, width, height)
      patches.push({box, indices, far})
    }
  }
  return new SurfaceCulling(geometry, patches)
}

export function grassPatches(geometry) {
  const patches = new Map()
  const positions = geometry.attributes.position
  const p = new Vector3()
  for (let i = 0; i < positions.count; i += 12) {
    p.fromBufferAttribute(positions, i)
    const key = Math.floor(p.x / 8) + 32 * Math.floor(p.z / 8)
    if (!patches.has(key)) patches.set(key, {box: new Box3(), indices: []})
    const patch = patches.get(key)
    for (let k = i; k < i + 12; k++) {
      patch.indices.push(k)
      patch.box.expandByPoint(p.fromBufferAttribute(positions, k))
    }
  }
  for (const patch of patches.values()) {
    patch.box.expandByScalar(.1) // Margem para a oscilação do capim.
    patch.indices = Uint32Array.from(patch.indices)
  }
  return new SurfaceCulling(geometry, [...patches.values()], 42)
}
