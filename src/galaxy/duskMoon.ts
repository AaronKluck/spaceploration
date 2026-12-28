import { DirectionalLight, Group, Mesh, Object3D, Vector3 } from 'three'
import { later } from '../core/engine'
import { quality } from '../core/quality'
import { play } from '../core/sound'
import { Puffs } from '../world/effects'
import { paint } from '../world/paint'
import { boulder, heightAt, terrain, type Terrain } from '../world/terrain'
import { Glimmers } from './glimmer'
import { pearl } from './pearl'
import { Pagoda } from './pagoda'
import { TwoSuns } from './twoSuns'
import type { World } from './world'

const GROUND: Terrain = {
  soil: '#f0d9c8',
  rock: '#b48fae',
  craters: [],
  hills: (x, z) => Math.sin(x * 0.16 + z * 0.09) * 0.5 + Math.max(0, Math.abs(x) - 12) * 0.05,
  flat: 3,
  width: 170,
  detail: quality.light ? 90 : 170,
}

const SUNS: ConstructorParameters<typeof TwoSuns>[0] = {
  gold: { at: [-8.5, 5.5, -62], size: 6, light: [-6, 4.6, -9] },
  red: { at: [8.5, 3.6, -62], size: 2.7, light: [7, 4.2, -9] },
  down: 15,
}

/** x, z, how many roofs, and size. */
const TREES: [number, number, number, number][] = [[-2.05, -1.3, 3, 0.95], [3.5, -2.2, 4, 1], [-6.6, -4.5, 4, 1.2], [6.8, -5.5, 3, 1.3], [-1.6, -7.5, 3, 1.2], [1.6, -11, 4, 1.4], [-11, -9, 4, 1.6], [11.5, -10, 4, 1.6], [-5, -15, 4, 1.7], [6.5, -17, 4, 1.8]]
/** x, z, and size. The side that looks at us is always in the shade, because both suns are behind. */
const ROCKS: [number, number, number][] = [[0.35, 0.5, 1.5], [1.9, -0.3, 1.05], [-5.2, -1.6, 1.3]]

/** The made-up moon of the planet with two suns. The ids of the things are the ones in src/content/kepler16.ts. */
export function duskWorld(): World {
  const sky = new TwoSuns(SUNS, { gold: 7, red: 5, fill: 0.9 }, 11)
  const { scene } = sky
  // From behind us, so that nothing is only a black shape in front of the suns.
  const front = new DirectionalLight('#ffe4d6', 0.6)
  front.position.set(1, 5, 9)
  const planet = pearl()
  planet.group.position.set(2.5, 20, -66)
  planet.group.scale.setScalar(8.5)
  planet.group.rotation.z = 0.35

  const trees = TREES.map(plant)
  const rocks = ROCKS.map(layRock)
  const glimmers = new Glimmers(ROCKS.flatMap(([, , size], i) => seats(rocks[i], size)))
  const puffs = new Puffs(80)
  scene.add(front, planet.group, terrain(GROUND), ...trees.map(({ group }) => group), ...rocks, glimmers.group, puffs.mesh)
  glimmers.dark.fill(1)

  const pokes: Record<string, () => void> = {
    /** First one sunset, and then another one. */
    suns() {
      sky.up.gold = 0
      later(2800, () => (sky.up.red = 0))
      later(7600, () => (sky.up.red = 1))
      later(8800, () => (sky.up.gold = 1))
    },
    tree() {
      play('puff')
      trees.forEach((tree, i) => later(i * 130, () => tree.shake()))
    },
    glimmer() {
      play('pop')
      glimmers.dark.fill(0)
      later(1300, () => {
        play('sparkle')
        glimmers.dark.fill(1)
        const at = new Vector3()
        rocks.slice(0, 2).forEach((rock) => puffs.burst(rock.getWorldPosition(at).add(new Vector3(0, 0.5, 1)), 9, 1.3, 0.13, ['#7dfff0', '#ffb3dc'], 1.4))
      })
    },
  }
  return {
    scene,
    things: { suns: { at: sky.gold, size: 6 }, tree: { at: anchor(trees[0].group, 1.1), size: 0.35 }, glimmer: { at: anchor(rocks[0], 0.35), size: 0.7 } },
    update(dt) {
      sky.update(dt)
      front.intensity = 0.25 + 0.45 * (1 - sky.night)
      planet.update(dt, 0)
      for (const tree of trees) tree.update(dt)
      glimmers.update(dt)
      puffs.update(dt)
    },
    poke: (id) => pokes[id](),
  }
}

function plant([x, z, roofs, size]: [number, number, number, number]): Pagoda {
  const tree = new Pagoda(roofs)
  tree.group.position.set(x, heightAt(GROUND, x, z) - 0.05, z)
  tree.group.rotation.y = x * 3
  tree.group.scale.setScalar(size)
  return tree
}

function layRock([x, z, size]: [number, number, number]): Mesh {
  const rock = new Mesh(boulder(quality.light ? 5 : 9), paint('#4b4058', 'rock'))
  rock.position.set(x, heightAt(GROUND, x, z) + size * 0.28, z)
  rock.scale.set(size * 1.35, size, size * 0.9)
  rock.castShadow = rock.receiveShadow = true
  return rock
}

/** Where glimmers sit on the front of a rock. */
export function seats(rock: Mesh, size: number): Object3D[] {
  const spots = size > 1.2 ? [[-0.34, 0.12, 0.34], [0.08, 0.3, 0.3], [0.36, -0.06, 0.32]] : [[-0.12, 0.16, 0.34]]
  return spots.map(([x, y, big]) => {
    const seat = new Object3D()
    const out = new Vector3(x * 1.1, y * 1.3, 1).normalize()
    seat.position.copy(rock.position).add(new Vector3(x * size * 1.2, y * size, size * 0.4 * (1 - x * x - y * y)))
    seat.lookAt(seat.position.clone().add(out))
    seat.scale.setScalar(big * size * 1.35)
    return seat
  })
}

function anchor(on: Object3D, up: number): Object3D {
  const at = new Group()
  at.position.y = up
  on.add(at)
  return at
}
