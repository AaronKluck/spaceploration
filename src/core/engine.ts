import {
  Color,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  NeutralToneMapping,
  Raycaster,
  Scene,
  Timer,
  Vector2,
  WebGLRenderer,
  type Texture,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

/** One full-screen part of the game, such as the hangar or the map. */
export interface Screen {
  scene: Scene
  camera: PerspectiveCamera
  /** Buttons and text. Added to the page while the screen is showing. */
  ui: HTMLElement
  update(dt: number): void
  /** A quick press on the 3D scene. Not called after a drag. */
  tap?(ray: Raycaster): void
  /** Finger, mouse button or space bar went down or up. */
  hold?(down: boolean): void
  /** A press on the 3D scene turned into a drag. The ray points at where it began. */
  grab?(ray: Raycaster): void
  /** Sideways and up-down movement, in pixels, while pressed. */
  drag?(dx: number, dy: number, ray: Raycaster): void
  /** The drag ended. */
  drop?(): void
  resize?(): void
  dispose?(): void
}

const canvas = document.querySelector<HTMLCanvasElement>('#stage')!
const uiRoot = document.querySelector<HTMLElement>('#ui')!
const veil = document.querySelector<HTMLElement>('#veil')!

export const renderer = new WebGLRenderer({ canvas, antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFShadowMap
renderer.toneMapping = NeutralToneMapping

/** Soft studio reflections that make everything look like shiny plastic. */
export function makeReflections(target: WebGLRenderer): Texture {
  const pmrem = new PMREMGenerator(target)
  const texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  pmrem.dispose()
  return texture
}

const reflections = makeReflections(renderer)

export function newScene(background: string): Scene {
  const scene = new Scene()
  scene.background = new Color(background)
  scene.environment = reflections
  scene.environmentIntensity = 0.45
  return scene
}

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
  renderer.setSize(innerWidth, innerHeight, false)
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
  if (!press || press.id !== e.pointerId || changing) return
  if (!press.moved && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) > 10) {
    press.moved = true
    document.body.classList.add('dragging')
    press.begin()
  }
  if (press.moved) current?.drag?.(e.movementX, e.movementY, rayAt(e.clientX, e.clientY))
})
addEventListener('pointerup', (e) => {
  current?.hold?.(false)
  if (press?.id !== e.pointerId) return
  const tapped = !press.moved && e.target === canvas && !changing
  endPress()
  if (tapped) current?.tap?.(rayAt(e.clientX, e.clientY))
})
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
  current.update(dt)
  renderer.render(current.scene, current.camera)
}

export function run(): void {
  const timer = new Timer()
  timer.connect(document)
  renderer.setAnimationLoop((now) => {
    timer.update(now)
    step(Math.min(timer.getDelta(), 0.05))
  })
}

export const calm = matchMedia('(prefers-reduced-motion: reduce)')
