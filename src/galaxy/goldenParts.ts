import { CapsuleGeometry, CircleGeometry, CylinderGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, SphereGeometry, TorusGeometry, type BufferGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { quality } from '../core/quality'
import { once } from '../core/once'
import { drum, paint, solid } from '../world/paint'

/** The parts of the golden station. It looks the same from space and from its deck, because both are built from these. */
const GOLD = '#f2bb4e'
export const gold = () => paint(GOLD, 'metal')
const PLATES = 36

export interface Ring {
  group: Group
  /** From 0, dark, to 1. More than 1 is a flash. */
  lamps(power: number): void
}

/** The big ring that catches the light of the glowing gas. Its radius is 1, and it looks along z. */
export function ring(): Ring {
  const group = new Group()
  const round = solid(once('golden-ring', () => mergeGeometries([new TorusGeometry(1, 0.022, 10, 120), new TorusGeometry(1.1, 0.012, 8, 120)])), gold())
  const plates = new InstancedMesh(once('golden-plate', () => new RoundedBoxGeometry(0.13, 0.05, 0.18, 2, 0.012)), paint('#dc9d38', 'metal'), PLATES)
  const glow = new MeshBasicMaterial({ color: '#fff0b8', toneMapped: false })
  const lamps = new InstancedMesh(once('golden-lamp', () => new SphereGeometry(0.02, 12, 8)), glow, PLATES)
  const one = new Object3D()
  for (let i = 0; i < PLATES; i++) {
    const put = (mesh: InstancedMesh, far: number, turn: number): void => {
      const angle = ((i + turn) / PLATES) * Math.PI * 2
      one.position.set(Math.sin(angle) * far, Math.cos(angle) * far, 0)
      one.rotation.set(0, 0, -angle)
      one.updateMatrix()
      mesh.setMatrixAt(i, one.matrix)
    }
    put(plates, 1.055, 0)
    put(lamps, 0.965, 0.5)
  }
  group.add(round, plates, lamps)
  return { group, lamps: (power) => void glow.color.set('#ffd98a').multiplyScalar(0.25 + power) }
}

/** The floor, made of the same tiles he walks on in the puzzle. `far` is how many tiles it goes out from the middle. */
export function deck(far: number, gap: number): Group {
  const spots: [number, number][] = []
  for (let x = -far; x <= far; x++) for (let z = -far; z <= far; z++) if (Math.hypot(x, z) <= far + 0.3) spots.push([x * gap, z * gap])
  const size = gap * 0.93
  const tile = once(`golden-tile-${gap}`, () => new RoundedBoxGeometry(size, size * 0.17, size, quality.light ? 2 : 4, size * 0.06).translate(0, -size * 0.085, 0))
  const tiles = new InstancedMesh(tile, paint('#5a6391', 'frost'), spots.length)
  tiles.receiveShadow = true
  const one = new Object3D()
  spots.forEach(([x, z], i) => {
    one.position.set(x, 0, z)
    one.updateMatrix()
    tiles.setMatrixAt(i, one.matrix)
  })
  const wide = (far + 0.62) * gap
  // A golden dish under the tiles, that gets smaller toward its foot.
  const dish = solid(new CylinderGeometry(wide, wide * 0.3, wide * 0.34, 48, 1).translate(0, -wide * 0.17 - size * 0.16, 0), gold())
  const rim = solid(new TorusGeometry(wide, size * 0.07, 8, 80).rotateX(Math.PI / 2).translate(0, -size * 0.12, 0), gold())
  return new Group().add(tiles, dish, rim)
}

/** A clock for somebody who counts to seven. Its radius is 1, and it looks along z. */
export function clockFace(): { group: Group; turn(angle: number): void } {
  const face = new Mesh(once('golden-face', () => new CircleGeometry(0.88, 40).translate(0, 0, 0.09)), paint('#1d2350'))
  const rimmed = solid(once('golden-clock', () => mergeGeometries([new TorusGeometry(0.93, 0.12, 12, 48), new CylinderGeometry(0.93, 0.93, 0.14, 40).rotateX(Math.PI / 2)].map((part) => part.toNonIndexed()))), gold())
  const marks = Array.from({ length: 7 }, (_, i) => new SphereGeometry(i ? 0.07 : 0.12, 12, 8).scale(1, 1, 0.4).translate(0, 0.7, 0.11).rotateZ((-i / 7) * Math.PI * 2))
  const white = new MeshBasicMaterial({ color: '#ffe9b0', toneMapped: false })
  const hand = (long: number, wide: number, z: number): Mesh => new Mesh(new CapsuleGeometry(wide, long, 4, 10).translate(0, long / 2, z), white)
  const [big, small] = [hand(0.52, 0.055, 0.15), hand(0.28, 0.08, 0.13)]
  const group = new Group().add(rimmed, face, new Mesh(once('golden-marks', () => mergeGeometries(marks)), white), big, small)
  return {
    group,
    turn(angle) {
      big.rotation.z = -angle
      small.rotation.z = -angle / 7
    },
  }
}

/** Legs that come together at the top, 1 high. */
export const tripod = (wide: number): Mesh => {
  const legs: BufferGeometry[] = [0, 1, 2].map((i) => {
    const angle = (i / 3) * Math.PI * 2 + Math.PI / 6
    const lean = Math.atan(wide)
    return new CylinderGeometry(0.025, 0.035, Math.hypot(1, wide), 10).rotateZ(lean).translate(wide / 2, 0.5, 0).rotateY(angle)
  })
  return solid(mergeGeometries([...legs, drum(0.07, 0.96, 1.04, 0.02)].map((part) => (part.index ? part.toNonIndexed() : part))), gold())
}
