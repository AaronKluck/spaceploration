import { CylinderGeometry, Group, SphereGeometry, TorusGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { COLORS, drum, paint, solid } from './paint'

const WHEELS = [-0.17, 0, 0.17]

/** A little six-wheeled robot, about 0.9 tall, standing on y = 0. It goes where people cannot. */
export function robot(): Group {
  const g = new Group()
  const steel = paint(COLORS.steel, 'metal')
  g.add(
    solid(new RoundedBoxGeometry(0.4, 0.2, 0.4, 5, 0.05).translate(0, 0.29, 0), paint('#c4862a', 'foil')),
    solid(drum(0.17, 0.38, 0.43), COLORS.white),
    solid(new CylinderGeometry(0.035, 0.045, 0.24, 20).translate(0, 0.53, 0), steel),
    solid(new RoundedBoxGeometry(0.38, 0.22, 0.2, 5, 0.07).translate(0, 0.73, 0), COLORS.white),
    solid(new RoundedBoxGeometry(0.12, 0.05, 0.02, 3, 0.01).translate(0, 0.29, 0.205), COLORS.red),
    solid(new CylinderGeometry(0.008, 0.008, 0.14, 8).translate(0.13, 0.9, 0), steel),
    solid(new SphereGeometry(0.026, 16, 12).translate(0.13, 0.98, 0), COLORS.red),
    solid(mergeGeometries([-1, 1].map((side) => eye(side, 0.062, 0.1))), COLORS.dark),
    solid(mergeGeometries([-1, 1].map((side) => eye(side, 0.034, 0.125))), glowingEyes()),
  )
  for (const side of [-1, 1]) g.add(...wheels(side), arm(side))
  return g
}

const eye = (side: number, size: number, z: number) => new SphereGeometry(size, 24, 16).scale(1, 1, 0.5).translate(side * 0.09, 0.735, z)

function glowingEyes() {
  const glow = paint('#7fe9ff').clone()
  glow.emissive.set('#35c8ee')
  glow.emissiveIntensity = 1.4
  return glow
}

function wheels(side: number) {
  const tires = WHEELS.map((z) => new TorusGeometry(0.062, 0.03, 12, 28).rotateY(Math.PI / 2).translate(side * 0.25, 0.092, z))
  const hubs = WHEELS.map((z) => new CylinderGeometry(0.05, 0.05, 0.05, 24).rotateZ(Math.PI / 2).translate(side * 0.25, 0.092, z).toNonIndexed())
  const beam = new RoundedBoxGeometry(0.03, 0.04, 0.4, 2, 0.01).translate(side * 0.215, 0.18, 0)
  return [solid(mergeGeometries(tires), paint(COLORS.dark, 'cloth')), solid(mergeGeometries([...hubs, beam]), paint(COLORS.metal, 'metal'))]
}

/** An arm with a drill at the end. */
function arm(side: number): Group {
  const g = new Group()
  g.add(
    solid(new CylinderGeometry(0.022, 0.022, 0.22, 14).translate(0, -0.11, 0), paint(COLORS.metal, 'metal')),
    solid(new SphereGeometry(0.04, 18, 14), COLORS.blue),
    solid(new CylinderGeometry(0.04, 0.004, 0.11, 16).translate(0, -0.27, 0), paint(COLORS.yellow, 'metal')),
  )
  g.position.set(side * 0.24, 0.37, 0.12)
  g.rotation.set(-0.75, 0, side * 0.35)
  return g
}
