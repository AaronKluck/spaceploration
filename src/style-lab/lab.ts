import '@fontsource/andika/400.css'
import '@fontsource/andika/700.css'
import './lab.css'
import {
  Color,
  DirectionalLight,
  Fog,
  Group,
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

type Place = 'pad' | 'space'
const PLANETS: [WorldId, Vector3, number, number][] = [
  ['earth', new Vector3(-2.7, -0.35, 0), 1.95, 4.5],
  ['moon', new Vector3(0.75, 1.55, -0.5), 0.72, -Math.PI / 2],
  ['mars', new Vector3(3.1, -0.45, 0.2), 1.45, -0.55],
]

const [startLook = 'now', startPlace = 'pad'] = location.hash.slice(1).split('/')
const canvas = el('canvas')
const renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFShadowMap
const camera = new PerspectiveCamera(34, 1, 0.1, 1000)

const buttons = (items: [string, string][], pick: (id: string) => void) =>
  el('div', { class: 'row' }, ...items.map(([id, name]) => el('button', { 'data-id': id, onclick: () => pick(id) }, name)))
const about = el('p')
document.body.append(
  canvas,
  el(
    'nav',
    {},
    about,
    buttons([['now', 'Now'], ...LOOKS.map((l): [string, string] => [l.id, l.name])], (id) => open(id, place)),
    buttons([['pad', 'Launch pad'], ['space', 'Planets']], (id) => open(lookId, id as Place)),
  ),
)

let lookId = startLook
let place = startPlace as Place
let composer: EffectComposer | null = null
let scene = new Scene()
let balls: Group[] = []

function open(nextLook: string, nextPlace: Place): void {
  lookId = nextLook
  place = nextPlace
  history.replaceState(null, '', `#${lookId}/${place}`)
  const look = LOOKS.find((l) => l.id === lookId)
  about.textContent = look?.about ?? 'The game as it looks today.'
  for (const b of document.querySelectorAll<HTMLElement>('button')) b.classList.toggle('on', b.dataset.id === lookId || b.dataset.id === place)
  scene = new Scene()
  balls = []
  if (look) buildLook(look)
  else buildNow()
  if (place === 'space') addPlanets(look)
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
  sun.shadow.mapSize.set(4096, 4096)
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
    balls.push(p)
  }
}

function aim(): void {
  if (place === 'space') {
    camera.position.set(0, 0.2, 13.4)
    camera.lookAt(0, 0.15, 0)
  } else {
    const a = Math.sin(time.value * 0.15) * 0.12
    camera.position.set(Math.sin(a) * 10.6, 3.1, Math.cos(a) * 10.6)
    camera.lookAt(0, 2.35, 0)
  }
}

function resize(): void {
  renderer.setSize(innerWidth, innerHeight, false)
  composer?.setPixelRatio(renderer.getPixelRatio())
  composer?.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
addEventListener('resize', resize)

function draw(dt: number): void {
  time.value += dt
  for (const b of balls) b.userData.ball.rotation.y += dt * 0.03
  aim()
  if (composer) composer.render(dt)
  else renderer.render(scene, camera)
}

open(lookId, place)
let last = performance.now()
renderer.setAnimationLoop((now) => {
  draw(Math.min(0.05, (now - last) / 1000))
  last = now
})
Object.assign(window, { lab: { open, draw, renderer } })
