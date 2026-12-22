import { Frustum, Matrix4, Sphere, Vector3, Group, DynamicDrawUsage } from 'three'

// Só o grupo externo é ocultado, preservando o estado de coleta do objeto.
export class Visibility {
  frustum = new Frustum()
  projection = new Matrix4()
  groups = new Map()
  batches = []
  last = new Matrix4()
  lastQuality = null
  surfaces = []

  track(root, radius, distance) {
    const wrapper = new Group()
    root.parent.add(wrapper)
    wrapper.add(root)
    this.groups.set(root, { wrapper, sphere: new Sphere(root.position, radius), distance })
  }

  untrack(root) {
    this.groups.get(root)?.wrapper.removeFromParent()
    this.groups.delete(root)
  }

  // Compacta as matrizes de cada tipo sem criar novos lotes ou geometrias.
  instances(meshes, transforms, tree, distance = tree ? 100 : 72, start = 0) {
    const spheres = transforms.map(matrix => {
      const center = new Vector3().setFromMatrixPosition(matrix)
      const scale = matrix.getMaxScaleOnAxis()
      if (tree) center.y += 3 * scale
      return new Sphere(center, (tree ? 5 : 1.1) * scale)
    })
    for (const mesh of meshes) {
      mesh.instanceMatrix.setUsage(DynamicDrawUsage)
      mesh.computeBoundingSphere()
    }
    const indices = new Int32Array(transforms.length).fill(-1)
    this.batches.push({ meshes, transforms, spheres, indices, distance, start })
  }

  update(camera, quality, shot = false) {
    this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(this.projection)
    const factor = quality < 1 ? 0.8 : 1

    for (const { wrapper, sphere, distance } of this.groups.values()) {
      wrapper.visible = camera.position.distanceToSquared(sphere.center) <= (distance * factor) ** 2 &&
        this.frustum.intersectsSphere(sphere)
    }
    // Grupos móveis já foram atualizados acima. Sem nova projeção, os
    // índices do terreno e as matrizes compactadas não precisam mudar.
    if (this.lastQuality === quality && this.lastShot === shot && this.projection.equals(this.last)) return
    this.lastQuality = quality
    this.lastShot = shot
    this.last.copy(this.projection)
    for (const surface of this.surfaces) surface.update(this.frustum, camera, factor)
    for (const { meshes, transforms, spheres, indices, distance, start } of this.batches) {
      let count = 0, first = Infinity, last = -1
      const far2 = (distance * factor) ** 2, near2 = (start * factor) ** 2
      for (let i = 0; i < spheres.length; i++) {
        const sphere = spheres[i]
        const d2 = camera.position.distanceToSquared(sphere.center)
        if (shot && d2 < (sphere.radius+9)**2) continue
        if (d2 > far2 || (start > 0 && d2 <= near2) ||
            !this.frustum.intersectsSphere(sphere)) continue
        if (indices[count] !== i) {
          indices[count] = i
          for (const mesh of meshes) mesh.setMatrixAt(count, transforms[i])
          first = Math.min(count, first)
          last = count
        }
        count++
      }
      for (const mesh of meshes) {
        mesh.count = count
        mesh.visible = count > 0
        if (last >= first) {
          // Intervalos pendentes são acumulados pelo Three até o upload.
          mesh.instanceMatrix.addUpdateRange(first*16,(last-first+1)*16)
          mesh.instanceMatrix.needsUpdate = true
        }
      }
    }
  }
}
