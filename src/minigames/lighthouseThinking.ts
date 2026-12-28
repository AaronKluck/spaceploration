import { after, isCaught, isWon, moved, SLICES, startOf, stepsFrom, type Deck, type State, type Step } from './lighthouseBoard'

/** Beams look the same after a part of a turn. */
export const keyOf = ({ beams }: Deck, { at, beam, loose }: State): string => `${at} ${beam % (SLICES / beams)} ${loose}`

/** The shortest safe way to the door, or none. */
export function wayFrom(deck: Deck, state: State): Step[] | undefined {
  let edge: { state: State; way: Step[] }[] = [{ state, way: [] }]
  const seen = new Set([keyOf(deck, state)])
  while (edge.length) {
    const further: typeof edge = []
    for (const { state: from, way } of edge) {
      for (const step of stepsFrom(deck, from)) {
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

/** How many steps it is from everywhere to the door if there were no beam. Loose rocks are in the way. */
export function stepsToDoor(deck: Deck, state: State): Map<number, number> {
  const far = new Map([[deck.door, 0]])
  const all = [deck.door]
  const empty = { ...state }
  for (const at of all) {
    for (const { to, push } of stepsFrom(deck, { ...empty, at })) {
      if (push || far.has(to)) continue
      far.set(to, far.get(at)! + 1)
      all.push(to)
    }
  }
  return far
}

export const canWin = (deck: Deck): boolean => !!wayFrom(deck, startOf(deck))
