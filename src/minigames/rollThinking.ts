import { isWon, keyOf, turn, WAYS, type Board, type State, type Way } from './rollBoard'

/** The fewest turns from here that bring everything home, or nothing if it takes more than `most`. */
export function shortest(board: Board, from: State, most: number): Way[] | undefined {
  if (isWon(board, from)) return []
  const seen = new Set([keyOf(board, from)])
  let now: { state: State; ways: Way[] }[] = [{ state: from, ways: [] }]
  for (let turns = 1; turns <= most && now.length; turns++) {
    const later: typeof now = []
    for (const { state, ways } of now) {
      for (const way of WAYS) {
        const after = turn(board, state, way).state
        const key = keyOf(board, after)
        if (after.lost || seen.has(key)) continue
        if (isWon(board, after)) return [...ways, way]
        seen.add(key)
        later.push({ state: after, ways: [...ways, way] })
      }
    }
    now = later
  }
  return undefined
}

/** How often someone wins who turns the wheel any old way, from 0 to 1. Worked out exactly. */
export function luck(board: Board, from: State, turns: number, known = new Map<string, number>()): number {
  if (isWon(board, from)) return 1
  if (from.lost || !turns) return 0
  const key = `${turns} ${keyOf(board, from)}`
  const before = known.get(key)
  if (before !== undefined) return before
  const chance = WAYS.reduce((sum, way) => sum + luck(board, turn(board, from, way).state, turns - 1, known) / 2, 0)
  known.set(key, chance)
  return chance
}
