import { CylinderGeometry, Group, InstancedMesh, MathUtils, Mesh, Object3D, Quaternion, SphereGeometry, Vector3 } from 'three'
import { calm } from '../core/engine'
import { once } from '../core/once'
import type { Crosser } from './crosser'
import { flesh } from './flesh'
import { Noodle } from './noodle'

const LEGS = 8
const ROWS = 7

/**
 * A made-up animal with a coat of little mirrors. It mixes a pangolin's scales, a water bear's eight stubby legs, a chiton's
 * plates and a snail's eyes on stalks. It tucks everything in when the light comes.
 */
export function glintback(): Crosser {
  const group = new Group()
  const body = new Group()
  const skin = flesh('glintback-skin', '1.0, 0.5, 0.75', { color: '#c2418e' }, 'diffuseColor.rgb *= 0.75 + 0.5 * smoothstep(0.3, 0.7, noise(vPart * 14.0));')
  const belly = new Mesh(once('glintback-belly', () => new SphereGeometry(1, 32, 20).scale(0.25, 0.2, 0.36)), skin)
  body.add(belly, scales())
  const legs = Array.from({ length: LEGS }, () => new Noodle(8, 8, (t) => 0.062 - 0.012 * t + 0.02 * smooth(0.7, 1, t), skin))
  const stalks = [-1, 1].map(() => new Noodle(12, 7, (t) => 0.026 - 0.008 * t, skin))
  const eyes = stalks.map(() => new Mesh(once('glintback-eye', () => new SphereGeometry(0.06, 18, 14)), flesh('glintback-eye', '0.6, 1.0, 1.0', { color: '#0d2b3a', emissive: '#1ce0d0', emissiveIntensity: 0.55, roughness: 0.05, clearcoat: 1 })))
  body.add(...stalks.map(({ mesh }) => mesh), ...eyes)
  group.add(body, ...legs.map(({ mesh }) => mesh))
  body.traverse((o) => void (o.castShadow = true))
  let time = Math.random() * 9
  return {
    group,
    update(dt, tuck, go) {
      time += dt * (calm.matches ? 0.3 : 1)
      const high = MathUtils.lerp(0.27 + Math.sin(time * 2.1) * 0.012, 0.13, tuck)
      body.position.y = high
      body.rotation.z = Math.sin(time * 12) * 0.09 * go
      legs.forEach((leg, i) => {
        const [side, along] = [i % 2 ? 1 : -1, (Math.floor(i / 2) - 1.5) * 0.17]
        const step = Math.sin(time * 14 + i * 2.4) * go
        const reach = MathUtils.lerp(0.29, 0.14, tuck)
        leg.bend((t, out) => out.set(side * (0.14 + (reach - 0.14) * t), high * (1 - t) - 0.02 * (1 - t) + Math.max(0, step) * 0.08 * t + 0.03 * t, along + step * 0.05 * t))
      })
      stalks.forEach((stalk, i) => {
        const side = i ? 1 : -1
        const long = MathUtils.lerp(0.3, 0.05, tuck)
        const sway = Math.sin(time * 1.3 + i * 2) * 0.05
        const at = (t: number, out: Vector3): Vector3 => out.set(side * (0.09 + t * t * 0.09) + sway * t, 0.06 + t * long, 0.3 + t * 0.1 * (1 - tuck))
        stalk.bend(at)
        at(1, eyes[i].position)
      })
    },
  }
}

const smooth = (from: number, to: number, t: number): number => MathUtils.smoothstep(t, from, to)

/** Rows of mirrors that lie over each other, from its tail to its head. */
function scales(): InstancedMesh {
  const shape = once('glintback-scale', () => new CylinderGeometry(0.098, 0.085, 0.02, 8).translate(0, 0.01, -0.03))
  const mirror = flesh('glintback-mirror', '0.9, 1.0, 1.0', { color: '#8fb8ff', metalness: 0.55, roughness: 0.16, clearcoat: 1, flatShading: true }, `
    float tint = fract(vPart.x * 3.0 + vViewPosition.x * 0.9 + vViewPosition.y * 1.3);
    vec3 rainbow = 0.5 + 0.5 * cos(6.2831 * (tint + vec3(0.0, 0.33, 0.67)));
    diffuseColor.rgb = mix(diffuseColor.rgb, rainbow, 0.45);
    totalEmissiveRadiance += (vec3(0.15, 0.35, 0.7) + rainbow * 0.3) * 0.3;`)
  const spots: [Vector3, Vector3][] = []
  for (let row = 0; row < ROWS; row++) {
    const along = -0.36 + (row / (ROWS - 1)) * 0.7
    const wide = Math.sqrt(Math.max(0.05, 1 - (along / 0.42) ** 2))
    const count = row % 2 ? 5 : 6
    for (let i = 0; i < count; i++) {
      const turn = ((i + 0.5) / count - 0.5) * Math.PI * 1.08
      const out = new Vector3(Math.sin(turn), Math.cos(turn) * 0.95, 0.3 + along * 0.7).normalize()
      spots.push([new Vector3(Math.sin(turn) * 0.3 * wide, Math.cos(turn) * 0.25 * wide, along), out])
    }
  }
  const mesh = new InstancedMesh(shape, mirror, spots.length)
  const o = new Object3D()
  spots.forEach(([at, out], i) => {
    o.position.copy(at)
    o.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), out))
    o.scale.setScalar(1.1)
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
  })
  return mesh
}
