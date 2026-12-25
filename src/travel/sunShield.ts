import { BoxGeometry, CylinderGeometry, Group } from 'three'
import { COLORS, paint, solid } from '../world/paint'

/** A small robot behind a curved shield, like NASA's MESSENGER. It floats beside a world of radius 1, on the side of the Sun. */
export function sunShield(): Group {
  const group = new Group()
  group.add(
    solid(new CylinderGeometry(0.42, 0.42, 0.62, 32, 1, true, -1, 2).translate(0, 0, -0.2), COLORS.white),
    solid(new BoxGeometry(0.3, 0.36, 0.24).translate(0, 0, -0.08), paint('#c4862a', 'foil')),
    solid(new BoxGeometry(0.7, 0.03, 0.03).translate(0, 0, -0.1), paint(COLORS.metal, 'metal')),
    ...[-0.52, 0.52].map((x) => solid(new BoxGeometry(0.34, 0.24, 0.02).translate(x, 0, -0.1), COLORS.blue)),
  )
  group.scale.setScalar(1.35)
  group.position.set(-1.5, -0.5, 0.6)
  // The shield faces the Sun, but a little toward us too, so that he can see it.
  group.rotation.set(0.15, -0.95, 0.1)
  return group
}
