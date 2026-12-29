/** One run of the flyby game: a few robots for every flight, and one flight after another. No 3D in here. */
import type { Flyby } from '../content/place'
import type { Wish } from './flybyBoard'
import { deal, type Deal } from './flybyDeal'
import { badStops, emptyPlan, flyPlan, missingFrom, shotsIn, type Plan, type Shot } from './flybyPlan'

/** How many robots he can send past the same moons. */
export const ROBOTS = 3

export class FlybyRound {
  robots = ROBOTS
  plan: Plan = []
  /** The stops where the last flight got a bad picture. */
  bad = new Set<number>()
  /** The last robot is past, and something is still missing. */
  over = false
  private dealt!: Deal
  /** Times he ran out of robots at each flight. Each one brings more help there: first the dots, and then the gift. */
  private readonly losses: number[]

  constructor(
    readonly flights: Flyby[],
    /** How many flights he has finished. */
    public at = 0,
    /** Without any robots left, he also goes back one flight. */
    private readonly backOne = false,
    private readonly random = Math.random,
    /** He sees the dots from the start, so the first lost box already brings the gift. */
    private readonly startsWithDots = false,
  ) {
    this.losses = flights.map(() => 0)
    this.next()
  }

  /** New moons, and a full box of robots. */
  next(): void {
    this.dealt = deal(this.flights[this.at], this.random)
    this.robots = ROBOTS
    this.bad = new Set()
    this.over = false
    this.plan = emptyPlan(this.board).map((_, stop) => (stop === this.gift ? this.answer[stop] : undefined))
  }

  get board(): Deal['board'] {
    return this.dealt.board
  }

  /** A plan that works. */
  get answer(): Plan {
    return this.dealt.answer
  }

  /** He ran out of robots at this flight before. */
  get lostHere(): boolean {
    return this.losses[this.at] > 0
  }

  /** He sees which stops everything is in sight from. */
  get showsDots(): boolean {
    return this.help > 0
  }

  /** One picture is planned for him. It is the hardest one to think of: the first. */
  get gift(): number | undefined {
    return this.help > 1 ? this.answer.findIndex(Boolean) : undefined
  }

  private get help(): number {
    return this.losses[this.at] + Number(this.startsWithDots)
  }

  get filmLeft(): number {
    return this.board.film - shotsIn(this.plan)
  }

  get won(): boolean {
    return this.at === this.flights.length
  }

  get goesBackOne(): boolean {
    return this.backOne && this.at > 0
  }

  /** Plans a picture at this stop, or takes it out. */
  aim(stop: number, wish: Wish | undefined): void {
    this.plan = this.plan.map((before, at) => (at === stop ? wish : before))
    this.bad.delete(stop)
  }

  /** Uses up a robot, and says what it will see. Call `finish` once it is past the last stop. */
  launch(): Shot[] {
    this.robots--
    return flyPlan(this.board, this.plan)
  }

  /** Says if he got every picture. If so, he may go on to the next flight. */
  finish(shots: Shot[]): boolean {
    this.bad = badStops(shots)
    const isDone = !missingFrom(this.board, this.plan).length
    if (isDone) this.at++
    else this.over = !this.robots
    return isDone
  }

  /** How many flights he has for good. Losing takes one away at once, so he cannot get around that by leaving. */
  get kept(): number {
    return this.over && this.goesBackOne ? this.at - 1 : this.at
  }

  /** After he ran out of robots. */
  again(): void {
    this.losses[this.at]++
    if (this.goesBackOne) this.at--
    this.next()
  }
}
