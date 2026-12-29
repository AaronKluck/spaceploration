/** Finds the decks with walls on wheels. That takes too long for a tablet, so tools/decks.mjs stores them, and the game never loads this file. */
import type { DeckRules } from '../content/stops'
import { after, beamsAt, isCaught, isShady, isWon, moved, SLICES, sliceOf, startOf, stepsFrom, type Deck, type State, type Step, type Way } from './lighthouseBoard'
import { anyDeck, isDeep, isFair, isForRunners } from './lighthouseDeal'
import { chance, planner } from './lighthousePlayers'
import { keyOf, wayFrom } from './lighthouseThinking'

export interface FindRules extends DeckRules {
  /** How often someone may win who thinks three steps ahead, from 0 to 1. */
  luck: number
  /** What he has to think of on this deck, so that no two in a run feel the same. */
  idea: (deck: Deck) => boolean
}

/** The seven decks for three stars. `back` is against the beam, and `on` is along with it. */
export const FIND: FindRules[] = [
  // Roll a wall against the beam, and hop behind it when they meet.
  { rings: 3, beams: 1, walls: 3, gaps: 6, carts: 1, steps: [6, 11], luck: 0.5, idea: (deck) => isEnough(deck, 'back') },
  // Push it inward and stay right behind it.
  { rings: 3, beams: 2, walls: 3, gaps: 5, carts: 1, steps: [5, 14], luck: 0.6, idea: (deck) => isEnough(deck, 'in') && !isEnough(deck, 'back', 'on', 'out') },
  // Hide behind the same wall in two places.
  { rings: 3, beams: 2, walls: 3, gaps: 5, carts: 1, steps: [8, 17], luck: 0.2, idea: (deck) => hides(deck) > 1 && isEnough(deck, 'back', 'in') },
  // Roll it along with the beam.
  { rings: 3, beams: 2, walls: 3, gaps: 4, carts: 1, steps: [8, 17], luck: 0.2, idea: (deck) => isEnough(deck, 'on', 'in') && !isEnough(deck, 'back', 'in', 'out') },
  // First inward, and then along with the beam.
  { rings: 4, beams: 2, walls: 4, gaps: 10, carts: 1, steps: [9, 19], luck: 0.2, idea: (deck) => !isEnough(deck, 'back', 'in', 'out') && !isEnough(deck, 'back', 'on', 'out') },
  // Two walls, and three times to hide.
  { rings: 4, beams: 2, walls: 4, gaps: 8, carts: 2, steps: [10, 20], luck: 0.05, idea: (deck) => hides(deck) > 2 },
  // Two walls, and one of them goes along with the beam.
  { rings: 4, beams: 2, walls: 3, gaps: 7, carts: 2, steps: [11, 22], luck: 0.05, idea: (deck) => !isEnough(deck, 'back', 'in', 'out') },
]

export function find(rules: FindRules): Deck {
  for (;;) {
    const any = anyDeck(rules, Math.random)
    if (!isFair(any)) continue
    const deck = withoutWaiting(any)
    if (isGood(deck, rules)) return deck
  }
}

/** If he has to wait at the start, the beam starts further along instead. */
export function withoutWaiting(deck: Deck): Deck {
  const waits = wayFrom(deck, startOf(deck))?.findIndex(({ way }) => way !== 'wait') ?? 0
  return { ...deck, beam: (deck.beam + waits) % SLICES }
}

export const isGood = (deck: Deck, rules: FindRules): boolean =>
  isDeep(deck, rules) && isWorthPushing(deck) && rules.idea(deck) && !isForRunners(deck) && chance(deck, planner(3)) <= rules.luck

/** He has to push, and he needs the shade of every wall where he pushed it to. */
const isWorthPushing = (deck: Deck): boolean => !isEnough(deck) && deck.carts.every((cart) => !worksAside(deck, cart))

/** Is there a way if he only pushes walls in these directions? */
function isEnough(deck: Deck, ...ways: Way[]): boolean {
  return !!wayFrom(deck, startOf(deck), Infinity, (state, step) => (step.push && !ways.includes(step.way) ? undefined : [state, step]))
}

/** Is there still a way if this wall is gone as soon as he pushes it? Then he only has to push it out of his way. */
function worksAside(deck: Deck, cart: number): boolean {
  const way = wayFrom(deck, startOf(deck), Infinity, (state, step) => {
    const isGone = state.carts.length < deck.carts.length
    if (isGone || step.push?.from !== cart) return [state, step]
    return [{ ...state, carts: state.carts.filter((spot) => spot !== cart) }, { way: step.way, to: step.to }]
  })
  return !!way
}

/** How many times a wall on wheels has to keep the beam off him, if he hides as little as he can. */
function hides(deck: Deck): number {
  const seen = new Set<string>()
  let now = [startOf(deck)]
  for (let times = 0; now.length; times++) {
    const later: State[] = []
    // `now` grows on the way.
    for (const state of now) {
      const key = keyOf(deck, state)
      if (seen.has(key)) continue
      seen.add(key)
      for (const step of stepsFrom(deck, state)) {
        if (isCaught(deck, state, step)) continue
        if (isWon(deck, moved(state, step))) return times
        ;(isHidden(deck, state, step) ? later : now).push(after(state, step))
      }
    }
    now = later
  }
  return Infinity
}

/** Would the beam get him here if there were no walls on wheels? */
function isHidden(deck: Deck, state: State, step: Step): boolean {
  const there = after(state, step)
  const isIn = [state, there].some(({ beam }) => beamsAt(deck, beam).includes(sliceOf(there.at)))
  return isIn && !isShady(deck, { ...there, carts: [] }, there.at)
}
