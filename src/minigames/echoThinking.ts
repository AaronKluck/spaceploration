import { after, isWon, movesFrom, startOf, type Board, type Trail } from './echoBoard'

export const keyOf = ({ tiles }: Board, trail: Trail): number => trail.reduce((key, at) => key * tiles.length + at, 0)

/** Knows for one board how many steps are left from everywhere he can get to. */
export class EchoMind {
  /** The fewest steps to the goal. */
  private readonly far = new Map<number, number>()
  readonly shortest: number

  constructor(readonly board: Board) {
    const first = startOf(board)
    const from = new Map<number, number[]>()
    const seen = new Set([keyOf(board, first)])
    const all = [first]
    let ends: number[] = []
    for (const trail of all) {
      const key = keyOf(board, trail)
      if (isWon(board, trail)) {
        ends.push(key)
        continue
      }
      for (const to of movesFrom(board, trail)) {
        const later = after(trail, to)
        const then = keyOf(board, later)
        from.set(then, [...(from.get(then) ?? []), key])
        if (!seen.has(then)) all.push(later) && seen.add(then)
      }
    }
    for (const key of ends) this.far.set(key, 0)
    for (let steps = 1; ends.length; steps++) {
      ends = ends.flatMap((key) => from.get(key) ?? []).filter((key) => !this.far.has(key) && !!this.far.set(key, steps))
    }
    this.shortest = this.toGo(first)
  }

  toGo(trail: Trail): number {
    return this.far.get(keyOf(this.board, trail)) ?? Infinity
  }

  /** One of the shortest ways from here. */
  way(trail: Trail): number[] {
    if (isWon(this.board, trail) || this.toGo(trail) === Infinity) return []
    const to = movesFrom(this.board, trail).find((one) => this.toGo(after(trail, one)) < this.toGo(trail))!
    return [to, ...this.way(after(trail, to))]
  }
}
