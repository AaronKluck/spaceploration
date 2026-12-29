import { FURNACE_CHEERS, FURNACE_LINES, FURNACE_OOPS } from '../content/furnaceLines'
import { imaginedLines } from '../content/galaxyLines'
import type { Core, FurnaceRules, Stop } from '../content/stops'
import { later, type Screen } from '../core/engine'
import { play } from '../core/sound'
import '../galaxy/galaxy.css'
import { quiet, say, speakingTime, type Line } from '../narration/narrator'
import { remember, save } from '../save/save'
import './furnace.css'
import { after, isWon, movesFrom, startOf, type Move, type State } from './furnaceBoard'
import { deal } from './furnaceDeal'
import type { Mark } from './furnaceMarks'
import { FurnacePanel } from './furnacePanel'
import { FurnaceStage } from './furnaceStage'
import { FurnaceMind } from './furnaceThinking'
import { givePrize } from './prize'
import { keepRun, runAt } from './puzzleStars'

/** Milliseconds until the ship says "one" before the last star explodes. */
const COUNTDOWN = 2700

/** After this many losses with the same star, a long run goes back one, and he gets another star. */
const TRIES = 3

/** What he sees when he takes a piece: what it would turn into, where he would get stuck, and a good move. Every loss adds one more. */
const HELP = { result: 1, trap: 2, good: 3 }

