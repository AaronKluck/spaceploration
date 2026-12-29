import { AdditiveBlending, CylinderGeometry, DoubleSide, Group, InstancedMesh, MathUtils, Mesh, MeshBasicMaterial, Object3D, OctahedronGeometry, PointLight, RingGeometry, SphereGeometry, Vector3 } from 'three'
import { calm } from '../core/engine'
import { once } from '../core/once'
import { paint, solid } from '../world/paint'
import { clockFace, deck, gold, ring } from './goldenParts'
import type { Painted } from './paintedPlanets'

const TRASH = 9

/**
 * The golden station from space: a ring that catches the light of the glowing gas, with a deck in its middle.
 * One clock hangs on a rope toward the black hole. When the black hole flashes, trash flies there, and all lamps shine.
 */
export function station(): Painted {
  const group = new Group()
  const catcher = ring()
  catcher.group.scale.setScalar(0.9)
  const floor = deck(3, 0.115)
  const arms = [-1, 1].map((side) => solid(new CylinderGeometry(0.02, 0.028, 0.5, 10).rotateZ(Math.PI / 2).translate(side * 0.64, -0.06, 0), gold()))
  // Walkways, with a crystal at the end of each.
  const walk = new Group()
  const tile = floor.children[0] as InstancedMesh
  const spots = [[-3, -4], [-3, -5], [-2, -5], [-2, -6], [2, -4], [2, -5], [3, -5]]
  const tiles = new InstancedMesh(tile.geometry, tile.material, spots.length)
  const one = new Object3D()
  spots.forEach(([x, z], i) => {
    one.position.set(x * 0.115, 0, z * 0.115)
    one.updateMatrix()
    tiles.setMatrixAt(i, one.matrix)
  })
  const crystal = new MeshBasicMaterial({ color: '#8fdcff', toneMapped: false })
  for (const [x, z] of [[-2, -6], [3, -5]]) {
    const gem = new Mesh(once('far-gem', () => new OctahedronGeometry(0.045).scale(0.8, 1.4, 0.8)), crystal)
    gem.position.set(x * 0.115, 0.1, z * 0.115)
    walk.add(gem)
  }
  walk.add(tiles)
  const rope = solid(new CylinderGeometry(0.006, 0.006, 0.85, 6).rotateX(Math.PI / 2).translate(0, 0, -0.85), paint('#fff0c8'))
  const clock = clockFace()
  clock.group.scale.setScalar(0.1)
  clock.group.position.set(0, 0, -1.3)
  const trash = new InstancedMesh(new SphereGeometry(0.03, 8, 6), paint('#9a7bd0'), TRASH)
  trash.frustumCulled = false
  // The whole ring fills with light when the push of energy comes back.
  const full = new MeshBasicMaterial({ color: '#ff8a10', transparent: true, opacity: 0, blending: AdditiveBlending, side: DoubleSide, depthWrite: false, toneMapped: false })
  catcher.group.add(new Mesh(new RingGeometry(0.42, 0.95, 64, 1), full))

  const all = new Group().add(catcher.group, floor, ...arms, walk, rope, clock.group, trash)
  // It looks at the black hole, and is turned a bit, so that he sees into the ring and onto the deck.
  all.rotation.set(-0.42, -1.75, 0, 'YXZ')
  // The light of the glowing gas. It only reaches the station.
  const shine = new PointLight('#ffdcae', 3, 1.6, 0)
  shine.position.set(2, 1.6, 0.4)
  group.add(all, shine)

  let time = 0
  let power = 0
  /** How far the trash has flown, from 0 to 1. */
  let thrown = 1
  let wasFlare = 0
  const at = new Vector3()
  return {
    group,
    update(dt, flare) {
      time += dt
      if (flare > wasFlare) thrown = 0
      wasFlare = flare
      thrown = Math.min(1, thrown + dt / 3.2)
      power = MathUtils.damp(power, thrown > 0.6 && thrown < 1 ? 1 : 0, thrown < 1 ? 5 : 0.8, dt)
      catcher.group.rotation.z += dt * (calm.matches ? 0.02 : 0.08)
      catcher.lamps(0.75 + 0.12 * Math.sin(time * 2) + power * 1.8)
      shine.intensity = 3 + power * 4
      full.opacity = power * 0.75
      crystal.color.set('#8fdcff').multiplyScalar(0.8 + power * 0.6)
      clock.turn(time * 0.5)
      for (let i = 0; i < TRASH; i++) {
        const far = MathUtils.clamp(thrown * 1.7 - i * 0.07, 0, 1)
        at.set(Math.sin(i * 2.4) * 0.09, Math.cos(i * 1.7) * 0.09 + 0.05, -0.3 - far * 4)
        one.position.copy(at)
        one.rotation.set(i + time * 4, i, 0)
        one.scale.setScalar(far > 0 && far < 1 ? 1.2 + Math.sin(i * 5) * 0.5 : 0)
        one.updateMatrix()
        trash.setMatrixAt(i, one.matrix)
      }
      trash.instanceMatrix.needsUpdate = true
    },
  }
}
