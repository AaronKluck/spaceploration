import { Group, Mesh, Object3D, PerspectiveCamera, Plane, Vector3, type Raycaster } from 'three'
import { calm } from '../core/engine'
import { Glimmers } from '../galaxy/glimmer'
import { Puffs } from '../world/effects'
import { built, fits, moved, partsAt, picturesOf, turned, type Board, type Put, type State } from './shadowBoard'
import { fitCamera, TILT } from './shadowCamera'
import { ShadowHill } from './shadowHill'
import { ghostTile, lane, puddle, tile } from './shadowModels'
import { ShadowPieces } from './shadowPieces'
import { GAP, placesFor } from './shadowPlaces'
import { ShadowSky } from './shadowSky'
import { ShadowValley } from './shadowValley'
import { ShadowWall } from './shadowWall'

/** A piece snaps in from this many squares away. */
const REACH = 0.95
const FINGER = new Plane(new Vector3(0, Math.cos(TILT), Math.sin(TILT)), 0)
/** A finger hides what is under it, so the piece floats a bit farther back. */
const LIFT = matchMedia('(pointer: coarse)').matches ? 0.9 : 0

/** The floor between the two walls, with the pieces beside it, on a hill of the moon with two suns. */
export class ShadowStage {
  readonly camera = new PerspectiveCamera(17, 1, 1, 400)
  readonly sky = new ShadowSky()
  private readonly hill = new ShadowHill()
  private readonly valley = new ShadowValley()
  /** Turned on its corner, so that he sees both walls. */
  private readonly table = new Group()
  /** What belongs to one tower: the squares, the puddles, the glimmers and the pieces. */
  private round = new Group()
  private readonly walls = { gold: new ShadowWall('gold', '#f3e2c4'), red: new ShadowWall('red', '#efc6c4') }
  private readonly ghosts: Mesh[] = Array.from({ length: 4 }, ghostTile)
  private readonly puffs = new Puffs(90)
  private glimmers!: Glimmers
  pieces!: ShadowPieces
  private board!: Board
  private state: State = []
  private held?: { piece: number; at: Vector3; put?: Put }
  private slots: Vector3[] = []
  private layout = ''
  private readonly spot = new Vector3()
  /** Until the wind brings the next seed. */
  private seed = 0

  constructor() {
    this.table.rotation.y = -Math.PI / 4
    this.walls.red.mesh.rotation.y = Math.PI / 2
    for (const ghost of this.ghosts) ghost.visible = false
    this.table.add(this.walls.gold.mesh, this.walls.red.mesh, ...this.ghosts)
    this.hill.group.rotation.x = TILT
    this.hill.group.add(this.table)
    this.sky.suns.scene.add(this.hill.group, this.valley.group, this.puffs.mesh)
  }

  /** A new tower. The pieces of the last one go away. */
  lay(board: Board, state: State): void {
    this.board = board
    this.round.removeFromParent()
    this.round = new Group()
    this.layFloor()
    this.layWalls()
    this.pieces = new ShadowPieces(board.pieces)
    this.pieces.face(state)
    this.round.add(this.pieces.group)
    this.table.add(this.round)
    this.layout = ''
    this.show(state)
  }

  private layFloor(): void {
    const { size, taken } = this.board
    for (let at = 0; at < size * size; at++) {
      const [x, y] = [at % size, Math.floor(at / size)]
      this.add(tile((x + y) % 2 === 0), x, 0.02, y)
      if (taken.has(at)) this.add(puddle(), x, 0.03, y)
    }
    // Lanes that show which part of a wall belongs to which row of squares.
    for (let i = 0; i < size; i++) {
      this.add(lane(GAP, 'gold'), i, 0.015, -0.5 - GAP / 2)
      this.add(lane(GAP, 'red'), -0.5 - GAP / 2, 0.015, i)
    }
  }

