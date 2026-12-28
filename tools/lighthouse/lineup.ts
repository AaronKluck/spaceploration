import { CylinderGeometry, HemisphereLight, Mesh, PerspectiveCamera, Vector3 } from 'three'
import { el } from '../../src/core/dom'
import type { Screen } from '../../src/core/engine'
import type { Crosser } from '../../src/galaxy/crosser'
import { crabSky } from '../../src/galaxy/crabSky'
import { distanceFor, Pins } from '../../src/galaxy/pins'
import { light, paint, solid } from '../../src/world/paint'
import { sceneIn } from '../../src/world/sky'

/** All four animals beside each other. Every few seconds they walk, stand and hide. */
export function lineup(ideas: { name: string; make: () => Crosser }[], pick: (i: number) => void): Screen {
  const { scene } = sceneIn('space', 95)
  scene.clear()
  scene.add(crabSky(95), new HemisphereLight('#b9c8ff', '#5a3c6c', 1.3))
  light(scene, 5, new Vector3(-4, 7, 6)).intensity = 3
  const camera = new PerspectiveCamera(30, 1, 0.1, 200)
  const pins = new Pins()
  const all = ideas.map(({ name, make }, i) => {
    const one = make()
    const plate = solid(new CylinderGeometry(0.82, 0.76, 0.14, 48), paint('#8f84b4'))
    plate.receiveShadow = true
    scene.add(plate, one.group)
    pins.add(plate, 0.75, el('button', { class: 'pin', label: name, onclick: () => pick(i) }, el('span', { class: 'name' }, name)))
    return { one, plate: plate as Mesh }
  })
  let time = 0
  let tuck = 0
  return {
    scene,
    camera,
    ui: el('div', { class: 'screen' }, pins.root, el('div', { class: 'line-title' }, el('h1', {}, 'Who crosses the deck?')), el('p', { class: 'line-hint' }, 'They walk, stand and hide. Tap a name to play with that one.')),
    update(dt) {
      time += dt
      const beat = time % 7
      const go = beat < 2.6 ? 1 : 0
      tuck += ((beat > 4.6 && beat < 6.6 ? 1 : 0) - tuck) * Math.min(1, dt * 7)
      const isTall = camera.aspect < 1
      all.forEach(({ one, plate }, i) => {
        const [x, z] = isTall ? [i % 2 ? 1 : -1, i < 2 ? -1.35 : 1.35] : [(i - 1.5) * 1.95, 0]
        plate.position.set(x, -0.07, z)
        one.group.position.set(x, 0, z)
        one.group.rotation.y = 0.5 + Math.sin(time * 0.5) * 0.7
        one.update(dt, tuck, go)
      })
      const far = isTall ? distanceFor(camera, 4.4, 6.4) : distanceFor(camera, 8.4, 3.6)
      const tip = isTall ? 0.95 : 0.55
      camera.position.set(0, Math.sin(tip) * far, Math.cos(tip) * far)
      camera.lookAt(0, 0.15, 0)
      camera.updateMatrixWorld()
      pins.update(camera)
    },
  }
}
