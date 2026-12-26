import { Group, MathUtils, Mesh, Object3D, PerspectiveCamera, Plane, Scene, Vector3, type Raycaster } from 'three'
import { calm } from '../core/engine'
import { Puffs } from '../world/effects'
import { rimOf, startOf, turned, tumble, type Board, type End, type Fall, type Kind, type Spot, type State, type Way } from './rollBoard'
import { deepInside } from './rollDeep'
import { armModel, crossModel, ghostModel, GLOW, placeOf, thingModel, wheelModel } from './rollModels'

const QUARTER = Math.PI / 2
/** The wheel always looks this big, from its middle to its rim, however many squares it has. */
const RADIUS = 3.6
/** Squares per second, each second. */
const GRAVITY = 26
const FRONT = new Plane(new Vector3(0, 0, 1), 0)
/** He sees where things would land once he has turned it this far. */
const PEEK = 0.2
/** Letting go beyond this really turns it. */
const ENOUGH = 0.72

interface Loose {
  kind: Kind
  model: Group
  fall?: Fall
  landed: boolean
}

interface Listener {
  /** Something stopped, or left the wheel. */
  stopped(kind: Kind, end: End | undefined, steps: number): void
  /** Everything lies still again. */
  still(): void
}

/** The wheel on its arm, and everything that tumbles in it. */
export class RollStage {
  readonly camera = new PerspectiveCamera(30, 1, 0.1, 100)
  private board!: Board
  private state!: State
  private wheel = new Group()
  private arm = new Group()
  private hot = new Map<Spot, Group>()
  private holes: Group[] = []
  private things: Loose[] = []
  private readonly puffs = new Puffs(120)
  private readonly ghosts = new Group()
  /** How far around it is now, and where it is going. Each quarter to the right takes some away. */
  private angle = 0
  private aim = 0
  /** Where his finger took hold of it. */
  private held: { from: number; rest: number; way?: Way } | undefined
  /** Seconds since things began to fall, or nothing while the wheel still turns. */
  private falling: number | undefined
  private falls: Fall[] | undefined
  private after: State | undefined
  private clock = 0

  constructor(
    private readonly scene: Scene,
    private readonly listener: Listener,
  ) {
    scene.add(deepInside(), this.puffs.mesh)
  }

  lay(board: Board): void {
    this.wheel.removeFromParent()
    this.arm.removeFromParent()
    this.board = board
    const { group, hot, holes } = wheelModel(board)
    this.holes = holes
    this.wheel = group
    this.hot = hot
    this.wheel.scale.setScalar(RADIUS / rimOf(board.size))
    this.arm = armModel(rimOf(board.size))
    this.arm.scale.copy(this.wheel.scale)
    this.scene.add(this.wheel, this.arm)
    this.things = board.things.map(({ kind }) => ({ kind, model: thingModel(kind), landed: true }))
    this.wheel.add(...this.things.map(({ model }) => model), this.ghosts)
    this.angle = this.aim = 0
    this.reset(startOf(board))
  }

  /** Puts everything where it is in this state, with a spin if the wheel stood another way. */
  reset(state: State): void {
    this.state = state
    this.falls = this.after = this.falling = undefined
    this.held = undefined
    this.hidePeek()
    // Around the short way, so that the picture always matches the squares.
    this.aim = -state.down * QUARTER
    this.angle = MathUtils.euclideanModulo(this.angle - this.aim + Math.PI, Math.PI * 2) - Math.PI + this.aim
    this.things.forEach(({ model }, i) => {
      const spot = state.at[i]
      model.visible = spot !== undefined
      model.scale.setScalar(1)
      if (spot !== undefined) model.position.copy(this.at(spot))
    })
    for (const [spot, model] of this.hot) model.visible = !state.closed.has(spot)
  }

  get moving(): boolean {
    return !!this.falls
  }

  /** Turns the wheel, and then lets things tumble the way the rules say. */
  turn(way: Way, after: State, falls: Fall[]): void {
    this.hidePeek()
    this.held = undefined
    this.aim -= way === 'right' ? QUARTER : -QUARTER
    this.after = after
    this.falls = falls
    this.falling = undefined
    this.things.forEach((thing, i) => {
      thing.fall = falls[i]
      thing.landed = falls[i].steps.length < 1
    })
  }

  // ---------- His finger on the wheel ----------

  grab(ray: Raycaster): void {
    const from = this.around(ray)
    if (from !== undefined && !this.moving) this.held = { from, rest: this.aim }
  }

  drag(ray: Raycaster): void {
    const now = this.around(ray)
    if (!this.held || now === undefined) return
    const { from, rest } = this.held
    const by = MathUtils.euclideanModulo(now - from + Math.PI, Math.PI * 2) - Math.PI
    // Never more than a quarter at once.
    this.angle = rest + MathUtils.clamp(by, -QUARTER, QUARTER)
    const way = Math.abs(by) < PEEK ? undefined : by < 0 ? 'right' : 'left'
    if (way === this.held.way) return
    this.held.way = way
    this.peek(way)
  }

  /** Which way he turned it, or nothing if it rolls back. */
  drop(): Way | undefined {
    const { held } = this
    this.held = undefined
    this.hidePeek()
    if (!held || Math.abs(this.angle - held.rest) < ENOUGH) return undefined
    return this.angle < held.rest ? 'right' : 'left'
  }

