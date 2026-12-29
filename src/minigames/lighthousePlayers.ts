/** Pretend players for the lighthouse. They only see what he sees. */
import { after, isCaught, isWon, moved, startOf, stepsFrom, type Deck, type State, type Step } from './lighthouseBoard'
import { keyOf, stepsToDoor } from './lighthouseThinking'

/** Further than any way to the door. */
const FAR = 99

/** Steps that this player likes equally well. */
export type Player = (deck: Deck, state: State, steps: Step[]) => Step[]

export const guesser: Player = (_deck, _state, steps) => steps

function nearest(deck: Deck, _state: State, steps: Step[]): Step[] {
  const far = steps.map(({ to }) => stepsToDoor(deck).get(to) ?? FAR)
  return steps.filter((_, i) => far[i] === Math.min(...far))
}

/** Runs straight to the door and does not look at the beam. */
export const runner: Player = nearest

const safe = (deck: Deck, state: State, steps: Step[]): Step[] => {
  const fine = steps.filter((step) => !isCaught(deck, state, step))
  return fine.length ? fine : steps
}

/** Goes anywhere, but never into the light. */
export const dodger: Player = (deck, state, steps) => safe(deck, state, steps)

/** Goes toward the door, but never into the light. */
export const looker: Player = (deck, state, steps) => nearest(deck, state, safe(deck, state, steps))

/** Thinks this many steps ahead, stays out of the light all the way, and goes where that gets nearest to the door. It pushes walls, too. */
export const planner = (ahead: number): Player => (deck, state, steps) => {
  const known = new Map<string, number>()
  const endOf = (from: State, step: Step, left: number): number => {
    if (isCaught(deck, from, step)) return FAR * 2
    return isWon(deck, moved(from, step)) ? -left : nearestIn(after(from, step), left)
  }
  const nearestIn = (from: State, left: number): number => {
    if (!left) return stepsToDoor(deck).get(from.at) ?? FAR
    const key = `${keyOf(deck, from)} ${left}`
    if (!known.has(key)) known.set(key, Math.min(...stepsFrom(deck, from).map((step) => endOf(from, step, left - 1))))
    return known.get(key)!
  }
  const ends = steps.map((step) => endOf(state, step, ahead - 1))
  return steps.filter((_, i) => ends[i] === Math.min(...ends))
}

/** How likely this player is to get to the door on one try. Walking in circles forever does not count. */
export function chance(deck: Deck, player: Player, most = 150): number {
  const index = new Map<string, number>()
  const states: State[] = []
  /** For every state, where its moves lead: a state, `WON` or `LOST`. */
  const leads: number[][] = []
  const [WON, LOST] = [-1, -2]
  const find = (state: State): number => {
    const key = keyOf(deck, state)
    if (!index.has(key)) {
      index.set(key, states.length)
      states.push(state)
    }
    return index.get(key)!
  }
  find(startOf(deck))
  for (let i = 0; i < states.length; i++) {
    const state = states[i]
    leads.push(player(deck, state, stepsFrom(deck, state)).map((step) => (isCaught(deck, state, step) ? LOST : isWon(deck, moved(state, step)) ? WON : find(after(state, step)))))
  }
  let odds = new Float64Array(states.length)
  for (let round = 0; round < most; round++) {
    odds = Float64Array.from(leads, (to) => to.reduce((sum, one) => sum + (one === WON ? 1 : one === LOST ? 0 : odds[one]), 0) / to.length)
  }
  return odds[0]
}
