/** Pretend players, to test that the landing is a fair puzzle. */
import { COLUMNS, ROW, type Maze, type Spot } from './landMaze'
import type { Landing } from './landRules'

/** Looks at the game once per frame, and presses or points. */
type Player = (landing: Landing, seconds: number) => void
export const FRAME = 1 / 60

/** Random numbers that are the same every time, so a test never fails by bad luck. */
export function dice(seed: number): () => number {
  let n = seed
  return () => {
    n = (n * 1664525 + 1013904223) % 4294967296
    return n / 4294967296
  }
}

/** Plays one round. Says how it ended. */
export function playRound(landing: Landing, player: Player): { news: string; seconds: number } {
  landing.press(true)
  landing.press(false)
  for (let seconds = 0; seconds < 90; seconds += FRAME) {
    player(landing, seconds)
    const news = landing.update(FRAME)
    if (landing.mode === 'landed' || landing.mode === 'bounce') return { news: news!, seconds }
  }
  return { news: 'never', seconds: 90 }
}

/** Flies along a route, and lets go when he is in the right column. Slows down only if he would get too low before he is in the right column. `lag` is how late he reacts. */
export function follow(route: Spot[], lag = 0): Player {
  let next = 1
  const seen: { height: number; speed: number; x: number }[] = []
  return (landing) => {
    seen.push({ height: landing.height, speed: landing.speed, x: landing.x })
    const { height, speed, x } = seen[Math.max(0, seen.length - 1 - Math.round(lag / FRAME))]
    const goal = route[next]
    if (landing.mode === 'chute') return void landing.press(true)
    if (!goal) return void landing.press(speed > 1.9 && height < 5)

    const off = Math.abs(x - COLUMNS[goal.col])
    landing.column = off < 0.5 ? undefined : goal.col
    const dropping = goal.level < route[next - 1].level
    if (dropping ? height < (goal.level + 1) * ROW - 3 : off < 0.5) next++
    const lowest = dropping ? (goal.level + 1) * ROW + 1 : goal.level * ROW + 1.5
    const drop = Math.max(0.1, height - lowest)
    landing.press(off < 0.5 ? speed > 3.4 : speed * (off / 4.5 + 0.35) > drop)
  }
}

/** Presses and points at random. `press` is how much of the time he holds the button. */
export function guess(press: number, random: () => number): Player {
  let change = 0
  return (landing, seconds) => {
    if (seconds < change) return
    change = seconds + 0.2 + random() * 0.8
    landing.press(random() < press)
    landing.column = Math.floor(random() * COLUMNS.length)
  }
}

/** Always takes the nearest hole he can reach, without looking further down. */
export function nearestHoles(maze: Maze): Spot[] {
  const route: Spot[] = [{ col: maze.start, level: maze.rows }]
  for (let level = maze.rows; level >= 0; level--) {
    const { col } = route[route.length - 1]
    const holes = COLUMNS.map((_, i) => i).filter((i) => (level ? maze.holes[level - 1][i] : i === maze.ring) && canCross(maze, level, col, i))
    if (!holes.length) return route
    const to = holes.reduce((best, i) => (Math.abs(i - col) < Math.abs(best - col) ? i : best))
    for (let i = col; i !== to; ) route.push({ col: (i += Math.sign(to - i)), level })
    if (level) route.push({ col: to, level: level - 1 })
  }
  return route
}

function canCross({ rows, doors }: Maze, level: number, from: number, to: number): boolean {
  return level === rows || doors[level].every((open, i) => open || i < Math.min(from, to) || i >= Math.max(from, to))
}
