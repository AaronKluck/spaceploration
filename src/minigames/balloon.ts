import { DirectionalLight, Fog, Vector3 } from 'three'
import { BALLOON_LINES } from '../content/lines'
import type { BalloonRules, Place } from '../content/place'
import { puzzleLines } from '../content/script'
import { later, type Screen } from '../core/engine'
import { play } from '../core/sound'
import { isSaying, quiet, say, speakingTime, type Line } from '../narration/narrator'
import { save } from '../save/save'
import { light } from '../world/paint'
import { sceneIn } from '../world/sky'
import { act, choices, losesAtOnce, setOff, TOO_HOT, type Ending, type Move, type Spot } from './balloonCourse'
import { deal, MOST_HELP } from './balloonDeal'
import { news } from './balloonNews'
import { BalloonPanel } from './balloonPanel'
import { BalloonStage } from './balloonStage'
import { plan } from './balloonThinking'
import { BalloonView } from './balloonView'
import { givePrize } from './prize'
import { keepRun, runAt } from './puzzleStars'

/** After this many misses the first picks are shown, and after one more, all of them. */
const HINT_AFTER = 2
const FIRST_PICKS = 2
/** Up to this many stars, red crosses show every way to lose with the next pick. After that, only the dark clouds get one. */
const WARNS_UNTIL = 2

const LOST: Record<Exclude<Ending, 'home'>, Line> = {
  storm: BALLOON_LINES.popped,
  hot: BALLOON_LINES.toast,
  missed: BALLOON_LINES.missed,
  astray: BALLOON_LINES.astray,
}

/** Pick a height, and the wind does the rest. Plan ahead: catch all the air on the way, and do not run out of gas. More `stars` are harder. */
export function balloonScreen(place: Place, rules: BalloonRules, stars: number): Screen {
  const parts = rules.levels[stars - 1]
  const { scene, sky } = sceneIn(place.world.sky, 400)
  // The stage paints its own sky. This one is only for reflections.
  sky.mesh.visible = false
  light(scene, 12, new Vector3(-6, 9, 9))
  // Light from the front, so that nothing he has to see is in the dark.
  const front = new DirectionalLight('#fff1dc', 1.1)
  front.position.set(1, 1, 10)
  scene.add(front)
  const fog = new Fog(place.world.haze ?? '#ffffff')
  if (place.world.haze) scene.fog = fog
  const view = new BalloonView(rules.winds.length)
  view.fit()
  const stage = new BalloonStage(scene, view, place, rules)
  const panel = new BalloonPanel(place, rules, () => pick('drop'))
  const warns = stars <= WARNS_UNTIL
  const isNew = !save.earned.includes(rules.reward)

  let part = runAt(place.id, stars)
  let misses = 0
  let picks = 0
  let course = deal(rules.winds, parts[part])
  let ride = setOff(course)
  let hint: Move | undefined
  let state: 'ready' | 'flying' | 'over' = 'ready'
  /** Counts what he has done, so that a lesson he has already moved past is not read out. */
  let moment = 0
  const told = new Set<Line>()
  stage.lay(course)
  panel.show(course, ride)
  showPart(part)

  function pick(move: Move): void {
    if (state !== 'ready' || stage.sliding) return
    if (move === 'drop' ? !ride.loaded : !choices(course, ride).includes(move)) return refuse()
    const { path, after, ending } = act(course, ride, move)
    const { jars } = ride
    state = 'flying'
    moment++
    picks++
    play('tap')
    const next = () => (ending ? finish(ending) : wait(move))
    if (move === 'drop') stage.robot.drop(ride, next)
    else stage.follow(path, arrive, next)
    ride = { ...after, jars }
    panel.show(course, ride)
  }

  /** Catches the air that is at this spot. */
  function arrive(spot: Spot): void {
    const i = course.samples.findIndex((s, k) => !ride.jars[k] && s.col === spot.col && s.row === spot.row)
    if (i < 0) return
    ride = { ...ride, jars: ride.jars.map((got, k) => got || k === i) }
    stage.collect(i)
    panel.show(course, ride)
  }

  /** Too far for the gas he has left. Trying costs nothing. */
  function refuse(): void {
    play('thunk')
    if (!isSaying(BALLOON_LINES.noGas)) say(BALLOON_LINES.noGas)
  }

  function wait(move: Move): void {
    state = 'ready'
    showHint()
    if (move === 'drop') sayOnce(BALLOON_LINES.landed)
    else if (ride.heat === TOO_HOT - 1) sayOnce(BALLOON_LINES.warm)
    else if (warns && choices(course, ride).some((to) => losesAtOnce(course, ride, to))) sayOnce(BALLOON_LINES.cross)
  }

  function showHint(): void {
    const shows = misses > HINT_AFTER || (misses === HINT_AFTER && picks < FIRST_PICKS)
    hint = shows ? plan(course, ride)?.picks[0] : undefined
    panel.hintDrop(hint === 'drop')
  }

  function finish(how: Ending): void {
    state = 'over'
    stage.finish(how)
    if (how === 'home') return part < parts.length - 1 ? nextPart() : win()
    misses++
    play('whoops')
    say(LOST[how])
    later(2000, () => panel.offerRetry(tryAgain))
  }

  /** The same course, so that he can use what he saw. He gets more gas each time. */
  function tryAgain(): void {
    quiet()
    if (misses <= MOST_HELP) course = { ...course, gas: course.gas + 1 }
    begin()
    stage.lay(course)
    if (misses === HINT_AFTER) say(BALLOON_LINES.hint)
  }

  function nextPart(): void {
    play('fanfare')
    part++
    keepRun(place.id, stars, part)
    misses = 0
    course = deal(rules.winds, parts[part], ride.row)
    begin()
    stage.slideTo(course)
    showPart(part)
    teach(news(rules.levels, stars, part))
  }

  /** Marks how many parts he has done. The short ride for one star does not need that. */
  function showPart(done: number): void {
    if (stars > 1) panel.showPart(done, parts.length)
  }

  function begin(): void {
    ride = setOff(course)
    picks = 0
    moment++
    state = 'ready'
    showHint()
    panel.show(course, ride)
  }

  function win(): void {
    play('sparkle')
    showPart(parts.length)
    later(1500, () => {
      panel.hideTools()
      givePrize(panel.ui, place, rules, 'You caught all the air!', stars)
    })
  }

  function sayOnce(line: Line): void {
    if (!told.has(line)) say(line)
    told.add(line)
  }

  /** Says these one after another, until he starts to play. */
  function teach([line, ...rest]: Line[]): void {
    if (!line) return
    say(line)
    const now = moment
    later(speakingTime(line.text), () => now === moment && teach(rest))
  }
  later(500, () => {
    if (!moment) teach(stars > 1 ? news(rules.levels, stars, part) : [puzzleLines(place)!.intro, ...(isNew ? [BALLOON_LINES.arrows, BALLOON_LINES.gas] : [])])
  })

  return {
    scene,
    camera: view.camera,
    ui: panel.ui,
    tap: (ray) => pick(view.rowAt(ray)),
    update(dt) {
      view.fit()
      fog.near = view.distance + 4
      fog.far = view.distance + 80
      stage.update(dt, rules.winds, ride.heat, state === 'ready' && !stage.sliding ? { course, ride, hint, warns } : undefined)
    },
    dispose: quiet,
  }
}
