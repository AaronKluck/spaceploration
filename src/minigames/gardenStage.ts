import { Color, DirectionalLight, Group, HemisphereLight, PerspectiveCamera, Plane, Vector3, type Raycaster } from 'three'
import { distanceFor } from '../galaxy/pins'
import { star } from '../galaxy/star'
import { Puffs } from '../world/effects'
import { sceneIn } from '../world/sky'
import { hiddenAt, isFree, spot, square, WANTS, type Board, type Square, type State } from './gardenBoard'
import { GardenGround, type Caster } from './gardenGround'
import { Glimmer, Pagoda, rockModel, Sundish, type Dweller } from './gardenModels'

const LOOK_DOWN = 0.86
/** Where the two suns are on the screen, from -1 to 1. Everything on the squares points away from them. */
const SUNS = { gold: [-0.66, 0.66], red: [0.62, 0.68] } as const

/** The garden, on a slope with two suns behind it. Its squares stand on a corner, so that each sun shines along the rows. */
export class GardenStage {
  readonly camera = new PerspectiveCamera(36, 1, 0.1, 200)
  readonly scene = sceneIn('space', 95).scene
  readonly puffs = new Puffs(120)
  private readonly garden = new Group()
  private readonly ground = new GardenGround()
  private readonly gold = star(['#e08a1e', '#ffc65a', '#fff0c0'])
  private readonly red = star(['#a5200c', '#ee5420', '#ffab63'])
  private readonly rocks: Group[] = []
  private dwellers = new Map<Square, Dweller>()
  private trees: { at: Square; tree: Pagoda }[] = []
  private board!: Board
  private state: State = []
  /** How strong the shadows of seeds are, before they are trees. */
  private hint = 0
  isGrown = false

  constructor() {
    // Turned so that away from the golden sun is down to the right, and away from the red one is down to the left.
    this.garden.rotation.y = -Math.PI / 4
    this.garden.add(this.ground.mesh)
    const [gold, red] = [new DirectionalLight('#ffd89a', 3.1), new DirectionalLight('#ff6a3c', 1.7)]
    gold.position.set(-7, 6, -2)
    red.position.set(7, 6, -2)
    this.scene.add(this.garden, this.gold, this.red, gold, red, new HemisphereLight('#d9c6ff', '#5a3f6b', 1.5), this.puffs.mesh)
    const front = new DirectionalLight('#ffe9d2', 1.3)
    front.position.set(0, 6, 9)
    this.scene.add(front)
    this.scene.background = new Color('#2a1548')
  }

  lay(board: Board, state: State, hint: number): void {
    this.board = board
    this.hint = hint
    this.isGrown = false
    for (const { tree } of this.trees.splice(0)) tree.group.removeFromParent()
    for (const rock of this.rocks.splice(0)) rock.removeFromParent()
    for (const one of this.dwellers.values()) one.group.removeFromParent()
    this.ground.lay(board.size, 0.55)
    this.dwellers = new Map([...board.wishes].map(([at, wish]) => [at, wish === 'flower' ? new Sundish() : new Glimmer()]))
    for (const [at, one] of this.dwellers) this.put(one.group, at)
    for (const { at } of board.rocks) {
      const rock = new Group().add(rockModel())
      this.put(rock, at)
      this.rocks.push(rock)
    }
    this.show(state)
  }

  /** The seeds he has planted now. */
  show(state: State): void {
    this.state = state
    const wanted = state.flatMap((at, i) => (at === undefined ? [] : [{ at, long: this.board.seeds[i] }]))
    this.trees = this.trees.filter(({ at, tree }) => {
      const stays = wanted.some((one) => one.at === at && one.long === tree.long)
      if (!stays) tree.group.removeFromParent()
      return stays
    })
    for (const { at, long } of wanted) {
      if (this.trees.some((one) => one.at === at)) continue
      const tree = new Pagoda(long)
      this.put(tree.group, at)
      this.trees.push({ at, tree })
    }
    this.feel([])
  }

  grow(isUp: boolean): void {
    this.isGrown = isUp
    for (const { tree } of this.trees) tree.wants = isUp ? 1 : 0
  }

  /** Everybody notices the light and the dark that these trees make. */
  feel(state: State): void {
    for (const [at, one] of this.dwellers) {
      const wrong = hiddenAt(this.board, state, at) ^ WANTS[this.board.wishes.get(at)!]
      one.joy = wrong === 0 ? 1 : wrong === 3 ? 0 : 0.18
    }
  }

  cheer(): void {
    const at = new Vector3()
    for (const one of this.dwellers.values()) {
      one.cheer()
      one.group.getWorldPosition(at).setY(0.6)
      this.puffs.burst(at, 7, 1.6, 0.16, ['#fff3c4', '#7ff5e6', '#ffb3dc'], 1.1)
    }
  }

  /** The free square under his finger, or a seed that he can take back. */
  pick(ray: Raycaster): Square | undefined {
    const p = ray.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), -0.05), new Vector3())
    if (!p) return undefined
    this.garden.worldToLocal(p)
    const [x, y] = [p.x, p.z].map((n) => Math.floor(n + this.board.size / 2))
    if (x < 0 || y < 0 || x >= this.board.size || y >= this.board.size) return undefined
    const at = square(x, y)
    return this.state.includes(at) || isFree(this.board, this.state, at) ? at : undefined
  }

  private middle(at: Square): { x: number; z: number } {
    const [x, y] = spot(at)
    return { x: x - (this.board.size - 1) / 2, z: y - (this.board.size - 1) / 2 }
  }

  private put(what: Group, at: Square): void {
    const { x, z } = this.middle(at)
    what.position.set(x, 0, z)
    this.garden.add(what)
  }

  private casters(): Caster[] {
    const rocks = this.board.rocks.map(({ at, long }) => ({ ...this.middle(at), long: long - 0.05, isRock: true, strength: 1 }))
    const trees = this.trees.map(({ at, tree }) => {
      const isHint = !this.isGrown && this.hint > 0
      return { ...this.middle(at), long: isHint ? tree.long : tree.long * tree.grown, isRock: false, strength: isHint ? this.hint : 1 }
    })
    return [...rocks, ...trees]
  }

  update(dt: number): void {
    const isTall = this.camera.aspect < 1
    const across = (this.board.size + 0.9) * Math.SQRT2
    const far = distanceFor(this.camera, across * (isTall ? 1.02 : 1.35), across * (isTall ? 0.98 : 1.12))
    this.camera.position.set(0, Math.sin(LOOK_DOWN) * far, Math.cos(LOOK_DOWN) * far)
    this.camera.lookAt(0, isTall ? 0 : 0.35, isTall ? -0.5 : 0)
    this.camera.updateMatrixWorld()
    this.sun(this.gold, SUNS.gold, isTall ? 5 : 6.5)
    this.sun(this.red, SUNS.red, isTall ? 2.4 : 3.4)
    for (const { tree } of this.trees) tree.update(dt)
    for (const one of this.dwellers.values()) one.update(dt)
    this.ground.show(this.casters())
    this.puffs.update(dt)
  }

  private sun(model: Group, [x, y]: readonly [number, number], size: number): void {
    model.position.set(x, y, 0.5).unproject(this.camera).sub(this.camera.position).setLength(70).add(this.camera.position)
    model.scale.setScalar(size)
    model.rotation.y += 0.0005
  }
}
