import { BoxGeometry, CylinderGeometry, Group, MathUtils, RingGeometry, SphereGeometry, TorusGeometry, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { PlaceId, World } from '../content/places'
import { once } from '../core/once'
import { COLORS, drum, paint, solid } from '../world/paint'
import { planet } from '../world/planets'
import { heightAt, stones, terrain, type Terrain } from '../world/terrain'
import { worlds } from '../world/worlds'

const GOLD = '#c4862a'
export const RING = 2.3
const CRATERS = [[-6, -4, 1.8], [6.5, -7, 2.6], [-11, -14, 3.6], [13, -16, 3], [5.4, 3.6, 0.8], [-5, 3.4, 0.7], [0, -22, 4.4], [-24, -34, 7], [21, -30, 5]]
const HILLS = [[-24, -52, 6, 11], [-4, -84, 9, 17], [22, -70, 8, 13], [48, -54, 7, 14], [76, -40, 8, 14], [-58, -50, 8, 14]]

/** Far behind the last of the ground, so the horizon covers the bottom of a big planet. */
const NEIGHBOR = { x: 132, xOnTallScreen: 78, y: 40, z: -550, grow: 5.5 }
/** Where the camera is, for the sky. The sky moves along with the camera, because it is so far away. */
export const EYE = new Vector3(0, 20, 52)

/** Half of how deep the flat strip below the cliff is, from front to back. */
const STRIP = 3

/** Eight flat sides, one of them facing us. */
const eightSided = (top: number, bottom: number, tall: number, y: number): BufferGeometry =>
  new CylinderGeometry(top, bottom, tall, 8).toNonIndexed().rotateY(Math.PI / 8).translate(0, y, 0)

/** A lander like the ones that flew to the Moon: gold foil below, a white cabin on top. */
export function landerModel(): Group {
  const g = new Group()
  const foil = eightSided(1.02, 1.02, 0.62, 1.05)
  foil.computeVertexNormals()
  const cabin = eightSided(0.6, 0.82, 0.8, 1.8)
  cabin.computeVertexNormals()
  const bell = once('lander-bell', () => new CylinderGeometry(0.16, 0.42, 0.42, 40, 1, true).translate(0, 0.58, 0))
  g.add(
    solid(foil, paint(GOLD, 'foil')),
    solid(cabin, COLORS.white),
    solid(mergeGeometries([drum(1.06, 1.34, 1.42), drum(1.06, 0.7, 0.78), drum(0.62, 2.18, 2.26), drum(0.22, 2.52, 2.62)]), paint(COLORS.metal, 'metal')),
    solid(new SphereGeometry(0.58, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1).translate(0, 2.24, 0), COLORS.white),
    solid(bell, paint('#5a5f6b', 'metal')),
    solid(new TorusGeometry(0.24, 0.045, 14, 48).rotateX(-0.25).translate(0, 1.84, 0.655), paint(COLORS.metal, 'metal')),
    solid(new SphereGeometry(0.23, 28, 18).scale(1, 1, 0.35).rotateX(-0.25).translate(0, 1.84, 0.64), once('lander-window', () => {
      const glass = paint(COLORS.blue).clone()
      glass.color.set('#0f4f86')
      glass.emissive.set('#1d6fa8')
      glass.emissiveIntensity = 0.35
      glass.roughness = 0.04
      return glass
    })),
    solid(new BoxGeometry(0.5, 0.05, 0.02).rotateX(-0.25).translate(0, 1.5, 0.735), COLORS.red),
  )
  for (let i = 0; i < 4; i++) g.add(leg((i + 0.5) * (Math.PI / 2)))
  return g
}

function leg(turn: number): Group {
  const g = new Group()
  const strut = (x: number, y: number, z: number, tall: number, thick: number, lean: number): BufferGeometry =>
    new CylinderGeometry(thick, thick, tall, 14).rotateZ(lean).translate(x, y, z)
  g.add(
    solid(mergeGeometries([strut(1.22, 0.64, 0, 1.22, 0.05, 0.5), strut(1.12, 0.52, 0.16, 0.85, 0.025, 1.0), strut(1.12, 0.52, -0.16, 0.85, 0.025, 1.0)]), paint(COLORS.steel, 'metal')),
    solid(strut(1.02, 0.98, 0, 0.5, 0.075, 0.5), paint(GOLD, 'foil')),
    solid(drum(0.27, 0, 0.09, 0.03).translate(1.5, 0, 0), paint(COLORS.metal, 'metal')),
  )
  g.rotation.y = turn
  return g
}

/** Cratered ground with hills far away, and a flat strip for the cliff to stand on. Built once for each world. */
export const ground = (id: PlaceId, world: World): Group => once(`ground-${id}`, () => makeGround(world))

function makeGround({ ground: soil, rock }: World): Group {
  const land: Terrain = {
    soil,
    rock,
    craters: CRATERS.map(([x, z, r]) => ({ x, z, r })).filter(({ z, r }) => Math.abs(z) > r * 1.9 + STRIP),
    hills: (x, z) => HILLS.reduce((sum, [hx, hz, tall, wide]) => sum + tall * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / wide ** 2), 0),
    flat: 8,
    width: 420,
  }
  const g = new Group()
  const rocks = stones(260, rock, (at) => {
    const r = 3.7 + Math.random() ** 1.7 * 40
    const a = Math.random() * Math.PI * 2
    at.set(Math.cos(a) * r, 0, Math.sin(a) * r)
    at.z += Math.sign(at.z) * STRIP
    at.y = heightAt(land, at.x, at.z)
  })
  g.add(terrain(land), rocks)
  return g
}

