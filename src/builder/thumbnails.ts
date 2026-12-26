import { ACESFilmicToneMapping, Box3, DirectionalLight, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three'
import { reflections } from '../world/sky'
import { openSail, openWings, partModel } from './rocketModel'
import type { PartKind } from './rules'

const pictures = new Map<PartKind, string>()

/** Takes a photo of each part for its button. */
export function thumbnail(kind: PartKind): string {
  if (!pictures.size) photographAll()
  return pictures.get(kind)!
}

function photographAll(): void {
  const camera = new PerspectiveCamera(24, 1, 0.1, 30)
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.setSize(200, 200, false)
  renderer.toneMapping = ACESFilmicToneMapping
  const scene = new Scene()
  scene.environment = reflections(renderer, 'day')
  scene.environmentIntensity = 0.7
  const sun = new DirectionalLight('#fff1dc', 3.6)
  sun.position.set(-3, 5, 6)
  scene.add(sun)
  const kinds: PartKind[] = ['engine', 'ionEngine', 'fuel', 'iceFuel', 'marsFuel', 'oxygen', 'cabin', 'fins', 'booster', 'separator', 'sunShield', 'solarWings', 'nuclearBattery', 'lightSail', 'fusionEngine']
  const box = new Box3()
  const middle = new Vector3()
  const size = new Vector3()
  for (const kind of kinds) {
    const part = partModel(kind)
    if (kind === 'solarWings') openWings(part, 0.45)
    // Side by side, without the space for a rocket in between.
    if (kind === 'nuclearBattery') part.children.forEach((can) => can.position.setX(Math.sign(can.position.x) * 0.24))
    if (kind === 'lightSail') openSail(part, 0.4)
    box.setFromObject(part)
    box.getCenter(middle)
    box.getSize(size)
    const distance = Math.max(size.x, size.y, 0.8) * 2.9 + size.z / 2
    camera.position.set(0, distance * 0.28, distance * 0.96).add(middle)
    camera.lookAt(middle)
    scene.add(part)
    renderer.render(scene, camera)
    pictures.set(kind, renderer.domElement.toDataURL())
    part.removeFromParent()
  }
  renderer.dispose()
  renderer.forceContextLoss()
}
