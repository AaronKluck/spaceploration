import '../../src/style.css'
import { PerspectiveCamera } from 'three'
import { el } from '../../src/core/dom'
import { run, show, step } from '../../src/core/engine'
import { BlackHole } from '../../src/galaxy/blackHole'
import { sceneIn } from '../../src/world/sky'
show(() => {
  const { scene } = sceneIn('space', 90)
  const camera = new PerspectiveCamera(36, 1, 0.1, 200)
  camera.position.z = 20
  const hole = new BlackHole(1.7)
  scene.add(hole.mesh)
  Object.assign(window, { hole, step })
  return { scene, camera, ui: el('div'), update: (dt) => hole.update(dt) }
})
run()
