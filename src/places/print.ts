import type { Photo, Told } from '../content/places'
import { el, icon } from '../core/dom'
import { drawing } from './drawing'

const files = import.meta.glob<string>('../photos/*.webp', { eager: true, query: '?url', import: 'default' })
const pictures = new Map<string, HTMLImageElement>()

/** This many letters of a credit fit on one line under the smallest photo. */
const ONE_LINE = 40

const LABELS: Record<Photo['real'], string> = {
  photo: 'REAL photo!',
  photos: 'REAL photos, joined',
  radar: 'REAL radar picture',
  radio: 'REAL radio picture',
  heat: 'REAL heat picture',
  model: '3D, from real pictures',
}

/** Fetches the photos of a world when he gets there, so that each one is ready when its card opens. */
export function loadPhotos(facts: Told[]): void {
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

/** What goes under a photo or a drawing. */
function words({ photo, drawing: drawn }: Told): Node[] {
  if (drawn) return [el('b', { class: 'drawn' }, 'Drawing'), el('em', {}, drawn.note)]
  if (!photo) return []
  return [el('b', {}, LABELS[photo.real]), ...(photo.note ? [el('em', {}, photo.note)] : []), creditOf(photo)]
}

/** Many terms ask us to say that a picture was changed. All of them were made smaller, and most were cut. */
function creditOf({ credit, terms }: Photo): HTMLElement {
  const text = terms ? `${credit} · Changed to fit` : credit
  return el('small', { class: text.length > ONE_LINE ? 'long' : '' }, text)
}

/** A real photo or a drawing that pops up beside a card, like a picture that just came out of his camera. A tap fills the screen with it. */
export class Print {
  /** The space it may use. It gets as big as fits in there. */
  readonly root = el('div', { class: 'print-room' })
  readonly big = el('button', { class: 'big-print', label: 'Make the picture small again', onclick: () => this.shrink() })
  private readonly small = el('button', { class: 'print', onclick: () => this.grow() })

  constructor() {
    this.root.append(this.small)
    this.big.addEventListener('keydown', (e) => e.key === 'Escape' && this.shrink())
    this.hide()
  }

  show(fact: Told): void {
    const picture = fact.drawing ? drawing(fact.drawing) : pictures.get(fact.id)
    if (!picture) return
    this.small.replaceChildren(picture, ...words(fact))
    this.small.setAttribute('aria-label', `Make the picture big: ${(fact.drawing ?? fact.photo)?.alt}`)
    this.big.replaceChildren(picture.cloneNode(true), el('span', { class: 'print-words' }, ...words(fact)), icon('close'))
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
