/** Pretend players, to test that the slingshot is a fair puzzle. */
import { PLANET, whereAt, whyMissed, type Flight, type Level, type Point, type Shot } from './slingGravity'
import type { Memory, SlingRound } from './slingRules'

const DEGREES = Math.PI / 180

/** Picks the next shot. `last` is what happened the time before, at the same gate. */
export type Player = (level: Level, last: Memory | undefined) => Shot

/** Plays until the round is won or lost. Returns how many probes he used, or 0 if he lost. */
export function playRound(round: SlingRound, player: Player): number {
  for (let used = 1; ; used++) {
    const flight = round.shoot(player(round.level, round.last))
    round.finish(flight)
    if (round.won) return used
    if (round.over) return 0
  }
}

const toward = ({ from }: Level, { x, y }: Point): number => Math.atan2(y - from.y, x - from.x)
const toPlanet = (level: Level): number => toward(level, { x: 0, y: 0 })
/** Straight at the ring that comes first. */
export const toRing = (level: Level): number => toward(level, level.stop ?? level.gate)
const within = (value: number, low: number, high: number): number => Math.max(low, Math.min(high, value))

/** Throws anywhere, but at least toward the side where things are. */
export const guesser =
  (random: () => number): Player =>
  (level) => ({ angle: toPlanet(level) + (random() - 0.5) * 180 * DEGREES, power: random() })

/** Aims near the ring every time, and never thinks about gravity. */
export const straightShooter =
  (random: () => number): Player =>
  (level) => ({ angle: toRing(level) + (random() - 0.5) * 16 * DEGREES, power: 0.4 + random() * 0.6 })

// ---------- Players who look at their last path ----------

/** Works out one level. `aim` is in degrees away from the planet, on the side that he throws past. */
interface Plan {
  side: number
  aim: number
  power: number
  learn(flight: Flight): void
}

/** Remembers which aims were too close to the planet and which were too far. `shaky` is how many degrees his hand is off. */
export const learner = (random: () => number, shaky = 1.5): Player => thinker(random, shaky, (level) => new Careful(level))

/** Also sees what went wrong, but forgets every throw before that one, and just tries a bit more or a bit less. */
export const careless = (random: () => number, shaky = 1.5): Player => thinker(random, shaky, (level) => new Careless(level, random))

function thinker(random: () => number, shaky: number, planFor: (level: Level) => Plan): Player {
  let from: Point | undefined
  let plan: Plan
  return (level, last) => {
    if (from !== level.from) plan = planFor(level)
    else if (last) plan.learn(last.flight)
    from = level.from
    return { angle: toPlanet(level) + plan.side * (plan.aim + (random() - 0.5) * 2 * shaky) * DEGREES, power: within(plan.power, 0, 1) }
  }
}

/** Past the planet on the side of the blue ring, or ahead of a moving one. Otherwise around the far side, because the planet bends the path toward itself. */
function firstSide(level: Level): number {
  const { from, stop, gate, orbit } = level
  const { x, y } = stop ?? whereAt(level, gate, 1)
  return Math.sign(from.y * x - from.x * y) * (stop || orbit ? 1 : -1) || 1
}

/** How many degrees the edge of the planet is away from its middle, seen from the launcher. */
const edgeOf = ({ from }: Level): number => Math.asin(PLANET / Math.hypot(from.x, from.y)) / DEGREES
/** Did he throw too close to the planet? */
const tooClose = (level: Level, flight: Flight): boolean => flight.end === 'planet' || whyMissed(level, flight).how === 'tooMuch'

/** Every miss was too close to the planet, or too far away. When there is nothing left in between, he pulls less. */
class Careful implements Plan {
  readonly side: number
  aim: number
  power = 1
  private close: number
  private far: number
  /** A softer throw bends more, so it can start farther away. With a blue ring to get through, not by much. */
  private readonly room: { least: number; most: number }

  constructor(private readonly level: Level) {
    this.room = level.stop ? { least: 8, most: 18 } : { least: 4, most: 30 }
    this.side = firstSide(level)
    this.close = edgeOf(level)
    this.far = this.close + 34
    this.aim = this.close + 16
  }

  learn(flight: Flight): void {
    if (tooClose(this.level, flight)) this.close = this.aim
    else this.far = this.aim
    if (this.far - this.close < this.room.least) this.pullLess()
    this.aim = (this.close + this.far) / 2
  }

  private pullLess(): void {
    this.power -= 0.35
    this.far = this.close + this.room.most
    this.close -= 1
  }
}

class Careless implements Plan {
  readonly side: number
  aim: number
  power = 1

  constructor(
    private readonly level: Level,
    private readonly random: () => number,
  ) {
    this.side = firstSide(level)
    this.aim = edgeOf(level) + 16
  }

  learn(flight: Flight): void {
    const more = (tooClose(this.level, flight) ? 1 : -1) * this.random()
    if (this.random() < 0.6) this.aim += more * 20
    else this.power = within(this.power + more, 0, 1)
  }
}
