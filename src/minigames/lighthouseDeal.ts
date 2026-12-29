import type { DeckRules } from '../content/stops'
import { isShady, SLICES, startOf, stepsFrom, type Deck } from './lighthouseBoard'
import { chance, dodger, guesser, looker, runner } from './lighthousePlayers'
import { stepsToDoor, wayFrom } from './lighthouseThinking'

type Random = () => number

/** The slice closest to us. He always starts there. */
const FRONT = 9

/** Walking anywhere may not win more often than this. */
const GUESSING = 0.08
/** Running straight to the door may not either. */
const HASTY = 0.01

/** A new deck that needs thought: a stored one, but not the same as `last`, or one made right now. */
export function deal(rules: DeckRules | Deck[], last?: Deck): Deck {
  if (Array.isArray(rules)) {
    const others = rules.filter((deck) => deck !== last)
    return others[Math.floor(Math.random() * others.length)]
  }
  for (;;) {
    const made = tryDeal(rules, Math.random)
    if (made) return made
  }
}

/** Makes the next deck a little at a time while he plays. */
export class DealAhead {
  private made?: Deck

  /** `last` is the deck he had before, so that he does not get it again. */
  constructor(
    private readonly rules: DeckRules | Deck[],
    private readonly last?: Deck,
  ) {}

  work(ms: number): void {
    if (Array.isArray(this.rules)) return
    const end = performance.now() + ms
    while (!this.made && performance.now() < end) this.made = tryDeal(this.rules, Math.random)
  }

  finish(): Deck {
    return this.made ?? deal(this.rules, this.last)
  }
}

export function tryDeal(rules: DeckRules, random: Random): Deck | undefined {
  const deck = anyDeck(rules, random)
  return isFair(deck) && isDeep(deck, rules) && isHardToGuess(deck, rules) ? deck : undefined
}

export function anyDeck({ rings, beams, walls, gaps, carts = 0 }: DeckRules, random: Random): Deck {
  const all = Array.from({ length: rings * SLICES }, (_, i) => i)
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[all[i], all[j]] = [all[j], all[i]]
  }
  const start = Math.floor(random() * rings) * SLICES + FRONT
  all.splice(all.indexOf(start), 1)
  const take = (count: number): number[] => all.splice(0, count)
  const [door] = take(1)
  return { rings, beams, beam: Math.floor(random() * SLICES), start, door, carts: take(carts).sort((a, b) => a - b), walls: take(walls), gaps: take(gaps) }
}

/** He starts in the dark with somewhere to go, and the door is where the light can get to it. */
export function isFair(deck: Deck): boolean {
  const first = startOf(deck)
  if (!isShady(deck, first, deck.start) || isShady(deck, first, deck.door)) return false
  return stepsFrom(deck, first).length >= 3 && stepsToDoor(deck).has(deck.start)
}

/** The way is as long as it should be. */
export function isDeep(deck: Deck, { steps: [least, most] }: DeckRules): boolean {
  const way = wayFrom(deck, startOf(deck), most)
  return !!way && way.length >= least
}

/** Running straight to the door sometimes works. */
export const isForRunners = (deck: Deck): boolean => chance(deck, runner) > HASTY

/** With `gentle`, looking one step ahead always works. Nothing simpler does, however easy the deck is. */
function isHardToGuess(deck: Deck, { gentle, fair = 0, luck = 1 }: DeckRules): boolean {
  if (isForRunners(deck)) return false
  const looks = chance(deck, looker)
  if (gentle ? looks < 0.999 : looks < fair || looks > luck) return false
  return chance(deck, guesser) <= GUESSING && (!!gentle || chance(deck, dodger) <= Math.max(luck, 0.2))
}
