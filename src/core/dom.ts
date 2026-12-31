type Child = Node | string | null | undefined | false

interface Props {
  class?: string
  label?: string
  role?: string
  alt?: string
  onclick?: () => void
  [data: `data-${string}`]: string
}

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined) continue
    if (key === 'class') node.className = value as string
    else if (key === 'label') node.setAttribute('aria-label', value as string)
    else if (key === 'onclick') node.addEventListener('click', value as () => void)
    else node.setAttribute(key, value as string)
  }
  if (node instanceof HTMLButtonElement) node.type = 'button'
  node.append(...children.filter((c): c is Node | string => !!c))
  return node
}

const ICONS = {
  back: '<path d="M14.5 5 7.5 12l7 7"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  sound: '<path d="M4 9.5v5h3.5L12 18.500V5.500L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  mute: '<path d="M4 9.500v5h3.500L12 18.500V5.500L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>',
  grow: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  shrink: '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>',
  lock: '<path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>',
  camera: '<path d="M4 8h4l2-2.500h4L16 8h4v11H4zM12 10a3.300 3.300 0 1 0 0 6.600a3.300 3.300 0 0 0 0-6.600z"/>',
  radar: '<path d="M5 5a10.500 10.500 0 0 0 14 14zM12 12l4-4M16.500 3.500a5 5 0 0 1 4 4M9 18l-2 3h6"/>',
  piece: '<path d="M4 8l12-4 4 5-2 8-12 3-3-5zM8 14.500l8-5"/>',
  rocket: '<path d="M12 2.500c3 2.500 4.200 5.500 4.200 8.500v5.500H7.800V11c0-3 1.200-6 4.200-8.500zM7.800 11.500L4.500 15v4l3.300-2.500M16.200 11.500l3.300 3.500v4l-3.300-2.500M12 9v.01M10.500 19.500l1.500 2 1.500-2"/>',
  star: '<path d="M12 2.8l2.8 6 6.500.8-4.800 4.500 1.300 6.500L12 17.400l-5.800 3.200 1.300-6.500L2.700 9.600l6.500-.8z"/>',
  shovel: '<path class="blade" d="M8.500 9.500l6 6L12 19c-2 2-5.500 2.500-9 2-.5-3.500 0-7 2-9z"/><path d="M11.500 12.500L19 5M16.500 2.500l5 5"/>',
  check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
} as const

/** A star to win. The classes `empty` and `out` show one he does not have. */
export const star = (isWon = true): HTMLElement => el('i', { class: isWon ? 'star' : 'star empty' }, icon('star'))

export function icon(name: keyof typeof ICONS): Node {
  const holder = document.createElement('template')
  holder.innerHTML = `<svg class="line-icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`
  return holder.content.firstChild!
}
