import { Group, Vector3, type PerspectiveCamera } from 'three'
import { el } from '../core/dom'
import { plutoMoon } from '../world/pluto/moons'
import { moonAt, MOONS, ORBITS, type Board, type MoonName, type Spot, type Wish } from './flybyBoard'
import { CAUGHT, halo, hintRing, LIT, orbit } from './flybyModels'
import { NAMES } from './flybyPhotos'

/** The small moons look a bit bigger than their spot, so that he can see their shapes. */
const PLUMP = 1.15

export const placeOf = ({ x, y }: Spot, up = 0): Vector3 => new Vector3(x, up, -y)

export function onScreen(at: Vector3, camera: PerspectiveCamera): Vector3 {
  const p = at.clone().project(camera)
  return p.set(((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight, 0)
}

interface Moon {
  body: Group
  ring: ReturnType<typeof halo>
  label: HTMLElement
  /** Counts down while it jumps. */
  hop: number
}

/** What the camera can get from here, and what is in the picture he planned here. */
export interface InSight {
  lit: ReadonlySet<Wish>
  caught: ReadonlySet<Wish>
  /** The one to tap next, while he is still learning. */
  hint?: Wish
}

/** The five moons on their way around Pluto, each with its name and a ring that says he can get it from here. A green one is in the picture. */
export class FlybyMoons {
  readonly group = new Group()
  readonly labels = el('div', { class: 'moon-names' })
  private readonly moons = Object.fromEntries(MOONS.map((name) => [name, this.make(name)])) as Record<MoonName, Moon>
  private readonly hintRing = hintRing()
  private clock = 0

  constructor() {
    this.hintRing.renderOrder = 3
    this.group.add(this.hintRing)
  }

  /** A moon jumps, to show which one it is. `later` is in seconds. */
  hop(name: MoonName, later = 0): void {
    this.moons[name].hop = 1 + later
  }

  placeFor(name: MoonName): Vector3 {
    return this.moons[name].body.position
  }

  update(dt: number, board: Board, at: number, { lit, caught, hint }: InSight, camera: PerspectiveCamera): void {
    this.clock += dt
    this.showHint(hint && hint !== 'heart' ? { size: ORBITS[hint].size, spot: moonAt(board, hint, at) } : undefined)
    for (const name of MOONS) {
      const spot = moonAt(board, name, at)
      this.move(name, spot, dt)
      this.showRing(name, spot, lit.has(name), caught.has(name))
      this.placeLabel(name, spot, board.wishes.includes(name), camera)
    }
  }

  private make(name: MoonName): Moon {
    const { far, size } = ORBITS[name]
    const body = plutoMoon(name)
    body.scale.setScalar(name === 'charon' ? size : size * PLUMP)
    const ring = halo(size)
    // On top of the light, so that its color stays strong.
    ring.renderOrder = 3
    const label = el('i', {}, NAMES[name])
    this.labels.append(label)
    this.group.add(body, ring, orbit(far))
    return { body, ring, label, hop: 0 }
  }

  private move(name: MoonName, spot: Spot, dt: number): void {
    const moon = this.moons[name]
    moon.hop = Math.max(0, moon.hop - dt * 1.6)
    moon.body.position.copy(placeOf(spot, moon.hop < 1 ? Math.sin(moon.hop * Math.PI) * 0.7 : 0))
    // Charon always shows Pluto the same side. The small ones spin like tops: https://science.nasa.gov/photojournal/spinning-moons/
    if (name === 'charon') moon.body.rotation.y = Math.atan2(spot.y, spot.x) + Math.PI
    else moon.body.rotation.set(this.clock * 0.35, this.clock * 0.5, 0)
  }

  private showRing(name: MoonName, spot: Spot, isLit: boolean, isCaught: boolean): void {
    const { ring } = this.moons[name]
    ring.visible = isLit || isCaught
    ring.material.color.set(isCaught ? CAUGHT : LIT)
    ring.position.copy(placeOf(spot, 0.01))
    ring.scale.setScalar((isCaught ? 1.2 : 1) + Math.sin(this.clock * 4) * 0.05)
  }

  private showHint(moon?: { size: number; spot: Spot }): void {
    this.hintRing.visible = !!moon
    if (!moon) return
    this.hintRing.position.copy(placeOf(moon.spot, 0.02))
    this.hintRing.scale.setScalar((moon.size + 0.24) * (1 + Math.sin(this.clock * 6) * 0.12))
  }

  private placeLabel(name: MoonName, spot: Spot, isWanted: boolean, camera: PerspectiveCamera): void {
    const { label } = this.moons[name]
    const { x, y } = onScreen(placeOf({ x: spot.x, y: spot.y - ORBITS[name].size - 0.12 }), camera)
    label.style.transform = `translate(${x}px, ${y}px)`
    label.classList.toggle('wanted', isWanted)
  }
}
