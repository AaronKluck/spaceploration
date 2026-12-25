import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshPhysicalMaterial, Shape, SphereGeometry, TorusGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { COLORS, drum, paint, solid } from './paint'

const WHEEL = 0.1
const AXLES = [-0.27, 0, 0.27]

/** A Mars rover, about 0.8 long, standing on y = 0 and looking along +z. A solar one has wings that catch sunlight, like Spirit and Opportunity. */
export interface Rover {
  group: Group
  head: Group
  /** The body without the wheels, for bouncing. */
  body: Group
  wheels: Mesh[]
  eyes: MeshPhysicalMaterial
}

export function rover(solar = false): Rover {
  const group = new Group()
  const body = new Group()
  const head = new Group()
  const steel = paint(COLORS.steel, 'metal')
  const eyes = paint('#7fe9ff').clone()
  eyes.emissive.set('#35c8ee')
  const dish = solid(drum(0.075, 0.41, 0.44), steel)
  dish.position.set(0.13, 0, -0.17)
  body.add(
    solid(new RoundedBoxGeometry(0.4, 0.16, 0.56, 5, 0.04).translate(0, 0.29, 0), paint('#c4862a', 'foil')),
    solid(new RoundedBoxGeometry(0.46, 0.04, 0.62, 4, 0.018).translate(0, 0.39, 0), COLORS.white),
    ...(solar ? solarWings() : powerBox()),
    solid(arrow(), COLORS.red),
    dish,
    solid(new CylinderGeometry(0.024, 0.03, 0.28, 18).translate(-0.1, 0.53, 0.2), steel),
    ...arm(),
  )
  head.position.set(-0.1, 0.72, 0.2)
  head.add(
    solid(new RoundedBoxGeometry(0.3, 0.15, 0.15, 5, 0.045), COLORS.white),
    solid(mergeGeometries([-1, 1].map((side) => eye(side, 0.054, 0.07))), COLORS.dark),
    solid(mergeGeometries([-1, 1].map((side) => eye(side, 0.032, 0.093))), eyes),
  )
  body.add(head)
  const wheels: Mesh[] = []
  for (const side of [-1, 1]) {
    for (const z of AXLES) {
      const wheel = new Mesh(wheelShape(), paint(COLORS.dark, 'metal'))
      wheel.castShadow = true
      wheel.position.set(side * 0.28, WHEEL, z)
      wheels.push(wheel)
    }
    group.add(solid(beams(side), steel))
  }
  group.add(body, ...wheels)
  return { group, head, body, wheels, eyes }
}

/** The box at the back that makes its electricity. */
const powerBox = (): Mesh[] => [
  solid(new RoundedBoxGeometry(0.24, 0.17, 0.17, 4, 0.03).rotateX(0.5).translate(0, 0.4, -0.36), COLORS.dark),
  solid(mergeGeometries([-0.08, 0, 0.08].map((x) => new BoxGeometry(0.014, 0.19, 0.19).rotateX(0.5).translate(x, 0.41, -0.37))), paint(COLORS.steel, 'metal')),
]

/** Blue solar panels on both sides and at the back, with thin silver lines. */
function solarWings(): Mesh[] {
  const panels = [[-0.335, -0.02, 0.21, 0.5], [0.335, -0.02, 0.21, 0.5], [0, -0.4, 0.46, 0.17]]
  const blue = panels.map(([x, z, w, d]) => new RoundedBoxGeometry(w, 0.02, d, 2, 0.008).translate(x, 0.4, z))
  const lines = panels.flatMap(([x, z, w, d]) => [
    new BoxGeometry(0.008, 0.004, d).translate(x, 0.412, z),
    ...[-1, 0, 1].map((i) => new BoxGeometry(w, 0.004, 0.008).translate(x, 0.412, z + (i * d) / 4)),
  ])
  return [solid(mergeGeometries(blue), '#1d3f9e'), solid(mergeGeometries(lines), paint('#c9d4ea', 'metal'))]
}

const eye = (side: number, size: number, z: number) => new SphereGeometry(size, 24, 16).scale(1, 1, 0.5).translate(side * 0.075, 0, z)

/** Shows from above which way it goes. */
function arrow(): ExtrudeGeometry {
  const s = new Shape()
  s.moveTo(0, 0.12)
  s.lineTo(0.13, -0.03)
  s.lineTo(0.05, -0.03)
  s.lineTo(0.05, -0.14)
  s.lineTo(-0.05, -0.14)
  s.lineTo(-0.05, -0.03)
  s.lineTo(-0.13, -0.03)
  return new ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0.08, 0.424, 0.12)
}

/** A tire with treads, so we can see it turn. */
function wheelShape() {
  const tire = new CylinderGeometry(WHEEL, WHEEL, 0.1, 24).rotateZ(Math.PI / 2).toNonIndexed()
  const rim = new TorusGeometry(WHEEL * 0.72, 0.012, 6, 20).rotateY(Math.PI / 2).translate(0.05, 0, 0).toNonIndexed()
  const treads = Array.from({ length: 10 }, (_, i) =>
    new BoxGeometry(0.104, 0.018, 0.024).translate(0, WHEEL, 0).rotateX((i / 10) * Math.PI * 2).toNonIndexed(),
  )
  return mergeGeometries([tire, rim, rim.clone().translate(-0.1, 0, 0), ...treads])
}

/** The legs that hold the three wheels on one side. */
const beams = (side: number) =>
  mergeGeometries([
    new RoundedBoxGeometry(0.03, 0.035, 0.34, 2, 0.01).rotateX(0.32).translate(side * 0.215, 0.2, 0.13),
    new RoundedBoxGeometry(0.03, 0.035, 0.32, 2, 0.01).rotateX(-0.32).translate(side * 0.215, 0.2, -0.13),
  ])

function arm(): Mesh[] {
  const steel = paint(COLORS.metal, 'metal')
  return [
    solid(new CylinderGeometry(0.02, 0.02, 0.2, 12).rotateX(0.9).translate(0.13, 0.33, 0.36), steel),
    solid(new CylinderGeometry(0.018, 0.018, 0.18, 12).rotateX(-0.5).translate(0.13, 0.3, 0.42), steel),
    solid(new CylinderGeometry(0.045, 0.045, 0.09, 18).translate(0.13, 0.2, 0.46), COLORS.blue),
  ]
}
