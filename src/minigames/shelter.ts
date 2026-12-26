import { imaginedLines, SHELTER_CHEERS, SHELTER_LINES } from '../content/galaxyLines'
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
import { deal, helpFor, openingOf, stepsFor } from './shelterDeal'
import { ShelterPanel } from './shelterPanel'
import { ShelterStage } from './shelterStage'

/** Fill a frame with odd pieces, so that no flare gets through. Each piece put in or taken out brings the flare closer. More `stars` are harder. */
export function shelterScreen(stop: Stop, rules: ShelterRules, stars: number): Screen {
  const shields = rules.levels[stars - 1]
  const stage = new ShelterStage()
  const panel = new ShelterPanel(stop, retry)

  /** How many shields he has finished. */
  let done = Math.min(runAt(stop.id, stars), shields.length - 1)
  let misses = 0
  let round = deal(shields[done])
  let state: State = openingOf(round, 0)
  let left = stepsFor(round, 0)
  let mode: 'ready' | 'won' | 'lost' = 'ready'
  /** Lines he has heard since he came here. */
  const heard = new Set<Line>()
  stage.lay(round.board, state)
  begin()

  /** The same shield, the way it started. */
  function begin(): void {
    state = openingOf(round, misses)
    left = stepsFor(round, misses)
    mode = 'ready'
    stage.garden.flare = 0
    panel.showShields(done, shields.length)
    panel.showSteps(left, left)
  }

  // ---------- Moving pieces ----------

  /** Pieces that were there from the start stay where they are. */
  const isFixed = (piece: number): boolean => !!openingOf(round, misses)[piece]

  function tap(piece: number | undefined): void {
    if (piece === undefined || mode !== 'ready') return
    if (isFixed(piece)) return cannot(piece)
    if (state[piece]) return change(piece)
    if (!round.mayTurn) {
      cannot(piece)
      return tell(SHELTER_LINES.still)
    }
    stage.turn(piece)
    play('snap')
  }

  function cannot(piece: number): void {
    stage.shake(piece)
    play('thunk')
  }

  /** Puts a piece in, or takes it out if there is no `put`. */
  function change(piece: number, put?: Put): void {
    state = moved(state, piece, put)
    stage.show(state)
    play(put ? 'thunk' : 'pop')
    left--
    const total = stepsFor(round, misses)
    panel.showSteps(left, total)
    stage.garden.flare = (1 - left / total) * 0.3
    if (isWon(round.board, state)) return win()
    if (!left) return lose()
    if (dark(round.board, state).length) tell(SHELTER_LINES.dark)
  }

  function drop(): void {
    const dropped = stage.drop()
    if (!dropped || mode !== 'ready') return
    const { piece, put } = dropped
    const old = state[piece]
    if (put?.at === old?.at && put?.turn === old?.turn) return
    // Moving it means taking it out and putting it in again.
    if (old) change(piece)
    if (put && mode === 'ready') change(piece, put)
  }

  // ---------- The flare ----------

  function win(): void {
    mode = 'won'
    done++
    misses = 0
    keepRun(stop.id, stars, done)
    panel.showShields(done, shields.length)
    panel.busy = true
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
      round = deal(shields[done])
      stage.lay(round.board, openingOf(round, 0))
      begin()
      quiet()
      const news = newsFor(done)
      if (news) tell(news)
    })
  }

  function celebrate(): void {
    panel.hideTools()
    givePrize(panel.ui, stop, rules, 'The shield held again!', stars)
  }

  function lose(): void {
    mode = 'lost'
    misses++
    panel.busy = true
    const isOpen = holes(round.board, state).length > 0
    later(450, () => {
      stage.garden.flare = 1
      play('boom')
      stage.burst()
      if (isOpen) stage.garden.snoozles.forEach((one) => one.run())
      say(isOpen ? SHELTER_LINES.burst : SHELTER_LINES.gloomy)
    })
    later(1900, () => (stage.garden.flare = 0))
    later(2900, () => panel.offerRetry(again))
  }

  /** He sees that it went wrong. Early on that costs nothing, but after half the steps it counts as a miss, so that help still comes. */
  function retry(): void {
    if (mode !== 'ready') return
    if (left <= stepsFor(round, misses) / 2) misses++
    startOver()
    say(helpFor(round, misses) ? SHELTER_LINES.help : SHELTER_LINES.again)
  }

  function startOver(): void {
    quiet()
    begin()
    stage.reset(state)
  }

  function again(): void {
    startOver()
    stage.garden.snoozles.forEach((one) => one.comeBack())
    say(helpFor(round, misses) ? SHELTER_LINES.help : SHELTER_LINES.more)
  }

  // ---------- What to say ----------

  /** The long one only the first time ever, and then always a different short one. */
  function cheerFor(finished: number): Line {
    const isNew = !save.told.includes(SHELTER_LINES.next.id)
    if (isNew) remember(save.told, SHELTER_LINES.next.id)
    return isNew ? SHELTER_LINES.next : SHELTER_CHEERS[(finished + stars) % SHELTER_CHEERS.length]
  }

  /** What this shield has that the ones before it in this run did not. */
  function newsFor(index: number): Line | undefined {
    const isNew = (has: (shield: Cover) => unknown): boolean => !!has(shields[index]) && !shields.slice(0, index).some(has)
    if (isNew((shield) => shield.plants)) return SHELTER_LINES.plants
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
    if (!save.earned.includes(rules.reward)) later(speakingTime(intro.text), () => !done && !misses && tell(SHELTER_LINES.steps))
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
    update: (dt) => stage.update(dt),
    dispose: quiet,
  }
}
