/** The rules of the diamond wheel. Nothing here is drawn, so pretend players can test it. */

/** A square in the wheel, counted row by row while the wheel stands the way it starts. */
export type Spot = number
/** Which side of the wheel is at the bottom now: 0 is where it starts, and every turn to the right adds one. */
export type Side = 0 | 1 | 2 | 3
/** Diamonds and rocks fall down. Bubbles float up. */
export type Kind = 'diamond' | 'rock' | 'bubble'
export type Way = 'left' | 'right'
export const WAYS: Way[] = ['left', 'right']

export interface Board {
  /** How many squares fit across. The corners are cut off, because the wheel is round. */
  size: number
  walls: ReadonlySet<Spot>
  /** Diamonds belong in here. */
  box: Spot
  /** Bubbles belong in here. Only there if there are bubbles. */
  chimney?: Spot
  /** Hot holes. Only a rock can close one. */
  hot: ReadonlySet<Spot>
  things: Thing[]
}

/** Something loose in the wheel. Its place in the list never changes. */
export interface Thing {
  kind: Kind
  at: Spot
}

/** How things are now. `at` is empty for a thing that is not in the wheel any more. */
export interface State {
  down: Side
  at: readonly (Spot | undefined)[]
  /** Hot holes with a rock in them. */
  closed: ReadonlySet<Spot>
  /** Something melted, popped or went into the wrong hole. */
  lost: boolean
}

/** What happened to a thing when it stopped moving. */
export type End = 'home' | 'burned' | 'wrong' | 'closed'

/** One thing's way through a turn: every square it was in, one for each step, and how it ended if it left the wheel. */
export interface Fall {
  steps: Spot[]
  end?: End
}

export const spotAt = (size: number, row: number, col: number): Spot => row * size + col
export const rowOf = (size: number, spot: Spot): number => Math.floor(spot / size)
export const colOf = (size: number, spot: Spot): number => spot % size

/** From the middle of the wheel to its rim, in squares. */
export const rimOf = (size: number): number => Math.max(...insideOf(size).map((spot) => reach(size, spot)))

const reach = (size: number, spot: Spot): number => {
  const from = (n: number) => Math.abs(n - (size - 1) / 2)
  return Math.hypot(from(rowOf(size, spot)) + 0.5, from(colOf(size, spot)) + 0.5)
}

/** The squares of a wheel this big. */
export function insideOf(size: number): Spot[] {
  const most = Math.hypot(size / 2, size / 2) * 0.88
  return Array.from({ length: size * size }, (_, spot) => spot).filter((spot) => reach(size, spot) <= most)
}

/** Row and column steps toward each side of the wheel. */
const STEPS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const

function next(size: number, spot: Spot, side: Side): Spot | undefined {
  const [row, col] = [rowOf(size, spot) + STEPS[side][0], colOf(size, spot) + STEPS[side][1]]
  if (row < 0 || col < 0 || row >= size || col >= size) return undefined
  const there = spotAt(size, row, col)
  return inside(size).has(there) ? there : undefined
}

const insides = new Map<number, ReadonlySet<Spot>>()
const inside = (size: number): ReadonlySet<Spot> => {
  if (!insides.has(size)) insides.set(size, new Set(insideOf(size)))
  return insides.get(size)!
}

export const startOf = ({ things }: Board): State => ({ down: 0, at: things.map(({ at }) => at), closed: new Set(), lost: false })

export const isWon = ({ things }: Board, { at, lost }: State): boolean => !lost && things.every(({ kind }, i) => kind === 'rock' || at[i] === undefined)

export const turned = (down: Side, way: Way): Side => ((down + (way === 'right' ? 1 : 3)) % 4) as Side

/** Turns the wheel a quarter, and lets everything tumble until it stops. */
export function turn(board: Board, state: State, way: Way): { state: State; falls: Fall[] } {
  return tumble(board, { ...state, down: turned(state.down, way) })
}

/** Everything moves one square at a time, together. The heavy things go first, and the lowest of them before the rest. */
export function tumble(board: Board, { down, at: before, closed: wereClosed, lost: wasLost }: State): { state: State; falls: Fall[] } {
  const { size, walls, box, chimney, hot, things } = board
  const at = before.slice()
  const closed = new Set(wereClosed)
  const falls: Fall[] = before.map((spot) => ({ steps: spot === undefined ? [] : [spot] }))
  let lost = wasLost
  const up = ((down + 2) % 4) as Side

  const isFree = (spot: Spot, kind: Kind): boolean => {
    if (walls.has(spot) || at.includes(spot)) return false
    // Rocks are too big for either hole.
    return kind !== 'rock' || (spot !== box && spot !== chimney)
  }

  /** What becomes of a thing in this square, if it is not an ordinary one. */
  const endAt = (spot: Spot, kind: Kind): End | undefined => {
    if (spot === box) return kind === 'diamond' ? 'home' : 'wrong'
    if (spot === chimney) return kind === 'bubble' ? 'home' : 'wrong'
    if (!hot.has(spot) || closed.has(spot)) return undefined
    return kind === 'rock' ? 'closed' : 'burned'
  }

  const order = things.map((_, i) => i)
  const height = (i: number): number => {
    const spot = at[i]
    return spot === undefined ? 0 : rowOf(size, spot) * STEPS[up][0] + colOf(size, spot) * STEPS[up][1]
  }
  const heavy = order.filter((i) => things[i].kind !== 'bubble').sort((a, b) => height(a) - height(b))
  const floating = order.filter((i) => things[i].kind === 'bubble').sort((a, b) => height(b) - height(a))

  const step = (i: number): boolean => {
    const { kind } = things[i]
    const spot = at[i]
    if (spot === undefined) return false
    const to = next(size, spot, kind === 'bubble' ? up : down)
    if (to === undefined || !isFree(to, kind)) return false
    at[i] = to
    falls[i].steps.push(to)
    const end = endAt(to, kind)
    if (!end) return true
    falls[i].end = end
    at[i] = undefined
    if (end === 'closed') closed.add(to)
    if (end === 'burned' || end === 'wrong') lost = true
    return true
  }

  for (let moving = true; moving; ) {
    moving = false
    for (const i of [...heavy, ...floating]) {
      if (step(i)) moving = true
      // Waits in its square, so that every way has one square for each step.
      else if (at[i] !== undefined) falls[i].steps.push(at[i]!)
    }
  }
  return { state: { down, at, closed, lost }, falls }
}

/** Two states with the same key are the same for everything that comes after. Things of one kind can swap places. */
export function keyOf({ things }: Board, { down, at, closed }: State): string {
  const places = (kind: Kind) => things.map((t, i) => (t.kind === kind ? (at[i] ?? -1) : -2)).filter((n) => n > -2).sort((a, b) => a - b)
  return [down, places('diamond'), places('rock'), places('bubble'), [...closed].sort((a, b) => a - b)].join('|')
}
