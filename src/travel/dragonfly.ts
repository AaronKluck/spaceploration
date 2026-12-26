import { BoxGeometry, CylinderGeometry, Group, SphereGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { COLORS, paint, solid } from '../world/paint'
import { VEIL_SIZE } from '../world/veil'

/** The flying robot that NASA is building for Titan, with its eight pairs of blades. It hovers above a world of radius 1. */
export function dragonfly(): Group {
  const corners = [-1, 1].flatMap((x) => [-1, 1].map((z) => [x * 0.42, z * 0.3] as const))
  const arms = corners.map(([x, z]) => new CylinderGeometry(0.018, 0.018, 0.26, 10).translate(x, 0.2, z))
  const beams = [-0.3, 0.3].map((z) => new BoxGeometry(0.9, 0.03, 0.03).translate(0, 0.14, z))
  // Two blades on each arm, one above the other, at both ends of it.
  const blades = corners.flatMap(([x, z], i) => [0.32, 0.08].map((y, j) => new BoxGeometry(0.46, 0.012, 0.045).rotateY(i * 0.8 + j * 1.5).translate(x, y, z)))
  const group = new Group().add(
    solid(new BoxGeometry(0.62, 0.18, 0.3).translate(0, 0.12, 0), COLORS.white),
    solid(new SphereGeometry(0.11, 24, 16).translate(0.33, 0.14, 0), paint('#c4862a', 'foil')),
    solid(mergeGeometries([...arms, ...beams].map((g) => g.toNonIndexed())), paint(COLORS.metal, 'metal')),
    solid(mergeGeometries(blades), COLORS.dark),
    solid(mergeGeometries([-0.17, 0.17].map((z) => new BoxGeometry(0.7, 0.035, 0.06).translate(0, -0.12, z))), paint(COLORS.steel, 'metal')),
  )
  group.scale.setScalar(1.15)
  group.position.set(0, VEIL_SIZE + 0.24, 0.2)
  group.rotation.set(0.45, 0.4, 0)
  return group
}
