import { Fog } from 'three'
import { MIRROR_LINES } from '../content/lines'
import type { MirrorRules, Place } from '../content/place'
import { puzzleLines } from '../content/script'
import { later, type Screen } from '../core/engine'
import { play } from '../core/sound'
import { isSaying, quiet, say, speakingTime, type Line } from '../narration/narrator'
import { save } from '../save/save'
import { light } from '../world/paint'
import { explorer } from '../world/props'
import { sceneIn } from '../world/sky'
import { canHoldMirror, firstPart, isSolved, litBy, tapSpot, trace, type Mirrors, type Spot } from './mirrorBoard'
import { MirrorCamera } from './mirrorCamera'
import { deal, FLASHES, showsWholeWay } from './mirrorDeal'
import { MirrorEffects } from './mirrorEffects'
import { MirrorLight } from './mirrorLight'
import { MirrorPanel } from './mirrorPanel'
import { darkCrater, SUN } from './mirrorScenery'
import { MirrorStage } from './mirrorStage'
import { givePrize } from './prize'
import { keepRun, runAt } from './puzzleStars'

/** How long the light stays on after it gets to the end. */
const HOLD = 1100

/** Stand the mirrors so that one flash of sunlight touches all the ice, before the flashes run out. More `stars` are harder. */
export function mirrorScreen(place: Place, rules: MirrorRules, stars: number): Screen {
  const craters = rules.levels[stars - 1]
  const { id, world } = place
  const { scene } = sceneIn(world.sky, 250)
  scene.environmentIntensity *= 0.8
  const sun = light(scene, 11, SUN)
  sun.shadow.autoUpdate = false
  if (world.haze) scene.fog = new Fog(world.haze, 30, 200)
  scene.add(darkCrater(id, world))

  const view = new MirrorCamera()
  const stage = new MirrorStage(scene, world)
  const beams = new MirrorLight(scene)
  const effects = new MirrorEffects(scene, explorer(world.explorer), world)
  const panel = new MirrorPanel(place, shine)

  /** How many craters he had won when he came in. In a long run, he goes on where he left. */
  const start = runAt(id, stars)
  /** How many craters he has won. */
  let done = start
  let misses = 0
  const freshCrater = () => deal(craters[done], misses, showsWholeWay(stars))
  let round = freshCrater()
  let mirrors: Mirrors = new Map()
  let flashes = FLASHES
  let state: 'setting' | 'shining' | 'won' | 'lost' = 'setting'
  /** The ice that the flash has touched, and the ice that the thin light touches. */
  const lit = new Set<Spot>()
  let faint = new Set<Spot>()
  /** What he has already heard in full. */
  const heard = new Set<Line>()
  begin()

  /** A new crater. */
  function begin(): void {
    const { board, hint } = round
    mirrors = new Map()
    flashes = FLASHES
    lit.clear()
    stage.lay(board, hint)
    beams.comeInAt(board.entry)
    effects.standBeside(beams.from.x)
    effects.mood = 'calm'
    panel.showCraters(done, craters.length)
    letHimSet()
  }

  /** `remember` keeps the whole way of the last flash in sight. */
  function letHimSet(remember = false): void {
    state = 'setting'
    panel.busy = false
    arrange(remember)
  }

  /** After something changed: shows the mirrors, and how the thin light goes now. */
  function arrange(showAll = false): void {
    const { board, preview } = round
    const light = trace(board, mirrors)
    const seen = showAll ? light : firstPart(light, preview)
    faint = new Set(litBy(board, seen))
    stage.show(mirrors)
    beams.showWay(board, seen)
    panel.showMirrors(board.mirrors - mirrors.size, board.mirrors)
    panel.showFlashes(flashes)
  }

  function tap(spot: Spot): void {
    if (state !== 'setting') return
    const after = tapSpot(round.board, mirrors, spot)
    if (!after) return refuse(spot)
    const more = after.size - mirrors.size
    play(more > 0 ? 'pop' : more < 0 ? 'tap' : 'snap')
    if (more > 0) effects.dust(spot)
    mirrors = after
    arrange()
  }

  function refuse(spot: Spot): void {
    play('thunk')
    stage.wiggle(spot)
    const why = whyNot(spot)
    if (why === MIRROR_LINES.none) panel.refuse()
    if (why && !isSaying(why)) say(why)
  }

  /** Rocks and ice speak for themselves. */
  function whyNot(spot: Spot): Line | undefined {
    const { board } = round
    if (board.stuck.has(spot)) return MIRROR_LINES.stuck
    if (board.halves.has(spot)) return MIRROR_LINES.half
    return canHoldMirror(board, spot) ? MIRROR_LINES.none : undefined
  }

  // ---------- A flash ----------

  function shine(): void {
    if (state !== 'setting') return
    state = 'shining'
    panel.busy = true
    flashes--
    play('go')
    arrange()
    sendLight(() => later(HOLD, isSolved(round.board, mirrors) ? win : dim))
  }

  function sendLight(end: () => void): void {
    lit.clear()
    beams.send(round.board, trace(round.board, mirrors), {
      mirror(spot) {
        play('snap')
        effects.glint(spot)
      },
      ice(spot) {
        play('sparkle')
        effects.sparkle(spot)
        lit.add(spot)
      },
      rock(spot) {
        play('thunk')
        effects.hitRock(spot)
      },
      end,
    })
  }

  /** The shutter closes, and some ice is still in the dark. */
  function dim(): void {
    const some = lit.size > 0
    lit.clear()
    beams.close()
    if (!flashes) return lose()
    letHimSet(true)
    remind(some ? MIRROR_LINES.almost : MIRROR_LINES.missed, MIRROR_LINES.again)
  }

  function win(): void {
    state = 'won'
    done++
    misses = 0
    effects.mood = 'happy'
    panel.showCraters(done, craters.length)
    play('fanfare')
    if (done === craters.length) return later(2600, celebrate)
    // Not after the last crater: if he leaves before the prize, that one is still waiting for him.
    keepRun(id, stars, done)
    cheer()
    later(3600, nextCrater)
  }

  function cheer(): void {
    if (isLast()) return say(MIRROR_LINES.last)
    remind(MIRROR_LINES.next, MIRROR_LINES.onward)
  }

  /** The hardest crater of a long run. */
  const isLast = (): boolean => stars > 1 && done === craters.length - 1

  function celebrate(): void {
    panel.hideTools()
    givePrize(panel.ui, place, rules, 'You lit up all the ice!', stars)
  }

  /** The ice steams, the mirrors go crazy, and then he gets to see how it could have gone. */
  function lose(): void {
    state = 'lost'
    misses++
    effects.mood = 'fainted'
    play('whoops')
    remind(MIRROR_LINES.lost, MIRROR_LINES.warm)
    round.board.ice.forEach((spot) => effects.steam(spot))
    stage.whirl()
    later(1900, showAnswer)
    later(4600, () => panel.offerRetry(startOver))
  }

  function showAnswer(): void {
    mirrors = round.answer
    stage.show(mirrors)
    sendLight(() => undefined)
  }

  function nextCrater(): void {
    round = freshCrater()
    begin()
  }

  /** A new crater with as many mirrors, and more help than last time. */
  function startOver(): void {
    nextCrater()
    say(round.hint === undefined ? MIRROR_LINES.more : MIRROR_LINES.ring)
  }

  /** Says it in full once. After that, the short way will do, because the runs for more stars are long. */
  function remind(line: Line, short: Line): void {
    say(stars > 1 && heard.has(line) ? short : line)
    heard.add(line)
  }

  // ---------- The first time ----------

  /** The welcome. The first time here, it also explains the mirrors, one thing at a time. */
  function introduce(): void {
    if (stars > 1) return introduceRun()
    say(puzzleLines(place)!.intro)
    if (save.earned.includes(rules.reward)) return
    const { place: put, shine, flashes: few } = MIRROR_LINES
    let wait = speakingTime(rules.intro)
    later(wait, () => mirrors.size || teach(put))
    // Some time to try it.
    later((wait += speakingTime(put.text) + 1500), () => teach(shine))
    later(wait + speakingTime(shine.text), () => teach(few))
  }

  /** The new kind of mirror. If only the last crater is left, it says that too. */
  function introduceRun(): void {
    const line = round.board.halves.size ? MIRROR_LINES.half : MIRROR_LINES.stuck
    say(line)
    if (isLast()) later(speakingTime(line.text), () => teach(MIRROR_LINES.last))
  }

  /** Explains one thing, unless he already found out by himself. */
  function teach(line: Line): void {
    if (state === 'setting' && done === start && !misses && flashes === FLASHES) say(line)
  }
  later(500, introduce)

  return {
    scene,
    camera: view.camera,
    ui: panel.ui,
    tap(ray) {
      const spot = stage.tapped(ray)
      if (spot !== undefined) tap(spot)
    },
    update(dt) {
      beams.update(dt)
      effects.update(dt, round.board.ice)
      stage.update(dt, (spot) => (lit.has(spot) ? 1 : state === 'setting' && faint.has(spot) ? 0.3 : 0))
      if (stage.moving || effects.moving) sun.shadow.needsUpdate = true
    },
    resize: () => view.fit(),
    dispose: quiet,
  }
}
