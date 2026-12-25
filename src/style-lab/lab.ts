import '@fontsource/andika/400.css'
import '@fontsource/andika/700.css'
import './lab.css'
import {
  Color,
  DirectionalLight,
  Fog,
  HalfFloatType,
  HemisphereLight,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { el } from '../core/dom'
import type { WorldId } from '../world/worlds'
import { skyDome, skyForReflections, time } from './kit'
import { launchPad } from './launchPad'
import { LOOKS, type Look } from './looks'
import { launchNow, planetNow, spaceNow, studio } from './now'
import { deepSpace, styledPlanet } from './space'

type Place = 'pad' | 'space' | 'earth' | 'moon' | 'mars'
const PLANETS: [WorldId, Vector3, number, number][] = [
  ['earth', new Vector3(-2.7, -0.35, 0), 1.95, 4.5],
  ['moon', new Vector3(0.75, 1.55, -0.5), 0.72, -Math.PI / 2],
  ['mars', new Vector3(3.1, -0.45, 0.2), 1.45, -0.55],
]

const VIEWS: Record<Place, { at: Vector3; distance: number; nearest: number }> = {
  pad: { at: new Vector3(0, 2.35, 0), distance: 10.6, nearest: 1.6 },
  space: { at: new Vector3(0, 0.15, 0), distance: 13.4, nearest: 5 },
  earth: { at: PLANETS[0][1], distance: 8.6, nearest: 2.9 },
  moon: { at: PLANETS[1][1], distance: 3.2, nearest: 1.1 },
  mars: { at: PLANETS[2][1], distance: 6.4, nearest: 2.2 },
}

const [startLook = 'b', startPlace = 'pad'] = location.hash.slice(1).split('-')
const phone = Math.min(innerWidth, innerHeight) < 700
const canvas = el('canvas')
const renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.5 : 2))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFShadowMap
const camera = new PerspectiveCamera(34, 1, 0.1, 1000)
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true
controls.enablePan = false
controls.autoRotateSpeed = 0.7
// It turns slowly by itself until someone takes over.
controls.addEventListener('start', () => (controls.autoRotate = false))

const buttons = (items: [string, string][], pick: (id: string) => void) =>
  el('div', { class: 'row' }, ...items.map(([id, name]) => el('button', { 'data-id': id, onclick: () => pick(id) }, name)))
const about = el('p')
document.body.append(
  canvas,
  about,
  el(
    'nav',
    {},
    buttons([['now', 'Now'], ...LOOKS.map((l): [string, string] => [l.id, l.name])], (id) => open(id, place)),
    buttons([['pad', 'Rocket'], ['space', 'Planets'], ['earth', 'Earth'], ['moon', 'Moon'], ['mars', 'Mars']], (id) => open(lookId, id as Place)),
  ),
)

let lookId = startLook
let place = startPlace as Place
let composer: EffectComposer | null = null
let scene = new Scene()

function open(nextLook: string, nextPlace: Place): void {
  const moved = nextPlace !== place
  lookId = nextLook
  place = nextPlace
  history.replaceState(null, '', `#${lookId}-${place}`)
  const look = LOOKS.find((l) => l.id === lookId)
  about.textContent = `${look?.about ?? 'The game as it looks today.'} Drag to turn it, pinch or scroll to zoom.`
  for (const b of document.querySelectorAll<HTMLElement>('button')) b.classList.toggle('on', b.dataset.id === lookId || b.dataset.id === place)
  scene = new Scene()
  if (look) buildLook(look)
  else buildNow()
  if (place !== 'pad') addPlanets(look)
  if (moved) aim()
  resize()
}

function buildNow(): void {
  scene.environment = new PMREMGenerator(renderer).fromScene(studio(), 0.04).texture
  scene.environmentIntensity = 0.45
  renderer.toneMapping = NeutralToneMapping
  renderer.toneMappingExposure = 1
  if (place === 'pad') launchNow(scene)
  else spaceNow(scene)
  composer = null
}

function buildLook(look: Look): void {
  renderer.toneMapping = look.tone
  renderer.toneMappingExposure = look.exposure
  scene.environment = new PMREMGenerator(renderer).fromScene(skyForReflections(look), 0.02).texture
  const sun = new DirectionalLight(look.sun.color, look.sun.power)
  if (place === 'pad') {
    scene.environmentIntensity = look.ambient
    scene.fog = new Fog(look.sky.horizon, 30, 330)
    scene.add(skyDome(look), launchPad(look))
    sun.position.set(...look.sun.from).setLength(40)
  } else {
    scene.environmentIntensity = 0.1
    scene.add(deepSpace(look), new HemisphereLight('#8f9dff', '#3a2a66', 0.35))
    sun.position.set(-7, 4, 7).setLength(40)
    sun.intensity *= 0.9
    sun.color.lerp(new Color('#ffffff'), 0.6)
  }
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(phone ? 2048 : 4096)
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 90 })
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.02
  sun.shadow.radius = 3
  scene.add(sun)
  // A cool light from behind picks shapes out from the background.
  const rim = new DirectionalLight('#a9c8ff', place === 'pad' ? 0.7 : 0.4)
  rim.position.set(9, 5, -7)
  scene.add(rim)

  composer = new EffectComposer(renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }))
  composer.addPass(new RenderPass(scene, camera))
  composer.addPass(new UnrealBloomPass(new Vector2(512, 512), look.bloom, 0.7, 0.92))
  composer.addPass(new OutputPass())
}

function addPlanets(look: Look | undefined): void {
  for (const [id, at, size, turn] of PLANETS) {
    const p = look ? styledPlanet(look, id) : planetNow(id)
    p.position.copy(at)
    p.scale.setScalar(size)
    p.userData.ball.rotation.y = turn
    scene.add(p)
  }
}

/** Points the camera at the chosen thing. Switching looks keeps the angle, so they can be compared. */
function aim(): void {
  const { at, distance, nearest } = VIEWS[place]
  controls.target.copy(at)
  controls.minDistance = nearest
  controls.maxDistance = distance * 1.35
  controls.maxPolarAngle = place === 'pad' ? 1.56 : Math.PI
  controls.autoRotate = true
  camera.position.copy(at).add(new Vector3(0, place === 'pad' ? 0.09 : 0.03, 1).setLength(distance))
  controls.update()
}

function resize(): void {
  renderer.setSize(innerWidth, innerHeight, false)
  composer?.setPixelRatio(renderer.getPixelRatio())
  composer?.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  // Tall phone screens need a wider view to fit the same things.
  camera.fov = camera.aspect < 1 ? 58 : 34
  // Keep the model clear of the buttons.
  camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.06, innerWidth, innerHeight)
  camera.updateProjectionMatrix()
}
addEventListener('resize', resize)

function draw(dt: number): void {
  time.value += dt
  controls.update(dt)
  if (composer) composer.render(dt)
  else renderer.render(scene, camera)
}

aim()
open(lookId, place)
let last = performance.now()
renderer.setAnimationLoop((now) => {
  draw(Math.min(0.05, (now - last) / 1000))
  last = now
})
Object.assign(window, { lab: { open, draw, renderer, camera, controls } })
