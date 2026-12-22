// Objetos reutilizados por mais de uma peça pertencem à cena inteira.
const shared = new WeakSet()
export function share(resource) {
  shared.add(resource)
  return resource
}

export function disposeOwned(root, includeShared = false) {
  root.removeFromParent()
  const resources = new Set()
  root.traverse(node => {
    if (node.geometry) resources.add(node.geometry)
    if (node.isInstancedMesh || node.isLight) resources.add(node)
    if (!node.material) return
    for (const material of [node.material].flat()) {
      resources.add(material)
      if (includeShared) {
        for (const uniform of Object.values(material.uniforms || {})) {
          if (uniform.value?.isTexture) resources.add(uniform.value)
        }
        for (const value of Object.values(material)) {
          if (value?.isTexture) resources.add(value)
        }
      }
    }
  })
  for (const item of resources) {
    if (includeShared || !shared.has(item)) item.dispose?.()
  }
  root.clear()
}
