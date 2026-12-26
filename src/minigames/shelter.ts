import { imaginedLines, SHELTER_CHEERS, SHELTER_LINES, SHELTER_OOPS } from '../content/galaxyLines'
import type { Cover, ShelterRules, Stop } from '../content/stops'
import { later, type Screen } from '../core/engine'
import { play } from '../core/sound'
import { quiet, say, speakingTime, type Line } from '../narration/narrator'
import { remember, save } from '../save/save'
import '../galaxy/galaxy.css'
import './shelter.css'
import { givePrize } from './prize'
import { keepRun, runAt } from './puzzleStars'
import { dark, holes, isWon, moved, type Put, type State } from './shelterBoard'
import { deal, DealAhead, mayHelp, openingOf, stepsFor } from './shelterDeal'
import { ShelterPanel } from './shelterPanel'
import { ShelterStage } from './shelterStage'

/** Milliseconds of every picture for making the next shield. */
const WORK = 3

/** Fill a frame with odd pieces, so that no flare gets through. Each piece in the frame brings the flare closer, and taking one out sends it back. More `stars` are harder. */
export function shelterScreen(stop: Stop, rules: ShelterRules, stars: number): Screen {
  const shields = rules.levels[stars - 1]
  const stage = new ShelterStage()
  const panel = new ShelterPanel(stop, retry, help)

  /** How many shields he has finished. */
  let done = Math.min(runAt(stop.id, stars), shields.length - 1)
  /** Pieces that the ship has put in this shield, and how often he has put one down since then. */
  let helped = 0
  let puts = 0
  let flares = 0
  let round = deal(shields[done])
  let ahead = nextOne()
  let state: State = openingOf(round, 0)
  let mode: 'ready' | 'flare' = 'ready'
  /** Lines he has heard since he came here. */
  const heard = new Set<Line>()
  stage.lay(round.board, state)
  begin()

  function nextOne(): DealAhead | undefined {
    return shields[done + 1] && new DealAhead(shields[done + 1])
  }

  /** The same shield, the way it started. */
  function begin(): void {
    state = openingOf(round, helped)
    mode = 'ready'
    panel.showShields(done, shields.length)
    showFlare()
  }

  /** How far away the flare is depends only on how many pieces he has in the frame. */
  function showFlare(): void {
    const total = stepsFor(round, helped)
    stage.garden.flare = Math.min(1, lit() / total) * 0.3
    panel.showSuns(lit(), total)
    panel.offerHelp(mayHelp(round, helped, puts))
  }

  /** How many pieces he has in the frame. */
  function lit(): number {
    return state.filter(Boolean).length - helped
  }

  // ---------- Moving pieces ----------

  /** The ship's own pieces stay where they are. */
  const isFixed = (piece: number): boolean => !!openingOf(round, helped)[piece]

  function tap(piece: number | undefined): void {
    if (piece === undefined || mode !== 'ready') return
    if (isFixed(piece)) return cannot(piece)
    if (state[piece]) return change(piece)
    if (round.turns === 1) {
      cannot(piece)
      return tell(SHELTER_LINES.still)
    }
    if (!stage.turn(piece, round.turns)) return cannot(piece)
    play('snap')
  }

  function cannot(piece: number): void {
    stage.shake(piece)
    play('thunk')
  }

  /** Puts a piece in, moves it, or takes it out if there is no `put`. Only one more piece in the frame can bring the flare. */
  function change(piece: number, put?: Put): void {
    const isOneMore = !!put && !state[piece]
    state = moved(state, piece, put)
    if (put) puts++
    stage.show(state)
    play(put ? 'thunk' : 'pop')
    showFlare()
    if (isWon(round.board, state)) return win()
    if (isOneMore && lit() >= stepsFor(round, helped)) return letIn()
    if (dark(round.board, state).length) tell(SHELTER_LINES.dark)
    if (mayHelp(round, helped, puts)) tell(SHELTER_LINES.offer)
  }

  function drop(): void {
    const dropped = stage.drop()
    if (!dropped || mode !== 'ready') return
    const { piece, put } = dropped
    const old = state[piece]
    if (put?.at === old?.at && put?.turn === old?.turn) return
    change(piece, put)
  }

  // ---------- The flare ----------

  function win(): void {
    mode = 'flare'
    done++
    helped = 0
    puts = 0
    keepRun(stop.id, stars, done)
    panel.showShields(done, shields.length)
    panel.wait()
    quiet()
    const cheer = cheerFor(done)
    later(500, () => {
      stage.garden.flare = 1
      play('boom')
      stage.hold()
    })
    later(1500, () => {
      stage.garden.flare = 0
      stage.garden.snoozles.forEach((one) => one.cheer(2.2))
      play('fanfare')
      if (done < shields.length) say(cheer)
    })
    if (done === shields.length) return later(3400, celebrate)
    later(1500 + speakingTime(cheer.text), () => {
      round = ahead!.finish()
      ahead = nextOne()
      begin()
      stage.lay(round.board, state)
      quiet()
      const news = newsFor(done)
      if (news) tell(news)
    })
  }

  function celebrate(): void {
    panel.hideTools()
    givePrize(panel.ui, stop, rules, 'The shield held again!', stars)
  }

  /** The flare gets in. His pieces stay where they are, so that he can go on from there. */
  function letIn(): void {
    mode = 'flare'
    panel.wait()
    quiet()
    const isOpen = holes(round.board, state).length > 0
    const oops = oopsFor(isOpen)
    flares++
    later(450, () => {
      stage.garden.flare = 1
      play('boom')
      stage.burst()
      if (isOpen) stage.garden.snoozles.forEach((one) => one.run())
      say(oops)
    })
    later(2300, () => {
      mode = 'ready'
      showFlare()
      if (isOpen) stage.garden.snoozles.forEach((one) => one.comeBack())
    })
  }

  function retry(): void {
    if (mode !== 'ready') return
    startOver()
    tell(SHELTER_LINES.again)
  }

  /** The ship puts one more piece in, and he does the rest. */
  function help(): void {
    if (mode !== 'ready') return
    helped++
    puts = 0
    startOver()
    say(SHELTER_LINES.help)
  }

  function startOver(): void {
    quiet()
    begin()
    stage.reset(state)
  }

  // ---------- What to say ----------

  /** The long one only the first time ever, and then always a different short one. */
  function cheerFor(finished: number): Line {
    const isNew = !save.told.includes(SHELTER_LINES.next.id)
    if (isNew) remember(save.told, SHELTER_LINES.next.id)
    return isNew ? SHELTER_LINES.next : SHELTER_CHEERS[(finished + stars) % SHELTER_CHEERS.length]
  }

  /** What to do now, but only the first time. */
  function oopsFor(isOpen: boolean): Line {
    const long = isOpen ? SHELTER_LINES.burst : SHELTER_LINES.gloomy
    if (heard.has(long)) return isOpen ? SHELTER_OOPS[flares % SHELTER_OOPS.length] : SHELTER_LINES.dark
    heard.add(long)
    return long
  }

  /** What this shield has that the ones before it in this run did not. */
  function newsFor(index: number): Line | undefined {
    const isNew = (has: (shield: Cover) => unknown): boolean => !!has(shields[index]) && !shields.slice(0, index).some(has)
    if (isNew((shield) => shield.plants)) return SHELTER_LINES.plants
    if (isNew((shield) => shield.flipping)) return SHELTER_LINES.flipping
    if (isNew((shield) => shield.turning)) return SHELTER_LINES.turning
    if (isNew((shield) => shield.extra)) return SHELTER_LINES.extra
    return undefined
  }

  function tell(line: Line): void {
    if (heard.has(line) || mode !== 'ready') return
    heard.add(line)
    say(line)
  }

  later(500, () => {
    if (stars > 1) return tell(newsFor(done) ?? SHELTER_LINES.steps)
    const { puzzle: intro } = imaginedLines(stop)
    say(intro)
    // Only until he has won it once.
    if (!save.earned.includes(rules.reward)) later(speakingTime(intro.text), () => !done && !flares && tell(SHELTER_LINES.steps))
  })

  return {
    scene: stage.garden.scene,
    camera: stage.camera,
    ui: panel.ui,
    tap: (ray) => tap(stage.pick(ray)),
    grab(ray) {
      const piece = mode === 'ready' ? stage.pick(ray) : undefined
      if (piece === undefined) return
      if (isFixed(piece)) return cannot(piece)
      play('tap')
      // The words could cover the frame. The ship goes on talking.
      quiet()
      stage.grab(piece, ray)
    },
    drag: (_dx, _dy, ray) => stage.drag(ray),
    drop,
    update(dt) {
      ahead?.work(WORK)
      stage.update(dt)
    },
    dispose: quiet,
  }
}
