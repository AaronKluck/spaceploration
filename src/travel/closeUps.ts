import { Color, DirectionalLight, Object3D, PerspectiveCamera, Scene, Vector2 } from 'three'
import { renderer } from '../core/engine'
import { once } from '../core/once'
import { farWorld, type FarWorldId } from '../world/farWorlds'
import { SUN } from '../world/paint'
import { planet } from '../world/planets'
import type { WorldId } from '../world/worlds'
import { BODIES } from './bodies'

/** How far back the camera is. Saturn needs room for its rings, and the Sun fills its circle. */
const BACK: Partial<Record<Pictured, number>> = { saturn: 11.2, sun: 5 }
const USUAL_BACK = 5.6
/** How wide a picture is, in pixels. It is drawn at twice that size first, so its edges look smooth. */
const SIZE = 168

type Pictured = WorldId | FarWorldId

const FAR_AWAY: readonly string[] = ['saturn', 'uranus', 'neptune'] satisfies FarWorldId[]
const isFar = (id: Pictured): id is FarWorldId => FAR_AWAY.includes(id)

/**
 * A zoomed-in picture of every world on the real map, by id. Uses the game's own renderer, because the worlds' skins
 * only work there. Call it while the screen is dark, since it draws over whatever is showing.
 */
export const closeUps = (ids: string[]): Map<string, string> =>
  once('close-ups', () => portraits((ids as Pictured[]).map((id) => ({ id, model: () => modelOf(id), back: BACK[id] }))))

interface Subject {
  id: string
  model: () => Object3D
  /** How far back the camera is. */
  back?: number
}

/** Takes one picture of each model. `closeUps` says when it is safe to call this. */
export function portraits(subjects: Subject[]): Map<string, string> {
  const before = { size: renderer.getSize(new Vector2()), ratio: renderer.getPixelRatio() }
  renderer.setPixelRatio(1)
  renderer.setSize(SIZE * 2, SIZE * 2, false)
  const scene = new Scene()
  scene.background = new Color('#140c36')
  const sun = new DirectionalLight('#fff1dc', 4.2)
  sun.position.copy(SUN)
  const shade = new DirectionalLight('#8f86e0', 0.5)
  shade.position.set(5, -2, 6)
  scene.add(sun, shade)
  const pictures = new Map(subjects.map((subject) => [subject.id, picture(scene, subject)]))
  renderer.setPixelRatio(before.ratio)
  renderer.setSize(before.size.x, before.size.y, false)
  return pictures
}

function picture(scene: Scene, { model: make, back = USUAL_BACK }: Subject): string {
  const model = make()
  const camera = new PerspectiveCamera(24, 1, 0.1, 50)
  camera.position.z = back
  scene.add(model)
  renderer.render(scene, camera)
  model.removeFromParent()
  const paper = document.createElement('canvas')
  paper.width = paper.height = SIZE
  paper.getContext('2d')!.drawImage(renderer.domElement, 0, 0, SIZE, SIZE)
  return paper.toDataURL()
}

function modelOf(id: Pictured): Object3D {
  if (isFar(id)) return farWorld(id)
  const { group, ball } = planet(id)
  ball.rotation.y = BODIES.find((body) => body.id === id)?.turn ?? 0
  return group
}
