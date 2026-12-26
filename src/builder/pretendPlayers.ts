/** Pretend players, for testing that the building puzzles need thought. */
import { nextStep } from './advice'
import type { Mission } from '../content/trays'
import { fly, isFuel, MAX_STACK, rangeOf, type Design, type Goal, type PartKind, type StackPart } from './rules'
import { addPart, placePart, removePart } from './snapping'
import { MOST_STARS, neatness } from './stars'
import { partsIn, type Tray } from './tray'

export const EMPTY: Design = { stack: [], left: false, right: false, fins: false }

type Puzzle = Pick<Mission, 'tray' | 'answer'>
type Random = () => number
type Player = (tray: Tray, random: Random, goal: Goal) => Design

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
export const followsTheMeter: Player = (tray, random, goal) => {
  let { rocket, rest } = basicRocket(tray)
  for (let i = 0; i < 80; i++) {
    const pieces = shuffled(rest, random)
    const count = 1 + Math.floor(random() * 2)
    const bigger = tapOn(rocket, pieces.slice(0, count))
    if (rangeOf(bigger, goal) <= rangeOf(rocket, goal)) continue
    rocket = bigger
    rest = pieces.slice(count)
  }
  return rocket
}

/** Does what "Show me" says until the rocket works. Returns how many steps that took. */
export function followsHints(start: Design, answer: Design, goal: Goal): number {
  let d = start
  for (let steps = 0; steps < 40; steps++) {
    if (fly(d, goal).kind === 'ok') return steps
    const step = nextStep(d, answer)
    if (!step) break
    d = step.do === 'add' ? placePart(d, step.kind, step.slot) : removePart(d, step.slot)
  }
  return Infinity
}

/** How often a player gets there, and how often in the neatest rocket. Both from 0 to 1. */
export function play(player: Player, { tray, answer }: Puzzle, goal: Goal, launches = 4000) {
  const random = sameEveryTime()
  let arrived = 0
  let neat = 0
  for (let i = 0; i < launches; i++) {
    const d = player(tray, random, goal)
    if (fly(d, goal).kind !== 'ok') continue
    arrived++
    if (neatness(d, answer) === MOST_STARS) neat++
  }
  return { arrived: arrived / launches, neat: neat / launches }
}

/** Every rocket that can be built from a tray, with fins, a cabin, and a Sun shield if there is one. Tank order inside a stage makes no difference. */
export function* everyRocket(tray: Tray): Generator<Design> {
  const kinds = partsIn(tray).filter((part): part is StackPart => !['booster', 'fins', 'cabin', 'sunShield', 'solarWings', 'nuclearBattery'].includes(part))
  const powers: Partial<Design>[] = [{}, ...(tray.solarWings ? [{ wings: true }] : []), ...(tray.nuclearBattery ? [{ battery: true }] : [])]
  const boosted = tray.booster === 2 ? powers.filter(({ wings }) => !wings).map((power) => ({ ...power, left: true, right: true })) : []
  function* grow(stack: StackPart[]): Generator<StackPart[]> {
    yield stack
    if (stack.length === MAX_STACK - 1) return
    for (const part of kinds) {
      const spare = stack.filter((p) => p === part).length < tray[part]!
      const last = stack.at(-1)
      const inOrder = !last || last === 'separator' || part === 'separator' || kinds.indexOf(part) >= kinds.indexOf(last)
      if (spare && inOrder) yield* grow([...stack, part])
    }
  }
  for (const stack of grow([])) {
    for (const extras of [...powers, ...boosted]) yield { ...EMPTY, stack: [...stack, 'cabin'], fins: true, shield: !!tray.sunShield, ...extras }
  }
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
  // A failed launch tells him about these.
  if (tray.sunShield) basics.push((p) => p === 'sunShield')
  if (tray.nuclearBattery) basics.push((p) => p === 'nuclearBattery')
  else if (tray.solarWings) basics.push((p) => p === 'solarWings')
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