/** Squeeze everything in a star into one piece, before it gets cold. More `stars` are harder. */
export function furnaceScreen(stop: Stop, rules: FurnaceRules, stars: number): Screen {
  const cores = rules.levels[stars - 1]
  const stage = new FurnaceStage()
  const panel = new FurnacePanel(stop, retry)

  let done = Math.min(runAt(stop.id, stars), cores.length - 1)
  let losses = 0
  let board = deal(cores[done])
  /** He got one more flame for this star. It never gets a second one. */
  let isWarmer = false
  let mind: FurnaceMind
  let state: State
  let mode: 'ready' | 'busy' = 'ready'
  let selected: number | undefined
  /** What is under his finger while he drags. */
  let over: number | 'out' | undefined
  const heard = new Set<Line>()
  const help = (): number => 3 - stars + losses
  /** In the first star of all, a hand shows every move. */
  const isLesson = (): boolean => stars === 1 && !done
  begin()

  function begin(): void {
    mind = new FurnaceMind(board)
    state = startOf(board)
    stage.lay(board, state)
    panel.showStars(done, cores.length)
    panel.showGoal(board)
    ready()
  }

  function ready(): void {
    mode = 'ready'
    selected = undefined
    panel.showHeat(state, board.heat)
    panel.canRetry(state.lanes !== board.lanes)
    stage.heat = 0.35 + 0.65 * (state.heat / board.heat)
    showGood()
  }

  /** Which piece to take, or where to put the one he has. */
  function showGood(): void {
    const good = isLesson() || help() >= HELP.good ? mind.best(state) : undefined
    if (!good) return
    if (isLesson() && selected === undefined) stage.teach(good)
    if (selected === undefined) stage.hint(good.from)
    else if (selected === good.from && good.to !== 'out') stage.hint(good.to)
  }

  // ---------- Moving pieces ----------

  function select(lane: number): void {
    if (!state.lanes[lane].length) return
    selected = lane
    play('tap')
    // The words could cover the lanes. The ship goes on talking.
    quiet()
    const marks = marksFrom(lane)
    stage.select(lane, marks)
    showGood()
    if (marks.some(({ isTrap }) => isTrap)) tell(FURNACE_LINES.cross)
  }

  /** What would happen in every other lane, as much of it as he may see. */
  function marksFrom(lane: number): Mark[] {
    return movesFrom(board, state).flatMap((move) => {
      if (move.from !== lane || move.to === 'out') return []
      const { state: next, made } = after(board, state, move)!
      return [{ to: move.to, made: help() >= HELP.result ? made.at(-1) : undefined, isTrap: help() >= HELP.trap && !mind.canWin(next) }]
    })
  }

  function letGo(): void {
    selected = undefined
    stage.select()
    showGood()
  }

  function put(to: number | 'out' | undefined): void {
    const from = selected
    if (from === undefined || to === undefined || to === from) return letGo()
    const result = after(board, state, { from, to })
    if (!result) return refuse({ from, to })
    mode = 'busy'
    selected = undefined
    quiet()
    stage.move({ from, to }, result, () => {
      state = result.state
      if (isWon(board, state)) return win()
      ready()
      if (mind.isStuck(state)) return lose()
      if (!result.made.length && to !== 'out') tell(isLesson() ? FURNACE_LINES.squish : FURNACE_LINES.heat)
    })
  }

  /** The lane is full, or there is no flame left for it. */
  function refuse(move: Move): void {
    letGo()
    if (move.to === 'out') return
    play('beep')
    if (after(board, { ...state, heat: 1 }, move)) {
      panel.shakeHeat()
      return say(FURNACE_LINES.empty)
    }
    stage.shake(move.to)
    tell(FURNACE_LINES.full)
  }

  function tap(spot: number | 'out' | undefined): void {
    if (mode !== 'ready') return
    if (selected !== undefined) return put(spot)
    if (typeof spot === 'number') select(spot)
  }

  // ---------- Winning and losing ----------

  function win(): void {
    mode = 'busy'
    done++
    losses = 0
    keepRun(stop.id, stars, done)
    panel.showStars(done, cores.length)
    panel.showHeat(state, board.heat)
    panel.canRetry(false)
    later(250, () => {
      stage.glow(board.goal)
      play('fanfare')
    })
    if (done === cores.length) return stars === 3 ? later(1200, explode) : later(2400, celebrate)
    const cheer = cheerFor(done)
    later(700, () => say(cheer))
    later(900 + speakingTime(cheer.text), () => {
      dealNew()
      begin()
      quiet()
      const news = newsFor(done)
      if (news) tell(news)
    })
  }

  /** The last star of all is full of iron, so it does what big stars do. */
  function explode(): void {
    panel.hideTools()
    say(FURNACE_LINES.boom)
    later(COUNTDOWN, () => stage.boom(celebrate))
  }

  function celebrate(): void {
    panel.hideTools()
    givePrize(panel.ui, stop, rules, 'All in one piece again!', stars)
  }

  /** The star falls in. Then it is the same one again, or another one. Only his first real loss with a star gives him one more flame. */
  function lose(isRetry = false): void {
    mode = 'busy'
    const isWarmed = !isRetry && !isWarmer
    losses++
    panel.canRetry(false)
    const isOver = losses >= TRIES
    const line = isOver ? FURNACE_LINES.another : oopsFor(isWarmed)
    later(500, () => {
      stage.isCold = true
      play('whoops')
      say(line)
    })
    later(900 + speakingTime(line.text), () => {
      if (isOver) goBack()
      else if (isWarmed) warmUp()
      begin()
      play('sparkle')
      afterLoss()
    })
  }

  /** For two stars, the first loss with every star tells him a trick. It is not much use for three. */
  function afterLoss(): void {
    if (help() >= HELP.good) tell(FURNACE_LINES.hint)
    else if (stars === 2) say(cores[done].lumps ? FURNACE_LINES.layersIron : FURNACE_LINES.layers)
  }

  /** In a long run, he loses the last star that he finished. */
  function goBack(): void {
    losses = 1
    if (stars > 1 && done) keepRun(stop.id, stars, --done)
    dealNew()
  }

  function dealNew(): void {
    board = deal(cores[done])
    isWarmer = false
  }

  function warmUp(): void {
    board = { ...board, heat: board.heat + 1 }
    isWarmer = true
  }

  function oopsFor(isWarmed: boolean): Line {
    if (!isWarmed || heard.has(FURNACE_LINES.cold)) return FURNACE_OOPS[(losses + done) % FURNACE_OOPS.length]
    heard.add(FURNACE_LINES.cold)
    return FURNACE_LINES.cold
  }

  /** Starting over counts as a loss, or he could just try everything. */
  function retry(): void {
    if (mode !== 'ready' || state.lanes === board.lanes) return
    quiet()
    letGo()
    lose(true)
  }

  // ---------- What to say ----------

  /** The long one only the first time ever, and then always a different short one. */
  function cheerFor(finished: number): Line {
    const isNew = !save.told.includes(FURNACE_LINES.next.id)
    if (isNew) remember(save.told, FURNACE_LINES.next.id)
    return isNew ? FURNACE_LINES.next : FURNACE_CHEERS[(finished + stars) % FURNACE_CHEERS.length]
  }

  /** What this star has that the ones before it in this run did not. */
  function newsFor(index: number): Line | undefined {
    const isNew = (has: (core: Core) => unknown): boolean => !!has(cores[index]) && !cores.slice(0, index).some(has)
    if (isNew((core) => core.burps)) return FURNACE_LINES.burps
    if (isNew((core) => core.lumps)) return FURNACE_LINES.lumps
    if (isNew((core) => core.goal === 6)) return FURNACE_LINES.iron
    return undefined
  }

  function tell(line: Line): void {
    if (heard.has(line)) return
    heard.add(line)
    say(line)
  }

  later(500, () => {
    if (stars > 1) return tell(newsFor(done) ?? FURNACE_LINES.heat)
    const { puzzle: intro } = imaginedLines(stop)
    tell(intro)
    later(speakingTime(intro.text), () => state.lanes === board.lanes && tell(FURNACE_LINES.steps))
  })

  return {
    scene: stage.scene,
    camera: stage.camera,
    ui: panel.ui,
    tap: (ray) => tap(stage.pick(ray)),
    grab(ray) {
      const spot = stage.pick(ray)
      if (mode !== 'ready' || typeof spot !== 'number') return
      select(spot)
      if (selected !== undefined) stage.hold(ray)
    },
    drag(_dx, _dy, ray) {
      if (selected === undefined || mode !== 'ready') return
      stage.hold(ray)
      over = stage.pick(ray)
    },
    drop() {
      const spot = over
      over = undefined
      if (mode === 'ready' && selected !== undefined) put(spot)
    },
    update: (dt) => stage.update(dt),
    dispose: quiet,
  }
}
