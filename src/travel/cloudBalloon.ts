import { CylinderGeometry, Group, SphereGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { COLORS, drum, paint, solid } from '../world/paint'
import { VEIL_SIZE } from '../world/veil'

/** A balloon with a small cabin under it, floating over a world of radius 1. */
export function cloudBalloon(): Group {
  const ropes = [-1, 1].map((side) => new CylinderGeometry(0.006, 0.006, 0.2, 6).rotateZ(side * 0.35).translate(side * 0.07, 0.17, 0))
  const balloon = new Group().add(
    solid(new SphereGeometry(0.2, 32, 24).scale(1, 0.92, 1).translate(0, 0.42, 0), COLORS.white),
    solid(drum(0.205, 0.39, 0.45), COLORS.red),
    solid(mergeGeometries(ropes), paint(COLORS.metal, 'metal')),
    solid(drum(0.08, 0, 0.09), COLORS.yellow),
  )
  balloon.scale.setScalar(1.4)
  balloon.position.y = VEIL_SIZE + 0.04
  const group = new Group().add(balloon)
  // Partway down from the pole, so it circles the world as the world turns.
  group.rotation.z = 0.6
  return group
}