  private layWalls(): void {
    const { size, tall, gold, red } = this.board
    const back = -size / 2 - GAP
    this.walls.gold.lay(gold, tall)
    this.walls.gold.mesh.position.set(0, 0, back)
    // Its left end is the one close to us.
    this.walls.red.lay([...red].reverse(), tall)
    this.walls.red.mesh.position.set(back, 0, 0)
    const inFront = back + 0.02
    this.glimmers = new Glimmers([...seats(gold, 0, (i, h) => [this.along(i), h, inFront]), ...seats(red, Math.PI / 2, (i, h) => [inFront, h, this.along(i)])])
    this.round.add(this.glimmers.group)
  }

  private add(what: Object3D, x: number, up: number, y: number): void {
    what.position.set(this.along(x), up, this.along(y))
    this.round.add(what)
  }

  /** The middle of a square, along one side of the floor. */
  private along(i: number): number {
    return i - (this.board.size - 1) / 2
  }

  /** The pieces glide to where they belong now. */
  show(state: State): void {
    this.state = state
  }

  /** The glimmers dance in their shadows, and the trees with them. */
  cheer(): void {
    this.hill.cheer()
    this.valley.cheer()
    const at = new Vector3()
    for (const { mesh } of [this.walls.gold, this.walls.red]) {
      for (let i = 0; i < 5; i++) {
        mesh.localToWorld(at.set((Math.random() - 0.5) * this.board.size, Math.random() * this.board.tall, 0.4))
        this.puffs.burst(at, 6, 1.6, 0.14, ['#7dfff0', '#ffd873', '#ffb3dc'], 1.3)
      }
    }
  }

  // ---------- Touching ----------

  /** The piece under his finger. Beside the floor, close is good enough. */
  pick(ray: Raycaster): number | undefined {
    const hit = this.pieces.hit(ray)
    if (hit >= 0) return hit
    const p = this.point(ray)
    const near = this.slots.map((slot, i) => (this.state[i] ? Infinity : slot.distanceTo(p)))
    const best = near.indexOf(Math.min(...near))
    return near[best] < 1.1 ? best : undefined
  }

  /** Where his finger is on the ground, seen from the table. */
  private point(ray: Raycaster): Vector3 {
    return this.table.worldToLocal(ray.ray.intersectPlane(FINGER, this.spot) ?? this.spot)
  }

  grab(piece: number, ray: Raycaster): void {
    this.held = { piece, at: this.pieces.placeOf(piece).clone() }
    this.drag(ray)
  }

  drag(ray: Raycaster): void {
    if (!this.held) return
    const p = this.point(ray)
    // Away from us is to the back corner of the table.
    this.held.at.set(p.x - LIFT * Math.SQRT1_2, 0.35, p.z - LIFT * Math.SQRT1_2)
    this.held.put = this.nearest(this.held.piece, this.held.at)
    this.showGhost()
  }

  /** Where he let go of which piece. Without `put`, it is not on the floor. */
  drop(): { piece: number; put?: Put } | undefined {
    const held = this.held
    this.held = undefined
    this.showGhost()
    return held && { piece: held.piece, put: held.put }
  }

  private showGhost(): void {
    const parts = this.held?.put ? partsAt(this.board.pieces[this.held.piece], this.held.put) : []
    this.ghosts.forEach((ghost, i) => {
      ghost.visible = i < parts.length
      if (parts[i]) ghost.position.set(this.along(parts[i].x), 0.045, this.along(parts[i].y))
    })
  }

  private nearest(piece: number, at: Vector3): Put | undefined {
    const { size } = this.board
    const turn = this.pieces.turnOf(piece)
    const puts = Array.from({ length: size * size }, (_, i): Put => ({ x: i % size, y: Math.floor(i / size), turn }))
    const near = puts.map((put) => ({ put, far: this.middleOf(piece, put).setY(at.y).distanceTo(at) }))
    return near.filter(({ put, far }) => far < REACH && fits(this.board, this.state, piece, put)).sort((a, b) => a.far - b.far)[0]?.put
  }

