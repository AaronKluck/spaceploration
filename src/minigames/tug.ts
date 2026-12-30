import { PerspectiveCamera, Vector3 } from 'three'
import { TUG_LINES } from '../content/lines'
import { COLD_CAMERA, type StarMap, type TugRules } from '../content/place'
import type { Sight } from '../content/places'
import { puzzleLines } from '../content/script'
import { later, type Screen } from '../core/engine'
import { play } from '../core/sound'
import { save } from '../save/save'
import { quiet, say, speakingTime, type Line as Words } from '../narration/narrator'
import { light } from '../world/paint'
import { sceneIn } from '../world/sky'
import { givePrize } from './prize'
import { keepRun, runAt } from './puzzleStars'
import { frame } from './tugCamera'
import { TugPanel } from './tugPanel'
import { helpsWithLines, iceUnder, isAligned, pencilLine, TugRound, type Seen } from './tugRound'
import { angleTo, far, lineOf, MAP, onMap, type Ice, type Line, type Point } from './tugSky'
import { NIGHT, TugStage } from './tugStage'

const LAMP = new Vector3(-6, 5, 11)
/** A line that ends at the big planet, so it says nothing about the hidden world. */
const TO_PLANET = '#e0a070'
/** A line this short is only a wobbly tap. */
const LEAST_DRAWN = 0.45

