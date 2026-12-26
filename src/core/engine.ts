import {
  ACESFilmicToneMapping,
  HalfFloatType,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Timer,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { clock } from '../world/shading'
import { offerRestart } from './lost'
import { quality, tooSlow } from './quality'

/** One full-screen part of the game, such as the hangar or the map. */
export interface Screen {
  scene: Scene
  camera: PerspectiveCamera
  /** Buttons and text. Added to the page while the screen is showing. */
  ui: HTMLElement
  update(dt: number): void
  /** A press on the 3D scene, at the spot where it began. Not called after a drag. */
  tap?(ray: Raycaster): void
  /** Finger, mouse button or space bar went down or up. */
  hold?(down: boolean): void
  /** A press on the 3D scene turned into a drag. The ray points at where it began. */
  grab?(ray: Raycaster): void
  /** Sideways and up-down movement, in pixels, while pressed. */
  drag?: ((dx: number, dy: number, ray: Raycaster) => void) | undefined
  /** The drag ended. */
  drop?(): void
  /** Two fingers on a trackpad, or a mouse wheel, in pixels. */
  scroll?(by: number): void
  resize?(): void
  dispose?(): void
}

const canvas = document.querySelector<HTMLCanvasElement>('#stage')!
const uiRoot = document.querySelector<HTMLElement>('#ui')!
const veil = document.querySelector<HTMLElement>('#veil')!

/** The canvas smooths edges itself only if the game starts with light detail. Otherwise the composer does, and doing it twice is slow. */
const direct = quality.light
export const renderer = new WebGLRenderer({ canvas, antialias: direct })
offerRestart(canvas)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFShadowMap
renderer.toneMapping = ACESFilmicToneMapping
renderer.toneMappingExposure = 0.9

/** Full detail also adds a soft glow around very bright things. */
const lens = new RenderPass(new Scene(), new PerspectiveCamera())
const composer = new EffectComposer(renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }))
composer.addPass(lens)
const glow = new UnrealBloomPass(new Vector2(256, 256), 0.18, 0.7, 0.95)
composer.addPass(glow)
composer.addPass(new OutputPass())

let current: Screen | null = null
let timers: number[] = []

/** Does something a bit later, unless the screen has changed by then. */
export function later(ms: number, act: () => void): void {
  timers.push(window.setTimeout(act, ms))
}
let changing = false

/** Fades out, swaps the screen, and fades back in. */
export function show(make: () => Screen): void {
  if (changing) return
  changing = true
  veil.classList.add('on')
  setTimeout(
    () => {
      timers.forEach(clearTimeout)
      timers = []
      current?.dispose?.()
      current?.scene.traverse(freeInstances)
      uiRoot.replaceChildren()
      current = make()
      uiRoot.append(current.ui)
      resize()
      changing = false
      veil.classList.remove('on')
    },
    current ? 260 : 0,
  )
}

function freeInstances(o: Object3D): void {
  if ('isInstancedMesh' in o) (o as unknown as { dispose(): void }).dispose()
}

function resize(): void {
  renderer.setPixelRatio(Math.min(devicePixelRatio, quality.light ? 1.25 : 2))
  renderer.setSize(innerWidth, innerHeight, false)
  if (!direct) {
    composer.setPixelRatio(renderer.getPixelRatio())
    composer.setSize(innerWidth, innerHeight)
  }
  if (!current) return
  current.camera.aspect = innerWidth / innerHeight
  current.camera.updateProjectionMatrix()
  current.resize?.()
}
addEventListener('resize', resize)

// ---------- Input ----------

const pressed = new Vector2()
const pointer = new Vector2()
const ray = new Raycaster()
/** The finger or mouse now pressing, and what to do if it starts to drag. */
let press: { id: number; begin: () => void; moved: boolean } | null = null

/** Starts following a press. Buttons whose pieces can be dragged out call this too. */
export function followPress(e: PointerEvent, begin: () => void): void {
  if (e.button || changing) return
  // The end of a press can get lost, for example when a menu opens. Finish it before starting over.
  if (press?.id === e.pointerId) endPress()
  if (press) return
  pressed.set(e.clientX, e.clientY)
  press = { id: e.pointerId, begin, moved: false }
}

function rayAt(x: number, y: number): Raycaster {
  pointer.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2)
  if (current) ray.setFromCamera(pointer, current.camera)
  return ray
}

function endPress(): void {
  const moved = press?.moved
  press = null
  document.body.classList.remove('dragging')
  if (!moved) return
  current?.drop?.()
  // Letting go over the button it came from must not count as a click.
  addEventListener('click', stop, true)
  setTimeout(() => removeEventListener('click', stop, true))
}

const stop = (e: Event): void => e.stopPropagation()

canvas.addEventListener('pointerdown', (e) => {
  followPress(e, () => current?.grab?.(rayAt(pressed.x, pressed.y)))
  if (!changing) current?.hold?.(true)
})
addEventListener('pointermove', (e) => {
  // Where nothing can be dragged, a finger or mouse that slides a bit still counts as a tap.
  if (!press || press.id !== e.pointerId || changing || !current?.drag) return
  if (!press.moved && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) > 10) {
    press.moved = true
    document.body.classList.add('dragging')
    press.begin()
  }
  if (press.moved) current.drag(e.movementX, e.movementY, rayAt(e.clientX, e.clientY))
})
addEventListener('pointerup', (e) => {
  current?.hold?.(false)
  if (press?.id !== e.pointerId) return
  const tapped = !press.moved && e.target === canvas && !changing
  endPress()
  if (tapped) current?.tap?.(rayAt(pressed.x, pressed.y))
})
canvas.addEventListener(
  'wheel',
  (e) => {
    // Otherwise a sideways swipe could leave the page.
    e.preventDefault()
    if (!changing) current?.scroll?.(Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY)
  },
  { passive: false },
)
function letGo(): void {
  current?.hold?.(false)
  endPress()
}
addEventListener('pointercancel', letGo)
addEventListener('blur', letGo)
addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || e.repeat || e.target instanceof HTMLButtonElement) return
  e.preventDefault()
  current?.hold?.(true)
})
addEventListener('keyup', (e) => {
  if (e.code === 'Space') current?.hold?.(false)
})

// ---------- Loop ----------

export function step(dt: number): void {
  if (!current) return
  clock.value += dt
  current.update(dt)
  if (direct) return renderer.render(current.scene, current.camera)
  glow.enabled = !quality.light
  lens.scene = current.scene
  lens.camera = current.camera
  composer.render(dt)
}

export function run(): void {
  const timer = new Timer()
  timer.connect(document)
  renderer.setAnimationLoop((now) => {
    timer.update(now)
    if (!changing && tooSlow(timer.getDelta())) resize()
    step(Math.min(timer.getDelta(), 0.05))
  })
}

export const calm = matchMedia('(prefers-reduced-motion: reduce)')
