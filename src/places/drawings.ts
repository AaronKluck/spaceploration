/**
 * Crayon drawings of made-up things, four wide and three high, by the id of the fact. Real things have photos instead.
 * They never show who built the ruins.
 */
const INK = '#2b1d5c'
const METAL = '#5b4ba8'
const ICE = '#a9d9f2'

/** Loose crayon strokes from side to side, to fill in a big shape. */
const scribble = (color: string, x: number, y: number, wide: number, tall: number, step = 13): string => {
  const points = Array.from({ length: Math.floor(tall / step) + 1 }, (_, i) => `L${x + (i % 2 ? wide : 0) + Math.sin(i * 5) * 5} ${y + i * step}`)
  return `<path d="M${x + wide / 2} ${y - 4}${points.join('')}" stroke="${color}" stroke-width="11" opacity=".55"/>`
}
const line = (d: string, color = INK, wide = 5): string => `<path d="${d}" stroke="${color}" stroke-width="${wide}"/>`
const shape = (d: string, fill: string, color = INK): string => `<path d="${d}" fill="${fill}" stroke="${color}" stroke-width="4"/>`
const dot = (x: number, y: number, r: number, fill: string): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="3"/>`
const star = (x: number, y: number): string => line(`M${x - 7} ${y}h14M${x} ${y - 7}v14`, '#e8a91a', 4)
const sky = `${scribble('#6a5bd0', 8, 14, 384, 120)}${star(40, 40)}${star(150, 26)}${star(330, 34)}${star(365, 92)}`
const ice = `${scribble(ICE, 6, 224, 388, 70)}${line('M0 216Q110 204 200 214T400 210')}`

const curl = Array.from({ length: 80 }, (_, i) => {
  const a = i * 0.235
  const r = 6 + i * 1.42
  return `${i ? 'L' : 'M'}${(200 + Math.cos(a) * r * 1.2).toFixed(1)} ${(150 + Math.sin(a) * r).toFixed(1)}`
}).join('')

const steps = (x: number, count: number, wide: number, tall: number): string =>
  `M${x} 236${Array.from({ length: count }, () => `v${-tall}h${wide}`).join('')}V236z`

const lamp = (x: number, isOn: boolean): string =>
  `${line(`M${x} 214V122`, METAL, 7)}${isOn ? line(`M${x - 30} 104h-14M${x + 30} 104h14M${x} 74V60M${x - 21} 83l-10-10M${x + 21} 83l10-10`, '#f2a900', 6) : ''}${dot(x, 104, isOn ? 20 : 14, isOn ? '#ffd34d' : '#b9b6c9')}`

const DRAWINGS: Record<string, string> = {
  'ruins-spiral': `${scribble(ICE, 20, 20, 360, 264)}${line(curl, '#14a9bd', 13)}${line(curl, '#7ef2f7', 5)}${star(34, 40)}${star(368, 262)}`,
  'ruins-garden': `${sky}${ice}
    ${line('M120 222Q112 180 128 152M170 224V120M215 224Q224 190 210 158M262 222V134M304 222Q312 196 300 172', '#1e8a70', 7)}
    ${dot(128, 146, 16, '#ff7ab8')}${shape('M148 122L170 74L192 122z', '#26c4a8')}${dot(209, 150, 17, '#ffb23e')}${dot(209, 150, 6, '#fff6dc')}${shape('M240 136L262 92L284 136z', '#26c4a8')}${dot(300, 164, 15, '#ff7ab8')}
    ${line('M62 224C60 -14 344 -14 342 224', '#3aa6d8', 8)}${line('M100 108Q124 62 168 48', '#ffffff', 7)}${line('M48 226H356', METAL, 11)}`,
  'ruins-stairs': `${sky}${ice}${shape(steps(34, 4, 41, 40), '#a79be6')}${shape(steps(222, 14, 11, 11.4), '#e6a9d6')}${line('M34 252H384', METAL, 6)}`,
  'ruins-lamps': `${sky}${ice}${shape('M0 262L400 236V262L0 292z', '#8c86b8')}${[44, 98, 152, 206].map((x) => lamp(x, false)).join('')}${lamp(262, true)}${[318, 368].map((x) => lamp(x, false)).join('')}`,
  'ruins-gate': `${sky}${ice}${[52, 104, 300, 352].map((x, i) => shape(`M${x - 12} 224L${x - 7} ${92 + (i % 2) * 26}H${x + 7}L${x + 12} 224z`, METAL)).join('')}
    ${shape('M126 232C104 70 296 70 274 232H246C258 112 142 112 154 232z', METAL)}${line('M160 230C150 120 250 120 240 230', '#3fe0ee', 8)}${scribble('#b6f5fa', 170, 158, 60, 66, 11)}`,
}

export const drawnFacts = (): string[] => Object.keys(DRAWINGS)

/** A new copy each time, because it can be on the screen twice. */
export function drawingOf(id: string, title: string): Node {
  const inside = DRAWINGS[id]
  if (!inside) throw new Error(`Nobody has drawn ${id}`)
  const holder = document.createElement('template')
  // The filter makes every edge a bit shaky, like wax on rough paper.
  holder.innerHTML = `<svg class="drawing" viewBox="0 0 400 300" role="img" aria-label="${title}">
    <filter id="crayon" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".055" numOctaves="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7"/></filter>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round" filter="url(#crayon)">${inside}</g></svg>`
  return holder.content.firstElementChild!
}
