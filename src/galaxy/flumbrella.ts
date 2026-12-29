import { BufferAttribute, BufferGeometry, DoubleSide, Group, MathUtils, Mesh, SphereGeometry } from 'three'
import { calm } from '../core/engine'
import { once } from '../core/once'
import { flesh } from './flesh'
import { Noodle } from './noodle'

const RIBS = 9
const ALONG = 8
const FEET = 5

/** About 0.7 tall, on y = 0, and it goes toward +z. */
export interface Flumbrella {
  group: Group
  /** `tuck` is 1 while it hides from the light, and `go` is 1 while it moves. */
  update(dt: number, tuck: number, go: number): void
}

/**
 * A made-up animal that brings its own shade. It mixes a frilled lizard's frill, a cuttlefish's skin, a sea urchin's tube
 * feet and a peacock mantis shrimp's eyes. The frill is up like an umbrella when it goes, and folds around it when it hides.
 */
export function flumbrella(): Flumbrella {
  const group = new Group()
  const skin = flesh('flumbrella-skin', '0.6, 1.0, 0.9', { color: '#1e9c8a' }, 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.85, 0.3), step(0.62, noise(vPart * 26.0)) * 0.8);')
  const frill = new Mesh(new BufferGeometry(), flesh('flumbrella-frill', '1.0, 0.8, 0.5', { color: '#ff7a3c', side: DoubleSide, emissive: '#7a1c3c', emissiveIntensity: 0.4 }, `
    float rib = smoothstep(0.42, 0.5, abs(fract(vAt.x * ${RIBS}.0) - 0.5));
    float rings = smoothstep(0.35, 0.5, abs(fract(vAt.y * 3.0) - 0.5));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.86, 0.35), rings * 0.7 * step(0.3, vAt.y));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.45, 0.05, 0.3), rib * 0.8);`))
  const across = RIBS * 4
  const spots = new BufferAttribute(new Float32Array((across + 1) * (ALONG + 1) * 3), 3)
  const uv = new BufferAttribute(new Float32Array((across + 1) * (ALONG + 1) * 2), 2)
  const index: number[] = []
  for (let i = 0; i <= across; i++) {
    for (let j = 0; j <= ALONG; j++) {
      const n = i * (ALONG + 1) + j
      uv.setXY(n, i / across, j / ALONG)
      if (i < across && j < ALONG) index.push(n, n + 1, n + ALONG + 1, n + 1, n + ALONG + 2, n + ALONG + 1)
    }
  }
  frill.geometry.setAttribute('position', spots).setAttribute('uv', uv).setIndex(index)
  frill.frustumCulled = false
  frill.castShadow = true
  const body = new Mesh(once('flumbrella-body', () => new SphereGeometry(1, 28, 20).scale(0.13, 0.2, 0.13)), skin)
  const eyes = [-1, 1].map((side) => {
    const eye = new Mesh(once('flumbrella-eye', () => new SphereGeometry(1, 18, 14).scale(0.075, 0.055, 0.055)), flesh('flumbrella-eye', '1.0, 0.7, 1.0', { color: '#5a2a9c', roughness: 0.08, clearcoat: 1, emissive: '#c03cff', emissiveIntensity: 0.4 }, 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02), smoothstep(0.012, 0.006, abs(vPart.y)));'))
    eye.userData.side = side
    return eye
  })
  const feet = Array.from({ length: FEET }, () => new Noodle(12, 8, (t) => 0.035 - 0.012 * t + 0.03 * Math.exp(-(((t - 0.95) / 0.07) ** 2)), skin))
  const knob = new Mesh(once('flumbrella-knob', () => new SphereGeometry(1, 20, 14).scale(0.075, 0.06, 0.075)), flesh('flumbrella-knob', '1.0, 1.0, 0.8', { color: '#ffe05a', emissive: '#ffb020', emissiveIntensity: 0.5, clearcoat: 1 }))
  group.add(body, frill, knob, ...eyes, ...feet.map(({ mesh }) => mesh))
  let time = Math.random() * 9
  const drape = (open: number, high: number): void => {
    for (let i = 0; i <= across; i++) {
      const turn = (i / across) * Math.PI * 2
      const scallop = 1 - 0.14 * Math.abs(Math.sin((turn * RIBS) / 2))
      for (let j = 0; j <= ALONG; j++) {
        const t = j / ALONG
        const far = MathUtils.lerp(0.06 + 0.2 * Math.sin(t * 2.4), 0.05 + t * 0.4 * scallop, open)
        const up = MathUtils.lerp(high + 0.2 - t * t * (high + 0.17), high + 0.24 - t * t * 0.13 + Math.sin(time * 3 + turn * 3) * 0.018 * t, open)
        spots.setXYZ(i * (ALONG + 1) + j, Math.sin(turn) * far, up, Math.cos(turn) * far)
      }
    }
    spots.needsUpdate = true
    frill.geometry.computeVertexNormals()
  }
  return {
    group,
    update(dt, tuck, go) {
      time += dt * (calm.matches ? 0.3 : 1)
      const high = MathUtils.lerp(0.34 + Math.sin(time * 2) * 0.015, 0.2, tuck)
      body.position.y = high
      knob.position.y = high + MathUtils.lerp(0.25, 0.21, tuck)
      drape(1 - tuck, high)
      for (const eye of eyes) {
        const side = eye.userData.side as number
        eye.position.set(side * 0.1, high + 0.04, 0.15 * (1 - tuck * 0.6))
        eye.rotation.z = side * (0.5 + Math.sin(time * 1.7 + side) * 0.35)
        eye.visible = tuck < 0.8
      }
      feet.forEach((foot, i) => {
        const turn = (i / FEET) * Math.PI * 2
        const step = Math.sin(time * 13 + i * 2.5) * go
        const far = MathUtils.lerp(0.2, 0.09, tuck)
        foot.bend((t, out) => out.set(Math.sin(turn) * (0.05 + far * t), (high - 0.12) * (1 - t) + 0.015 + Math.max(0, step) * 0.1 * t, Math.cos(turn) * (0.05 + far * t) + step * 0.06 * t))
      })
    },
  }
}

