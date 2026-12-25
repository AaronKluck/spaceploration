import { ACESFilmicToneMapping, NeutralToneMapping, type ToneMapping } from 'three'

/** Everything that makes one candidate look different from another. */
export interface Look {
  id: string
  name: string
  about: string
  sky: { top: string; middle: string; horizon: string; clouds: number; cloudEdge: number }
  sun: { color: string; power: number; from: [number, number, number] }
  ambient: number
  tone: ToneMapping
  exposure: number
  bloom: number
  paint: { roughness: number; clearcoat: number; metalness: number; seams: number; rivets: boolean }
  colors: { red: string; blue: string; yellow: string; white: string; metal: string }
  grass: { blades: number; tall: number; low: string; high: string }
  trees: { leaf: string; light: string; leaves: number }
  sea: string
  hills: number
  /** Planets: how much fine detail, how bumpy, and how strong the glowing air is. */
  planet: { detail: number; relief: number; roughness: number; clearcoat: number; air: number; clouds: number }
}

export const LOOKS: Look[] = [
  {
    id: 'a',
    name: 'A. Polished toys',
    about: 'Closest to now. Same friendly shapes, but smooth instead of knobbly, with better light and finer paint.',
    sky: { top: '#2f8fe8', middle: '#79c4fb', horizon: '#dff3ff', clouds: 0.5, cloudEdge: 0.05 },
    sun: { color: '#fff0d2', power: 3.4, from: [-7, 9, 8] },
    ambient: 0.75,
    tone: NeutralToneMapping,
    exposure: 1,
    bloom: 0.12,
    paint: { roughness: 0.28, clearcoat: 0.6, metalness: 0, seams: 0, rivets: false },
    colors: { red: '#ea3f2e', blue: '#2678e6', yellow: '#ffbe1a', white: '#fffaf0', metal: '#596070' },
    grass: { blades: 0, tall: 0, low: '#4fb653', high: '#86d65a' },
    trees: { leaf: '#2f9e4f', light: '#74cf5c', leaves: 0 },
    sea: '#1f9be0',
    hills: 1,
    planet: { detail: 0.25, relief: 0.5, roughness: 0.45, clearcoat: 0.35, air: 0.7, clouds: 0.75 },
  },
  {
    id: 'b',
    name: 'B. Animated movie',
    about: 'Real grass, leafy trees and warm afternoon light, like a good animated film. Still bright and friendly.',
    sky: { top: '#2a74d8', middle: '#74bdf5', horizon: '#ffe9c9', clouds: 0.56, cloudEdge: 0.13 },
    sun: { color: '#ffdca6', power: 4.2, from: [-9, 6.5, 6] },
    ambient: 0.62,
    tone: NeutralToneMapping,
    exposure: 1,
    bloom: 0.28,
    paint: { roughness: 0.42, clearcoat: 0.3, metalness: 0, seams: 0.5, rivets: true },
    colors: { red: '#e23c28', blue: '#1f6fd6', yellow: '#fbb01c', white: '#fff6e6', metal: '#6a6f7c' },
    grass: { blades: 90000, tall: 0.3, low: '#24742e', high: '#a2dd42' },
    trees: { leaf: '#2f8d3c', light: '#a8dc50', leaves: 5200 },
    sea: '#1486c9',
    hills: 1.25,
    planet: { detail: 0.6, relief: 0.35, roughness: 0.75, clearcoat: 0, air: 1.15, clouds: 0.9 },
  },
  {
    id: 'c',
    name: 'C. Space model',
    about: 'The most grown-up: painted metal, panel lines and rivets, a working launch pad, and planets close to real photos.',
    sky: { top: '#1a5fc0', middle: '#5aa6ea', horizon: '#d6eaf6', clouds: 0.54, cloudEdge: 0.2 },
    sun: { color: '#fff1dc', power: 4.4, from: [-8, 9, 6] },
    ambient: 0.5,
    tone: ACESFilmicToneMapping,
    exposure: 0.86,
    bloom: 0.16,
    paint: { roughness: 0.34, clearcoat: 0.25, metalness: 0.12, seams: 1, rivets: true },
    colors: { red: '#d0220f', blue: '#0f52b8', yellow: '#f59a00', white: '#f4f3ee', metal: '#80858f' },
    grass: { blades: 90000, tall: 0.2, low: '#22591c', high: '#7fae2f' },
    trees: { leaf: '#1f5a24', light: '#71a52f', leaves: 5200 },
    sea: '#0f6aa6',
    hills: 1.1,
    planet: { detail: 1, relief: 0.2, roughness: 0.85, clearcoat: 0, air: 0.95, clouds: 1 },
  },
]
