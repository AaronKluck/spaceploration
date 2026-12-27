import {
  BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  Path,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { quality } from '../core/quality'
import { COLORS, paint, solid } from '../world/paint'
import { boulder } from '../world/terrain'
import { insideOf, rimOf, rowOf, type Board, type Kind, type Spot } from './rollBoard'

/** How deep the wheel is, in squares. Loose things roll along its middle. */
const DEEP = 0.8
/** Holes are in the back of the wheel. */
export const BACK = -DEEP / 2 + 0.1
export const GLOW = { box: '#2fb8ff', chimney: '#8fe04a', hot: '#ff6a12' }

/** The middle of a square, while the wheel stands the way it starts. */
export const placeOf = (size: number, spot: Spot, z = 0): Vector3 =>
  new Vector3((spot % size) - (size - 1) / 2, (size - 1) / 2 - rowOf(size, spot), z)

// ---------- The wheel ----------

/** The outline of all the squares together, all the way around. */
function outline(size: number): Vector2[] {
  const spots = insideOf(size)
  const ends = Array.from({ length: size }, (_, row) => {
    const x = spots.filter((spot) => rowOf(size, spot) === row).map((spot) => placeOf(size, spot).x)
    return { left: Math.min(...x) - 0.5, right: Math.max(...x) + 0.5, top: size / 2 - row }
  })
  const down = ends.flatMap(({ left, top }) => [new Vector2(left, top), new Vector2(left, top - 1)])
  const up = ends.flatMap(({ right, top }) => [new Vector2(right, top), new Vector2(right, top - 1)]).reverse()
  return [...down, ...up]
}

function frame(size: number): Group {
  const rim = rimOf(size) + 0.12
  const plate = new Shape().absarc(0, 0, rim, 0, Math.PI * 2)
  plate.holes.push(new Path(outline(size)))
  const front = new ExtrudeGeometry(plate, { depth: DEEP, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 48 }).translate(0, 0, -DEEP / 2)
  const bolts = Array.from({ length: 16 }, (_, i) => {
    const a = ((i + 0.5) / 16) * Math.PI * 2
    return new SphereGeometry(0.07, 12, 8).translate(Math.cos(a) * (rim + 0.02), Math.sin(a) * (rim + 0.02), DEEP / 2 + 0.14)
  })
  const knobs = [0, 1, 2, 3].map((i) => {
    const a = (i * Math.PI) / 2
    return new CylinderGeometry(0.17, 0.17, 0.62, 24).rotateZ(a).translate(-Math.sin(a) * (rim + 0.42), Math.cos(a) * (rim + 0.42), 0)
  })
  const back = solid(new CylinderGeometry(rim, rim, 0.1, 64).rotateX(Math.PI / 2).translate(0, 0, -DEEP / 2 - 0.06), paint('#17375a', 'cloth'))
  return new Group().add(
    solid(front, paint('#4f7396')),
    solid(new TorusGeometry(rim, 0.17, 16, 96), paint(COLORS.yellow)),
    solid(mergeGeometries(bolts), paint(COLORS.steel, 'metal')),
    solid(mergeGeometries(knobs), paint(COLORS.red)),
    back,
    tiles(size),
  )
}

/** A pale square behind every place where something can be, so that he can count them. */
function tiles(size: number): InstancedMesh {
  const spots = insideOf(size)
  const mesh = new InstancedMesh(new RoundedBoxGeometry(0.93, 0.93, 0.08, 2, 0.04), paint('#2f6390', 'cloth'), spots.length)
  const m = new Matrix4()
  spots.forEach((spot, i) => mesh.setMatrixAt(i, m.setPosition(placeOf(size, spot, -DEEP / 2 + 0.02))))
  mesh.receiveShadow = true
  return mesh
}

/** Metal blocks that never move. */
function blocks(size: number, walls: ReadonlySet<Spot>): InstancedMesh {
  const rivets = [-1, 1].flatMap((x) => [-1, 1].map((y) => new SphereGeometry(0.05, 10, 6).translate(x * 0.32, y * 0.32, DEEP / 2)))
  // Both kinds of shape must have the same layout to become one.
  const block = once('roll-block', () => mergeGeometries([new RoundedBoxGeometry(0.98, 0.98, DEEP, 3, 0.08).toNonIndexed(), ...rivets.map((r) => r.toNonIndexed())]))
  const mesh = new InstancedMesh(block, paint('#c3cedd', 'panels'), walls.size)
  const m = new Matrix4()
  ;[...walls].forEach((spot, i) => mesh.setMatrixAt(i, m.setPosition(placeOf(size, spot))))
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

const shine = (color: string, strength: number): MeshPhysicalMaterial =>
  once(`roll-glow-${color}-${strength}`, () => new MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: strength, roughness: 0.5 }))

/** A round hole. */
export const holeModel = (): Mesh => solid(once('roll-hole', () => new CylinderGeometry(0.42, 0.42, 0.05, 40).rotateX(Math.PI / 2)), paint('#050a14', 'cloth'))

/** The glowing edge of a hole. */
export const edgeModel = (color: string): Mesh => solid(once('roll-hole-edge', () => new TorusGeometry(0.4, 0.065, 12, 48)), shine(color, 1.1))

/** Glowing coals, to put into a hole. */
export function coalModel(): Mesh {
  const coals = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const [a, r] = [i * 1.05, i ? 0.22 : 0]
    return boulder(3).clone().scale(0.13, 0.13, 0.1).translate(Math.cos(a) * r, Math.sin(a) * r, 0.03)
  })
  return solid(once('roll-coals', () => mergeGeometries(coals)), shine('#ff4a08', 1.7))
}