/** Another world in the sky. */
export function neighbor({ world, size, tipped = 0.5 }: NonNullable<World['inSky']>): Group {
  const { group } = planet(world)
  group.scale.setScalar(size * NEIGHBOR.grow)
  // Moons go around in the same flat circle as the rings, so from there the rings are only a thin line.
  if (worlds[world].lean) group.rotation.y *= 0.06
  const x = innerWidth < innerHeight ? NEIGHBOR.xOnTallScreen : NEIGHBOR.x
  group.position.set(x, NEIGHBOR.y, NEIGHBOR.z)
  if (world === 'saturn') showRings(group, tipped)
  return group
}

/**
 * Most of Saturn's moons go around right beside its rings, so from there the rings are just a thin line.
 * At exactly 0 degrees there would be nothing to see.
 */
function showRings(group: Group, degrees: number): void {
  const away = group.position.clone().sub(EYE).normalize()
  const pole = new Vector3(0, 1, 0).applyQuaternion(group.quaternion)
  pole.addScaledVector(away, -pole.dot(away)).normalize().addScaledVector(away, -Math.tan(MathUtils.degToRad(degrees)))
  group.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), pole.normalize())
}

/** A painted ring with small lights around it. */
export const landingRing = (): Group => once('landing-ring', makeRing)

function makeRing(): Group {
  const g = new Group()
  const stripe = solid(new RingGeometry(RING - 0.09, RING + 0.09, 96).rotateX(-Math.PI / 2).translate(0, 0.03, 0), COLORS.yellow)
  stripe.castShadow = false
  const spots = Array.from({ length: 8 }, (_, i) => new Vector3().setFromCylindricalCoords(RING, MathUtils.degToRad(i * 45), 0))
  const lamp = paint(COLORS.yellow).clone()
  lamp.emissive.set('#ff9a1a')
  lamp.emissiveIntensity = 2.2
  g.add(
    stripe,
    solid(mergeGeometries(spots.map((s) => drum(0.12, 0, 0.09).translate(s.x, 0, s.z))), paint(COLORS.metal, 'metal')),
    solid(mergeGeometries(spots.map((s) => new SphereGeometry(0.07, 16, 12).translate(s.x, 0.11, s.z))), lamp),
  )
  return g
}
