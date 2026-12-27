import { BoxGeometry, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PerspectiveCamera, Plane, PlaneGeometry, Raycaster, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { el, icon } from '../../src/core/dom'
import { later, show, type Screen } from '../../src/core/engine'
import { play } from '../../src/core/sound'
import { distanceFor } from '../../src/galaxy/pins'
import { quiet, say, speakingTime } from '../../src/narration/narrator'
import { paint } from '../../src/world/paint'
import { sceneIn } from '../../src/world/sky'

interface Tower { size: number; tall: number; spare: number }
const LEVELS: Record<number, Tower[]> = {
  1: [{ size: 2, tall: 2, spare: 1 }, { size: 3, tall: 2, spare: 1 }, { size: 3, tall: 3, spare: 0 }],
  3: [{ size: 4, tall: 3, spare: 0 }, { size: 4, tall: 4, spare: 0 }, { size: 5, tall: 4, spare: 0 }],
}
const ship = (id: string, text: string) => ({ id: `twin-${id}`, text, by: 'ship' as const })
const any = (n: number) => Math.floor(Math.random() * n)

/** How high each picture is, column by column: what the golden sun sees, and what the red one sees. */
const pictures = (heights: number[], n: number) => ({
  gold: Array.from({ length: n }, (_, x) => Math.max(...Array.from({ length: n }, (_, y) => heights[y * n + x]))),
  red: Array.from({ length: n }, (_, y) => Math.max(...heights.slice(y * n, y * n + n))),
})

/** The fewest blocks for two pictures: one stack does for a column in each if both are equally high. */
function fewest(a: number[], b: number[]): number {
  const left = [...b]
  let sum = 0
  for (const high of a) { sum += high; const i = left.indexOf(high); if (i >= 0) left.splice(i, 1) }
  return sum + left.reduce((n, h) => n + h, 0)
}

function deal({ size, tall }: Tower) {
  for (;;) {
    const side = () => Array.from({ length: size }, () => any(tall + 1))
    const [gold, red] = [side(), side()]
    if (Math.max(...gold) !== tall || Math.max(...red) !== tall) continue
    if (new Set(gold).size < Math.min(size, 3) || new Set(red).size < 2) continue
    return { gold, red, blocks: fewest(gold, red) }
  }
}

export function twinDemo(stars: number, leave: () => Screen): Screen {
  const levels = LEVELS[stars]
  const { scene } = sceneIn('space', 95)
  const camera = new PerspectiveCamera(36, 1, 0.1, 200)
  const room = new Group()
  room.rotation.y = -Math.PI / 4
  const sunA = new DirectionalLight('#ffd89a', 2.6), sunB = new DirectionalLight('#ff6a3c', 1.5)
  sunA.position.set(6, 5, 6)
  sunB.position.set(-6, 5, 6)
  scene.add(room, sunA, sunB, new HemisphereLight('#e6d8ff', '#5a3f6b', 1.7))
  scene.background = new Color('#2a1548')
  const block = new RoundedBoxGeometry(0.92, 0.92, 0.92, 3, 0.08)
  const looks = { floor: paint('#cbb6d9', 'rock'), wallA: new MeshPhysicalMaterial({ color: '#ffd9a0', roughness: 0.95 }), wallB: new MeshPhysicalMaterial({ color: '#ff9f80', roughness: 0.95 }) }
  const dark = new MeshBasicMaterial({ color: '#2a1030', transparent: true, opacity: 0.78 })
  const wrong = new MeshBasicMaterial({ color: '#c31f2f', transparent: true, opacity: 0.85 })
  const line = new MeshBasicMaterial({ color: '#7a4fd0' })
  let at = 0
  let round = deal(levels[0])
  let heights: number[] = []
  let busy = false
  let models = new Group()
  const left = () => round.blocks + levels[Math.min(at, levels.length - 1)].spare - heights.reduce((n, h) => n + h, 0)
  const steps = el('div', { class: 'panel' }), blocks = el('div', { class: 'panel' })
  const ui = el('div', { class: 'screen' }, el('div', { class: 'pretend' }), el('button', { class: 'round top-left', label: 'Back', onclick: () => show(leave) }, icon('back')), el('div', { class: 'demo-tools' }, steps, blocks, el('button', { onclick: () => busy || begin(false) }, 'Retry')))

  function begin(isNew: boolean): void {
    if (isNew) round = deal(levels[at])
    heights = Array(levels[at].size ** 2).fill(0)
    busy = false
    draw()
  }

  function draw(): void {
    const { size: n, tall } = levels[Math.min(at, levels.length - 1)]
    models.removeFromParent()
    models = new Group()
    const half = n / 2
    const add = (mesh: Mesh, x: number, y: number, z: number) => { mesh.position.set(x, y, z); models.add(mesh); return mesh }
    add(new Mesh(new BoxGeometry(n + 0.6, 0.2, n + 0.6), looks.floor), 0, -0.1, 0)
    for (let i = 0; i < n * n; i++) {
      const [x, z] = [(i % n) - half + 0.5, Math.floor(i / n) - half + 0.5]
      add(new Mesh(new PlaneGeometry(0.88, 0.88).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: (i + Math.floor(i / n)) % 2 && n % 2 === 0 ? '#e8d6c2' : '#f4e6d2' })), x, 0.012, z)
      for (let h = 0; h < heights[i]; h++) add(new Mesh(block, paint('#ffb300')), x, h + 0.47, z)
    }
    const wide = n + 0.6
    add(new Mesh(new BoxGeometry(wide, tall + 0.8, 0.2), looks.wallA), 0, (tall + 0.8) / 2, -half - 0.4)
    add(new Mesh(new BoxGeometry(0.2, tall + 0.8, wide), looks.wallB), -half - 0.4, (tall + 0.8) / 2, 0)
    const now = pictures(heights, n)
    for (let i = 0; i < n; i++) {
      for (let h = 0; h < tall; h++) {
        const spot = i - half + 0.5
        const tile = (isOn: boolean, isWanted: boolean, isBack: boolean) => {
          const put = (w: number, high: number, look: MeshBasicMaterial, dx: number, dy: number, out: number) => {
            const mesh = new Mesh(new PlaneGeometry(w, high), look)
            if (isBack) add(mesh, spot + dx, h + 0.5 + dy, -half - 0.29 + out)
            else { mesh.rotation.y = Math.PI / 2; add(mesh, -half - 0.29 + out, h + 0.5 + dy, spot - dx) }
          }
          if (isOn) put(1, 1, isWanted ? dark : wrong, 0, 0, 0)
          if (!isWanted) return
          for (const s of [-1, 1]) { put(0.07, 0.98, line, s * 0.46, 0, 0.012); put(0.98, 0.07, line, 0, s * 0.46, 0.012) }
        }
        tile(now.gold[i] > h, round.gold[i] > h, true)
        tile(now.red[i] > h, round.red[i] > h, false)
      }
    }
    room.add(models)
    steps.replaceChildren(...levels.map((_, i) => el('i', { class: i < at ? 'got' : i === at ? 'now' : '' })))
    const all = round.blocks + levels[Math.min(at, levels.length - 1)].spare
    blocks.replaceChildren(...Array.from({ length: all }, (_, i) => el('i', { class: i < left() ? 'block' : 'block out' })))
  }

  function win(): void {
    busy = true
    play('fanfare')
    at++
    draw2()
    const words = at < levels.length ? ship('won', 'Both shadows fit! Come along, here is another one!') : ship('all', 'Look at that! You did it, captain!')
    say(words)
    later(speakingTime(words.text), () => (at < levels.length ? begin(true) : ui.append(el('button', { class: 'big go demo-win', onclick: () => show(leave) }, 'All done!'))))
  }
  const draw2 = () => steps.replaceChildren(...levels.map((_, i) => el('i', { class: i < at ? 'got' : i === at ? 'now' : '' })))

  begin(false)
  later(500, () => say(ship('intro', 'Two suns shine on your blocks, and make two shadows! Tap a square to put a block on it. Can you fill both purple pictures? Tap a stack to make it higher. If it is full, or you have no blocks left, it comes down.')))
  const pick = (ray: Raycaster): number | undefined => {
    const n = levels[at].size
    const hits = ray.intersectObjects(models.children, false)
    const p = hits.find(({ object }) => (object as Mesh).geometry === block)?.object.position ?? models.worldToLocal(ray.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), 0), new Vector3()) ?? new Vector3(99, 0, 0))
    const [x, y] = [Math.floor(p.x + n / 2), Math.floor(p.z + n / 2)]
    return x < 0 || y < 0 || x >= n || y >= n ? undefined : y * n + x
  }
  return {
    scene, camera, ui,
    tap(ray) {
      if (busy) return
      const i = pick(ray)
      if (i === undefined) return
      const { tall, size } = levels[at]
      if (left() && heights[i] < tall) { heights[i]++; play('thunk') } else if (heights[i]) { heights[i] = 0; play('pop') } else return play('tap')
      draw()
      const now = pictures(heights, size)
      if (`${now.gold}` === `${round.gold}` && `${now.red}` === `${round.red}`) win()
    },
    update() {
      const { size: n, tall } = levels[Math.min(at, levels.length - 1)]
      const isTall = camera.aspect < 1
      const far = distanceFor(camera, (n + 1.2) * 1.42 * (isTall ? 1.02 : 1.4), (n * 0.9 + tall + 1.8) * 1.15)
      camera.position.set(0, tall * 0.4 + Math.sin(0.62) * far, Math.cos(0.62) * far)
      camera.lookAt(0, tall * 0.4, 0)
    },
    dispose: quiet,
  }
}
