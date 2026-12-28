import type { Photo } from './place'
import { starlight } from './starlight'
import type { Field, StarFact, Stop } from './stops'

const ARCHIVE = 'https://exoplanetarchive.ipac.caltech.edu/overview/55%20Cnc'
const WEBB = 'https://www.jpl.nasa.gov/news/nasas-webb-hints-at-possible-atmosphere-surrounding-rocky-exoplanet/'
const WEBB_DRAWING = 'https://science.nasa.gov/asset/webb/super-earth-exoplanet-55-cancri-e-artists-concept/'
const FIFTH = 'https://www.jpl.nasa.gov/news/scientists-discover-record-fifth-planet-orbiting-nearby-star/'

const HAWAII = 'https://pubs.usgs.gov/dds/dds-80/album.html'
const LAVA_LAKE = 'https://pubs.usgs.gov/publication/sir20185008'
const GLASS_HAIR = 'https://pubs.usgs.gov/publication/pp1867D/full'
const nasaPage = (id: string): string => `https://images.nasa.gov/details/${id}`
const journal = (name: string): string => `https://science.nasa.gov/photojournal/${name}/`
/** Its own photos are in the public domain, and its reports say so. */
const usgs = (credit: string, page: string) => ({ credit, page, terms: page })

/** One infrared picture shows both of these stars. In the color version, the brightest red dot is only a ghost from the camera. */
const bothStars = (note: string): Photo => ({
  real: 'photo',
  note: `${note}, in invisible light`,
  alt: 'A big bright star with four long rays, and a much smaller star below it on the left, in black and white.',
  credit: '2MASS/UMass/IPAC-Caltech/NASA/NSF',
  page: 'https://skyview.gsfc.nasa.gov/current/cgi/runquery.pl?Position=133.1492,28.3308&Survey=2MASS-H&Size=0.06&Pixels=600&Return=GIF',
  terms: 'https://skyview.gsfc.nasa.gov/current/cgi/moreinfo.pl?survey=2MASS-H',
})

/**
 * For each fact with a real picture. Nobody has photographed the planets here, so all but the two stars are from closer to
 * home, and their notes say so. A phone has less room for "Could it be?", so those notes are extra short. Nothing official
 * shows purple life: the lakes full of tiny living things are pink or red.
 */
const PHOTOS: Record<string, Photo> = {
  a: bothStars('Big one'),
  b: bothStars('Small one'),
  // The real one, near Yevpatoria, is 70 meters wide too: the source of `letter`.
  letter: {
    real: 'photo',
    note: 'Another dish, just as big',
    alt: 'A giant white radio dish on a tall base, under a blue sky. The hills behind it look small.',
    credit: 'NASA/JPL-Caltech',
    page: journal('tracks-of-a-giant'),
  },
  hot: {
    real: 'photo',
    note: 'Melted rock on Earth',
    alt: 'Bright red melted rock bubbles up higher than a person. Someone with a yellow helmet stands in front and watches.',
    ...usgs('C.R. Thornber, U.S. Geological Survey', HAWAII),
  },
  lava: {
    real: 'photo',
    note: 'A lava lake on Earth',
    alt: 'A round lake of lava at night. Bright yellow cracks run all over it, and orange smoke rises.',
    ...usgs('Matt Patrick, U.S. Geological Survey', LAVA_LAKE),
  },
  tide: {
    real: 'photo',
    note: 'A splash on Earth',
    alt: 'Glowing lava splashes against the steep rock at the edge of a lava lake.',
    ...usgs('U.S. Geological Survey', LAVA_LAKE),
  },
  clouds: {
    real: 'photo',
    note: 'Before it flew',
    alt: 'The Webb space telescope from above, with its giant golden mirror made of many six-sided pieces. People in white suits look tiny next to it.',
    credit: 'NASA/Goddard/Chris Gunn',
    page: nasaPage('GSFC_20171208_Archive_e000368'),
  },
  dust: {
    real: 'photo',
    note: 'On the moon Io',
    alt: 'Jupiter’s moon Io in black and white. At the top, a volcano blows a big round cloud of dust far out into space.',
    credit: 'NASA/JHUAPL/SwRI',
    page: journal('tvashtars-plume'),
  },
  caught: {
    real: 'photos',
    note: 'Neptune’s Triton',
    alt: 'Neptune’s moon Triton, with pink ice and bumpy ground. The rest of it is missing.',
    credit: 'NASA/JPL/USGS',
    page: journal('global-color-mosaic-of-triton'),
  },
  white: {
    real: 'photo',
    note: 'Clouds on Earth',
    alt: 'A giant flat white cloud, high above many small puffy white clouds and the blue ocean.',
    credit: 'NASA',
    page: nasaPage('iss016e027426'),
  },
  mushballs: {
    real: 'photo',
    note: 'Our Jupiter, stronger colors',
    alt: 'Two giant storms on Jupiter. Little white clouds stick up out of the round one.',
    credit: 'Kevin M. Gill (CC BY), NASA/JPL-Caltech/SwRI/MSSS',
    page: journal('giant-storms-and-high-clouds'),
    terms: 'https://creativecommons.org/licenses/by/3.0/',
  },
  hair: {
    real: 'photo',
    note: 'The coin is one cent',
    alt: 'Shiny golden threads of glass that look just like a pile of blond hair, with a small coin on top.',
    ...usgs('Don Swanson, U.S. Geological Survey', GLASS_HAIR),
  },
}

