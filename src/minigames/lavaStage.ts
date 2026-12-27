import { Group, HemisphereLight, MathUtils, Plane, Vector3, type Object3D, type Raycaster } from 'three'
import { calm } from '../core/engine'
import { play } from '../core/sound'
import { LavaBubbles } from '../galaxy/lavaBubbles'
import { LavaSea } from '../galaxy/lavaSea'
import { WarpShip } from '../galaxy/warpShip'
import { Puffs } from '../world/effects'
import { light } from '../world/paint'
import { sceneIn } from '../world/sky'
import { holds, startOf, type Board, type Hop, type State } from './lavaBoard'
import { LavaCrew } from './lavaCrew'
import { crossMark, goodMark, lavaLevel, ringMark, stoneModel, TOP, type StoneModel } from './lavaModels'
import { GAP, LavaView } from './lavaView'

/** Seconds in the air, and how high. A jet throws longer and higher. */
const HOP = { seconds: 0.36, high: 0.75 }
const THROW = { seconds: 0.54, high: 1.5 }
const FLOOR = new Plane(new Vector3(0, 1, 0), -TOP)
const VENT = 0.36
const GOLD = ['#fff0b0', '#ffb347', '#ff6a2a']
const SPARKS = ['#ffffff', '#ffe14a', '#8df0ff', '#ff8fd0']

/** A stone he can tap now. */
export interface Mark {
  hop: Hop
  /** Somebody would get left behind. */
  isTrap: boolean
  isGood: boolean
}

/** The stones in the lava, and everybody on them. */
export class LavaStage {
  readonly scene = sceneIn('space', 95).scene
  readonly view = new LavaView()
  readonly ship = new WarpShip()
  private readonly sea = new LavaSea()
  private readonly crew = new LavaCrew(this.view)
  private readonly puffs = new Puffs(110)
  private readonly bubbles = new LavaBubbles(this.puffs, () => this.freeSpot())
  private readonly field = new Group()
  private readonly rings = Array.from({ length: 4 }, ringMark)
  private readonly crosses = Array.from({ length: 4 }, crossMark)
  private readonly good = goodMark()
  /** `deep` is how far a stone has sunk, from 0 to 1. */
  private stones: (StoneModel & { deep: number })[] = []
  private board!: Board
  private state!: State
  private time = 0

  constructor() {
    lavaLevel.value = 0
    light(this.scene, 7, new Vector3(-5, 9, 4)).color.set('#fff2d6')
    this.scene.add(this.sea.mesh, new HemisphereLight('#c9b6ff', '#ff5a14', 0.9), this.bubbles.group, this.field, this.crew.group, this.puffs.mesh, this.ship.group, ...this.rings, ...this.crosses, this.good)
  }

  lay(board: Board): void {
    this.board = board
    this.view.lay(board)
    this.field.clear()
    // They come up out of the lava.
    this.stones = board.stones.map(({ kind }, i) => ({ ...stoneModel(kind, i), deep: 1 }))
    this.field.add(...this.stones.map(({ group }) => group))
    this.crew.lay(board)
    this.reset()
  }

  /** Everybody is back where they were at the start, and the stones come up again. */
  reset(): void {
    this.state = startOf(this.board)
    this.mark([])
    this.crew.reset()
  }

  mark(marks: Mark[]): void {
    this.rings.forEach((ring, i) => this.put(ring, marks.filter(({ isTrap }) => !isTrap)[i]))
    this.crosses.forEach((cross, i) => this.put(cross, marks.filter(({ isTrap }) => isTrap)[i]))
    this.put(this.good, marks.find(({ isGood }) => isGood))
  }

  private put(model: Object3D, mark?: Mark): void {
    model.visible = !!mark
    if (mark) this.view.spot(mark.hop.tap, (this.board.stones[mark.hop.tap].kind === 'jet' ? VENT : TOP) + 0.05, model.position)
  }

  /** The stone nearest to his finger. */
  pick(ray: Raycaster): number | undefined {
    const p = ray.ray.intersectPlane(FLOOR, new Vector3())
    if (!p) return undefined
    const far = this.stones.map((_, i) => p.distanceTo(this.view.spot(i, TOP)))
    const best = far.indexOf(Math.min(...far))
    return far[best] < GAP * 0.62 ? best : undefined
  }

  // ---------- What happens ----------