/** Find a hidden world from the way it tugs on balls of ice. More `stars` are harder. */
export function tugScreen(place: Sight, rules: TugRules, stars: number): Screen {
  const maps = rules.levels[stars - 1]
  const helps = helpsWithLines(stars)
  const { scene, sky } = sceneIn('space', 90)
  sky.mesh.removeFromParent()
  const camera = new PerspectiveCamera(30, 1, 0.1, 200)
  light(scene, 9, LAMP)
  const stage = new TugStage(scene, 'jupiter')
  const panel = new TugPanel(place, look, dropProbe)

  const round = new TugRound(maps, Math.min(runAt(place.id, stars), maps.length - 1), Math.random, save.earned.includes(COLD_CAMERA))
  let mode: 'thinking' | 'looking' | 'won' | 'lost' = 'thinking'
  /** Where the telescope points now. */
  let aimed: Point | undefined
  /** What his finger is doing. */
  let holding: Ice | 'telescope' | undefined
  const drawn = new Map<Ice, Line>()
  const heard = new Set<Words>()
  begin()

  function begin(): void {
    mode = 'thinking'
    aimed = undefined
    drawn.clear()
    stage.lay(round.sky)
    if (helps || round.misses) stage.addArrows()
    for (const ice of round.helped) {
      drawn.set(ice, lineOf(ice))
      stage.draw(ice, lineOf(ice), '#ffd23e')
    }
    if (round.misses > 2) showPath(false)
    showCounts()
  }

  function showCounts(): void {
    panel.showMaps(round.done, maps.length)
    panel.showLooks(round.looks, round.allLooks)
    panel.showProbes(round.probes, round.map.probes ?? 0)
    panel.showNights(round.map.before ? (round.map.ahead ?? 1) : 0)
    wake()
  }

  function wake(): void {
    const can = mode === 'thinking' && !!aimed
    panel.ready(can, can && round.probes > 0)
  }

  /** The way the hidden world goes. The last step is a secret until he has looked. */
  function showPath(toTheEnd: boolean): void {
    const { path, hidden } = round.sky
    if (!path) return
    const nights = 1 + (round.map.ahead ?? 1)
    const spots = Array.from({ length: nights + 1 }, (_, i) => ({ x: path.before.x + ((hidden.x - path.before.x) * i) / nights, y: path.before.y + ((hidden.y - path.before.y) * i) / nights }))
    stage.showTrail(toTheEnd ? spots : spots.slice(0, 2))
  }

  // ---------- Drawing and aiming ----------

  function press(at: Point): void {
    const ice = iceUnder(at, round.sky.ice)
    if (ice) return void (holding = isLocked(ice) ? undefined : ice)
    holding = 'telescope'
    aim(at)
  }

  function move(at: Point): void {
    if (holding === 'telescope') return aim(at)
    if (!holding) return
    const ice = holding
    if (far(ice.home, at) < LEAST_DRAWN) {
      drawn.delete(ice)
      return stage.erase(ice)
    }
    const line = pencilLine(ice, angleTo(ice.home, at), round.sky.planet, helps)
    drawn.set(ice, line)
    stage.draw(ice, line, line.long ? TO_PLANET : pencil(ice), !isLocked(ice))
    // It stays there, even if his finger slides on.
    if (isLocked(ice)) letGo()
  }

  /** Once a line has snapped to the right way, he can't move it anymore. */
  function isLocked(ice: Ice): boolean {
    const line = drawn.get(ice)
    return !!line && isAligned(ice, line)
  }

  function letGo(): void {
    const ice = holding === 'telescope' ? undefined : holding
    const line = ice && drawn.get(ice)
    holding = undefined
    if (!line) return
    play('tap')
    const next = isLocked(ice) ? afterLine(line) : TUG_LINES.dim
    if (next) tell(next)
  }

  /** What to say about the good line he just drew. */
  function afterLine({ long }: Line): Words | undefined {
    if (long) return TUG_LINES.toPlanet
    if (round.sky.path) return goodLines() > 3 ? TUG_LINES.tomorrow : undefined
    if (goodLines() > 1) return TUG_LINES.meet
    return round.sky.ice.length > 1 ? TUG_LINES.another : undefined
  }

  const goodLines = (): number => [...drawn.keys()].filter(isLocked).length

  function aim(at: Point): void {
    aimed = { x: Math.min(MAP.x, Math.max(-MAP.x, at.x)), y: Math.min(MAP.y, Math.max(-MAP.y, at.y)) }
    stage.aim(aimed, round.ring)
    wake()
  }

  /** On the maps with two nights, each night has its own color. */
  const pencil = ({ before }: Ice): string | undefined => (round.sky.path ? (before ? NIGHT.before : NIGHT.now) : undefined)

  function dropProbe(): void {
    if (mode !== 'thinking' || !aimed || !round.probes) return
    const probe = round.drop(aimed)
    aimed = undefined
    stage.hideAim()
    stage.add(probe)
    play('hum')
    showCounts()
    if (probe.by === 'planet') later(1300, () => tell(TUG_LINES.wasted))
    else later(1300, () => tell(TUG_LINES.dropped))
  }

  // ---------- Looking ----------

  function look(): void {
    if (mode !== 'thinking' || !aimed) return
    const at = aimed
    const { hidden } = round.sky
    const size = round.ring
    mode = 'looking'
    aimed = undefined
    quiet()
    play('hum')
    const seen = round.look(at)
    showCounts()
    const spot = seen === 'found' ? hidden : at
    stage.open(spot, size, seen === 'found' ? worldHere() : 'nothing', () => saw(seen, at, size))
  }

  /** Neptune itself waits on the last map of every run. */
  const worldHere = (): 'world' | 'little' => (round.done === maps.length - 1 ? 'world' : 'little')

  function saw(seen: Seen, at: Point, size: number): void {
    if (seen === 'found') return find()
    play('thunk')
    if (seen === 'close') stage.shine(at, round.sky.hidden, size)
    if (round.lost) return lose()
    mode = 'thinking'
    showCounts()
    say(seen === 'close' ? TUG_LINES.close : goodLines() < 2 ? TUG_LINES.drawFirst : round.sky.path ? TUG_LINES.moved : TUG_LINES.nothing)
  }

  function find(): void {
    mode = 'won'
    stage.sparkle(round.sky.hidden)
    showPath(true)
    const goesOn = round.next()
    keepRun(place.id, stars, round.done)
    panel.showMaps(round.done, maps.length)
    play('fanfare')
    if (!goesOn) return later(2600, celebrate)
    say(TUG_LINES.found)
    later(3000, () => {
      begin()
      later(1300, () => tell(news() ?? TUG_LINES.next))
    })
  }

  function celebrate(): void {
    panel.hideTools()
    givePrize(panel.ui, place, rules, 'You found them all!', stars)
  }

  /** He sees where it was, and the lines that pointed there. */
  function lose(): void {
    mode = 'lost'
    play('whoops')
    say(round.sky.path ? TUG_LINES.lostPath : TUG_LINES.lost)
    const { hidden, ice } = round.sky
    for (const ball of ice) {
      if (ball.by === 'hidden') stage.draw(ball, lineOf(ball), pencil(ball) ?? '#8dffb0')
      else stage.erase(ball)
    }
    showPath(true)
    later(900, () => stage.open(hidden, round.ring, worldHere(), () => play('boing')))
    later(3200, () => panel.offerRetry(again))
  }

  function again(): void {
    round.again()
    begin()
    say(round.misses < 2 ? TUG_LINES.arrows : TUG_LINES.lines)
  }

  // ---------- What to say ----------

  /** The new thing on this map, if this run had nothing like it before. */
  function news(): Words | undefined {
    const isNew = (has: (map: StarMap) => unknown) => has(round.map) && !maps.slice(0, round.done).some(has)
    if (isNew((m) => (m.ahead ?? 1) > 1)) return TUG_LINES.cloudy
    if (isNew((m) => m.before)) return TUG_LINES.nights
    if (isNew((m) => m.probes)) return round.map.before ? TUG_LINES.probeTonight : TUG_LINES.probes
    if (isNew((m) => m.probes && !m.tugs)) return TUG_LINES.onlyProbes
    if (isNew((m) => m.seen === 0)) return TUG_LINES.planetAlone
    if (isNew((m) => m.seen)) return TUG_LINES.planet
    return undefined
  }

  /** Says something helpful once in this run. */
  function tell(line: Words): void {
    if (heard.has(line) || mode !== 'thinking') return
    heard.add(line)
    say(line)
  }

  function introduce(): void {
    if (stars > 1) return tell(news() ?? TUG_LINES.next)
    const { intro } = puzzleLines(place)!
    say(intro)
    let wait = speakingTime(intro.text)
    for (const line of [TUG_LINES.tugged, TUG_LINES.draw]) {
      later(wait, () => !drawn.size && !round.done && tell(line))
      wait += speakingTime(line.text)
    }
  }
  later(600, introduce)

  return {
    scene,
    camera,
    ui: panel.ui,
    tap(ray) {
      const at = stage.spot(ray)
      if (mode !== 'thinking' || !at || !onMap(at, -0.4)) return
      const ice = iceUnder(at, round.sky.ice)
      if (ice && !drawn.has(ice)) return say(TUG_LINES.draw)
      // A probe can lie right where the lines meet. Once it has its line, a tap on it points the telescope there.
      aim(at)
      play('tap')
    },
    grab(ray) {
      const at = stage.spot(ray)
      if (mode === 'thinking' && at) press(at)
    },
    drag(_dx, _dy, ray) {
      const at = stage.spot(ray)
      if (mode === 'thinking' && at) move(at)
    },
    drop: letGo,
    update(dt) {
      frame(camera, stage.board, !!round.sky.path)
      stage.update(dt)
    },
    dispose: quiet,
  }
}
