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
  /** Sideways and up-down movement, in pixels, while pressed. */
  drag?(dx: number, dy: number): void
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
let dragging = false

canvas.addEventListener('pointerdown', (e) => {
  pressed.set(e.clientX, e.clientY)
  dragging = true
  if (!changing) current?.hold?.(true)
})
addEventListener('pointermove', (e) => {
  if (dragging && !changing) current?.drag?.(e.movementX, e.movementY)
})
addEventListener('pointerup', (e) => {
  dragging = false
  current?.hold?.(false)
  if (e.target !== canvas || changing || !current?.tap) return
  if (Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) > 10) return
  pointer.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2)
  ray.setFromCamera(pointer, current.camera)
  current.tap(ray)
})
addEventListener('pointercancel', () => current?.hold?.(false))
addEventListener('blur', () => current?.hold?.(false))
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
