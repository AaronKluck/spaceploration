import { bounce, canHoldMirror, IN, nextSpot, type Board, type Mirrors, type Spot, type Turn, type Way } from './mirrorBoard'

/** How a clever player thinks: follow the light from the Sun, and try a mirror in each place it crosses. */

interface Beam {
  spot: Spot | undefined
  way: Way
}

/** Every way to light up all the ice. Only counts mirrors that the light really hits. Stops once it knows of `enough` ways. */
export function solutions(board: Board, mostMirrors = board.mirrors, enough = Infinity): Mirrors[] {
  const found = new Map<string, Mirrors>()
  const mirrors = new Map<Spot, Turn>()
  /** Squares the light already crossed. A mirror there would change the way behind us. */
  const crossed = new Set<Spot>()
  /** The ways light already left a half mirror. */
  const split = new Set<string>()

  /** `others` are the beams from half mirrors that he still has to think about. */
  function follow({ spot, way }: Beam, others: Beam[]): void {
    if (found.size >= enough) return
    if (spot === undefined || board.rocks.has(spot)) return others.length ? follow(others[0], others.slice(1)) : check()
    const on = (next: Way): Beam => ({ spot: nextSpot(spot, next), way: next })
    const standing = mirrors.get(spot) ?? board.stuck.get(spot)
    if (standing) return follow(on(bounce(way, standing)), others)
    const half = board.halves.get(spot)
    if (half) return splitUp(spot, [way, bounce(way, half)].map(on), others)
    const isNew = !crossed.has(spot)
    if (isNew && mirrors.size < mostMirrors && canHoldMirror(board, spot)) {
      for (const turn of ['\\', '/'] as const) {
        mirrors.set(spot, turn)
        follow(on(bounce(way, turn)), others)
        mirrors.delete(spot)
      }
    }
    crossed.add(spot)
    follow(on(way), others)
    if (isNew) crossed.delete(spot)
  }

  function splitUp(spot: Spot, beams: Beam[], others: Beam[]): void {
    const isNew = beams.filter(({ way }) => !split.has(`${spot} ${way}`))
    isNew.forEach(({ way }) => split.add(`${spot} ${way}`))
    follow({ spot: undefined, way: IN }, [...isNew, ...others])
    isNew.forEach(({ way }) => split.delete(`${spot} ${way}`))
  }

  function check(): void {
    if ([...board.ice].every((s) => crossed.has(s))) found.set([...mirrors].sort(([a], [b]) => a - b).join(' '), new Map(mirrors))
  }

  follow({ spot: board.entry, way: IN }, [])
  return [...found.values()]
}
