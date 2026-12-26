import { BoxGeometry, CylinderGeometry, DoubleSide, Group, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry, type BufferGeometry, type Material } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { paint, solid } from '../world/paint'
import type { Piece } from './shelterBoard'

/** Easy to tell apart, and none of them looks like the red light behind the frame. */
const PAINTS = ['#1f6fe0', '#2aa35a', '#f2b01e', '#8a4fd8', '#ec6fb6', '#12a3a8']
const DEEP = 0.26

const glass = (color: string, see: number): MeshBasicMaterial =>
  once(`shelter-glass-${color}-${see}`, () => new MeshBasicMaterial({ color, transparent: true, opacity: see, depthWrite: false, side: DoubleSide }))

/** One piece of the shield. Its squares are 1 wide, and its middle is at 0. */
export function pieceModel({ squares, clear }: Piece, number: number): Group {
  const [wide, tall] = [0, 1].map((i) => Math.max(...squares.map((at) => at[i])) + 1)
  const place = (shape: BufferGeometry, x: number, y: number): BufferGeometry => shape.translate(x - (wide - 1) / 2, (tall - 1) / 2 - y, 0)
  const has = (x: number, y: number) => squares.some(([a, b]) => a === x && b === y)
  const blocks = squares.flatMap(([x, y], i) => {
    const shapes = i === clear ? windowEdge().map((shape) => place(shape, x, y)) : [place(new RoundedBoxGeometry(0.94, 0.94, DEEP, 3, 0.07), x, y)]
    // Joined to its neighbors, so that it looks like one piece.
    if (has(x + 1, y)) shapes.push(place(new BoxGeometry(0.24, 0.76, DEEP * 0.82), x + 0.5, y))
    if (has(x, y + 1)) shapes.push(place(new BoxGeometry(0.76, 0.24, DEEP * 0.82), x, y + 0.5))
    return shapes
  })
  const group = new Group()
  group.add(solid(mergeGeometries(blocks.map((shape) => (shape.index ? shape.toNonIndexed() : shape))), paint(PAINTS[number % PAINTS.length])))
  if (clear !== undefined) group.add(new Mesh(place(new PlaneGeometry(0.72, 0.72), ...squares[clear]), glass('#d8f8ff', 0.68)))
  return group
}

/** A square with a big hole in it. */
const windowEdge = (): BufferGeometry[] =>
  [0, 1, 2, 3].map((side) => new RoundedBoxGeometry(0.94, 0.14, DEEP, 2, 0.05).translate(0, 0.4, 0).rotateZ((side * Math.PI) / 2))

/** The same shape on every open square, or on some of them. */
export class Squares {
  readonly mesh: InstancedMesh
  private readonly spot = new Object3D()

  constructor(shape: BufferGeometry, material: Material, most: number) {
    this.mesh = new InstancedMesh(shape, material, most)
    this.mesh.count = 0
    this.mesh.frustumCulled = false
  }

  show(at: [x: number, y: number][]): void {
    at.forEach(([x, y], i) => {
      this.spot.position.set(x, y, 0)
      this.spot.updateMatrix()
      this.mesh.setMatrixAt(i, this.spot.matrix)
    })
    this.mesh.count = at.length
    this.mesh.instanceMatrix.needsUpdate = true
  }
}

const MOST = 24

/** Empty squares that still need a piece. The red light shines through them. */
export function lattice(): { bars: Squares; light: Squares } {
  const bar = (side: number) => new BoxGeometry(1.06, 0.07, 0.12).translate(0, 0.5, 0).rotateZ((side * Math.PI) / 2)
  const bars = new Squares(once('shelter-bars', () => mergeGeometries([0, 1, 2, 3].map(bar))), paint('#ffe3a3', 'cloth'), MOST)
  const light = new Squares(once('shelter-light', () => new PlaneGeometry(0.96, 0.96)), glass('#ffb98a', 0.34), MOST)
  light.mesh.renderOrder = 1
  return { bars, light }
}

/** Where the piece would go if he lets go now. */
export const ghost = (): Squares => {
  const squares = new Squares(once('shelter-light', () => new PlaneGeometry(0.96, 0.96)), glass('#9dffc0', 0.6), MOST)
  squares.mesh.renderOrder = 3
  return squares
}

/** Light that shoots through the holes, down at the garden. */
export class Beams {
  readonly squares: Squares
  private readonly material = new MeshBasicMaterial({ color: '#ffb066', transparent: true, opacity: 0, depthWrite: false })
  private left = 0

  constructor() {
    this.squares = new Squares(once('shelter-beam', beamShape), this.material, MOST)
    this.squares.mesh.renderOrder = 6
    this.squares.mesh.visible = false
  }

  shoot(at: [x: number, y: number][]): void {
    this.squares.show(at)
    this.left = 1
  }

  update(dt: number): void {
    this.left = Math.max(0, this.left - dt / 2.2)
    this.material.opacity = Math.min(1, this.left * 2) * 0.3
    this.squares.mesh.visible = this.left > 0
  }
}

/** Open at both ends, and leaning down. */
function beamShape(): BufferGeometry {
  const long = 5
  const shape = new CylinderGeometry(0.85, 0.66, long, 4, 1, true).rotateY(Math.PI / 4).translate(0, long / 2, 0).rotateX(Math.PI / 2)
  const p = shape.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - p.getZ(i) * 0.42)
  return shape
}

export function posts(): Mesh {
  return solid(once('shelter-post', () => new CylinderGeometry(0.09, 0.12, 1, 14).translate(0, -0.5, 0)), paint('#ffe3a3', 'cloth'))
}
