/** Pretend players, to test that the slingshot is a fair puzzle. */
import { bend, PLANET, type Flight, type Level, type Shot } from './slingGravity'
import type { SlingRound } from './slingRules'

const DEGREES = Math.PI / 180

/** Picks the next shot. `last` is what happened the time before, at the same gate. */
export type Player = (level: Level, last: { shot: Shot; flight: Flight } | undefined) => Shot

/** Plays until the round is won or lost. Returns how many probes he used, or 0 if he lost. */
export function playRound(round: SlingRound, player: Player): number {
  for (let used = 1; ; used++) {
    const flight = round.shoot(player(round.level, round.last))
    round.finish(flight)
    if (round.won) return used
    if (round.over) return 0
  }
}

const toPlanet = ({ from }: Level): number => Math.atan2(-from.y, -from.x)
export const toGate = ({ from, gate }: Level): number => Math.atan2(gate.y - from.y, gate.x - from.x)

/** Throws anywhere, but at least toward the side where things are. */
export const guesser =
  (random: () => number): Player =>
  (level) => ({ angle: toPlanet(level) + (random() - 0.5) * 180 * DEGREES, power: random() })

/** Aims near the gate every time, and never thinks about gravity. */
export const straightShooter =
  (random: () => number): Player =>
  (level) => ({ angle: toGate(level) + (random() - 0.5) * 16 * DEGREES, power: 0.4 + random() * 0.6 })

/**
 * Looks at his last path. Did it bend too much? Then he aims farther from the planet. Too little? Then closer. If
 * even a close pass does not bend enough, he throws more softly. `shaky` is how many degrees his hand is off.
 */
export function learner(random: () => number, shaky = 1.5): Player {
  let level: Level | undefined
  /** Which side of the planet he goes around, and how far beside it he aims: too close, and too far. */
  let side = 1
  let close = 0
  let far = 0
  let aim = 0
  let power = 1
  let tries = 0

  const start = (l: Level): void => {
    level = l
    tries = 0
    power = 1
    // Around the side away from the gate, because the planet bends the path toward itself.
    side = Math.sign(l.from.y * l.gate.x - l.from.x * l.gate.y) || 1
    close = Math.asin(PLANET / Math.hypot(l.from.x, l.from.y)) / DEGREES
    far = close + 34
    aim = close + 16
  }

  const learn = ({ flight }: { flight: Flight }): void => {
    tries++
    if (flight.end === 'planet' || (flight.end !== 'moon' && bend(level!, flight) === 'tooMuch')) close = aim
    else far = aim
    if (far - close < 4) {
      power -= 0.35
      far = close + 30
      close -= 1
    }
    aim = (close + far) / 2
  }

  return (l, last) => {
    if (level?.from !== l.from) start(l)
    else if (last) learn(last)
    return { angle: toPlanet(l) - side * (aim + (random() - 0.5) * 2 * shaky) * DEGREES, power: Math.max(0, Math.min(1, power)) }
  }
}
