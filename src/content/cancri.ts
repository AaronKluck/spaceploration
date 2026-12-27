import { starlight } from './starlight'
import type { Field, Stop } from './stops'

const [TINY, SMALL, MIDDLE, BIG, HUGE] = [[3, 3], [4, 3], [4, 4], [5, 4], [5, 5]].map(([wide, tall]) => ({ wide, tall }))

/** For one star, every stone holds once. For two, some hold twice. For three, jets throw him on. */
const FIELDS: Field[][] = [
  [
    { size: TINY, stones: 7, babies: 2, gentle: true },
    { size: SMALL, stones: 9, babies: 3, gentle: true },
    { size: MIDDLE, stones: 12, babies: 4, gentle: true },
  ],
  [
    { size: SMALL, stones: 9, babies: 3, thick: 1, luck: 0.4 },
    { size: MIDDLE, stones: 12, babies: 4, luck: 0.25 },
    { size: MIDDLE, stones: 12, babies: 4, thick: 2, luck: 0.25 },
    { size: BIG, stones: 15, babies: 5, thick: 2, luck: 0.2 },
    { size: BIG, stones: 16, babies: 6, thick: 3, luck: 0.15 },
  ],
  [
    { size: MIDDLE, stones: 11, babies: 3, jets: 1, luck: 0.35 },
    { size: BIG, stones: 14, babies: 4, jets: 2, luck: 0.2 },
    { size: BIG, stones: 15, babies: 5, jets: 2, thick: 1, luck: 0.15 },
    { size: BIG, stones: 16, babies: 5, jets: 2, thick: 2, luck: 0.12 },
    { size: HUGE, stones: 18, babies: 6, jets: 2, thick: 2, luck: 0.1 },
    { size: HUGE, stones: 19, babies: 6, jets: 3, thick: 2, luck: 0.08 },
    { size: HUGE, stones: 20, babies: 7, jets: 3, thick: 3, luck: 0.06 },
  ],
]

/** A star like our Sun with five planets. The nearest one is so hot that its rock melts. */
export const cancri: Stop = {
  id: 'cancri',
  name: '55 Cancri',
  lightYears: 41,
  direction: { around: 196.8, up: 37.7 },
  requires: [starlight('alphaCentauri').reward],
  welcome: 'We made it! This is 55 Cancri.',
  seenAll: 'You found out everything we showed you here!',
  things: [],
  imagined: {
    painted: 'Imagined planets',
    paint: 'I painted these planets, too. Tap one!',
    seenPlanets: 'Those are all my planets, captain!',
    ship: { wide: [4.6, 2.9], tall: [-1.5, 0.75] },
    planets: [],
    on: 'e',
    visit: 'Visit the lava!',
    name: 'The lava planet',
    hello: 'Here we are!',
    seenAll: 'That is all, captain!',
    things: [],
    call: 'Help them home!',
    puzzle: {
      kind: 'lava',
      levels: FIELDS,
      intro: 'Look, a glasshopper! It is made of glass, and so are its little ones. Help it pick them all up and bring them home!',
      ...starlight('cancri'),
      steps: [
        'You brought every little one home!',
        'On Earth, some volcanoes have a lake of lava inside. A dark skin of rock grows on top, breaks, and sinks back down!',
      ],
      source: 'https://www.usgs.gov/media/images/june-12-2023-crustal-foundering-kilauea',
    },
    gift: 'And here is a jar of starlight for you, captain! Careful, it is still warm!',
  },
}
