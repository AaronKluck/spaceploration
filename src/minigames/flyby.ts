import { MathUtils } from 'three'
import { FLYBY_LINES } from '../content/lines'
import type { FlybyRules, Place } from '../content/place'
import { puzzleLines } from '../content/script'
import { calm, later, type Screen } from '../core/engine'
import { play } from '../core/sound'
import { isSaying, quiet, say, speakingTime, type Line } from '../narration/narrator'
import { save } from '../save/save'
import { light } from '../world/paint'
import { sceneIn } from '../world/sky'
import { aimAt, sightsOf, troubleWith, type Wish } from './flybyBoard'
import { FlybyCamera } from './flybyCamera'
import { FlybyFlight, inFrontOf } from './flybyFlight'
import { FlybyPanel } from './flybyPanel'
import { badStops, canPoint, flyPlan, inPicture, shotsIn, type Shot } from './flybyPlan'
import { FlybyRound, ROBOTS } from './flybyRules'
import { FlybyStage } from './flybyStage'
import { givePrize } from './prize'
import { keepRun, runAt } from './puzzleStars'

/** How far he slides his finger from one stop to the next, in pixels. */
const SLIDE = 70
/** Up to this many stars, a picture that cannot work turns red as soon as he plans it. With more, he finds out on the flight. */
const WARNS_UNTIL = 1
/** With this many stars, he sees from the start which stops each moon is in sight from. With one he does not need it, and with three he has to find out. */
const DOTS_AT = 2

