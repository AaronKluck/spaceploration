import { CylinderGeometry, Group, SphereGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { COLORS, drum, paint, solid } from '../world/paint'

/** A long, thin robot with a hot nose, melting its way down into a world of radius 1. So far, this is only an idea. */
export function meltProbe(): Group {
  const legs = [0, 1, 2].map((i) => new CylinderGeometry(0.02, 0.02, 0.62, 8).rotateZ(0.6).translate(0.36, 0.2, 0).rotateY((i * Math.PI * 2) / 3 + 0.5))
  const group = meltRobot().add(solid(mergeGeometries(legs), paint(COLORS.steel, 'metal')), solid(new CylinderGeometry(0.34, 0.4, 0.05, 32), '#dff4ff'))
  group.scale.setScalar(1.15)
  // On top, and a little toward us.
  group.position.set(0, 0.93, 0.25)
  group.rotation.x = 0.2
  return group
}

/** Only the robot, about 1 tall, with its nose at the bottom. */
export function meltRobot(): Group {
  const hot = paint('#ff8a3c').clone()
  hot.emissive.set('#ff4a00')
  hot.emissiveIntensity = 1.3
  return new Group().add(
    solid(drum(0.15, 0.1, 0.8), COLORS.white),
    solid(drum(0.155, 0.56, 0.64), COLORS.red),
    solid(new SphereGeometry(0.15, 28, 20).translate(0, 0.8, 0), paint(COLORS.metal, 'metal')),
    solid(new CylinderGeometry(0.15, 0.04, 0.16, 28).translate(0, 0.03, 0), hot),
  )
}
