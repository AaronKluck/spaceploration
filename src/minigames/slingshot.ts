import { MathUtils, PerspectiveCamera } from 'three'
import { SLING_LINES } from '../content/lines'
import type { Sight } from '../content/places'
import type { SlingshotRules } from '../content/place'
import { puzzleLines } from '../content/script'
import { calm, later, type Screen } from '../core/engine'
import { play } from '../core/sound'
import { quiet, say, speakingTime, type Line } from '../narration/narrator'
import { light } from '../world/paint'
import { sceneIn } from '../world/sky'
import { givePrize } from './prize'
import { keepRun, runAt } from './puzzleStars'
import { whyMissed, type End, type Flight, type Miss, type Point, type Shot } from './slingGravity'
import { SlingPanel } from './slingPanel'
import { SlingRound } from './slingRules'
import { SlingStage } from './slingStage'

/** How far he must move his finger, on the board, for a real throw and for the hardest one. */
const DRAG = { least: 0.5, most: 3.6 }
/** Time to see how it ended, before the next probe. */
const PAUSE = 1300
const SOUNDS: Record<End, Parameters<typeof play>[0][]> = {
  gate: ['sparkle'],
  planet: ['puff', 'boom'],
  moon: ['thunk', 'boing'],
  lost: ['thunk'],
  around: ['thunk'],
}