/** Plan every picture of one flight past Pluto, and then watch the robot take them. More `stars` are harder. */
export function flybyScreen(place: Place, rules: FlybyRules, stars: number): Screen {
  const flights = rules.levels[stars - 1]
  const { id } = place
  const { scene } = sceneIn('space', 180)
  light(scene, 8).castShadow = false
  const view = new FlybyCamera()
  const stage = new FlybyStage(scene)
  const panel = new FlybyPanel(place, stage.labels, { pick, ask, go: launch })

  /** In a long run, he goes on where he left. */
  const start = runAt(id, stars)
  const round = new FlybyRound(flights, start, stars > 1, Math.random, stars === DOTS_AT)
  /** The stop he looks at, and where the robot is shown. He can also slide it along. */
  let now = 0
  let shown = 0
  let slide: number | undefined
  let state: 'planning' | 'flying' | 'over' = 'planning'
  let flight: FlybyFlight | undefined
  /** What he has already heard in full. */
  const heard = new Set<Line>()
  begin()

  /** New moons. */
  function begin(): void {
    now = shown = 0
    stage.lay(round.board)
    panel.showFlights(round.at, flights.length)
    panel.showRobots(round.robots)
    letHimPlan()
  }

  function letHimPlan(): void {
    state = 'planning'
    panel.lock(false)
    arrange()
  }

  /** After something changed: shows the plan, and what the camera can see from here. */
  function arrange(): void {
    const { board, plan, gift } = round
    const bad = stars > WARNS_UNTIL ? round.bad : badStops(flyPlan(board, plan))
    const got = plan.map((wish, stop) => (wish ? inPicture(board, wish, stop) : []))
    // What went wrong is still missing.
    const planned = new Set(plan.flatMap((wish, stop) => (wish && !bad.has(stop) ? [wish, ...got[stop]] : [])))
    stage.show(plan, now, bad)
    panel.showWishes(board.wishes, planned, round.showsDots ? (wish) => sightsOf(board, wish) : undefined)
    panel.showRolls(round.filmLeft, board.film, board.stops)
    panel.showFilm({ plan, now, got, bad, gift })
    panel.readyToGo(shotsIn(plan) > 0, planned.size === board.wishes.length)
  }

  // ---------- Planning ----------

  function visit(stop: number): void {
    if (state !== 'planning') return
    play('tap')
    now = stop
    arrange()
  }

  /** He tapped the film. A tap on a photo takes it out, and he can plan a new one right there. */
  function pick(stop: number): void {
    if (state !== 'planning') return
    now = stop
    if (round.plan[stop]) change(undefined)
    else visit(stop)
  }

  /** A tap on the list only shows which one it is. */
  function ask(wish: Wish): void {
    play('pop')
    stage.hop(wish)
  }

  function aimAtWish(wish: Wish): void {
    const { board, plan } = round
    if (!board.wishes.includes(wish)) return refuse(FLYBY_LINES.notNeeded, wish)
    if (plan[now] === wish) return change(undefined)
    if (!plan[now] && !round.filmLeft) {
      panel.refuseFilm()
      return refuse(FLYBY_LINES.noFilm, wish)
    }
    change(wish)
    // He may still try it. The flight shows what happens.
    if (stars === 1 && !isLit(wish) && !isSaying(FLYBY_LINES.dark)) say(FLYBY_LINES.dark)
  }

  const isLit = (wish: Wish): boolean => !troubleWith(round.board, wish, now) && canPoint(round.board, round.plan, now, aimAt(round.board, wish, now))

  function refuse(line: Line, wish: Wish): void {
    play('thunk')
    stage.hop(wish)
    if (!isSaying(line)) say(line)
  }

  function change(wish: Wish | undefined): void {
    play(wish ? 'snap' : 'puff')
    round.aim(now, wish)
    arrange()
  }

  // ---------- The flight ----------

  function launch(): void {
    if (state !== 'planning') return
    if (!shotsIn(round.plan)) return refuseGo()
    state = 'flying'
    quiet()
    play('go')
    flight = new FlybyFlight(round.board, round.launch())
    panel.showRobots(round.robots)
    panel.startFlight(round.plan)
    stage.hidePlan()
  }

  function refuseGo(): void {
    play('thunk')
    if (!isSaying(FLYBY_LINES.none)) say(FLYBY_LINES.none)
  }

  function fly(dt: number, robot: FlybyFlight): void {
    const shot = robot.update(dt)
    stage.aim = robot.aim
    shown = robot.at
    panel.passStop(Math.floor(shown + 0.02))
    if (shot) snap(shot)
    if (robot.over) land(robot.shots)
  }

  function snap(shot: Shot): void {
    play(shot.trouble ? 'thunk' : 'sparkle')
    stage.flash(shot.trouble ? [] : shot.got)
    panel.develop(shot, inFrontOf(round.board, shot))
  }

  function land(shots: Shot[]): void {
    flight = undefined
    if (round.finish(shots)) return win()
    if (round.over) return lose()
    const wrong = shots.find((shot) => shot.trouble)
    now = wrong?.stop ?? now
    letHimPlan()
    remind(wrong?.trouble ? FLYBY_LINES[wrong.trouble] : FLYBY_LINES.missing, wrong ? FLYBY_LINES.again : FLYBY_LINES.missing)
  }

  function win(): void {
    state = 'over'
    stage.cheer()
    play('fanfare')
    panel.showFlights(round.at, flights.length)
    if (round.won) return later(2200, celebrate)
    // Not after the last one: if he leaves before the prize, that one is still waiting for him.
    keepRun(id, stars, round.kept)
    if (stars > 1 && round.at === flights.length - 1) say(FLYBY_LINES.last)
    else remind(FLYBY_LINES.next, FLYBY_LINES.onward)
    later(3000, () => {
      round.next()
      begin()
      later(900, teachLevel)
    })
  }

  function celebrate(): void {
    panel.hideTools()
    givePrize(panel.ui, place, rules, 'You got every picture!', stars)
  }

  /** He sees a plan that works, and then gets new moons. In a long run, he also goes back one flight. */
  function lose(): void {
    state = 'over'
    keepRun(id, stars, round.kept)
    play('whoops')
    if (round.goesBackOne) say(FLYBY_LINES.backOne)
    else remind(FLYBY_LINES.lost, FLYBY_LINES.lostShort)
    later(1500, () => {
      round.answer.forEach((wish, stop) => round.aim(stop, wish))
      now = round.answer.findIndex(Boolean)
      arrange()
      panel.lock(true)
    })
    later(4200, () => panel.offerRetry(startOver))
  }

  function startOver(): void {
    round.again()
    begin()
    if (round.gift !== undefined) say(FLYBY_LINES.glow)
    else if (round.showsDots) say(stars === DOTS_AT ? FLYBY_LINES.rare : FLYBY_LINES.dots)
  }

  /** Says it in full once. After that, the short way will do. */
  function remind(line: Line, short: Line): void {
    say(heard.has(line) ? short : line)
    heard.add(line)
  }

  // ---------- The first time ----------

  function introduce(): void {
    if (stars === 2) return introduceHeart()
    if (stars > 2) return say(FLYBY_LINES.two)
    say(puzzleLines(place)!.intro)
    if (save.earned.includes(rules.reward)) return
    const { how, stops, go: press } = FLYBY_LINES
    let wait = speakingTime(rules.intro)
    later(wait, () => teach(how))
    later((wait += speakingTime(how.text) + 1500), () => teach(stops))
    later(wait + speakingTime(stops.text) + 1500, () => teach(press))
  }

  function introduceHeart(): void {
    const { heart, dots } = FLYBY_LINES
    say(heart)
    later(speakingTime(heart.text) + 1000, () => teach(dots))
  }

  /** Explains one thing, unless he already found out by himself. */
  function teach(line: Line): void {
    if (state === 'planning' && round.at === start && !round.lostHere && round.robots === ROBOTS) say(line)
  }

  /** What is new in the next flights for one star, and how to look ahead for two. */
  function teachLevel(): void {
    if (state !== 'planning') return
    if (stars === 1) say(round.at === 1 ? FLYBY_LINES.turn : FLYBY_LINES.all)
    if (stars === 2 && round.at === 1) say(FLYBY_LINES.rare)
  }
  later(500, introduce)

  return {
    scene,
    camera: view.camera,
    ui: panel.ui,
    tap(ray) {
      if (state !== 'planning') return
      const hit = stage.tapped(ray, view.camera)
      if (!hit) return
      if ('stop' in hit) visit(hit.stop)
      else aimAtWish(hit.wish)
    },
    drag(dx) {
      if (state !== 'planning') return
      slide = MathUtils.clamp((slide ?? shown) + dx / SLIDE, 0, round.board.stops - 1)
    },
    drop() {
      if (slide === undefined) return
      now = Math.round(slide)
      slide = undefined
      arrange()
    },
    update(dt) {
      if (flight) fly(dt, flight)
      else if (slide !== undefined) shown = slide
      else shown = calm.matches ? now : MathUtils.damp(shown, now, 9, dt)
      stage.at = Math.abs(shown - now) < 0.003 && !flight ? now : shown
      stage.update(dt, view.camera)
    },
    resize: () => view.fit(panel.room.getBoundingClientRect()),
    dispose: quiet,
  }
}
