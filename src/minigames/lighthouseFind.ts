/** Finds the decks with walls on wheels. That takes too long for a tablet, so tools/decks.mjs stores them, and the game never loads this file. */
import type { DeckRules } from '../content/stops'
import { startOf, type Deck } from './lighthouseBoard'
import { anyDeck, isDeep, isFair, type Random } from './lighthouseDeal'
import { chance, planner } from './lighthousePlayers'
import { wayFrom } from './lighthouseThinking'

export interface FindRules extends DeckRules {
  /** How often someone may win who thinks three steps ahead, from 0 to 1. */
  luck: number
}

/** The seven decks for three stars. */
export const FIND: FindRules[] = [
  { rings: 3, beams: 1, walls: 3, gaps: 6, carts: 1, steps: [6, 11], luck: 0.5 },
  { rings: 3, beams: 2, walls: 3, gaps: 4, carts: 1, steps: [7, 13], luck: 0.35 },
  { rings: 3, beams: 2, walls: 2, gaps: 5, carts: 2, steps: [8, 14], luck: 0.25 },
  { rings: 4, beams: 2, walls: 5, gaps: 8, carts: 2, steps: [9, 15], luck: 0.15 },
  { rings: 4, beams: 2, walls: 5, gaps: 9, carts: 2, steps: [11, 17], luck: 0.1 },
  { rings: 4, beams: 2, walls: 4, gaps: 10, carts: 2, steps: [13, 20], luck: 0.05 },
  { rings: 4, beams: 2, walls: 4, gaps: 10, carts: 2, steps: [15, 22], luck: 0.02 },
]

export function find(rules: FindRules, random: Random = Math.random): Deck {
  for (;;) {
    const deck = anyDeck(rules, random)
    if (isFair(deck) && isWorthPushing(deck) && isDeep(deck, rules) && chance(deck, planner(3)) <= rules.luck) return deck
  }
}

/** He has to push, and he needs the shade of every wall where he pushed it to. */
export function isWorthPushing(deck: Deck): boolean {
  const stuck = { ...deck, walls: [...deck.walls, ...deck.carts], carts: [] }
  return !wayFrom(stuck, startOf(stuck)) && deck.carts.every((cart) => !worksAside(deck, cart))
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
