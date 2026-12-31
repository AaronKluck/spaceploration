import '@fontsource/andika/400.css'
import '@fontsource/andika/700.css'
import './style.css'
import { hangar } from './builder/hangar'
import { launchSite } from './builder/launchSite'
import { thumbnail } from './builder/thumbnails'
import { icon } from './core/dom'
import { run, step } from './core/engine'
import { setUpFullScreen } from './core/fullScreen'
import { go, setRoutes } from './core/router'
import { duckFall } from './finale/duckFall'
import { flightHome } from './finale/flightHome'
import { imaginedScreen } from './galaxy/imaginedScreen'
import { starsPage } from './galaxy/starsPage'
import { stopScreen } from './galaxy/stopScreen'
import { warp } from './galaxy/warp'
import { digScreen } from './minigames/dig'
import { sideDig } from './minigames/digSite'
import { FINALE_SEEN } from './minigames/prize'
import { puzzleScreen } from './minigames/puzzles'
import { hush } from './narration/narrator'
import { placeScreen } from './places/place'
import { secretRoom } from './places/secretRoom'
import { title } from './places/title'
import { keepBackup, remember, save, store, watchOtherWindows } from './save/save'
import { map } from './travel/map'
import { starMap } from './travel/starMap'
import { preparePlanet } from './world/planets'
import { sceneIn } from './world/sky'
import type { WorldId } from './world/worlds'

setRoutes({
  title: () => title(),
  map: (r) => map(r.travelTo, r.around, r.isHome),
  starMap: () => starMap(),
  secretRoom: () => secretRoom(),
  stars: (r) => starsPage(r.fromHome),
  warp: (r) => warp(r.to),
  stop: (r) => stopScreen(r.id, r.isPainted, r.isBack),
  imagined: (r) => imaginedScreen(r.id),
  finale: (r) => {
    remember(save.told, FINALE_SEEN)
    return duckFall(() => go({ name: 'stop', id: r.id, isBack: true }), () => go({ name: 'flightHome' }))
  },
  flightHome: () => flightHome(() => go({ name: 'map', isHome: true })),
  hangar: (r) => hangar(r.target),
  place: (r) => placeScreen(r.id),
  puzzle: (r) => puzzleScreen(r.id, r.stars),
  dig: (r) => digScreen(sideDig(r.id)),
})

keepBackup()
watchOtherWindows()
setUpSoundButton()
setUpFullScreen()
go({ name: 'title' })
run()
/** The worlds on the easy map, the ones near Earth first. */
const ON_THE_MAP: WorldId[] = ['sun', 'earth', 'moon', 'mars', 'venus', 'mercury', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'charon']
prepareInSpareTime([...ON_THE_MAP.map((id) => () => preparePlanet(id, true)), launchSite, () => thumbnail('engine'), () => sceneIn('day', 1)])

function setUpSoundButton(): void {
  const button = document.querySelector<HTMLButtonElement>('#sound')!
  const draw = () => {
    button.replaceChildren(icon(save.sound ? 'sound' : 'mute'))
    button.setAttribute('aria-label', save.sound ? 'Turn sound off' : 'Turn sound on')
  }
  button.addEventListener('click', () => {
    save.sound = !save.sound
    store()
    if (!save.sound) hush()
    draw()
  })
  draw()
}

/** Makes big things one at a time while the title is showing, so the next screens open quickly. */
function prepareInSpareTime([next, ...rest]: (() => unknown)[]): void {
  if (!next) return
  setTimeout(() => {
    next()
    prepareInSpareTime(rest)
  }, 400)
}

// For testing: jump between screens and run the clock by hand.
if (import.meta.env.DEV) Object.assign(window, { game: { go, step, save } })