const fact = (level: StarFact['level'], id: string, title: string, text: string, source: string): StarFact => ({ id: `cancri-${id}`, title, level, text, source, checked: '2026-12-27', photo: PHOTOS[id] })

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

/**
 * A star like our Sun with five planets. The nearest one is so hot that its rock melts. Two of the five, Galileo (b) and
 * Brahe (c), are left out: people know little more than how heavy they are.
 */
export const cancri: Stop = {
  id: 'cancri',
  name: '55 Cancri',
  // Both directions come from the archive.
  lightYears: 41,
  direction: { around: 196.8, up: 37.7 },
  requires: [starlight('alphaCentauri').reward],
  welcome: 'We made it! This star is called 55 Cancri, and it has five planets. I will show you three of them. One is so hot that rock melts there! Tap each thing to find out more.',
  seenAll: 'You found out everything we showed you here! And nobody has ever seen these planets. People found them because they tug on their star.',
  things: [
    {
      id: 'a',
      name: '55 Cancri A',
      look: { kind: 'star', colors: ['#d9801a', '#ffb52e', '#ffe9a8'] },
      at: { wide: [-3.2, 0.2], tall: [0, 2.9] },
      size: 1.15,
      facts: [
        fact('known', 'a', 'Almost like our Sun', 'This star is almost as big as our Sun, only a little bit cooler. It was the first star, after our own Sun, where people found five planets!', FIFTH),
        // Cosmic Call 2, sent on 6 July 2003. Table 3 lists it as HD 75732, with May 2044.
        fact('known', 'letter', 'A message on its way', 'People sent a message to this star with a giant radio dish! It flies as fast as light, and it is still on its way. It gets there in the year 2044. You will be a grown-up by then!', 'https://arxiv.org/abs/physics/0610031'),
      ],
    },
    {
      id: 'e',
      name: 'Janssen',
      look: { kind: 'unseen' },
      at: { wide: [0, 0], tall: [0, 0] },
      size: 0.36,
      around: { id: 'a', far: 2.05, seconds: 14 },
      facts: [
        // 17 hours and 41 minutes.
        fact('known', 'year', 'A birthday every day', 'This planet is called Janssen. It is so close to its star that a year there is shorter than one day here. You would have a birthday every single day!', ARCHIVE),
        // About 1,540 degrees Celsius.
        fact('known', 'hot', 'Hot enough to melt rock', 'The day side of this planet is about fifteen hundred degrees hot. That is hot enough to melt rock!', WEBB),
        fact('think', 'lava', 'The floor is lava!', 'Scientists think that the ground there could be one big ocean of lava. Then the floor would really be lava!', WEBB),
      ],
    },
    {
      id: 'f',
      name: 'Harriot',
      look: { kind: 'unseen' },
      at: { wide: [1.1, -1.25], tall: [-1.15, -0.15] },
      size: 0.62,
      // At least 48 Earths, and in the zone where water stays liquid.
      facts: [fact('known', 'f', 'Not too hot, not too cold', 'This planet is called Harriot. It is just far enough from its star that it is not too hot, and not too cold. But it is much heavier than Earth, more like Saturn.', FIFTH)],
    },
    {
      id: 'd',
      name: 'Lipperhey',
      look: { kind: 'unseen' },
      at: { wide: [5, 0.8], tall: [1.1, -2.55] },
      size: 0.95,
      // At least 3.8 Jupiters. A year takes 13 to 15 of ours.
      facts: [fact('known', 'd', 'Far out, like Jupiter', 'This giant is called Lipperhey, and it is heavier than three Jupiters! It was the first planet people ever found that is as far from its star as Jupiter is from our Sun.', 'https://newsarchive.berkeley.edu/news/media/releases/2002/06/13_planet.html')],
    },
    {
      id: 'b',
      name: '55 Cancri B',
      look: { kind: 'star', colors: ['#8f1408', '#dd3a16', '#ff8a4a'] },
      at: { wide: [1.7, 2.4], tall: [2.05, 1.05] },
      size: 0.36,
      // About 1,065 times as far as Earth from the Sun, which light crosses in six days.
      facts: [fact('known', 'b', 'A little red friend', 'This little red star travels along with the big one. But it is really, really far from it. Even light takes about six days to get from one to the other!', 'https://arxiv.org/abs/2510.11523')],
    },
  ],
  imagined: {
    painted: 'Imagined planets',
    paint: 'I painted these, too! Careful, captain, the little one is still hot. Ouch, ouch, ouch! Tap a planet!',
    seenPlanets: 'Those are all my planets, captain! Now let’s go to the hot one! Bring a hat!',
    ship: { wide: [-1.1, -2.7], tall: [-1.6, 5.1] },
    planets: [
      {
        id: 'e',
        look: 'lava',
        wonders: [
          {
            id: 'tide',
            title: 'An ocean of lava',
            text: 'The whole ocean is lava! It sloshes back and forth, like water in a bathtub. Slosh! It runs up over the land, and slosh, it runs back again!',
            idea: fact('think', 'tide', 'Could it be?', 'Scientists think that there could be giant waves of lava. They would slosh against the shore, right where the day ends and the night begins.', 'https://arxiv.org/abs/2601.07080'),
          },
          {
            id: 'clouds',
            title: 'Clouds of lava drops',
            text: 'The clouds here are not made of water. They are made of tiny drops of lava! They get thicker and thicker, and then, poof, they are gone again. I forgot my lava umbrella!',
            // Also https://arxiv.org/abs/2409.16270, about clouds that come, shade the lava and clear up again.
            idea: fact('think', 'clouds', 'Could it be?', 'Scientists think that there could be clouds of tiny lava drops, and that they don’t last long. A big space telescope looked at this planet, and it was different every time!', WEBB_DRAWING),
          },
          {
            id: 'dust',
            title: 'Volcanoes that dust their star',
            text: 'These volcanoes are so strong that their dust flies right out into space! It goes all the way around the star. Achoo!',
            // One of several explanations for its changing light.
            idea: fact('think', 'dust', 'Could it be?', 'Scientists think that volcanoes there could blow dust into space, and make a big, patchy cloud of it around the star. But that is only one idea. Nobody is sure.', 'https://arxiv.org/abs/2407.12898'),
          },
        ],
      },
      {
        id: 'f',
        look: 'caught',
        wonders: [
          {
            id: 'caught',
            title: 'The moon that got caught',
            text: 'See the big moon? It used to be a planet all by itself. Then it came too close, and gotcha! The giant caught it, and now it is a moon!',
            idea: fact('think', 'caught', 'Could it be?', 'Scientists think that a giant planet could catch a whole planet, and keep it as a moon. They tried it out in a computer. But nobody has found a moon here yet.', 'https://arxiv.org/abs/1106.2800'),
          },
          {
            id: 'purple',
            title: 'A purple sea',
            text: 'The sea on this moon is purple, like grape juice! It is full of tiny living things, and every one of them is purple.',
            // Pools of water on a moon of this planet: the source of `f`.
            idea: fact('think', 'purple', 'Could it be?', 'Scientists think that a moon here might have water. And they think that the first life on Earth might have been purple, long before there was anything green!', 'https://astrobiology.nasa.gov/news/was-life-on-the-early-earth-purple/'),
          },
        ],
      },
      {
        id: 'd',
        look: 'mushballs',
        wonders: [
          {
            id: 'white',
            title: 'A white giant',
            text: 'This giant is white all over, like a snowball! But it is not snow. It is all clouds, and there is no ground under them. None at all!',
            idea: fact('think', 'white', 'Could it be?', 'Scientists think that a giant planet this far from its star could have white clouds made of water, like the ones in our sky.', 'https://arxiv.org/abs/astro-ph/0210216'),
          },
          {
            id: 'mushballs',
            title: 'It rains mushballs!',
            text: 'It hails here, but not with little hailstones. With mushballs! They are balls of slush with ice around them. The storm throws them up, and splat, they fall back down. I painted them extra big!',
            idea: fact('think', 'mushballs', 'Could it be?', 'Scientists think that storms on Jupiter could make mushballs: slush inside, and a shell of ice outside. That is really what they call them!', 'https://www.jpl.nasa.gov/news/shallow-lightning-and-mushballs-reveal-ammonia-to-nasas-juno-scientists'),
          },
        ],
      },
    ],
    on: 'e',
    visit: 'Visit the lava!',
    name: 'The lava shore',
    hello: 'Here we are, at the lava ocean! Stay on the rocks, captain, and don’t dip your toes in! Tap around!',
    seenAll: 'That is my whole shore, captain! But look, the stones out there are sinking, and the little ones are still on them! Quick, let’s bring them home!',
    things: [
      {
        id: 'sun',
        name: 'A giant sun',
        // NASA says 70 times, another team says 60, and it comes out at 62 from the archive's numbers.
        real: fact('known', 'sun', 'A giant sun', 'This planet is very, very close to its star. So its sun looks more than sixty times as wide as our Sun looks to us!', WEBB_DRAWING),
        pretend: 'It fills up half the sky! And when it pulls on the lava, the whole ocean comes up. Feet up, everybody! Here comes the lava!',
      },
      {
        id: 'hair',
        name: 'Glass grass',
        real: fact('known', 'hair', 'Hair made of glass', 'On Earth, some volcanoes make threads of glass, as thin as hair! They come from drops of lava that fly through the air and get pulled long and thin. The wind carries them away.', 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-peles-hairs-a-beautiful-hazard-island-hawaii'),
        pretend: 'Here the glass grows out of the ground, like grass! And when the hot wind blows, it rings like a thousand tiny bells. Listen!',
      },
      {
        id: 'hopper',
        name: 'Glasshoppers',
        // Feinberg and Shapiro, 1980. Chemists after them say that nothing we know could: the source here.
        real: fact('think', 'hopper', 'Life in the lava?', 'Scientists think that nothing like us could ever live in melted rock. But two of them once wondered: what if something very, very different could?', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7345352/'),
        pretend: 'Glasshoppers can! They are made of glass, and they love it hot. They warm their feet on the stones, and when a stone sinks, boing, they hop to the next one!',
      },
    ],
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
