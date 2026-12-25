/** Pretend players, for testing that the building puzzles need thought. */
import { nextStep } from './advice'
import { fly, isFuel, rangeOf, type Design, type PartKind, type StackPart } from './rules'
import { addPart, placePart, removePart } from './snapping'
import { partsIn, type Tray } from './tray'

export const EMPTY: Design = { stack: [], left: false, right: false, fins: false }

type Random = () => number
type Player = (tray: Tray, random: Random) => Design

/** Taps some pieces, whichever they are, and launches. */
export const tapsAnything: Player = (tray, random) => {
  const pieces = shuffled(piecesIn(tray), random)
  return tapOn(EMPTY, pieces.slice(0, 1 + Math.floor(random() * pieces.length)))
}

/** Taps every piece there is. */
export const tapsEverything: Player = (tray, random) => tapOn(EMPTY, shuffled(piecesIn(tray), random))

/** Knows what every rocket needs, and then taps some more pieces. */
export const knowsTheBasics: Player = (tray, random) => {
  const { rocket, rest } = basicRocket(tray)
  return tapOn(rocket, shuffled(rest, random).slice(0, Math.floor(random() * (rest.length + 1))))
}

/** Starts with the basics, and keeps one or two more pieces whenever the distance meter goes up. */
export const followsTheMeter: Player = (tray, random) => {
  let { rocket, rest } = basicRocket(tray)
  for (let i = 0; i < 80; i++) {
    const pieces = shuffled(rest, random)
    const count = 1 + Math.floor(random() * 2)
    const bigger = tapOn(rocket, pieces.slice(0, count))
    if (rangeOf(bigger) <= rangeOf(rocket)) continue
    rocket = bigger
    rest = pieces.slice(count)
  }
  return rocket
}

/** Does what "Show me" says until the rocket works. Returns how many steps that took. */
export function followsHints(start: Design, answer: Design, need: number): number {
  let d = start
  for (let steps = 0; steps < 40; steps++) {
    if (fly(d, need).kind === 'ok') return steps
    const step = nextStep(d, answer)
    if (!step) break
    d = step.do === 'add' ? placePart(d, step.kind, step.slot) : removePart(d, step.slot)
  }
  return Infinity
}

/** How often a player gets there, from 0 to 1. */
export function successRate(player: Player, tray: Tray, need: number, launches = 4000): number {
  const random = sameEveryTime()
  let arrived = 0
  for (let i = 0; i < launches; i++) if (fly(player(tray, random), need).kind === 'ok') arrived++
  return arrived / launches
}

export function sameEveryTime(seed = 7): Random {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}

function basicRocket(tray: Tray): { rocket: Design; rest: PartKind[] } {
  const rest = piecesIn(tray)
  const basics: ((part: PartKind) => boolean)[] = [
    (p) => p === 'engine',
    (p) => isFuel(p as StackPart),
    (p) => p === 'oxygen',
    (p) => p === 'cabin',
    (p) => p === 'fins',
  ]
  const taken = basics.map((wanted) => rest.splice(rest.findIndex(wanted), 1)[0])
  return { rocket: tapOn(EMPTY, taken), rest }
}

const piecesIn = (tray: Tray): PartKind[] => partsIn(tray).flatMap((part) => Array<PartKind>(tray[part]!).fill(part))
const tapOn = (d: Design, pieces: PartKind[]): Design => pieces.reduce((rocket, part) => addPart(rocket, part) ?? rocket, d)

function shuffled<T>(list: T[], random: Random): T[] {
  return list
    .map((item) => ({ item, order: random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item)
}
