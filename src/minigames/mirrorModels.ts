import {
  AdditiveBlending,
  CanvasTexture,
  CircleGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  Shape,
  ShapeGeometry,
  type BufferGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { quality } from '../core/quality'
import { COLORS, drum, mix, paint, solid } from '../world/paint'
import { boulder } from '../world/terrain'
import { allSpots, canHoldMirror, type Board, type Spot } from './mirrorBoard'
import { placeOf } from './mirrorPlaces'

/** What everything on the crater floor looks like. */

/** A rock that fills one square. `spot` turns it, so neighbors look different. */
export function rockModel(spot: Spot, color: string): Group {
  const shape = boulder(quality.light ? 4 : 9)
  const big = solid(shape, rockPaint(color))
  big.scale.set(0.9, 0.72, 0.85)
  big.position.y = 0.2
  big.rotation.set(spot * 1.3, spot * 2.1, 0)
  const small = solid(shape, rockPaint(color))
  small.scale.setScalar(0.32)
  small.position.set(0.3, 0.08, 0.28)
  return new Group().add(big, small)
}

/** Ice crystals with a pool of light around them. */
export class IceModel {
  readonly body = new Group()
  private readonly crystals = new MeshPhysicalMaterial({ color: '#9adcf0', emissive: '#2aa6d8', roughness: 0.08, clearcoat: 1, flatShading: true })
  private readonly pool = new MeshBasicMaterial({ color: '#4fd0ff', map: softSpot(), transparent: true, depthWrite: false, blending: AdditiveBlending })

  constructor(private readonly spot: Spot) {
    const pool = new Mesh(once('mirror-pool', () => new CircleGeometry(1.5, 40).rotateX(-Math.PI / 2)), this.pool)
    pool.position.y = 0.03
    const cluster = solid(once('mirror-crystals', crystalShape), this.crystals)
    cluster.rotation.y = spot * 2.4
    this.body.add(cluster, pool)
  }

  /** From 0 to 1. In the dark it still glimmers a little, so he can always see where it is. */
  glow(level: number, seconds: number): void {
    const glimmer = 0.3 + 0.12 * Math.sin(seconds * 2 + this.spot)
    this.crystals.emissiveIntensity = glimmer + level * (1.1 + 0.25 * Math.sin(seconds * 9 + this.spot))
    this.pool.opacity = 0.1 + level * 0.75
  }
}

/** `stuck` is frozen into the ground, and `half` lets some of the light through. */
export type MirrorLook = 'free' | 'stuck' | 'half'
const FRAMES: Record<MirrorLook, string> = { free: COLORS.yellow, stuck: '#35a8ff', half: '#ff5fb0' }

/** A two-sided mirror on a round foot. Seen from above, its bright top edge shows which way it stands. */
export function mirrorModel(look: MirrorLook = 'free'): Group {
  const g = new Group()
  if (look === 'stuck') g.add(solid(once('mirror-frozen', () => boulder(4).clone().scale(0.95, 0.5, 0.95)), frost()))
  g.add(
    solid(once('mirror-glass', () => new RoundedBoxGeometry(0.86, 0.5, 0.05, 3, 0.015).translate(0, 0.38, 0)), look === 'half' ? glass() : shiny()),
    solid(once('mirror-frame', () => mergeGeometries([new RoundedBoxGeometry(0.96, 0.09, 0.11, 3, 0.03).translate(0, 0.66, 0), new RoundedBoxGeometry(0.96, 0.07, 0.11, 3, 0.03).translate(0, 0.11, 0)])), frame(look)),
    solid(once('mirror-foot', () => drum(0.36, 0, 0.08)), COLORS.white),
  )
  return g
}

/** Polished metal that still shows up in the dark. */
export const shiny = () =>
  once('mirror-shiny', () => {
    const glass = paint('#eaf6ff', 'metal').clone()
    glass.roughness = 0.06
    glass.metalness = 1
    glass.emissive.set('#6fa9d8')
    glass.emissiveIntensity = 0.35
    return glass
  })

/** A faint mark on every square that can hold a mirror. */
export function tiles(board: Board): InstancedMesh {
  const spots = allSpots().filter((s) => canHoldMirror(board, s))
  const mesh = new InstancedMesh(once('mirror-tile', tileShape), once('mirror-tile-paint', tilePaint), spots.length)
  spots.forEach((s, i) => mesh.setMatrixAt(i, new Matrix4().setPosition(placeOf(s, 0.02))))
  return mesh
}

const tilePaint = () => new MeshBasicMaterial({
  color: '#8fb4ff',
  transparent: true,
  // Light detail skips the last step of the picture, which makes faint things fainter.
  opacity: quality.light ? 0.2 : 0.1,
  depthWrite: false,
})

/** A flat square with round corners. */
function tileShape(): BufferGeometry {
  const [half, r] = [0.45, 0.13]
  const s = new Shape()
  for (const [x, y, turn] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) {
    s.absarc(x * (half - r), y * (half - r), r, (turn * Math.PI) / 2, ((turn + 1) * Math.PI) / 2, false)
  }
  return new ShapeGeometry(s, 6).rotateX(-Math.PI / 2)
}

/** A round spot that fades out toward its edge. */
const softSpot = () =>
  once('mirror-soft-spot', () => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const c = canvas.getContext('2d')!
    const soft = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [at, gray] of [[0, 255], [0.2, 150], [0.45, 60], [0.7, 18], [1, 0]]) soft.addColorStop(at, `rgb(${gray}, ${gray}, ${gray})`)
    c.fillStyle = soft
    c.fillRect(0, 0, 128, 128)
    return new CanvasTexture(canvas)
  })

/** Pale rock that can still be made out in the dark. */
const rockPaint = (color: string) =>
  once(`mirror-rock-${color}`, () => {
    const stone = paint(mix(color, '#ffffff', 0.35), 'rock').clone()
    stone.emissive.set(color)
    stone.emissiveIntensity = 0.13
    return stone
  })

const frame = (look: MirrorLook) =>
  once(`mirror-frame-${look}`, () => {
    const bright = paint(FRAMES[look]).clone()
    bright.emissive.set(FRAMES[look])
    bright.emissiveIntensity = 0.45
    return bright
  })

/** The glass of a half mirror. */
const glass = () =>
  once('mirror-glass-paint', () => {
    const clear = shiny().clone()
    clear.emissive.set('#ff9ed0')
    clear.transparent = true
    clear.opacity = 0.45
    return clear
  })

/** The ice around the foot of a stuck mirror. */
const frost = () => once('mirror-frost', () => new MeshPhysicalMaterial({ color: '#f2f7fb', emissive: '#8fa3b5', emissiveIntensity: 0.3, roughness: 0.2, clearcoat: 1, flatShading: true }))

/** A few pointed crystals, standing together. */
function crystalShape(): BufferGeometry {
  const grow = (x: number, z: number, tall: number, wide: number, lean: number) =>
    new IcosahedronGeometry(1, 0).scale(wide, tall, wide).rotateZ(lean).rotateX(lean * 0.5).translate(x, tall * 0.55, z)
  return mergeGeometries([
    grow(0, 0, 0.44, 0.17, 0.05),
    grow(0.22, 0.08, 0.3, 0.13, -0.35),
    grow(-0.21, 0.1, 0.33, 0.14, 0.3),
    grow(0.06, 0.25, 0.2, 0.11, -0.1),
    grow(-0.07, -0.22, 0.27, 0.12, 0.2),
    grow(0.27, -0.17, 0.16, 0.09, -0.4),
  ])
}
