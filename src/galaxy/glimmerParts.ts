import { DoubleSide, type BufferGeometry, type Material, type Object3D } from 'three'
import { flesh } from './flesh'
import { auraShape, bead, lamp, petalShape, shine } from './glimmerShapes'

/** One part of an animal, as often as it has it. */
export interface Part {
  shape: () => BufferGeometry
  look: () => Material
  count: number
  /** Only in the dark: its color goes from the first to the second. */
  glow?: [string, string]
  /** Puts the part number `i` in its place. `open` goes from 0 to 1. */
  pose(part: Object3D, i: number, open: number, time: number): void
}

const { sin, cos, PI } = Math
const TURN = PI * 2

/** Puts a part on a circle around the middle, turned so that its own +y points outward. */
function ring(part: Object3D, turn: number, far: number, z: number, lean: number): void {
  part.position.set(-sin(turn) * far, cos(turn) * far, z)
  part.rotation.set(lean, 0, turn, 'ZXY')
}

/** The light it throws on whatever it sits on. */
const aura = (color: string): Part => ({
  shape: auraShape,
  look: shine,
  count: 1,
  glow: ['#000000', color],
  pose(part) {
    part.position.set(0, 0, 0.012)
    part.rotation.set(0, 0, 0)
    part.scale.setScalar(1.75)
  },
})

/** A barnacle's plates, a water lily's way of opening, and lights on stalks as deep-sea fish have. */
export const GLIMMER: Part[] = [
  aura('#1f8f8a'),
  {
    shape: petalShape,
    look: () => flesh('glimmer-petal', '0.6, 0.4, 1.0', { color: '#5a35c8', side: DoubleSide }, 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.25, 0.65), smoothstep(0.55, 1.0, vPart.z * 1.6) * 0.7);'),
    count: 6,
    pose: (part, i, open) => ring(part, (i / 6) * TURN, 0.22 - open * 0.05, open * 0.13, -open * 0.86),
  },
  {
    shape: bead,
    look: lamp,
    count: 7,
    glow: ['#0c3440', '#4dffe6'],
    pose(part, i, open, time) {
      const far = i ? 0.24 * open : 0
      const wave = sin(time * 1.7 + i * 2) * 0.03 * open
      part.position.set(sin((i / 6) * TURN) * far + wave, cos((i / 6) * TURN) * far, 0.12 + open * (i ? 0.34 : 0.14))
      part.rotation.set(0, 0, 0)
      part.scale.setScalar(i ? 0.03 + open * 0.028 : 0.07 + open * 0.07)
    },
  },
]