  /** The angle of his finger around the middle. Nothing if it is right on the middle, or far away. */
  private around(ray: Raycaster): number | undefined {
    const at = ray.ray.intersectPlane(FRONT, new Vector3())
    const far = at?.length() ?? 0
    return at && far > 0.5 && (this.held || far < RADIUS * 1.35) ? Math.atan2(at.y, at.x) : undefined
  }

  /** Shows where everything would stop after this turn. */
  private peek(way: Way | undefined): void {
    this.hidePeek()
    if (!way) return
    const { falls } = tumble(this.board, { ...this.state, down: turned(this.state.down, way) })
    falls.forEach(({ steps, end }, i) => {
      if (new Set(steps).size < 2) return
      const at = this.at(steps.at(-1)!)
      const isBad = end === 'burned' || end === 'wrong'
      const ghost: Mesh = isBad ? crossModel() : ghostModel(this.things[i].kind)
      ghost.position.copy(at).setZ(isBad ? 0.5 : 0.1)
      this.ghosts.add(ghost)
    })
  }

  private hidePeek(): void {
    this.ghosts.clear()
  }

  // ---------- Every frame ----------

  /** `room` is the free part of the screen, in pixels. */
  frame(room: { left: number; right: number; top: number; bottom: number }): void {
    const { camera } = this
    const [wide, tall] = [innerWidth - room.left - room.right, innerHeight - room.top - room.bottom]
    const across = (RADIUS + 0.75) * 2
    const perPixel = across / Math.min(wide, tall)
    camera.position.set(0, 0, (perPixel * innerHeight) / 2 / Math.tan(MathUtils.degToRad(camera.fov / 2)))
    camera.lookAt(0, 0, 0)
    camera.setViewOffset(innerWidth, innerHeight, (room.right - room.left) / 2, (room.bottom - room.top) / 2, innerWidth, innerHeight)
  }

  update(dt: number): void {
    this.clock += dt
    this.puffs.update(dt)
    if (!this.held) this.angle = calm.matches ? this.aim : MathUtils.damp(this.angle, this.aim, 11, dt)
    if (this.falls && this.falling === undefined && Math.abs(this.angle - this.aim) < 0.03) {
      this.angle = this.aim
      this.falling = 0
    }
    this.wheel.rotation.z = this.angle
    if (this.falling !== undefined) this.fall(dt)
    for (const { model, kind } of this.things) this.pose(model, kind)
    for (const upright of [...this.ghosts.children, ...this.holes]) upright.rotation.z = -this.angle
    for (const model of this.hot.values()) model.scale.setScalar(1 + Math.sin(this.clock * 5 + model.position.x) * 0.04)
  }

  /** Diamonds and bubbles stay upright, whichever way the wheel turns. Rocks roll along with it. */
  private pose(model: Object3D, kind: Kind): void {
    if (kind !== 'rock') model.rotation.z = -this.angle
    if (kind === 'bubble') model.rotation.z += Math.sin(this.clock * 2.4) * 0.14
  }

  private fall(dt: number): void {
    this.falling! += dt
    const far = 0.5 * GRAVITY * this.falling! ** 2
    this.things.forEach((thing) => {
      const { fall, model, kind } = thing
      if (!fall || thing.landed) return
      const { steps, end } = fall
      const last = steps.length - 1
      const step = Math.min(last, Math.floor(far))
      model.position.copy(this.at(steps[step]))
      if (step < last) return void model.position.lerp(this.at(steps[step + 1]), far - step)
      thing.landed = true
      const moved = new Set(steps).size - 1
      if (end) this.leave(model, steps[last], kind, end)
      this.listener.stopped(kind, end, moved)
    })
    if (!this.things.every(({ landed }) => landed)) return
    this.state = this.after!
    this.falls = this.after = this.falling = undefined
    this.listener.still()
  }

  /** Something left the wheel through a hole. */
  private leave(model: Object3D, spot: Spot, kind: Kind, end: End): void {
    const at = this.wheel.localToWorld(this.at(spot).setZ(0.4))
    if (end === 'closed') {
      // The rock stays there, and fills the hole.
      model.position.z = -0.12
      model.scale.setScalar(1.08)
      this.hot.get(spot)!.visible = false
      return this.puffs.burst(at, 14, 1.4, 0.5, ['#a08a7a', '#d8cfc4'], 0.9)
    }
    model.visible = false
    if (end === 'home') return this.puffs.burst(at, 22, 2.6, 0.26, kind === 'diamond' ? ['#ffffff', '#9fe4ff', GLOW.box] : ['#d6ff9a', GLOW.chimney], 1)
    this.puffs.burst(at, 26, 1.7, 0.8, kind === 'bubble' ? ['#a6e84f', '#6d9a2a'] : ['#ffd9a8', '#8f8a94', '#ff8a3c'], 1.4)
  }

  celebrate(): void {
    this.puffs.burst(new Vector3(0, 0, 1), 60, 6, 0.4, ['#ffffff', '#9fe4ff', '#ffd23e'], 1.6)
  }

  private at(spot: Spot): Vector3 {
    return placeOf(this.board.size, spot)
  }
}
