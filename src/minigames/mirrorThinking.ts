import { bounce, canHoldMirror, IN, nextSpot, type Board, type Mirrors, type Spot, type Turn, type Way } from './mirrorBoard'

/** How a clever player thinks: follow the light from the Sun, and try a mirror in each place it crosses. */

/** Every way to light up all the ice. Only counts mirrors that the light really hits. */
export function solutions(board: Board, mostMirrors = board.mirrors): Mirrors[] {
  const found: Mirrors[] = []
  const mirrors = new Map<Spot, Turn>()
  /** Squares the light already crossed. A mirror there would change the way behind us. */
  const crossed = new Set<Spot>()

  function follow(spot: Spot | undefined, way: Way): void {
    if (spot === undefined || board.rocks.has(spot)) {
      if ([...board.ice].every((s) => crossed.has(s))) found.push(new Map(mirrors))
      return
    }
    const standing = mirrors.get(spot)
    if (standing) return follow(nextSpot(spot, bounce(way, standing)), bounce(way, standing))
    const isNew = !crossed.has(spot)
    if (isNew && mirrors.size < mostMirrors && canHoldMirror(board, spot)) {
      for (const turn of ['\\', '/'] as const) {
        mirrors.set(spot, turn)
        const next = bounce(way, turn)
        follow(nextSpot(spot, next), next)
        mirrors.delete(spot)
      }
    }
    crossed.add(spot)
    follow(nextSpot(spot, way), way)
    if (isNew) crossed.delete(spot)
  }

  follow(board.entry, IN)
  return found
}
