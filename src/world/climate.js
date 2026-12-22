import * as T from 'three'
import { put, light, ball } from '../graphics/models.js'
const { cos, sin } = Math
export function weatherSystem(scene,flake) {
  const parts = []
  for (let i = 0; i < 600; i++)
    parts.push(Math.random() * 24 - 12, Math.random() * 17, Math.random() * 24 - 12)
  const a = new Float32Array(parts),
    drops = new Float32Array(a.length * 2)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(drops, 3))
  const rain = put(
    scene,
    new T.LineSegments(
      g,
      new T.LineBasicMaterial({ color: 0xa7dfff, transparent: true, opacity: 0.56 }),
    ),
  )
  const white = new T.BufferGeometry()
  white.setAttribute('position', new T.BufferAttribute(a, 3))
  const snow = put(
    scene,
    new T.Points(white, new T.PointsMaterial({
      color:0xf3feff, size:.162, map:flake, transparent:true, depthWrite:false, opacity:.91,
    })),
  )
  const space = put(scene, new T.Group())
  const fire = light(0xffda75)
  for (let j = 0; j < 13; j++) {
    const meteor = put(space, new T.Group())
    ball(meteor, fire, 0, 0, 0, 0.37, 0.37, 0.37, 7)
    const trail = new T.MeshBasicMaterial({
      color: j % 2 ? 0xff8774 : 0xf7cafe,
      transparent: true,
      opacity: 0.69,
      depthWrite: false,
    })
    put(meteor, new T.Mesh(new T.ConeGeometry(0.25, 10, 6), trail), 0, 5, 0)
    meteor.rotation.z = -0.78
  }
  rain.frustumCulled = snow.frustumCulled = false
  return (t, s, weather) => {
    rain.visible = weather === 'Chuva'
    snow.visible = weather === 'Neve'
    space.visible = weather === 'Tempestade espacial'
    if (rain.visible || snow.visible) {
      const r = rain.visible
      const obj = r ? rain : snow
      obj.position.set(s.x, s.y - 4, s.z)
      for (let i = 0; i < a.length; i += 3) {
        const y = (parts[i + 1] - (((r ? 18 : 2.25) * t) % 17) + 17) % 17
        if (r) {
          const j = i * 2
          drops[j] = parts[i] + y * 0.14
          drops[j + 1] = y
          drops[j + 2] = parts[i + 2]
          drops[j + 3] = drops[j] + 0.061
          drops[j + 4] = y + 0.44
          drops[j + 5] = parts[i + 2]
        } else {
          a[i] = parts[i] + 0.54 * cos(i + t)
          a[i + 1] = y
        }
      }
      obj.geometry.attributes.position.needsUpdate = true
    }
    if (space.visible) {
      space.position.set(s.x, 0, s.z)
      space.children.forEach((o, i) => {
        const u = (t * (0.38 + 0.09 * sin(i)) + 0.253 * i) % 1
        o.position.set(41 * sin(i * 2.2) + 24 - 43 * u, 51 - 44 * u, 49 * cos(i * 2.2))
        o.scale.setScalar(Math.min(1, 10 * u, 10 - 10 * u))
      })
    }
  }
}
