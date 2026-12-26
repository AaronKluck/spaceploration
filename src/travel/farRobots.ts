import { BoxGeometry, CylinderGeometry, DoubleSide, Group, SphereGeometry, type MeshPhysicalMaterial } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ROBOT_LINES } from '../content/lines'
import { once } from '../core/once'
import { newHorizons } from '../minigames/flybyModels'
import { COLORS, drum, paint, solid } from '../world/paint'
import { fromSun, type RealWorld } from './bodies'
import { portraits } from './closeUps'

/**
 * Robots past Pluto, for the real map. He hears them with his giant dish. All three were still calling home in 2026, and
 * how far they are is from 25 December 2026: https://ssd.jpl.nasa.gov/horizons/
 * They fly off in three different directions, but here they are in one line, like the planets.
 */
export const FAR_ROBOTS: RealWorld[] = [
  // https://science.nasa.gov/mission/new-horizons/
  { id: 'newHorizons', name: 'New Horizons', time: 'More than 20 years', at: fromSun(66.4, 0.004), hello: ROBOT_LINES.newHorizons },
  // https://science.nasa.gov/mission/voyager/where-are-voyager-1-and-voyager-2-now/
  { id: 'voyager2', name: 'Voyager 2', time: 'More than 49 years', at: fromSun(144.8, -0.002), hello: ROBOT_LINES.voyager2 },
  { id: 'voyager1', name: 'Voyager 1', time: 'More than 49 years', at: fromSun(172.7, 0.002), hello: ROBOT_LINES.voyager1 },
]

/** A picture of each one, by id. Like `closeUps`, it must be called while the screen is dark. */
export const robotPictures = (): Map<string, string> =>
  once('robot-pictures', () => portraits(FAR_ROBOTS.map(({ id }) => ({ id, model: id === 'newHorizons' ? horizons : voyager }))))

function horizons(): Group {
  const robot = newHorizons()
  robot.scale.setScalar(1.9)
  robot.rotation.set(0.75, 0.5, 0)
  return new Group().add(robot)
}

const bowlPaint = (): MeshPhysicalMaterial =>
  once('bowl-paint', () => {
    const m = paint(COLORS.white).clone()
    m.side = DoubleSide
    return m
  })

/** Open at the top. `wide` is from its middle to its edge. */
const bowl = (wide: number) => new SphereGeometry(wide / Math.sin(0.95), 40, 14, 0, Math.PI * 2, 0, 0.95).rotateX(Math.PI).translate(0, wide / Math.sin(0.95), 0)

/** Three thin legs that hold something up in the middle of a bowl. */
const legs = (wide: number, high: number) => [0, 1, 2].map((i) => new CylinderGeometry(0.014, 0.014, Math.hypot(wide, high), 6).rotateZ(Math.atan2(wide, high)).translate(wide / 2, high / 2, 0).rotateY((i * Math.PI * 2) / 3))

/** A big dish, a box with gold foil, and three long arms. Both Voyagers look the same: https://science.nasa.gov/mission/voyager/spacecraft/ */
function voyager(): Group {
  const robot = new Group().add(
    solid(bowl(0.62), bowlPaint()),
    solid(mergeGeometries(legs(0.4, 0.55).map((leg) => leg.translate(0, 0.08, 0))), paint(COLORS.metal, 'metal')),
    solid(new CylinderGeometry(0.11, 0.07, 0.1, 20).translate(0, 0.62, 0), COLORS.white),
    solid(new CylinderGeometry(0.3, 0.3, 0.2, 10).translate(0, -0.12, 0), paint('#c4862a', 'foil')),
    solid(mergeGeometries([new CylinderGeometry(0.02, 0.02, 1.1, 8).rotateZ(Math.PI / 2).translate(0.75, -0.14, 0), new CylinderGeometry(0.016, 0.016, 1.2, 8).rotateZ(Math.PI / 2).translate(-0.8, -0.14, 0)]), paint(COLORS.steel, 'metal')),
    solid(new CylinderGeometry(0.09, 0.09, 0.42, 16).rotateZ(Math.PI / 2).translate(-0.95, -0.14, 0), COLORS.dark),
    solid(new BoxGeometry(0.2, 0.24, 0.2).translate(1.2, -0.14, 0), COLORS.blue),
  )
  robot.rotation.set(0.7, 0.25, 0.3)
  return new Group().add(robot)
}

/** A giant dish on a world of radius 1, looking out into space. */
export function giantDish(): Group {
  const dish = new Group().add(
    solid(bowl(0.5), bowlPaint()),
    solid(mergeGeometries(legs(0.36, 0.42).map((leg) => leg.translate(0, 0.08, 0))), paint(COLORS.steel, 'metal')),
    solid(new SphereGeometry(0.07, 18, 12).translate(0, 0.5, 0), COLORS.red),
  )
  dish.position.y = 0.4
  dish.rotation.set(0.75, 0, -0.35)
  const group = new Group().add(solid(drum(0.2, -0.1, 0.12), COLORS.white), solid(new CylinderGeometry(0.07, 0.13, 0.34, 20).translate(0, 0.27, 0), paint(COLORS.steel, 'metal')), dish)
  // On top, and a little toward us.
  group.position.set(0, 0.95, 0.2)
  group.rotation.x = 0.15
  return group
}
