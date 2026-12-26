import { type BufferGeometry, Group, MathUtils, Mesh, MeshBasicMaterial, PerspectiveCamera, Plane, Shape, ShapeGeometry, Vector3, type Raycaster } from 'three'
import { calm } from '../core/engine'
import { Garden } from '../galaxy/garden'
import { distanceFor } from '../galaxy/pins'
import { Puffletop } from '../galaxy/puffletop'
import { cover, coveredBy, dark, fits, holes, moved, spot, square, turned, type Board, type Put, type State, type Turn, type Turns } from './shelterBoard'
import { layoutFor, type Layout } from './shelterLayout'
import { Beams, ghost, lattice, pieceModel, posts } from './shelterModels'
import { nextTurn } from './shelterThinking'

/** A piece snaps in from this many squares away. */
const REACH = 0.8
/** The plane his finger moves on, in front of the frame but behind the plants. */
const FINGER = new Plane(new Vector3(0, 0, 1), -0.3)
/** A finger hides what is under it, so the piece floats this much higher. */
const LIFT = 0.95
const SNOOZLES = [-1.7, 0.1, 1.8]

interface Model {
  group: Group
  /** Quarter turns to the right so far, and how often it was flipped over. */
  turns: number
  flips: number
  /** Slides a bit from side to side: it can't do that. */
  shake: number
}

/** The garden, the frame in front of the star, and the pieces beside it. */
export class ShelterStage {
  readonly camera = new PerspectiveCamera(36, 1, 0.1, 200)
  readonly garden = new Garden({
    star: [-9, 4],
    snoozles: SNOOZLES.map((x) => [x, 1.2]),
    puffletops: [[-7.4, -3, 1.4], [6.6, -3.4, 1.5], [-5.6, -6, 1.3], [3.4, -7, 1.4], [9.4, -6, 1.6]],
  })
  private readonly frame = new Group()
  private readonly lattice = lattice()
  private readonly ghost = ghost()
  private readonly beams = new Beams()
  private readonly posts = [posts(), posts()]
  /** Behind the pieces that are not in the frame. */
  private readonly tray = new Mesh(rounded(1, 1), new MeshBasicMaterial({ color: '#2b1147', transparent: true, opacity: 0.5, depthWrite: false }))
  private readonly plants: { at: number; plant: Puffletop }[] = []
  private models: Model[] = []
  private board!: Board
  private state: State = []
  private held?: { piece: number; at: Vector3; put?: Put }
  private readonly lift = matchMedia('(pointer: coarse)').matches ? LIFT : 0
  private isTall?: boolean
  private layout!: Layout
  private readonly spot = new Vector3()

  constructor() {
    this.frame.add(this.lattice.bars.mesh, this.lattice.light.mesh, this.ghost.mesh, this.beams.squares.mesh)
    this.garden.scene.add(this.frame, this.tray, ...this.posts)
  }

  /** A new frame. The pieces of the last one go away. */
  lay(board: Board, state: State): void {
    this.board = board
    this.state = state
    for (const { group } of this.models) group.removeFromParent()
    for (const { plant } of this.plants.splice(0)) plant.group.removeFromParent()
    this.models = board.pieces.map((piece, i) => {
      const group = pieceModel(piece, i)
      this.garden.scene.add(group)
      // First it flips over, and then it turns.
      group.rotation.order = 'ZYX'
      return { group, turns: 0, flips: 0, shake: 0 }
    })
    state.forEach((put, i) => put && this.turnTo(i, put.turn))
    for (const at of board.plants) {
      const plant = new Puffletop()
      plant.group.scale.setScalar(0.5)
      plant.group.traverse((o) => void (o.castShadow = false))
      this.frame.add(plant.group)
      this.plants.push({ at, plant })
    }
    this.lattice.bars.show([...board.frame].map((at) => this.inFrame(at)))
    this.isTall = undefined
    this.show(state)
  }

  /** The pieces glide to where they belong now. */
  show(state: State): void {
    this.state = state
    this.lattice.light.show(holes(this.board, state).map((at) => this.inFrame(at)))
    const sad = new Set(dark(this.board, state))
    for (const { at, plant } of this.plants) plant.isSad = sad.has(at)
  }

