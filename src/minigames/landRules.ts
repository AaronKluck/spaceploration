/** The landing rules, without any 3D, so they can be tested on their own. */
import { smashRocks, type RockField } from './landRocks'

export const START_HEIGHT = 26
/** The best heights to open the parachute. */
export const CHUTE_GREEN = { from: 23, to: 15 }
/** The parachute lets go here, and the engine has to do the rest. */
const CHUTE_OFF = 9
const THRUST = 5.2
/** However weak the gravity, the lander is pulled down this hard, so landing never takes forever. */
const LEAST_PULL = 0.8
/** The lander hovers this long the first time, while the instructions are read out. */
const HOVER_SECONDS = 5
const BOUNCE_SECONDS = 3.2
/** Steering: the fastest it goes sideways, how quickly it gets there, and how far out it may go. */
const SIDE_SPEED = 4.2
const SIDE_PUSH = 11
const SIDE_EDGE = 7

type Mode = 'chute' | 'fall' | 'bounce' | 'landed'
/** Something that just happened, for the screen to show and say. */
export type News = 'chuteGood' | 'chuteLate' | 'tooFast' | 'hitRock' | 'landed' | 'again'

const clamp = (n: number, most: number): number => Math.max(-most, Math.min(most, n))

export class Landing {
  mode: Mode = 'fall'
  height = START_HEIGHT
  /** How fast it is going down. */
  speed = 0
  firing = false
  /** How far it is to the side, and how fast it is going there. */
  x = 0
  sideSpeed = 0
  /** Where he is pointing. Only used where there are rocks to steer around. */
  steerTo?: number
  private misses = 0
  private hover = HOVER_SECONDS
  private bouncing = 0

  constructor(
    private readonly gravity: number,
    private readonly air: boolean,
    private readonly field?: RockField,
  ) {
    // There is more to explain where he has to steer.
    if (field) this.hover *= 2
    this.start()
  }

  get hovering(): boolean {
    return this.hover > 0
  }

  /** Every miss makes the next try a bit easier. */
  get safeSpeed(): number {
    return 2.6 + this.misses * 0.9
  }

  private get pull(): number {
    const eased = Math.max(LEAST_PULL, this.gravity) * Math.max(0.55, 1 - this.misses * 0.12)
    return this.air && this.height > CHUTE_OFF ? eased * 0.25 : eased
  }

  private start(): void {
    this.mode = this.air ? 'chute' : 'fall'
    this.height = START_HEIGHT
    this.speed = this.air ? 3.2 : 1
    this.x = this.field?.start ?? 0
    this.steerTo = undefined
  }

  /** The button went down or up. */
  press(down: boolean): News | undefined {
    if (this.mode === 'chute') {
      if (down && this.height < CHUTE_GREEN.from) return this.openChute('chuteGood')
      return
    }
    this.firing = down && this.mode === 'fall'
    if (this.firing) this.hover = 0
  }

  update(dt: number): News | undefined {
    if (this.field && (this.mode === 'chute' || this.mode === 'fall')) this.steer(dt)
    this.hover -= dt
    if (this.hovering) return
    if (this.mode === 'chute') return this.drop(dt)
    if (this.mode === 'fall') return this.fall(dt)
    if (this.mode === 'bounce') return this.bounce(dt)
  }

  /** Speeds up toward where he points, and slows down in time to stop there. */
  private steer(dt: number): void {
    const to = clamp(this.steerTo ?? this.x, SIDE_EDGE)
    const want = clamp((to - this.x) * 2.5, SIDE_SPEED)
    this.sideSpeed += clamp(want - this.sideSpeed, SIDE_PUSH * dt)
    this.x += this.sideSpeed * dt
  }

  private openChute(news: News): News {
    this.mode = 'fall'
    this.speed = 2.4
    return news
  }

  /** Falling before the parachute opens. */
  private drop(dt: number): News | undefined {
    this.speed = Math.min(7, this.speed + 1.2 * dt)
    this.height -= this.speed * dt
    if (this.height < CHUTE_GREEN.to) return this.openChute('chuteLate')
  }

  private fall(dt: number): News | undefined {
    this.speed += (this.pull - (this.firing ? THRUST : 0)) * dt
    // Never shoot back up into space.
    this.speed = Math.max(this.speed, this.height > START_HEIGHT - 2 ? 0.4 : -1.2)
    this.height -= this.speed * dt
    if (this.field && smashRocks(this.field, this.x, this.height)) return this.miss('hitRock')
    if (this.height <= 0) return this.touchDown()
  }

  private touchDown(): News {
    this.height = 0
    if (this.speed > this.safeSpeed) return this.miss('tooFast')
    this.stop('landed')
    return 'landed'
  }

  private stop(mode: 'landed' | 'bounce'): void {
    this.mode = mode
    this.firing = false
    this.sideSpeed = 0
  }

  private miss(news: News): News {
    this.misses++
    this.stop('bounce')
    this.bouncing = BOUNCE_SECONDS
    this.speed = -Math.min(6, Math.max(2, this.speed * 0.8))
    return news
  }

  private bounce(dt: number): News | undefined {
    this.speed += 4 * dt
    this.height = Math.max(0, this.height - this.speed * dt)
    if (this.height === 0 && this.speed > 0) this.speed *= -0.45
    this.bouncing -= dt
    if (this.bouncing > 0) return
    this.start()
    return 'again'
  }
}

const PUSH_OFF = 3.1
const LONGEST_JUMP = 8

/**
 * He pushes off equally hard everywhere, so real gravity decides how high he goes.
 * Where the jump would last very long, he goes just as high, but faster.
 */
export function jumpOff(weight: number): { speed: number; pull: number } {
  const pull = 9.8 * weight
  const faster = Math.max(1, (2 * PUSH_OFF) / pull / LONGEST_JUMP)
  return { speed: PUSH_OFF * faster, pull: pull * faster ** 2 }
}
