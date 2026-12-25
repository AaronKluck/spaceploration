import { Color, Group, IcosahedronGeometry, Mesh, MeshPhysicalMaterial, Object3D, SphereGeometry, TorusGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { rocketModel } from '../builder/rocketModel'
import { once } from '../core/once'
import { quality } from '../core/quality'
import { balloon } from '../world/balloon'
import { COLORS, paint, solid } from '../world/paint'
import { roughen } from '../world/terrain'

/** A blue ring around a ball of air in the color of that height. */
export function sampleModel(color: string): Group {
  const air = paint(color).clone()
  air.emissive.set(color)
  air.emissiveIntensity = 0.55
  air.roughness = 0.08
  const ring = solid(once('sample-ring', () => new TorusGeometry(0.4, 0.075, 18, 56)), paint('#0a8fb8'))
  const ball = solid(once('sample-ball', () => new SphereGeometry(0.27, 32, 24)), air)
  return new Group().add(ring, ball)
}

/** A thick, dark cloud, with acid dripping from it. */
export function stormModel(): Group {
  const cloth = once('storm-cloud', () => new MeshPhysicalMaterial({ color: '#54424f', roughness: 1, sheen: 1, sheenRoughness: 0.6, sheenColor: new Color('#b08aa0') }))
  const acid = once('storm-acid', () => {
    const m = paint('#b7d321').clone()
    m.emissive.set('#8fb000')
    m.emissiveIntensity = 0.6
    return m
  })
  const cloud = new Group().add(solid(once(`storm-puffs-${quality.light}`, puffs), cloth))
  for (const [i, x] of [-0.26, 0.02, 0.28].entries()) {
    const drop = solid(once('storm-drop', () => new SphereGeometry(0.055, 14, 12).scale(0.8, 1.5, 0.8)), acid)
    drop.position.set(x, 0, 0.12)
    drop.userData.fall = i / 3
    cloud.add(drop)
  }
  return cloud
}

/** Round and heaped on top, flat below. The last number is the size. */
const PUFFS = [
  [-0.4, -0.08, 0, 0.17], [-0.22, -0.05, 0.12, 0.2], [0, -0.07, 0.16, 0.21], [0.22, -0.06, 0.1, 0.2], [0.4, -0.09, 0, 0.16],
  [-0.27, 0.12, 0, 0.19], [-0.07, 0.15, 0.1, 0.2], [0.14, 0.12, 0.08, 0.2], [0.29, 0.09, 0, 0.17], [-0.12, 0.28, 0, 0.16], [0.08, 0.27, 0.02, 0.17], [0, 0.05, -0.12, 0.3],
]
const puffs = () =>
  mergeGeometries(PUFFS.map(([x, y, z, r], i) => roughen(new IcosahedronGeometry(r, quality.light ? 2 : 8), 0.035, 9, i * 3).translate(x, y, z)))

/** Drops grow, fall, and start again. */
export function drip(storm: Object3D, time: number): void {
  for (const drop of storm.children) {
    if (drop.userData.fall === undefined) continue
    const t = (time * 0.7 + drop.userData.fall) % 1
    drop.position.y = -0.24 - Math.max(0, t - 0.35) ** 2 * 1.1
    drop.scale.setScalar(Math.min(1, t * 3.5) * (1 - Math.max(0, t - 0.85) / 0.15))
  }
}

/** His ship, hanging from a yellow balloon of its own. */
export function shipModel(): Group {
  const { group: ship, height } = rocketModel({ stack: ['engine', 'cabin'], left: false, right: false, fins: true })
  ship.scale.setScalar(0.52)
  ship.position.y = -height * 0.52
  const { group } = balloon(ship, COLORS.yellow)
  group.position.y = -0.18
  return new Group().add(group)
}

/** A copy of the robot's paint that can glow red when it gets too hot. */
export function glowWhenHot(robot: Object3D): (heat: number) => void {
  const paints: MeshPhysicalMaterial[] = []
  robot.traverse((o) => {
    if (!(o instanceof Mesh) || (o.material as MeshPhysicalMaterial).emissiveIntensity > 1) return
    o.material = (o.material as MeshPhysicalMaterial).clone()
    o.material.emissive.set('#ff2a00')
    o.material.emissiveIntensity = 0
    paints.push(o.material)
  })
  return (heat) => paints.forEach((p) => (p.emissiveIntensity = heat))
}
