import { Group, MathUtils, Mesh, SphereGeometry, TorusGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { calm } from '../core/engine'
import { once } from '../core/once'
import type { Crosser } from './crosser'
import { flesh } from './flesh'
import { Noodle } from './noodle'

const ARMS = 9
const R = 0.24

/**
 * A made-up animal that is a wheel. It mixes a feather star's arms, a ring of coral cups, a brittle star and a wheel spider,
 * which really rolls away from danger. In the light, it lies down flat.
 */
export function rollipod(): Crosser {
  const group = new Group()
  const wheel = new Group()
  const lean = new Group().add(wheel)
  const hoop = new Mesh(
    once('rollipod-hoop', () => mergeGeometries([new TorusGeometry(R, 0.075, 16, 54), ...Array.from({ length: ARMS }, (_, i) => new TorusGeometry(0.05, 0.022, 8, 18).rotateY(Math.PI / 2).rotateX(Math.PI / 2).translate(0, R + 0.075, 0).rotateZ(((i + 0.5) / ARMS) * Math.PI * 2))])),
    flesh('rollipod-hoop', '1.0, 0.9, 0.5', { color: '#e8b21c', roughness: 0.3, clearcoat: 1 }, `
      float turn = atan(vPart.y, vPart.x);
      float stripe = smoothstep(0.1, 0.3, abs(fract(turn * ${((ARMS * 2) / (Math.PI * 2)).toFixed(4)} + length(vPart.xy) * 2.0) - 0.5));
      diffuseColor.rgb = mix(vec3(0.35, 0.05, 0.32), diffuseColor.rgb, stripe);`),
  )
  hoop.castShadow = true
  const lights = Array.from({ length: ARMS }, (_, i) => {
    const turn = (i / ARMS) * Math.PI * 2
    const dot = new Mesh(once('rollipod-dot', () => new SphereGeometry(0.03, 12, 10)), flesh('rollipod-dot', '0.7, 1.0, 1.0', { color: '#38e8ff', emissive: '#38e8ff', emissiveIntensity: 0.9 }))
    dot.position.set(Math.cos(turn) * (R - 0.075), Math.sin(turn) * (R - 0.075), 0)
    return dot
  })
  const soft = flesh('rollipod-arm', '1.0, 0.7, 0.9', { color: '#ff5f8f' }, 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.9, 0.8), step(0.5, fract(vAt.y * 7.0)) * 0.6);')
  const arms = Array.from({ length: ARMS }, () => new Noodle(12, 7, (t) => 0.032 - 0.018 * t + 0.022 * Math.exp(-(((t - 0.93) / 0.08) ** 2)), soft))
  wheel.add(hoop, ...lights, ...arms.map(({ mesh }) => mesh))
  // It rolls toward +z.
  lean.rotation.y = Math.PI / 2
  group.add(lean)
  let time = Math.random() * 9
  let spin = 0
  return {
    group,
    update(dt, tuck, go) {
      time += dt * (calm.matches ? 0.3 : 1)
      spin += dt * go * 11
      wheel.rotation.z = spin + Math.sin(time * 1.4) * 0.25 * (1 - go)
      const down = tuck * (1 - go)
      lean.rotation.order = 'YXZ'
      lean.rotation.x = -down * 1.35 + Math.sin(time * 2.2) * 0.06 * (1 - down)
      lean.position.y = MathUtils.lerp(R + 0.12, 0.1, down)
      arms.forEach((arm, i) => {
        const turn = ((i + 0.5) / ARMS) * Math.PI * 2
        const wave = Math.sin(time * 2.6 + i * 1.7) * 0.5
        const long = 0.15 * (1 - down * 0.75)
        arm.bend((t, out) => {
          const angle = turn + wave * t * t * 0.5
          const far = R + 0.06 + t * long
          out.set(Math.cos(angle) * far, Math.sin(angle) * far, Math.sin(t * 3 + i * 2.1) * 0.07 * t * (i % 2 ? 1 : -1))
        })
      })
    },
  }
}
