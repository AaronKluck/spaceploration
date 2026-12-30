import { MathUtils, Vector3, type Object3D, type PerspectiveCamera } from 'three'
import { el } from '../core/dom'

export interface Pin {
  at: Object3D
  size: number
  button: HTMLButtonElement
}

/** Buttons that stay beside things in a scene, such as their names. */
export class Pins {
  readonly root = el('div', { class: 'pins' })
  private readonly pins: Pin[] = []
  private readonly spot = new Vector3()

  /** `size` is the radius of the thing, and can change later. It is there so that the button can stay beside it (`--r` in the styles, in pixels). `--y` is how far down it is. */
  add(at: Object3D, size: number, button: HTMLButtonElement): Pin {
    const pin = { at, size, button }
    this.pins.push(pin)
    this.root.append(button)
    return pin
  }

  update(camera: PerspectiveCamera): void {
    const half = Math.tan(MathUtils.degToRad(camera.fov / 2))
    // Their widths first, so that the page is only measured once.
    const rooms = this.pins.map(({ button }) => (button.lastElementChild as HTMLElement).offsetWidth / 2 + 6)
    this.pins.forEach(({ at, size, button }, i) => {
      at.getWorldPosition(this.spot)
      const radius = ((size / (this.spot.distanceTo(camera.position) * half)) * innerHeight) / 2
      this.spot.project(camera)
      const x = ((this.spot.x + 1) / 2) * innerWidth
      const y = ((1 - this.spot.y) / 2) * innerHeight
      button.classList.toggle('gone', this.spot.z > 1 || x < -40 || x > innerWidth + 40 || y < -40 || y > innerHeight + 40)
      button.style.transform = `translate(${x}px, ${y}px)`
      button.style.setProperty('--y', `${y}px`)
      button.style.setProperty('--r', `${Math.max(radius, 9)}px`)
      button.style.setProperty('--nudge', `${MathUtils.clamp(x, rooms[i], innerWidth - rooms[i]) - x}px`)
    })
  }
}

/** A name under a thing, like the ones on the map. */
export const namePin = (label: string, onclick: () => void, ...name: (Node | string | false | undefined)[]): HTMLButtonElement =>
  el('button', { class: 'pin', label, onclick }, el('span', { class: 'name' }, ...name))

/** How far back the camera must be so that this much fits across and up. */
export function distanceFor(camera: PerspectiveCamera, width: number, height: number): number {
  const half = Math.tan(MathUtils.degToRad(camera.fov / 2))
  return Math.max(height / 2 / half, width / 2 / half / camera.aspect)
}
