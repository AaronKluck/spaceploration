import type { Drawing } from '../content/place'

const SKY = '<rect width="400" height="300" fill="#140d3a"/><g fill="#fff" opacity=".5"><circle cx="38" cy="34" r="1.5"/><circle cx="92" cy="150" r="1.5"/><circle cx="330" cy="26" r="2"/><circle cx="372" cy="128" r="1.5"/><circle cx="60" cy="98" r="2"/></g>'

const star = (r: number): string => `<circle r="${r * 1.35}" opacity=".18"/><circle r="${r * 1.15}" opacity=".3"/><circle r="${r}"/>`
const planet = (r: number): string => `<circle r="${r}" fill="#4a4568" stroke="#cfcaf0" stroke-width="2.5"/>`

/** How each one moves is in style.css. Without that, it stands still at the moment that matters. */
const SCENES: Record<Drawing['shows'], string> = {
  // The dot runs along the line of light, right below the planet.
  dims: `
    <g transform="translate(200 100)"><g class="dimming">${star(52)}</g></g>
    <g transform="translate(200 100)"><g class="passing">${planet(13)}</g></g>
    <path d="M0 205H135L161 245H239L265 205H400" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>
    <g transform="translate(200 245)"><g class="passing"><circle class="dipping" r="9" stroke="#fff" stroke-width="3"/></g></g>
    <g fill="#fff" font-size="22" font-weight="700"><text x="14" y="235">Bright</text><text x="200" y="281" text-anchor="middle">Less bright</text></g>`,
  // Both go around the same point, on opposite sides. The dashes show where the star would stay without a planet.
  wobbles: `
    <circle cx="200" cy="150" r="118" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="3 9" opacity=".5"/>
    <g transform="translate(200 150)"><g class="wobbling"><g transform="translate(-20)">${star(46)}</g><g transform="translate(118)">${planet(15)}</g></g></g>
    <circle cx="200" cy="150" r="46" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="7 7"/>`,
}

/** A moving picture of how people found out about something that no camera can show. */
export function drawing({ shows, star: color, alt }: Drawing): SVGElement {
  const holder = document.createElement('template')
  holder.innerHTML = `<svg class="drawing" viewBox="0 0 400 300" role="img" fill="${color}">${SKY}${SCENES[shows]}</svg>`
  const svg = holder.content.firstChild as SVGElement
  svg.setAttribute('aria-label', alt)
  return svg
}
