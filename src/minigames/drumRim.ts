import { Group } from 'three'
import { calm } from '../core/engine'
import { drumsAt, type Drum, type State } from './drumBoard'
import type { Song } from './drumDeal'
import { DrumFlare } from './drumFlare'
import { angleOf, Crosses, Hole, RING, Slices, spotAt } from './drumModels'

/** What the ship talks about: every circle, the spots with two, the ones without any, or the ones behind a flare. */
export type Part = 'circles' | 'twice' | 'none' | 'flares'

/** Everything on the wheel that belongs to one song: dark slices, circles, flares, and what is marked as wrong. */
export class DrumRim {
  readonly group = new Group()
  /** The most circles on one beat. */
  readonly most: number
  private readonly slices: Slices
  private readonly holes: Hole[][]
  private readonly flares: DrumFlare[]
  private readonly crosses = new Crosses()
  private part?: Part
  private blinking = 0

  constructor(private readonly song: Song) {
    const { seen, dark } = song
    this.slices = new Slices(seen)
    this.holes = seen.map((circles, beat) => Array.from({ length: circles ?? dark[beat] }, (_, i) => new Hole(beat, i)))
    this.most = Math.max(...this.holes.map((holes) => holes.length))
    this.flares = seen.flatMap((circles, beat) => (circles === undefined ? [new DrumFlare(beat)] : []))
    this.cover(true)
    this.group.add(this.slices.group, ...[...this.holes.flat(), ...this.flares, this.crosses].map(({ group }) => group))
  }

  /** The flares hide the circles behind them. */
  private cover(isHidden: boolean): void {
    for (const { group, beat } of this.flares) {
      group.visible = isHidden
      for (const hole of this.holes[beat]) hole.group.visible = !isHidden
    }
  }

  /** Fills the holes on these beats, and marks what is wrong there. */
  judge(state: State, beats: Set<number>, last?: Drum): void {
    const { dark } = this.song
    this.fill(state, beats, true)
    for (const flare of this.flares) flare.show(beats.has(flare.beat) && drumsAt(state, flare.beat).length !== dark[flare.beat])
    this.crosses.show(
      [...beats].flatMap((beat) => {
        // The one he moved last is the one in the way.
        const here = drumsAt(state, beat).sort((a, b) => Number(a === last) - Number(b === last))
        return here.slice(dark[beat]).map((drum) => spotAt(angleOf(beat), RING[drum]))
      }),
    )
  }

  /** The same for the whole wheel, without red holes: he is still trying things out. */
  preview(state: State, last?: Drum): void {
    const all = new Set(this.holes.keys())
    this.judge(state, all, last)
    this.fill(state, all, false)
  }

  private fill(state: State, beats: Set<number>, marksMissing: boolean): void {
    this.holes.forEach((holes, beat) => {
      const here = beats.has(beat) ? drumsAt(state, beat) : []
      holes.forEach((hole, i) => hole.show(here[i], marksMissing && beats.has(beat) && !here[i] && i < this.song.dark[beat]))
    })
  }

  /** The flares are over, and the circle that was only a spot shrinks. Now he sees what was there. */
  reveal(state: State): void {
    this.cover(false)
    const { spot, dark } = this.song
    if (spot !== undefined) this.holes[spot][dark[spot]].isSpot = true
    this.preview(state)
  }

  /** This part of the wheel blinks, until something else does. */
  blinkAt(part?: Part): void {
    this.part = part
    this.blinking = 0
  }

  jump(beat: number): void {
    for (const hole of this.holes[beat]) hole.jump()
  }

  flash(beat: number): void {
    this.slices.flash(beat)
  }

  update(dt: number): void {
    this.blink(dt)
    this.slices.update(dt)
    for (const hole of this.holes.flat()) hole.update(dt)
    for (const flare of this.flares) flare.update()
  }

  private blink(dt: number): void {
    this.blinking += dt
    const now = calm.matches ? 0.7 : (1 - Math.cos(this.blinking * 5)) / 2
    this.slices.blink = this.part === 'none' ? now : 0
    for (const flare of this.flares) flare.blink = this.part === 'flares' ? now : 0
    for (const holes of this.holes) for (const hole of holes) hole.blink = this.part === 'circles' || (this.part === 'twice' && holes.length > 1) ? now : 0
  }

  dispose(): void {
    this.slices.dispose()
    this.group.removeFromParent()
  }
}
