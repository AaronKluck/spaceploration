import type { Fact, Photo } from '../content/places'
import { TRUTH } from '../content/truth'
import { el, icon } from '../core/dom'
import { drawingOf } from './drawings'

const files = import.meta.glob<string>('../photos/*.webp', { eager: true, query: '?url', import: 'default' })
const pictures = new Map<string, HTMLImageElement>()

const LABELS: Record<Photo['real'], string> = {
  photo: 'REAL photo!',
  photos: 'REAL photos, joined',
  radar: 'REAL radar picture',
  heat: 'REAL heat picture',
  model: '3D, from real pictures',
}

/** Fetches the photos of a world when he gets there, so that each one is ready when its card opens. */
export function loadPhotos(facts: Fact[]): void {
  for (const { id, photo } of facts) {
    const file = files[`../photos/${id}.webp`]
    if (photo && file && !pictures.has(id)) pictures.set(id, picture(file, photo.alt))
  }
}

function picture(file: string, alt: string): HTMLImageElement {
  const img = new Image(4, 3)
  img.alt = alt
  img.src = file
  return img
}

/** What goes under a photo. */
function words({ real, note, credit }: Photo): Node[] {
  return [el('b', {}, LABELS[real]), ...(note ? [el('em', {}, note)] : []), el('small', {}, credit)]
}

/** A real photo that pops up beside a card, like a picture that just came out of his camera. A tap fills the screen with it. */
export class Print {
  /** The space it may use. It gets as big as fits in there. */
  readonly root = el('div', { class: 'print-room' })
  readonly big = el('button', { class: 'big-print', label: 'Make the photo small again', onclick: () => this.shrink() })
  private readonly small = el('button', { class: 'print', onclick: () => this.grow() })

  constructor() {
    this.root.append(this.small)
    this.big.addEventListener('keydown', (e) => e.key === 'Escape' && this.shrink())
    this.hide()
  }

  show(fact: Fact): void {
    if (fact.level === 'madeUp') return this.showDrawing(fact)
    const { id, photo } = fact
    const img = pictures.get(id)
    if (!photo || !img) return
    this.root.classList.remove('drawn')
    this.big.classList.remove('drawn')
    this.small.replaceChildren(img, ...words(photo))
    this.small.setAttribute('aria-label', `Make the photo big: ${photo.alt}`)
    this.big.replaceChildren(picture(img.src, photo.alt), el('span', { class: 'print-words' }, ...words(photo)), icon('close'))
    this.root.hidden = false
  }

  /** Made-up things never look like a photo: crayons on paper, and a pink star. */
  private showDrawing({ id, title }: Fact): void {
    const label = () => el('b', {}, `${TRUTH.madeUp.icon} A drawing. Made up!`)
    this.small.replaceChildren(drawingOf(id, title), label())
    this.small.setAttribute('aria-label', `Make the drawing big: ${title}`)
    this.big.replaceChildren(drawingOf(id, title), el('span', { class: 'print-words' }, label()), icon('close'))
    this.root.classList.add('drawn')
    this.big.classList.add('drawn')
    this.root.hidden = false
  }

  hide(): void {
    this.root.hidden = this.big.hidden = true
  }

  private grow(): void {
    this.big.hidden = false
    this.big.focus({ preventScroll: true })
  }

  private shrink(): void {
    this.big.hidden = true
    this.small.focus({ preventScroll: true })
  }
}