/** Throw probes past a planet, so that gravity bends them through one gate after another. More `stars` are harder. */
export function slingshotScreen(place: Sight, rules: SlingshotRules, stars: number): Screen {
  const { scene } = sceneIn('space', 200)
  const camera = new PerspectiveCamera(36, 1, 0.1, 500)
  light(scene, 9).castShadow = false

  const round = SlingRound.deal(rules.levels[stars - 1])
  round.goOnAt(runAt(place.id, stars))
  const stage = new SlingStage(scene, place, rules)
  const panel = new SlingPanel(place)
  let state: 'aiming' | 'flying' | 'won' | 'lost' = 'aiming'
  /** Where he started to pull, and the shot he would take if he let go now. */
  let pulling: { from: Point; shot?: Shot } | undefined
  /** Before his first pull, the launcher shows him how. */
  let idle = 0
  let pulled = false
  /** The first miss explains what is left on the screen. */
  let toldDots = false
  /** Two and three stars take many gates, so he hears each long line only once. */
  const isLong = stars > 1
  const heard = new Set<Line>()
  /** Explains what is special about this whole run, so it is true at every gate. */
  const opener = SLING_LINES[round.lessons[0].id]
  stage.setLevel(round.level, round.at, round.lesson)
  showCounts()

  function showCounts(): void {
    panel.showRings(round.at, round.lessons.length)
    panel.showProbes(round.probes)
  }

  // ---------- Aiming ----------

  function pullTo(at: Point): void {
    if (!pulling) return
    const [dx, dy] = [pulling.from.x - at.x, pulling.from.y - at.y]
    const long = Math.hypot(dx, dy)
    if (long < DRAG.least) {
      pulling.shot = undefined
      return rest()
    }
    const power = MathUtils.clamp((long - DRAG.least) / (DRAG.most - DRAG.least), 0, 1)
    pulling.shot = { angle: Math.atan2(dy, dx), power }
    aim(pulling.shot)
  }

  function aim(shot: Shot): void {
    stage.aim(shot, round.preview(shot))
    panel.showPull(shot)
  }

  function rest(): void {
    stage.rest()
    panel.showPull()
  }

  function letGo(): void {
    const shot = pulling?.shot
    pulling = undefined
    if (state !== 'aiming') return
    if (shot) shoot(shot)
    else rest()
  }

  function shoot(shot: Shot): void {
    state = 'flying'
    const flight = round.shoot(shot)
    play('boing')
    play('puff')
    showCounts()
    stage.launch(flight, shot, () => play('sparkle'), () => arrive(flight))
  }

  // ---------- How it ended ----------

  function arrive(flight: Flight): void {
    round.finish(flight)
    if (isLong && !round.won) keepRun(place.id, stars, round.kept)
    for (const sound of SOUNDS[flight.end]) play(sound)
    if (flight.end === 'gate') hit()
    else miss(flight)
  }

  function hit(): void {
    stage.pass()
    showCounts()
    if (round.won) return win()
    later(PAUSE, () => {
      nextProbe()
      if (isLong && round.last) remind()
      else say(SLING_LINES[round.lesson.id])
    })
  }

  function miss(flight: Flight): void {
    const { end } = flight
    const why = reason(flight)
    if (end === 'planet') stage.probe.splash()
    else if (end === 'moon') stage.probe.bonk()
    else stage.probe.drift()
    if (round.over) return lose()
    say(why)
    later(PAUSE, nextProbe)
    if (!toldDots) later(speakingTime(why.text), tellDots)
  }

  /** Says why he missed, in one sentence. */
  function reason(flight: Flight): Line {
    const { end } = flight
    if (end === 'planet' || end === 'moon' || end === 'around') return SLING_LINES[end]
    const miss = whyMissed(round.level, flight)
    const why = explain(miss)
    if (isLong && heard.has(why)) return SLING_LINES[miss.how === 'tooMuch' ? 'againTooMuch' : 'againTooLittle']
    heard.add(why)
    return why
  }

  function explain({ ring, how }: Miss): Line {
    if (ring === 'stop') return SLING_LINES[how === 'tooMuch' ? 'stopTooMuch' : 'stopTooLittle']
    if (round.level.stop) return SLING_LINES[how === 'tooMuch' ? 'thenTooMuch' : 'thenTooLittle']
    return SLING_LINES[how]
  }

  /** Explains what is left on the screen after a miss: the dots, or the orange ring where a moving gate was. */
  function tellDots(): void {
    if (state !== 'aiming' || pulling || toldDots || !round.last) return
    toldDots = true
    const { last, level } = round
    const sawGate = level.orbit && whyMissed(level, last.flight).ring === 'gate'
    say(sawGate ? SLING_LINES.flewOn : SLING_LINES.dots)
  }

  function nextProbe(): void {
    state = 'aiming'
    stage.setLevel(round.level, round.at, round.lesson, round.last)
    panel.showPull()
    panel.rememberPull(round.last)
  }

  function win(): void {
    state = 'won'
    later(1900, () => {
      panel.showTools(false)
      givePrize(panel.ui, place, rules, 'You did it again!', stars)
    })
  }

  function lose(): void {
    state = 'lost'
    play('whoops')
    stage.remember(round.last)
    say(round.goesBackOne ? SLING_LINES.backOne : SLING_LINES.empty)
    later(PAUSE, () => panel.offerRetry(tryAgain))
  }

  /** With more probes, bigger gates and longer previews. */
  function tryAgain(): void {
    round.again()
    nextProbe()
    showCounts()
    remind()
  }

  /** If he has thrown at this gate before, he still sees how. He may not have, if he came back in the middle of a run. */
  function remind(): void {
    if (!round.last) return say(opener)
    say(round.last.flight.end === 'gate' ? SLING_LINES.again : SLING_LINES.dots)
  }

  // ---------- The start ----------

  function introduce(): void {
    if (pulled) return
    const [first, second] = isLong ? [opener, newest()] : [puzzleLines(place)!.intro, opener]
    say(first)
    if (second !== first) later(speakingTime(first.text), () => !pulled && say(second))
  }

  /** The last new thing up to this gate. If he comes back in the middle, he may have forgotten it. */
  function newest(): Line {
    const explained = round.lessons.slice(0, round.at + 1).filter(({ id }) => id !== 'next')
    return SLING_LINES[explained[explained.length - 1].id]
  }
  later(500, introduce)

  /** Pulls the band back and forth a little, until he does it himself. */
  function showHow(dt: number): void {
    idle += dt
    const { x, y } = round.level.from
    const power = calm.matches ? 0.5 : 0.35 - 0.35 * Math.cos(idle * 2)
    // Straight at the planet, which is not the answer.
    aim({ angle: Math.atan2(-y, -x), power })
  }

  function begin(): void {
    if (!pulled) quiet()
    pulled = true
  }

  return {
    scene,
    camera,
    ui: panel.ui,
    tap() {
      if (state === 'aiming') say(SLING_LINES.tap)
    },
    grab(ray) {
      if (state !== 'aiming') return
      begin()
      const from = stage.spot(ray)
      pulling = from && { from: { x: from.x, y: from.y } }
    },
    drag(_dx, _dy, ray) {
      const at = stage.spot(ray)
      if (at && state === 'aiming') pullTo(at)
    },
    drop: letGo,
    update(dt) {
      stage.frame(camera)
      if (!pulled && state === 'aiming') showHow(dt)
      stage.update(dt)
    },
    dispose: quiet,
  }
}
