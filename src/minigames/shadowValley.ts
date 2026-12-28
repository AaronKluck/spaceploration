import { ConeGeometry, Group, Mesh, Vector3, type PerspectiveCamera } from 'three'
import { quality } from '../core/quality'
import { Pagoda } from '../galaxy/pagoda'
import { pearl } from '../galaxy/pearl'
import { paint, solid } from '../world/paint'
import { bumps, heightAt, roughen, terrain, type Terrain } from '../world/terrain'
import { farBy } from './shadowCamera'

/** The middle of the land, seen from the camera, and how far away the planet is. */
const [MIDDLE, SKY] = [-88, 106]
/** Dunes, one behind the other, up to the horizon. */
const LAND: Terrain = {
  soil: '#d79bb0',
  rock: '#7d5a9a',
  craters: [],
  hills: (x, z) => Math.sin(z * 0.42 + bumps(x * 0.05, 1, z * 0.04) * 3) * 0.7 + bumps(x * 0.08, 6, z * 0.09) * 1.5,
  flat: 0.01,
  width: 74,
  detail: quality.light ? 90 : 170,
}
/** Across and away from the middle of the land, how many roofs, and size. */
const TREES: [number, number, number, number][] = [[-16, 14, 4, 1], [-12.5, 10, 3, 0.9], [-6, 6, 4, 0.8], [3.5, 11, 4, 0.9], [7, 3, 3, 0.9], [14, 13, 4, 1.1], [18, 6, 4, 1], [-20, 2, 4, 1], [0, -4, 4, 0.8]]
/** Stone needles near the horizon: across, away, how high, and how wide. */
const NEEDLES: [number, number, number, number][] = [[-9.5, -8, 5, 1.3], [-7.4, -10, 3.2, 1], [4.5, -11, 4, 1.3], [16.5, -9, 6, 1.5], [19, -11, 3.6, 1.2], [-21, -10, 4.4, 1.4]]
/** Where the planet is on a wide and on a tall screen, from -1 to 1, and its size there. */
const PLANET = { wide: [0.36, 0.78, 2.9], tall: [0.12, 0.8, 1.8] }

/** What he sees behind the hill: the land of the moon down there, and its planet in the sky. It always stays as far away. */
export class ShadowValley {
  readonly group = new Group()
  private readonly planet = pearl()
  private readonly trees: Pagoda[]
  private readonly spot = new Vector3()

  constructor() {
    const land = new Group()
    land.position.set(0, -3.6, MIDDLE)
    // Not as deep as it is wide, so that it all fits between the hill and the suns.
    land.scale.z = 0.58
    this.trees = TREES.map(plant)
    land.add(terrain(LAND), ...this.trees.map(({ group }) => group), ...NEEDLES.map(needle))
    this.planet.group.rotation.z = 0.35
    this.group.add(land, this.planet.group)
    this.group.traverse((o) => (o.raycast = () => undefined))
  }

  place(camera: PerspectiveCamera, isTall: boolean): void {
    this.group.position.copy(camera.position)
    this.group.scale.setScalar(farBy(camera))
    const [x, y, size] = isTall ? PLANET.tall : PLANET.wide
    this.planet.group.position.copy(this.spot.set(x, y, 0.5).unproject(camera).sub(camera.position).setLength(SKY))
    this.planet.group.scale.setScalar(size)
  }

  update(dt: number): void {
    this.planet.update(dt, 0)
    this.trees.forEach((tree) => tree.update(dt))
  }

  cheer(): void {
    this.trees.forEach((tree) => tree.shake())
  }
}

function plant([x, z, roofs, size]: [number, number, number, number]): Pagoda {
  const tree = new Pagoda(roofs)
  tree.group.position.set(x, heightAt(LAND, x, z) - 0.1, z)
  tree.group.rotation.y = x
  tree.group.scale.setScalar(size)
  return tree
}

function needle([x, z, high, wide]: [number, number, number, number]): Mesh {
  const mesh = solid(roughen(new ConeGeometry(wide, high * 1.4, 18, 14), 0.5, 0.9, x), paint('#8a6496', 'rock'))
  mesh.position.set(x, heightAt(LAND, x, z) + high * 0.4, z)
  return mesh
}
