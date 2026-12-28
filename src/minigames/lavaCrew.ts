import { Group, MathUtils, type Mesh } from 'three'
import { Glasshopper, LittleOne, squashAt } from '../galaxy/glasshopper'
import { startOf, waiting, type Board, type State } from './lavaBoard'
import { beam, TOP } from './lavaModels'
import { LOFT, type LavaView } from './lavaView'

const DANCE = 2.6

/** The hopper is on its way from one stone to another. */
interface Flight {
  from: number
  to: number
  high: number
  seconds: number
  /** From 0 to 1. */
  t: number
  then: () => void
}

/** The hopper and its little ones. */
export class LavaCrew {
  readonly group = new Group()
  private readonly hopper = new Glasshopper()
  private readonly beam: Mesh = beam()
  private little: { at: number; one: LittleOne; isPicked: boolean }[] = []
  /** Stones of little ones that nobody can get to any more. */
  lost: number[] = []
  private board!: Board
  private at = 0
  private flight?: Flight
  private time = 0
  private dancing = 0
  /** How far they have floated up to the ship, from 0 to 1. */
  private lift = 0
  isLifting = false

  constructor(private readonly view: LavaView) {
    this.group.add(this.hopper.group, this.beam)
  }

  lay(board: Board): void {
    for (const { one } of this.little) one.group.removeFromParent()
    this.board = board
    const babies = waiting(board, startOf(board))
    this.little = babies.map((at, i) => ({ at, one: new LittleOne(i), isPicked: false }))
    this.reset()
  }

  /** Everybody is back where they were at the start. */
  reset(): void {
    this.at = this.board.start
    this.flight = undefined
    this.isLifting = false
    this.lift = this.dancing = 0
    this.lost = []
    for (const some of this.little) {
      some.isPicked = false
      this.group.add(some.one.group)
    }
    this.place()
  }

  /** After the board has turned, too. */
  place(): void {
    this.view.spot(this.at, TOP, this.hopper.group.position)
    for (const { at, one, isPicked } of this.little) if (!isPicked) this.view.spot(at, TOP, one.group.position)
  }

  fly(to: number, seconds: number, high: number, then: () => void): void {
    this.flight = { from: this.at, to, high, seconds, t: 0, then }
    this.at = to
  }

  /** The little one here climbs on top of the others. Returns false if there is none. */
  pickUp(): boolean {
    const some = this.little.find(({ at, isPicked }) => at === this.at && !isPicked)
    if (!some) return false
    some.one.group.position.set(0, 0.1 + this.hopper.back.children.length * 0.27, 0)
    some.isPicked = true
    this.hopper.back.add(some.one.group)
    return true
  }

  dance(): void {
    this.dancing = DANCE
  }

  update(dt: number, state: State): void {
    this.time += dt
    this.hopper.squash = 0
    if (this.dancing > 0) this.bounce(dt)
    else if (this.flight) this.travel(this.flight, dt)
    this.float(dt)
    this.hopper.update(dt)
    const left = new Set(waiting(this.board, state))
    for (const { at, one } of this.little) {
      one.update(dt)
      if (left.has(at)) one.group.position.y = TOP + this.call(at) + this.lift * LOFT
    }
  }

  private bounce(dt: number): void {
    this.dancing -= dt
    const t = (this.time * 1.9) % 1
    this.hopper.squash = squashAt(t)
    this.hopper.group.position.y = TOP + arc(t) * 0.45
    this.hopper.group.rotation.y += dt * 4
  }

  private travel(flight: Flight, dt: number): void {
    flight.t = Math.min(1, flight.t + dt / flight.seconds)
    const { position } = this.hopper.group
    position.lerpVectors(this.view.spot(flight.from), this.view.spot(flight.to), inAir(flight.t))
    position.y = TOP + arc(flight.t) * flight.high
    this.hopper.squash = squashAt(flight.t)
    if (flight.t < 1) return
    this.flight = undefined
    flight.then()
  }

  private float(dt: number): void {
    const { position } = this.hopper.group
    this.beam.visible = this.isLifting
    if (!this.isLifting) return
    this.lift = Math.min(1, this.lift + dt * 0.8)
    position.y = TOP + this.lift ** 2 * (LOFT - 1)
    this.beam.position.set(position.x, 0, position.z)
    this.beam.scale.set(1.15, LOFT, 1.15)
  }

  /** A little one that is left behind jumps up and down. */
  private call(at: number): number {
    return this.lost.includes(at) ? Math.abs(Math.sin(this.time * 9)) * 0.35 : 0
  }
}

/** It crouches first and lands at the end, so it is in the air only in between. */
const inAir = (t: number): number => MathUtils.clamp((t - 0.14) / 0.72, 0, 1)
const arc = (t: number): number => Math.sin(inAir(t) * Math.PI)
