import { el } from './dom'

/** A phone can run out of room for the pictures and drop them all. The game remembers where he is, so he can just start it again. */
export function offerRestart(canvas: HTMLCanvasElement): void {
  canvas.addEventListener('webglcontextlost', () => {
    const again = el('button', { class: 'big go', onclick: () => location.reload() }, 'Start again')
    document.body.append(el('div', { class: 'lost' }, el('p', {}, 'Oops! The pictures went away.'), again))
  })
}
