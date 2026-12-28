import { Group, MathUtils, Mesh, SphereGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { calm } from '../core/engine'
import { once } from '../core/once'
import type { Crosser } from './crosser'
import { flesh } from './flesh'
import { Noodle } from './noodle'

const LEGS = 6
const PUFFS = 5

/**
 * A made-up animal on stilts. It mixes a harvestman's long thin legs, sea grapes full of light, a sea slug's soft horns
 * and a scallop's many tiny eyes. It drops down flat when it hides.
 */
export function stiltberry(): Crosser {
  const group = new Group()
  const berries = new Mesh(
    once('stiltberry-body', () => {
      const all = [new SphereGeometry(0.15, 26, 18)]
      for (let i = 0; i < 26; i++) {
        const y = 1 - (i + 0.5) / 13
        const turn = i * 2.4
        const side = Math.sqrt(1 - y * y)
        all.push(new SphereGeometry(0.055 + (i % 4) * 0.008, 14, 10).translate(Math.cos(turn) * side * 0.16, y * 0.13, Math.sin(turn) * side * 0.16))
      }
      return mergeGeometries(all)
    }),
    flesh('stiltberry-body', '0.8, 0.9, 1.0', { color: '#6f3df0', roughness: 0.12, clearcoat: 1, emissive: '#3a12b8', emissiveIntensity: 0.6 }, `
      float eye = smoothstep(0.93, 0.98, sin(vAt.x * 6.283) * sin(vAt.y * 3.1416));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.75, 0.55, 1.0), smoothstep(-0.05, 0.16, vPart.y) * 0.5);
      totalEmissiveRadiance += vec3(0.2, 1.0, 0.8) * eye * 0.9;`),
  )
  berries.castShadow = true
  const thin = flesh('stiltberry-leg', '1.0, 0.9, 0.6', { color: '#f2c230' }, 'diffuseColor.rgb = mix(vec3(0.25, 0.08, 0.4), diffuseColor.rgb, step(0.35, fract(vAt.y * 6.0)));')
  const legs = Array.from({ length: LEGS }, () => new Noodle(20, 7, (t) => 0.019 + 0.014 * Math.exp(-(((t - 0.42) / 0.05) ** 2)) + 0.02 * Math.exp(-(((t - 0.98) / 0.04) ** 2)), thin))
  const horns = Array.from({ length: PUFFS }, () => new Noodle(12, 8, (t) => (0.02 + 0.026 * t) * Math.sqrt(1 - t ** 9), flesh('stiltberry-horn', '1.0, 0.8, 0.9', { color: '#ff79b8', emissive: '#ff3d92', emissiveIntensity: 0.35 })))
  group.add(berries, ...legs.map(({ mesh }) => mesh), ...horns.map(({ mesh }) => mesh))
  let time = Math.random() * 9
  const [hip, knee, foot] = [new Vector3(), new Vector3(), new Vector3()]
  return {
    group,
    update(dt, tuck, go) {
      time += dt * (calm.matches ? 0.3 : 1)
      const high = MathUtils.lerp(0.42 + Math.sin(time * 1.8) * 0.02, 0.17, tuck)
      berries.position.set(Math.sin(time * 1.1) * 0.02, high, 0)
      berries.rotation.y = Math.sin(time * 0.6) * 0.3
      legs.forEach((leg, i) => {
        const turn = ((i + 0.5) / LEGS) * Math.PI * 2
        const step = Math.sin(time * 13 + i * 2.6) * go
        const far = MathUtils.lerp(0.36, 0.42, tuck)
        hip.set(Math.sin(turn) * 0.12, high, Math.cos(turn) * 0.12)
        knee.set(Math.sin(turn) * 0.32, high + MathUtils.lerp(0.24, -0.02, tuck), Math.cos(turn) * 0.32)
        foot.set(Math.sin(turn) * far, 0.02 + Math.max(0, step) * 0.12, Math.cos(turn) * far + step * 0.08)
        leg.bend((t, out) => {
          if (t < 0.42) out.lerpVectors(hip, knee, t / 0.42)
          else out.lerpVectors(knee, foot, (t - 0.42) / 0.58)
        })
      })
      horns.forEach((horn, i) => {
        const turn = (i / PUFFS) * Math.PI * 2 + 0.3
        const long = MathUtils.lerp(0.2, 0.06, tuck)
        horn.bend((t, out) => {
          const sway = Math.sin(time * 1.9 + i * 1.4 + t * 2) * 0.05 * t
          out.set(Math.sin(turn) * (0.05 + t * 0.07) + sway, high + 0.13 + t * long, Math.cos(turn) * (0.05 + t * 0.07))
        })
      })
    },
  }
}