  /** The same pieces from the start. Loose ones keep the way he turned them. */
  reset(state: State): void {
    state.forEach((put, i) => put && this.turnTo(i, put.turn))
    this.show(state)
  }

  private turnTo(piece: number, turn: Turn): void {
    const model = this.models[piece]
    const right = (((turn - model.turns) % 4) + 4) % 4
    // The short way around.
    model.turns += right === 3 ? -1 : right
    if (model.flips % 2 !== Math.floor(turn / 4)) model.flips++
  }

  turnOf(piece: number): Turn {
    const { turns, flips } = this.models[piece]
    return ((((turns % 4) + 4) % 4) + (flips % 2) * 4) as Turn
  }

  /** Returns false if it looks the same every way up. */
  turn(piece: number, turns: Turns): boolean {
    const old = this.turnOf(piece)
    const next = nextTurn(this.board.pieces[piece], old, turns)
    this.turnTo(piece, next)
    return next !== old
  }

  shake(piece: number): void {
    this.models[piece].shake = 1
  }

  // ---------- Touching ----------

  private point(ray: Raycaster): Vector3 {
    return ray.ray.intersectPlane(FINGER, this.spot) ?? this.spot
  }

  /** The piece under his finger. Beside the frame, close is good enough. */
  pick(ray: Raycaster): number | undefined {
    const p = this.point(ray)
    const [x, y] = [Math.round((p.x - this.frame.position.x) / this.layout.size + (this.board.wide - 1) / 2), Math.round((this.board.tall - 1) / 2 - (p.y - this.frame.position.y) / this.layout.size)]
    if (x >= 0 && y >= 0 && x < this.board.wide && y < this.board.tall) return cover(this.board, this.state).get(square(x, y))
    const near = this.layout.slots.map((slot, i) => (this.state[i] ? Infinity : Math.hypot(slot.x - p.x, slot.y - p.y)))
    const best = near.indexOf(Math.min(...near))
    return near[best] < 1.15 ? best : undefined
  }

  grab(piece: number, ray: Raycaster): void {
    this.held = { piece, at: this.models[piece].group.position.clone() }
    this.drag(ray)
  }

  drag(ray: Raycaster): void {
    if (!this.held) return
    const p = this.point(ray)
    this.held.at.set(p.x, p.y + this.lift * this.layout.size, 0.3)
    this.held.put = this.nearest(this.held.piece, this.held.at)
    this.ghost.show(this.held.put ? coveredBy(this.board.pieces[this.held.piece], this.held.put).map((at) => this.inFrame(at)) : [])
  }

  /** Where he let go of which piece. Without `put`, it is not in the frame. */
  drop(): { piece: number; put?: Put } | undefined {
    const held = this.held
    this.held = undefined
    this.ghost.show([])
    return held && { piece: held.piece, put: held.put }
  }

  private nearest(piece: number, at: Vector3): Put | undefined {
    const turn = this.turnOf(piece)
    let best: Put | undefined
    let closest = REACH * this.layout.size
    for (let y = 0; y < this.board.tall; y++) {
      for (let x = 0; x < this.board.wide; x++) {
        const put = { at: square(x, y), turn }
        const middle = this.middleOf(piece, put)
        const far = Math.hypot(middle.x - at.x, middle.y - at.y)
        if (far >= closest || !fits(this.board, moved(this.state, piece), piece, put)) continue
        best = put
        closest = far
      }
    }
    return best
  }

  // ---------- Places ----------

  /** The middle of a square, inside the frame's own group. */
  private inFrame(at: number): [number, number] {
    const [x, y] = spot(at)
    return [x - (this.board.wide - 1) / 2, (this.board.tall - 1) / 2 - y]
  }

  private middleOf(piece: number, put: Put): Vector3 {
    const { squares } = turned(this.board.pieces[piece], put.turn)
    const [wide, tall] = [0, 1].map((i) => Math.max(...squares.map((at) => at[i])))
    const [x, y] = this.inFrame(put.at)
    return new Vector3(x + wide / 2, y - tall / 2, 0).multiplyScalar(this.layout.size).add(this.frame.position)
  }