  /** It hops, and the stone it was on sinks. */
  hop({ tap, to }: Hop, state: State, then: () => void): void {
    const from = this.state.at
    this.state = state
    this.mark([])
    play('boing')
    this.burst(from, 0.1, 9, 1.1, 0.34, GOLD)
    this.sea.splash(this.view.spot(from))
    this.crew.fly(tap, HOP.seconds, HOP.high, tap === to ? () => this.land(then) : () => this.throwOn(tap, to, then))
  }

  private throwOn(jet: number, to: number, then: () => void): void {
    play('puff')
    this.burst(jet, 0.5, 16, 3, 0.4, GOLD)
    this.crew.fly(to, THROW.seconds, THROW.high, () => this.land(then))
  }

  private land(then: () => void): void {
    play('thunk')
    if (this.crew.pickUp()) {
      play('sparkle')
      this.burst(this.state.at, 0.8, 12, 1.6, 0.16, SPARKS)
    }
    then()
  }

  private burst(at: number, high: number, count: number, speed: number, size: number, colors: string[]): void {
    this.puffs.burst(this.view.spot(at, high), count, speed, size, colors, 1)
  }

  /** It wobbles, because he can't go there. */
  shake(i: number): void {
    this.stones[i].deep = Math.max(this.stones[i].deep, 0.35)
  }

  /** The little ones on these stones can't be reached any more. */
  leaveBehind(stones: number[]): void {
    this.crew.lost = stones
  }

  beamUp(): void {
    this.mark([])
    this.crew.isLifting = true
    play('hum')
  }

  /** Everybody is home. */
  dance(): void {
    this.crew.dance()
    this.burst(this.board.home, 1, 40, 3.4, 0.22, SPARKS)
  }

  // ---------- Every frame ----------

  update(dt: number): void {
    this.time += dt
    this.sea.update(dt)
    if (this.view.turn()) this.place()
    this.view.aim()
    this.crew.update(dt, this.state)
    this.stones.forEach((_, i) => this.sink(i, dt))
    const beat = 1 + Math.sin(this.time * 4) * 0.05
    for (const mark of [...this.rings, this.good]) mark.scale.setScalar(beat)
    this.spray(dt)
    this.bubbles.update(dt)
    this.puffs.update(dt)
    const { isLifting } = this.crew
    this.view.placeShip(this.ship.group, this.state.at, isLifting, dt)
    this.ship.update(dt, isLifting ? 1 : 0)
  }

  private place(): void {
    this.stones.forEach(({ group }, i) => this.view.spot(i, 0, group.position))
    this.crew.place()
  }

  /** Down it goes if nobody can stand on it any more. */
  private sink(i: number, dt: number): void {
    const { group, lid, deep } = this.stones[i]
    const left = holds(this.board, this.state, i)
    const isUp = left > 0 || !this.board.bits[i].length
    const now = (this.stones[i].deep = MathUtils.damp(deep, isUp ? 0 : 1, isUp ? 4 : 2.6, dt))
    const bob = isUp && !calm.matches ? Math.sin(this.time * 1.4 + i * 2.1) * 0.018 : 0
    group.position.y = bob - now * 0.9
    group.rotation.set(Math.sin(i * 3.7) * now * 0.5, 0, Math.cos(i * 5.1) * now * 0.5)
    group.visible = now < 0.97
    lid?.scale.setScalar(MathUtils.damp(lid.scale.x, left > 1 ? 1 : 0.001, 7, dt))
  }

  /** Open lava, away from every stone. */
  private freeSpot(): Vector3 | undefined {
    const spot = new Vector3((Math.random() - 0.5) * 13, 0, (Math.random() - 0.5) * 9)
    return this.stones.every((_, i) => this.view.spot(i).distanceTo(spot) > GAP * 0.85) ? spot : undefined
  }

  /** Jets never stop, so that he can tell them from stones. */
  private spray(dt: number): void {
    const any = (size: number): number => (Math.random() - 0.5) * size
    const jets = this.board.stones.flatMap(({ kind }, i) => (kind === 'jet' ? [i] : []))
    for (const i of jets) if (Math.random() < dt * 9) this.puffs.add(this.view.spot(i, 0.3), new Vector3(any(0.7), 2.7 + any(1), any(0.7)), 0.22 + any(0.12), 0.7, GOLD[Math.floor(Math.random() * 3)])
  }
}
