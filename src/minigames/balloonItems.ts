import { Group, type Object3D, type Vector3 } from 'three'
import type { Course, Spot } from './balloonCourse'
import { DraftColumn } from './balloonDrafts'
import { drip, sampleModel, shipModel, stormModel } from './balloonProps'
import type { BalloonView } from './balloonView'

interface Thing {
  model: Object3D
  spot: Spot
}

/** What is in the air: samples to catch, dark clouds, rising and sinking air, and the ship. */
export class BalloonItems {
  readonly group = new Group()
  private samples: Thing[] = []
  private storms: Thing[] = []
  private drafts: DraftColumn[] = []
  private ship?: Thing

  constructor(
    private readonly view: BalloonView,
    private readonly air: string[],
  ) {}

  lay({ samples, storms, drafts, ship }: Course): void {
    this.group.clear()
    this.samples = samples.map((s) => this.put(sampleModel(this.air[s.row]), s))
    this.storms = storms.map((s) => this.put(stormModel(), s))
    this.ship = ship && this.put(shipModel(), ship)
    this.drafts = drafts.map((d) => new DraftColumn(d))
    this.drafts.forEach(({ group }) => this.group.add(group))
  }

  private put(model: Object3D, spot: Spot): Thing {
    this.group.add(model)
    return { model, spot }
  }

  get hasShip(): boolean {
    return !!this.ship
  }

  /** Takes this sample out of the air. Says where it was, and its color. */
  collect(index: number): { at: Vector3; color: string } {
    const { model, spot } = this.samples[index]
    model.visible = false
    return { at: this.view.at(spot.col, spot.row), color: this.air[spot.row] }
  }

  /** `lift` is how far up the ship is, on its way home. */
  update(clock: number, lift: number): void {
    this.drafts.forEach((draft) => draft.update(clock, this.view))
    this.placeSamples(clock)
    this.placeStorms(clock)
    this.placeShip(clock, lift)
  }

  private placeSamples(clock: number): void {
    for (const { model, spot } of this.samples) {
      this.view.at(spot.col, spot.row, model.position)
      model.scale.setScalar(this.view.snug(1, 1.05) * (1 + 0.04 * Math.sin(clock * 3 + spot.col)))
      model.rotation.y = Math.sin(clock * 1.3 + spot.col) * 0.5
    }
  }

  private placeStorms(clock: number): void {
    const wide = this.view.snug(1.3, 1.1)
    // On a tall screen there is room to tower up.
    const tall = Math.min(wide * 1.25, this.view.snug(0.1, 1.1))
    for (const { model, spot } of this.storms) {
      this.view.at(spot.col, spot.row, model.position)
      model.position.x += Math.sin(clock * 0.9 + spot.col) * 0.04
      model.scale.set(wide, tall, wide)
      drip(model, clock)
    }
  }

  private placeShip(clock: number, lift: number): void {
    if (!this.ship) return
    const { model, spot } = this.ship
    this.view.at(spot.col, spot.row, model.position)
    model.position.y += lift
    model.scale.setScalar(this.view.size * 1.05)
    model.rotation.z = Math.sin(clock * 1.1) * 0.04
  }
}