  private arrange(isTall: boolean): void {
    this.isTall = isTall
    this.layout = layoutFor(this.board, isTall)
    const { size, frame, tray, ground, snoozle, star } = this.layout
    this.frame.scale.setScalar(size)
    this.frame.position.copy(frame)
    this.tray.geometry.dispose()
    this.tray.geometry = rounded(tray.wide + 0.2, tray.tall + 0.1)
    this.tray.position.copy(tray.middle)
    this.garden.star.position.setX(star[0]).setY(star[1])
    this.garden.snoozles.forEach((one, i) => {
      one.group.scale.setScalar(snoozle.size)
      one.place(frame.x + SNOOZLES[i], snoozle.z, ground)
    })
    this.posts.forEach((post, i) => this.stand(post, i * (this.board.wide - 1)))
    for (const { at, plant } of this.plants) {
      const [x, y] = this.inFrame(at)
      plant.group.position.set(x, y - 0.42, 0.5)
    }
    this.models.forEach((_, i) => this.settle(i, 1))
  }

  /** Puts a post under the lowest square of a column. */
  private stand(post: Mesh, column: number): void {
    const { size, frame, ground } = this.layout
    const [x, y] = this.inFrame(Math.max(...[...this.board.frame].filter((at) => spot(at)[0] === column)))
    const bottom = frame.y + (y - 0.5) * size
    post.position.set(frame.x + x * size, bottom + 0.1, -0.12)
    post.scale.y = bottom - ground + 0.3
  }

  /** Moves a piece toward where it belongs. `k` is how much of the way. */
  private settle(i: number, k: number): void {
    const { group, turns, flips } = this.models[i]
    const [held, put] = [this.held?.piece === i ? this.held : undefined, this.state[i]]
    const goal = held?.at ?? (put ? this.middleOf(i, put) : this.layout.slots[i])
    const size = held || put ? this.layout.size : this.layout.small
    group.position.lerp(goal, held ? Math.max(k, 0.6) : k)
    group.scale.setScalar(MathUtils.lerp(group.scale.x, size, k))
    group.rotation.z = MathUtils.lerp(group.rotation.z, (-turns * Math.PI) / 2, k)
    group.rotation.y = MathUtils.lerp(group.rotation.y, flips * Math.PI, k)
  }

  // ---------- The flare ----------

  /** The light shoots through every hole. */
  burst(): void {
    this.beams.shoot(holes(this.board, this.state).map((at) => this.inFrame(at)))
  }

  /** The shield holds, and the light only sparkles along its edge. */
  hold(): void {
    const at = new Vector3()
    for (const one of this.board.frame) {
      const [x, y] = this.inFrame(one)
      at.set(x, y, -0.3).multiplyScalar(this.layout.size).add(this.frame.position)
      this.garden.puffs.burst(at, 3, 2.4, 0.4, ['#fff3c4', '#ffc24a', '#ff8a4a'], 1.1)
    }
  }

  update(dt: number): void {
    const isTall = this.camera.aspect < 1
    if (isTall !== this.isTall) this.arrange(isTall)
    this.camera.position.set(0, isTall ? 4.65 : 3.2, isTall ? distanceFor(this.camera, 5.9, 11.7) : distanceFor(this.camera, 11.4, 7.6))
    const k = calm.matches ? 1 : 1 - Math.exp(-13 * dt)
    this.models.forEach((model, i) => {
      this.settle(i, k)
      model.shake = Math.max(0, model.shake - dt * 2)
      if (model.shake) model.group.position.x += Math.sin(model.shake * 25) * model.shake * 0.05
    })
    for (const { plant } of this.plants) plant.update(dt)
    this.beams.update(dt)
    this.garden.update(dt)
  }
}

/** A flat box with round corners. */
function rounded(wide: number, tall: number): BufferGeometry {
  const [x, y, r] = [wide / 2, tall / 2, 0.3]
  const shape = new Shape()
  shape.absarc(x - r, y - r, r, 0, Math.PI / 2)
  shape.absarc(r - x, y - r, r, Math.PI / 2, Math.PI)
  shape.absarc(r - x, r - y, r, Math.PI, Math.PI * 1.5)
  shape.absarc(x - r, r - y, r, Math.PI * 1.5, Math.PI * 2)
  return new ShapeGeometry(shape, 8)
}