  private middleOf(piece: number, { x, y, turn }: Put): Vector3 {
    const parts = turned(this.board.pieces[piece], turn)
    const [wide, deep] = [Math.max(...parts.map((part) => part.x)), Math.max(...parts.map((part) => part.y))]
    return new Vector3(this.along(x) + wide / 2, 0.02, this.along(y) + deep / 2)
  }

  // ---------- Every frame ----------

  /** Puts everything where the screen has room for it, if that has changed. */
  private arrange(): void {
    const layout = `${innerWidth} ${innerHeight}`
    if (layout === this.layout) return
    this.layout = layout
    const isTall = innerWidth < innerHeight
    const { slots, slabs, corners, room } = placesFor(this.board, isTall)
    this.hill.group.updateMatrixWorld()
    const onHill = (at: Vector3): Vector3 => this.hill.group.localToWorld(at)
    this.slots = slots.map((at) => this.table.worldToLocal(onHill(at)))
    this.hill.place(slabs, isTall)
    fitCamera(this.camera, corners.map(onHill), room)
    this.valley.place(this.camera, isTall)
    this.sky.place(this.camera, isTall)
    this.settle()
  }

  private settle(dt?: number): void {
    const places = this.state.map((put, i) => {
      const isHeld = this.held?.piece === i
      return { at: isHeld ? this.held!.at : put ? this.middleOf(i, put) : this.slots[i], isLoose: !isHeld && !put, isHeld }
    })
    this.pieces.update(places, dt)
  }

  /** The shadows and the glimmers follow what is on the floor, if the suns shine on it. */
  private shine(dt: number): void {
    const { board, state, walls, sky } = this
    const k = calm.matches ? 1 : 1 - Math.exp(-12 * dt)
    const onFloor = sky.isLit ? built(board, this.held ? moved(state, this.held.piece) : state) : []
    const { gold, red } = picturesOf(board.size, onFloor)
    walls.gold.update(gold, k)
    walls.red.update([...red].reverse(), k)
    walls.gold.shine.value = walls.red.shine.value = sky.shine
    const inShade = [...shaded(board.gold, gold), ...shaded(board.red, red)]
    inShade.forEach((isDark, i) => (this.glimmers.dark[i] = isDark || sky.isNight ? 1 : 0))
  }

  /** Seeds of the black trees float by. */
  private blow(dt: number): void {
    this.seed -= dt
    if (this.seed > 0 || calm.matches) return
    this.seed = 0.45
    const from = this.spot.set((Math.random() - 0.7) * 24, Math.random() * 6 - 2, (Math.random() - 0.5) * 8)
    this.puffs.add(from, new Vector3(0.7 + Math.random() * 0.5, 0.15, 0), 0.16, 7, Math.random() < 0.5 ? '#fff0c8' : '#ffc4e6')
  }

  update(dt: number): void {
    this.blow(dt)
    this.arrange()
    this.settle(dt)
    this.sky.update(dt, this.camera)
    this.hill.update(dt, this.sky.suns.night)
    this.valley.update(dt)
    this.shine(dt)
    this.glimmers.update(dt)
    this.puffs.update(dt)
  }
}

/** For every square of a picture, from the left and from the bottom, whether the shadow covers it. */
const shaded = (goal: number[], now: number[]): boolean[] => goal.flatMap((high, column) => Array.from({ length: high }, (_, h) => now[column] > h))

/** One glimmer for every square of a picture, in the same order. */
function seats(goal: number[], turn: number, at: (column: number, high: number) => [number, number, number]): Object3D[] {
  return goal.flatMap((high, column) =>
    Array.from({ length: high }, (_, h) => {
      const seat = new Object3D()
      seat.position.set(...at(column, h + 0.5))
      seat.rotation.y = turn
      seat.scale.setScalar(0.72)
      return seat
    }),
  )
}
