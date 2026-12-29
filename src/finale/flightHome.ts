import { MathUtils, PerspectiveCamera, type Scene } from 'three'
import { stops } from '../content/stops'
import { el, icon } from '../core/dom'
import { calm, type Screen } from '../core/engine'
import { play, rumble } from '../core/sound'
import type { WarpShip } from '../galaxy/warpShip'
import { hush, quiet, say, speakingTime } from '../narration/narrator'
import { AroundHole } from './aroundHole'
import { CUES, JARS, ONE_STAR, PARTS, timesOf, type Part } from './homeCues'
import { HomeNight } from './homeNight'
import { HomePanel } from './homePanel'
import { PastStars } from './pastStars'

/** What happens in one part. When, and what is said, is in the cues. */
interface Scenery {
  stage: { scene: Scene; ship: WarpShip }
  begin?(): void
  update(t: number, dt: number): void
  /** The line with this number is being said now. */
  says?(line: number): void
}

const { clamp, lerp, smoothstep } = MathUtils

/** Once around the black hole, past the stars where he has been, and home, where he finds them all in the sky. */
export function flightHome(done: () => void, first: Part = 'around'): Screen {
  const camera = new PerspectiveCamera(50, 1, 0.01, 200)
  const around = new AroundHole(camera)
  const stars = new PastStars(camera)
  const home = new HomeNight(camera)
  const panel = new HomePanel(el('button', { class: 'round top-left', label: 'Back', onclick: done }, icon('back')), stars.pins.root, () => begin('sky'))
  let name = first
  let time = 0
  let nextLine = 0
  let times = timesOf(first)

  const night = (more: Partial<Scenery> = {}): Scenery => ({ stage: home, update: (t, dt) => home.update(t, dt), ...more })

  const story: Record<Part, Scenery> = {
    around: {
      stage: around,
      update(t, dt) {
        around.update(t, dt)
        rumble(0.14 + 0.2 * smoothstep(t, 2, 6) + 0.3 * smoothstep(t, 10, 13))
        if (t > 10) panel.jarsLit(1)
      },
    },
    past: {
      stage: stars,
      begin: () => play('boom'),
      update(t, dt) {
        rumble(0.08 + 0.3 * stars.past(t, dt))
        const at = Math.min(JARS.length - 2, Math.floor(t / ONE_STAR))
        const part = t / ONE_STAR - at
        // Each star is so much closer than the one before that even steps would look wrong.
        const [from, to] = [at, at + 1].map((i) => Math.log(stops[JARS[i]].lightYears))
        panel.distance(Math.exp(lerp(from, to, smoothstep(part, 0, 0.4))))
        panel.jarsLit(part > 0.42 ? at + 2 : at + 1)
      },
    },
    arrive: {
      stage: stars,
      begin: () => panel.jarsLit(JARS.length),
      update(t, dt) {
        rumble(0.3 * stars.arrive(t, dt))
        panel.distance(stops.alphaCentauri.lightYears * (1 - clamp(t / 3, 0, 1)))
      },
    },
    night: night({
      begin() {
        rumble(0)
        panel.jarsLit(JARS.length)
      },
    }),
    sky: night({
      begin() {
        play('chimes')
        panel.lightUp()
      },
      says: (line) => panel.point((['', 'alphaCentauri', 'sagittariusA', '', 'betelgeuse'] as const)[line] || undefined),
    }),
    puzzles: night({
      begin: () => panel.point(),
      says: (line) => panel.showWins(([0, 2, 3] as const)[line]),
    }),
    end: night({
      begin() {
        panel.showWins(0)
        panel.end(el('h2', {}, 'Welcome home!'), el('button', { class: 'big go', onclick: done }, 'Done'))
      },
    }),
  }

  function begin(part: Part): void {
    name = part
    time = nextLine = 0
    times = timesOf(part)
    quiet()
    panel.show(part)
    story[part].begin?.()
  }

  function speakUp(): void {
    if (time < (times.starts[nextLine] ?? Infinity)) return
    const [, line] = CUES[name].lines[nextLine]
    say(line)
    if (line.by) story[name].stage.ship.talk(speakingTime(line.text) / 1000 - 1)
    story[name].says?.(nextLine)
    nextLine++
  }

  begin(first)
  return {
    get scene() {
      return story[name].stage.scene
    },
    camera,
    ui: panel.ui,
    update(dt) {
      time += dt
      story[name].update(time, dt)
      speakUp()
      const left = times.long - time
      const fades = name === 'arrive' && !calm.matches
      panel.ui.classList.toggle('fades', fades && left < 0.9)
      if (left <= 0) begin(PARTS[PARTS.indexOf(name) + 1])
    },
    dispose() {
      rumble(0)
      hush()
      quiet()
      around.dispose()
      stars.dispose()
    },
  }
}
