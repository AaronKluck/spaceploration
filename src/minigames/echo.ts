import { ECHO_CHEERS, ECHO_LINES, ECHO_OOPS } from '../content/echoLines'
import type { EchoRules, Stop } from '../content/stops'
import { imaginedLines } from '../content/galaxyLines'
import { later, type Screen } from '../core/engine'
import { play } from '../core/sound'
import '../galaxy/galaxy.css'
import { quiet, say, speakingTime, type Line } from '../narration/narrator'
import './lava.css'
import './echo.css'
import { after, hasPair, isWon, movesFrom, opensIn, standing, startOf, type Trail } from './echoBoard'
import { EchoPanel } from './echoPanel'
import { pickStation } from './echoShelf'
import { EchoStage } from './echoStage'
import { EchoMind } from './echoThinking'
import { givePrize } from './prize'
import { keepRun, runAt } from './puzzleStars'

const TRIES = 3
/** Help he gets: numbers show when his echo opens a gate, and a yellow ring shows a good step. Every time he loses a station adds one there. */
const HELP = { numbers: 2, good: 3 }

/** He walks to the crystal, and his echo does the same a few steps later. Together they get through the gates. More `stars` are harder. */
export function echoScreen(stop: Stop, rules: EchoRules, stars: number): Screen {
  const stations = rules.levels[stars - 1].length
  const stage = new EchoStage()
  const panel = new EchoPanel(stop, () => step(trail[0]), retry)

  let done = Math.min(runAt(stop.id, stars), stations - 1)
  /** How often he has lost each station. He still gets that help when he comes back to it later. */
  const losses = rules.levels[stars - 1].map(() => 0)
  let tries = TRIES
  let board = pickStation(stars, done)
  /** Only made when he needs help, because that takes a moment. */
  let mind: EchoMind | undefined
  let trail: Trail = startOf(board)
  let left = board.steps
  let mode: 'ready' | 'busy' = 'ready'
  /** Tapped while he was still walking. */
  let next: number | undefined
  const heard = new Set<Line>()
  const help = (): number => 3 - stars + losses[done]
  stage.lay(board, trail)
  begin()

  const thinking = (): EchoMind => (mind ??= new EchoMind(board))

  function begin(): void {
    trail = startOf(board)
    left = board.steps
    next = undefined
    stage.reset(trail)
    panel.showStations(done, stations)
    ready()
  }

  function newStation(): void {
    board = pickStation(stars, done)
    mind = undefined
    tries = TRIES
    stage.lay(board, startOf(board))
    begin()
  }

  /** He can take a step now. */
  function ready(): void {
    mode = 'ready'
    panel.showBeams(tries, TRIES)
    panel.showLamp(left, board.steps)
    panel.canRetry(left < board.steps)
    const good = help() >= HELP.good && thinking().toGo(trail) <= left ? thinking().way(trail)[0] : undefined
    panel.canWait(true, good === trail[0])
    stage.show({ moves: movesFrom(board, trail).filter((to) => to !== trail[0]), good, counts: help() >= HELP.numbers ? countdowns() : new Map() })
    talk()
    const tapped = next
    next = undefined
    if (tapped !== undefined) tap(tapped)
  }

  /** In how many steps each gate opens. Beside a gate with two buttons, he may be waiting on one of them himself. */
  function countdowns(): Map<number, number> {
    const [at] = trail
    return new Map(board.tiles.flatMap(({ kind }, i): [number, number][] => {
      const steps = kind === 'door' && i !== at ? opensIn(board, trail, i, board.next[at].includes(i) ? at : undefined) : undefined
      return steps ? [[i, steps]] : []
    }))
  }

  /** The first time something new happens, the ship says what it is. */
  function talk(): void {
    const there = standing(board, trail)
    if (trail[0] !== trail[1] && !heard.has(ECHO_LINES.two)) return tell(ECHO_LINES.two)
    const { kind } = board.tiles[trail[0]]
    if (kind === 'plate') return tell(ECHO_LINES.plate)
    const gate = board.next[trail[0]].find((i) => board.tiles[i].kind === 'door')
    if (gate === undefined) return
    const steps = opensIn(board, trail, gate)
    if (steps === 0 && there.slice(1).some((i) => board.tiles[i].kind === 'plate')) tell(ECHO_LINES.opened)
    else if (steps) tell(ECHO_LINES.wait)
  }

  /** A new kind of station needs a word before he starts, and so does the yellow ring. */
  function explain(): void {
    if (help() >= HELP.good) tell(ECHO_LINES.hint)
    else if (board.late.length > 1) tell(ECHO_LINES.three)
    else if (hasPair(board)) tell(ECHO_LINES.both)
    else if (board.tiles.some(({ color }) => color === 1)) tell(ECHO_LINES.shapes)
  }

  // ---------- Walking ----------

  function tap(tile: number | undefined): void {
    // Tapping himself does nothing. There is a button for waiting, and every step counts.
    if (tile === undefined || tile === trail[0]) return
    if (mode !== 'ready') return void (next = tile)
    if (movesFrom(board, trail).includes(tile)) return step(tile)
    if (!board.next[trail[0]].includes(tile)) return
    stage.shake(tile)
    play('beep')
    tell(ECHO_LINES.closed)
  }

  function step(to: number): void {
    if (mode !== 'ready') return
    mode = 'busy'
    trail = after(trail, to)
    left--
    panel.canWait(false)
    panel.showLamp(left, board.steps)
    stage.step(trail, () => (isWon(board, trail) ? win() : left ? ready() : lose()))
  }

  // ---------- Winning and losing ----------

  function win(): void {
    done++
    keepRun(stop.id, stars, done)
    panel.showStations(done, stations)
    panel.canRetry(false)
    stage.dance()
    play('fanfare')
    if (done === stations) return later(2400, celebrate)
    const cheer = ECHO_CHEERS[(done + stars) % ECHO_CHEERS.length]
    later(300, () => shipSays(cheer))
    later(Math.max(2400, speakingTime(cheer.text)), () => {
      newStation()
      quiet()
      explain()
    })
  }

  function celebrate(): void {
    panel.hideTools()
    givePrize(panel.ui, stop, rules, 'You and your echo did it!', stars)
  }

  /** His lamp is empty. */
  function lose(): void {
    mode = 'busy'
    useTry()
    play('whoops')
    const line = afterMiss(heard.has(ECHO_LINES.dark) ? ECHO_OOPS[(tries + done) % ECHO_OOPS.length] : ECHO_LINES.dark)
    heard.add(line)
    later(500, () => shipSays(line))
    later(1200, () => stage.beamUp())
    later(Math.max(2900, tries ? 0 : speakingTime(line.text) * 0.6), () => (tries ? begin() : showWay()))
  }

  /** Before he sees a way, he gets one last try. With two stars, the ship tells him a trick for it. */
  function afterMiss(line: Line): Line {
    if (!tries) return ECHO_LINES.watch
    if (stars !== 2 || tries > 1) return line
    return hasPair(board) ? ECHO_LINES.pair : ECHO_LINES.order
  }

  function useTry(): void {
    tries--
    panel.showBeams(tries, TRIES)
    panel.canRetry(false)
    panel.canWait(false)
  }

  /** A way that works, and then a new station. In a long run he also goes back one. */
  function showWay(): void {
    begin()
    mode = 'busy'
    panel.canWait(false)
    panel.canRetry(false)
    stage.show({ moves: [], counts: new Map() })
    const walk = ([to, ...rest]: number[]): void => {
      if (to === undefined) {
        stage.dance()
        return later(2300, afterLoss)
      }
      trail = after(trail, to)
      stage.step(trail, () => later(140, () => walk(rest)))
    }
    later(500, () => walk(thinking().way(trail)))
  }

  function afterLoss(): void {
    losses[done]++
    if (stars > 1 && done) {
      done--
      keepRun(stop.id, stars, done)
    }
    newStation()
    explain()
  }

  /** Starting over costs a try, or he could just try everything. */
  function retry(): void {
    if (mode !== 'ready' || left === board.steps) return
    mode = 'busy'
    useTry()
    quiet()
    shipSays(afterMiss(ECHO_LINES.again))
    stage.beamUp()
    later(1500, () => (tries ? begin() : showWay()))
  }

  // ---------- What to say ----------

  function tell(line: Line): void {
    if (heard.has(line)) return
    heard.add(line)
    shipSays(line)
  }

  function shipSays(line: Line): void {
    say(line)
    stage.ship.talk(speakingTime(line.text) / 1000 - 1)
  }

  // Only the first star explains it.
  if (stars > 1) for (const line of [ECHO_LINES.two, ECHO_LINES.plate, ECHO_LINES.opened, ECHO_LINES.wait, ECHO_LINES.shapes]) heard.add(line)
  const { puzzle: intro } = imaginedLines(stop)
  later(500, () => tell(intro))
  if (done) later(500 + speakingTime(intro.text), explain)

  return {
    scene: stage.scene,
    camera: stage.view.camera,
    ui: panel.ui,
    tap: (ray) => tap(stage.pick(ray)),
    update(dt) {
      stage.update(dt)
    },
    dispose: quiet,
  }
}
