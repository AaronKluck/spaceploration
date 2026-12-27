import { DoubleSide, type BufferGeometry, type Material, type Object3D } from 'three'
import { flesh } from './flesh'
import { auraShape, bead, featherShape, hornShape, lamp, petalShape, shine, wingShape } from './glimmerShapes'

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
const BUD: Part[] = [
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

/** A brittle star's arms, a pill bug's way of rolling up, and lights at the tips. */
const BEADS = 5
const STAR: Part[] = [
  aura('#9a5a18'),
  {
    shape: bead,
    look: () => flesh('glimmer-arm', '1.0, 0.6, 0.2', { color: '#b8306a' }, 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.05, 0.3), smoothstep(0.1, 0.5, noise(vPart * 7.0)));'),
    count: 5 * BEADS,
    pose(part, i, open, time) {
      const [arm, n] = [Math.floor(i / BEADS), i % BEADS]
      // Every joint bends a bit more, until the arms are a ball.
      let [far, z, lean] = [0.1, 0.1, 0]
      for (let j = 0; j <= n; j++) {
        lean = (1 - open) * 0.72 * j + open * sin(time * 1.6 + arm * 1.3 + j) * 0.12
        far += cos(lean) * 0.092
        z += sin(lean) * 0.092
      }
      ring(part, (arm / 5) * TURN, far, z, lean)
      part.scale.set(0.085 - n * 0.011, 0.07, 0.065 - n * 0.007)
    },
  },
  {
    shape: bead,
    look: lamp,
    count: 6,
    glow: ['#4a1530', '#ffc23a'],
    pose(part, i, open) {
      const far = i ? 0.12 + open * 0.44 : 0
      part.position.set(-sin((i / 5) * TURN) * far, cos((i / 5) * TURN) * far, 0.1 + (1 - open) * (i ? 0.26 : 0) + 0.02)
      part.rotation.set(0, 0, 0)
      part.scale.setScalar(i ? 0.02 + open * 0.035 : 0.12)
    },
  },
]

/** A ram's horn shell, with the feather trees of a Christmas tree worm, and a peacock's colors. */
const WORM: Part[] = [
  aura('#8a2f86'),
  {
    shape: hornShape,
    look: () => flesh('glimmer-horn', '0.3, 0.9, 0.8', { color: '#1c6f78' }, 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.85, 0.7), smoothstep(0.45, 0.6, noise(vec3(vAt.x * 40.0, 0.0, 1.0))) * 0.6);'),
    count: 1,
    pose: (part) => void part.scale.setScalar(1),
  },
  {
    shape: featherShape,
    look: lamp,
    count: 2,
    glow: ['#3a1050', '#ff4fe0'],
    pose(part, i, open, time) {
      const side = i ? 1 : -1
      part.position.set(side * 0.1 * open, 0.02, 0.16)
      part.rotation.set(-0.25 * open + sin(time * 1.4 + i) * 0.06, side * 0.42 * open, time * 0.5 * side)
      part.scale.set(0.12 + open * 0.88, 0.12 + open * 0.88, 0.1 + open * 0.9)
    },
  },
]

/** Folds up like a bat, opens like a beetle's wings, and shows the spots of a moth. */
const WINGS: Part[] = [
  aura('#4c8a22'),
  {
    shape: wingShape,
    look: () => flesh('glimmer-wing', '0.3, 0.8, 1.0', { color: '#2a3f8f', side: DoubleSide }, 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.08, 0.6, 0.62), smoothstep(0.15, 0.5, vPart.y)) * (0.75 + 0.5 * smoothstep(0.35, 0.6, noise(vec3(atan(vPart.x, vPart.y) * 9.0, vPart.y * 3.0, 1.0))));'),
    count: 6,
    pose(part, i, open, time) {
      ring(part, wingTurn(i), 0.04, 0.06 + (i % 2) * 0.03, wingLean(open, i, time))
      part.scale.setScalar(i % 2 ? 0.72 : 1)
    },
  },
  {
    shape: bead,
    look: lamp,
    count: 7,
    glow: ['#0e1a30', '#8dff3c'],
    pose(part, i, open, time) {
      if (!i) {
        part.position.set(0, 0, 0.12)
        part.rotation.set(0, 0, 0)
        return void part.scale.set(0.07, 0.07, 0.13)
      }
      const [wing, lean] = [i - 1, wingLean(open, i - 1, time)]
      const long = wing % 2 ? 0.24 : 0.33
      ring(part, wingTurn(wing), 0.04 + cos(lean) * long - sin(lean) * 0.03, 0.06 + (wing % 2) * 0.03 + sin(lean) * long + cos(lean) * 0.03, lean)
      part.scale.set(0.055, 0.075, 0.02).multiplyScalar((wing % 2 ? 0.75 : 1) * (0.4 + open * 0.6))
    },
  },
]

const wingTurn = (i: number): number => (i / 6) * TURN + 0.3
/** Shut, they stand up side by side. Open, they lie almost flat, and beat slowly. */
const wingLean = (open: number, i: number, time: number): number => PI / 2 - 0.1 - open * (1.2 + sin(time * 1.9 + (i % 2)) * 0.12)

export const KINDS = { bud: BUD, star: STAR, worm: WORM, wings: WINGS }
