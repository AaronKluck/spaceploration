import { after, isCaught, isWon, moved, SLICES, startOf, stepsFrom, type Deck, type State, type Step } from './lighthouseBoard'

/** Beams look the same after a part of a turn. */
export const keyOf = ({ beams }: Deck, { at, beam, carts }: State): string => `${at} ${beam % (SLICES / beams)} ${carts}`

/** The shortest safe way to the door, or none in this many steps. `change` can make a step do something else, or forbid it. */
export function wayFrom(deck: Deck, state: State, most = Infinity, change = (from: State, step: Step): [State, Step] | undefined => [from, step]): Step[] | undefined {
  let edge: { state: State; way: Step[] }[] = [{ state, way: [] }]
  const seen = new Set([keyOf(deck, state)])
  for (let far = 0; edge.length && far < most; far++) {
    const further: typeof edge = []
    for (const { state: at, way } of edge) {
      for (const taken of stepsFrom(deck, at)) {
        const [from, step] = change(at, taken) ?? []
        if (!from || !step) continue
        if (isCaught(deck, from, step)) continue
        if (isWon(deck, moved(from, step))) return [...way, step]
        const to = after(from, step)
        const key = keyOf(deck, to)
        if (seen.has(key)) continue
        seen.add(key)
        further.push({ state: to, way: [...way, step] })
      }
    }
    edge = further
  }
  return undefined
}

const known = new WeakMap<Deck, Map<number, number>>()

/** How many steps it is from everywhere to the door if there were no beam. Walls that he can push do not count as in the way. It is only worked out once. */
export function stepsToDoor(deck: Deck): Map<number, number> {
  if (!known.has(deck)) known.set(deck, walk({ ...deck, carts: [] }))
  return known.get(deck)!
}

function walk(deck: Deck): Map<number, number> {
  const far = new Map([[deck.door, 0]])
  const edge = [deck.door]
  for (const at of edge) {
    for (const { to } of stepsFrom(deck, { ...startOf(deck), at })) {
      if (far.has(to)) continue
      far.set(to, far.get(at)! + 1)
      edge.push(to)
    }
  }
  return far
}