/** The whole wheel, without the hot holes and the things that move. */
export function wheelModel({ size, walls, box, chimney }: Board): { group: Group; holes: Group[] } {
  const group = frame(size)
  if (walls.size) group.add(blocks(size, walls))
  const holes = [homeFor('diamond', GLOW.box, placeOf(size, box, BACK))]
  if (chimney !== undefined) holes.push(homeFor('bubble', GLOW.chimney, placeOf(size, chimney, BACK)))
  return { group: group.add(...holes), holes }
}

/** A hole with a small picture inside, which shows what belongs in it. */
function homeFor(kind: 'diamond' | 'bubble', color: string, at: Vector3): Group {
  const home = new Group().add(holeModel(), edgeModel(color), picture(kind, color))
  home.position.copy(at)
  return home
}

/** Flat and see-through, so that nobody takes it for a real one. */
function picture(kind: 'diamond' | 'bubble', color: string): Mesh {
  const mesh = new Mesh(kind === 'diamond' ? gem() : ball(), new MeshBasicMaterial({ color, transparent: true, opacity: 0.45, depthWrite: false }))
  mesh.scale.set(0.6, 0.6, 0.05)
  mesh.position.z = 0.05
  return mesh
}

// ---------- Loose things ----------

/** Cut like the diamond in a ring, seen from the side. */
const gem = (): BufferGeometry =>
  once('roll-gem', () => {
    const points = [[0.0001, -0.4], [0.4, 0.1], [0.24, 0.31], [0.0001, 0.31]].map(([x, y]) => new Vector2(x, y))
    const shape = new LatheGeometry(points, 8).rotateY(Math.PI / 8).toNonIndexed()
    shape.computeVertexNormals()
    return shape
  })
const ball = (): BufferGeometry => once('roll-ball', () => new SphereGeometry(0.4, 32, 24))

const gemMaterial = () =>
  once('roll-gem-paint', () => new MeshPhysicalMaterial({ color: '#c9f4ff', emissive: '#3fb6e8', emissiveIntensity: 0.55, roughness: 0.05, metalness: 0.1, clearcoat: 1, flatShading: true }))
const bubbleMaterial = () =>
  once('roll-bubble', () => new MeshPhysicalMaterial({ color: '#a6e84f', emissive: '#4d8a12', emissiveIntensity: 0.5, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.72 }))

/** A stinky bubble has eyes, and holds its nose. */
function bubble(): Group {
  const eyes = [-1, 1].map((side) => new SphereGeometry(0.055, 12, 8).translate(side * 0.13, 0.07, 0.37))
  const mouth = new TorusGeometry(0.09, 0.022, 8, 20, Math.PI).translate(0, -0.17, 0.37)
  const drops = [[0.3, 0.33, 0.07], [-0.34, 0.26, 0.05], [0.4, 0.14, 0.04]].map(([x, y, r]) => new SphereGeometry(r, 10, 8).translate(x, y, 0.05))
  return new Group().add(
    solid(ball(), bubbleMaterial()),
    solid(once('roll-face', () => mergeGeometries([...eyes, mouth])), paint('#1c3307')),
    solid(once('roll-drops', () => mergeGeometries(drops)), bubbleMaterial()),
  )
}

export function thingModel(kind: Kind): Group {
  if (kind === 'bubble') return bubble()
  if (kind === 'diamond') {
    const model = solid(gem(), gemMaterial())
    // Tipped toward us, to show the top.
    model.rotation.x = 0.3
    return new Group().add(model)
  }
  return new Group().add(rockModel())
}

const stone = (): BufferGeometry => once('roll-rock', () => boulder(quality.light ? 4 : 7).clone().scale(0.58, 0.55, 0.46))
export const rockModel = (): Mesh => solid(stone(), paint('#8a7466', 'rock'))

/** Shows where something would stop. */
export function ghostModel(kind: Kind): Mesh<BufferGeometry, MeshBasicMaterial> {
  const color = { diamond: '#c9f4ff', rock: '#c9b3a3', bubble: '#c4f57e' }[kind]
  const ghost = new Mesh(
    kind === 'diamond' ? gem() : kind === 'bubble' ? ball() : stone(),
    once(`roll-ghost-${kind}`, () => new MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: DoubleSide })),
  )
  ghost.renderOrder = 3
  return ghost
}

/** A red cross, for where something would be lost. */
export const crossModel = (): Mesh<BufferGeometry, MeshBasicMaterial> => {
  const bar = (turn: number) => new RoundedBoxGeometry(0.75, 0.16, 0.1, 2, 0.05).rotateZ(turn)
  return new Mesh(once('roll-cross', () => mergeGeometries([bar(Math.PI / 4), bar(-Math.PI / 4)])), once('roll-cross-paint', () => new MeshBasicMaterial({ color: '#ff3b2f', transparent: true })))
}

/** The long arm that lets the wheel down. It ends in a fork behind the hub. */
export function armModel(rim: number): Group {
  const long = 14
  const beam = new RoundedBoxGeometry(0.5, long, 0.24, 2, 0.06).translate(0, long / 2, -DEEP / 2 - 0.42)
  const steps = Array.from({ length: 10 }, (_, i) => new CylinderGeometry(0.07, 0.07, 0.9, 10).rotateZ(Math.PI / 2).translate(0, rim + 0.8 + i * 0.9, -DEEP / 2 - 0.4))
  const hub = new CylinderGeometry(0.6, 0.6, 0.3, 40).rotateX(Math.PI / 2).translate(0, 0, -DEEP / 2 - 0.34)
  return new Group().add(solid(beam, paint('#8b97a8', 'panels')), solid(mergeGeometries([hub, ...steps]), paint(COLORS.metal, 'metal')))
}
