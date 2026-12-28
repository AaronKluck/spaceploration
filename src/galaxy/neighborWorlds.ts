import { Group, MathUtils, Vector3 } from 'three'
import type { PaintedLook } from '../content/stops'
import { halo } from '../world/planets'
import { paintedPlanet, type Painted } from './paintedPlanets'
import { star } from './star'

/**
 * Where the star and the six other planets hang, by their looks. In the real sky of planet e, the star would be about four
 * times as wide as our Sun, and the biggest planets a bit wider than our Moon. Here all of them are about six times as big,
 * the way a long camera lens shows them, because he could hardly see them otherwise.
 */
export const STAR = { at: new Vector3(-7, 8.5, -62), size: 5.4 }
type Spot = [x: number, y: number]
const WORLDS: { look: PaintedLook; wide: Spot; tall: Spot; size: number }[] = [
  { look: 'cooker', wide: [-27, 6.5], tall: [1, 16.8], size: 1.35 },
  { look: 'shadow', wide: [-25, 14], tall: [-11.8, 17], size: 1.6 },
  { look: 'lights', wide: [11.5, 14.5], tall: [11, 16.6], size: 2.7 },
  { look: 'bulge', wide: [30, 9.5], tall: [-4.6, 17.6], size: 2 },
  { look: 'airsnow', wide: [14, 6.8], tall: [12, 9.8], size: 1.1 },
]
/** This one waits beside the star. Then it passes in front of it, and comes back behind it. */
const PASSING = { look: 'flip' as const, size: 2.5, far: 10.5, seconds: 14 }

/** The star, and the other planets in the sky over planet e. */
export class NeighborWorlds {
  readonly group = new Group()
  private readonly sun = star(['#c22a10', '#ff5a24', '#ffb27c'])
  private readonly worlds = WORLDS.map(({ look, size }) => bare(look, size))
  private readonly passing = bare(PASSING.look, PASSING.size)
  /** How far it is on its way around, from 0 to 1. */
  private way = 0
  /** How much of the star is hidden, from 0 to 1. */
  dark = 0

  constructor() {
    this.sun.position.copy(STAR.at)
    this.sun.scale.setScalar(STAR.size)
    // The sky has its own glow.
    this.sun.children[1].visible = false
    this.sun.add(halo('#ff7a4a', 0.7, 1.3, false))
    this.group.add(this.sun, this.passing.group, ...this.worlds.map(({ group }) => group))
  }

  /** The planet next door flies past the star. */
  pass(): void {
    this.way ||= 0.001
  }

  update(dt: number): void {
    this.sun.rotation.y += dt * 0.02
    const shape = innerWidth > innerHeight ? 'wide' : 'tall'
    // A long phone shows less of the sky on both sides than a tablet.
    const squeeze = Math.min(1, innerWidth / innerHeight / 0.6)
    this.worlds.forEach((world, i) => {
      const [x, y] = WORLDS[i][shape]
      world.group.position.set(x * squeeze, y, -60)
      world.update(dt, 0)
    })
    if (this.way) this.way += dt / PASSING.seconds
    if (this.way >= 1) this.way = 0
    const [side, front] = [Math.cos(this.way * Math.PI * 2) * PASSING.far, Math.sin(this.way * Math.PI * 2)]
    const { x, y, z } = STAR.at
    this.passing.group.position.set(x + side, y - 0.6, z + front * 9)
    this.passing.update(dt, 0)
    this.dark = front > 0 ? MathUtils.smoothstep(PASSING.far * 0.62 - Math.abs(side), 0, 3.4) : 0
  }
}

/** Only the planet and its air. What flies around it would look like even more worlds. */
function bare(look: PaintedLook, size: number): Painted {
  const world = paintedPlanet(look)
  world.group.scale.setScalar(size)
  world.group.children[0].children.slice(2).forEach((extra) => (extra.visible = false))
  return world
}
