/** A row of little drawings for something he can use up. The ones he still has are bright. */
export function marks(drawing: string, bright: number, total: number): Element[] {
  return Array.from({ length: total }, (_, i) => {
    const holder = document.createElement('template')
    holder.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" class="${i < bright ? '' : 'used'}">${drawing}</svg>`
    return holder.content.firstElementChild!
  })
}
