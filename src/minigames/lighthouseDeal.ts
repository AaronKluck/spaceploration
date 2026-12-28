import { isShady, SLICES, startOf, stepsFrom, type Deck } from './lighthouseBoard'
import { chance, dodger, guesser, looker, runner } from './lighthousePlayers'
import { stepsToDoor, wayFrom } from './lighthouseThinking'

export interface DeckRules {
  rings: number
  beams: 1 | 2
  rocks: number
  holes: number
  loose?: number
  /** Steps of the shortest way: at least, and at most. */
  steps: [number, number]
  /** Going toward the door always works, if he stays out of the light. */
  gentle?: true
  /** How often someone may win who only looks one step ahead, from 0 to 1. */
  luck?: number
}

type Random = () => number

/** The slice closest to us. He always starts there. */
const FRONT = 9

/** Walking anywhere may not win more often than this. */
const GUESSING = 0.08
/** Running straight to the door may not either. */
const HASTY = 0.01

/** A new deck that needs thought. */
export function deal(rules: DeckRules, random: Random = Math.random): Deck {
  for (;;) {
    const made = tryDeal(rules, random)
    if (made) return made
  }
}

/** Makes the next deck a little at a time while he plays. */
export class DealAhead {
  private made?: Deck

  constructor(private readonly rules: DeckRules) {}

  work(ms: number): void {
    const end = performance.now() + ms
    while (!this.made && performance.now() < end) this.made = tryDeal(this.rules, Math.random)
  }

  finish(): Deck {
    return this.made ?? deal(this.rules)
  }
}

export function tryDeal(rules: DeckRules, random: Random): Deck | undefined {
  const { rings, beams, luck = 1 } = rules
  const all = Array.from({ length: rings * SLICES }, (_, i) => i)
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[all[i], all[j]] = [all[j], all[i]]
  }
  const take = (count: number): number[] => all.splice(0, count)
  const start = Math.floor(random() * rings) * SLICES + FRONT
  all.splice(all.indexOf(start), 1)
  const [door] = take(1)
  const loose = take(rules.loose ?? 0).sort((a, b) => a - b)
  const deck: Deck = { rings, beams, beam: Math.floor(random() * SLICES), start, door, loose, rocks: take(rules.rocks), holes: take(rules.holes) }
  const first = startOf(deck)
  // He starts in the dark, and the door is where the light can get to it.
  if (!isShady(deck, first, start) || isShady(deck, first, door)) return undefined
  if (!stepsToDoor(deck, first).has(start) && !loose.length) return undefined
  const way = wayFrom(deck, first)
  if (!way || way.length < rules.steps[0] || way.length > rules.steps[1]) return undefined
  if (loose.length && wayFrom({ ...deck, rocks: [...deck.rocks, ...loose], loose: [] }, { ...first, loose: [] })) return undefined
  if (stepsFrom(deck, first).length < 3) return undefined
  if (chance(deck, runner) > HASTY || chance(deck, guesser) > GUESSING) return undefined
  if (rules.gentle) return chance(deck, looker) > 0.999 ? deck : undefined
  return chance(deck, looker) <= luck && chance(deck, dodger) <= Math.max(luck, 0.2) ? deck : undefined
}
