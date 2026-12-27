import { DirectionalLight, HemisphereLight, Mesh, MeshPhysicalMaterial, Object3D, PerspectiveCamera, BoxGeometry, Color } from 'three'
import { el } from '../../src/core/dom'
import type { Screen } from '../../src/core/engine'
import { play, wakeSound } from '../../src/core/sound'
import { Glimmers, type GlimmerKind } from '../../src/galaxy/glimmer'
import { distanceFor, namePin, Pins } from '../../src/galaxy/pins'
import { sceneIn } from '../../src/world/sky'

const ALL: GlimmerKind[] = ['bud', 'star', 'worm', 'wings']

/** Four ideas for an animal that wakes up in the shade. A button turns the light on and off. */
export function lineup(): Screen {
  const { scene } = sceneIn('space', 95)
  scene.background = new Color('#2a1548')
  const camera = new PerspectiveCamera(36, 1, 0.1, 200)
  const gold = new DirectionalLight('#ffd89a', 3), red = new DirectionalLight('#ff6a3c', 1), sky = new HemisphereLight('#d9c6ff', '#5a3f6b', 1.4)
  gold.position.set(-4, 5, 8)
  red.position.set(6, 3, 6)
  scene.add(gold, red, sky)
  const pins = new Pins()
  const wall = new MeshPhysicalMaterial({ color: '#d9d2ee', roughness: 0.7 })
  const spots = ALL.map((kind, i) => {
    const tile = new Mesh(new BoxGeometry(2.3, 2.3, 0.3), wall)
    const place = new Object3D()
    place.scale.setScalar(2)
    const one = new Glimmers([place], kind)
    one.group.position.z = 0.15
    tile.add(one.group)
    scene.add(tile)
    pins.add(tile, 1.2, namePin(`Number ${i + 1}`, () => {}, `${i + 1}`))
    return { tile, one }
  })
  let isDark = false
  let dim = 0
  const flip = el('button', { class: 'big go', onclick: () => { isDark = !isDark; wakeSound(); play('pop'); flip.textContent = isDark ? 'Light on' : 'Light off'; spots.forEach(({ one }) => (one.dark[0] = isDark ? 1 : 0)) } }, 'Light off')
  let time = 0
  return {
    scene, camera,
    ui: el('div', { class: 'screen' }, pins.root, el('div', { class: 'demo-tools' }, flip)),
    update(dt) {
      time += dt
      const isTall = camera.aspect < 1
      dim += ((isDark ? 1 : 0) - dim) * (1 - Math.exp(-4 * dt))
      gold.intensity = 3 * (1 - dim * 0.93); red.intensity = 1 - dim * 0.7; sky.intensity = 1.4 - dim * 0.85
      spots.forEach(({ tile, one }, i) => {
        tile.position.set(isTall ? (i % 2) * 2.9 - 1.45 : i * 2.9 - 4.35, isTall ? 1.4 - Math.floor(i / 2) * 3.4 : 0.2, 0)
        tile.rotation.set(-0.35, Math.sin(time * 0.5) * 0.5, 0)
        one.update(dt)
      })
      camera.position.set(0, 0, isTall ? distanceFor(camera, 5.9, 9.5) : distanceFor(camera, 12.4, 5.6))
      camera.updateMatrixWorld()
      pins.update(camera)
    },
  }
}
