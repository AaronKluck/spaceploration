import type { Photo } from './place'
import { starlight } from './starlight'
import type { PieceKind, StarFact, Stop, Tower } from './stops'

const NASA = 'https://www.jpl.nasa.gov/news/nasas-kepler-discovery-confirms-first-planet-orbiting-two-stars/'
const PAPER = 'https://arxiv.org/abs/1109.3432'
/** Also gives 245 light-years. The older page above says about 200. */
const TWO_SHADOWS = 'https://science.nasa.gov/exoplanets/other-stars-other-worlds/kepler-16-b-almost-a-real-life-tatooine'
const BLACK_PLANTS = 'https://phys.org/news/2011-04-black-trees-blossom-world-suns.html'
const MOON = 'https://arxiv.org/abs/1201.2302'

/** For each fact with a real picture. Nobody has photographed the planet, or the two suns apart. */
const PHOTOS: Record<string, Photo> = {
  // Three infrared pictures, put together with colors.
  a: {
    real: 'photo',
    note: '2 suns in 1 dot. Colors added.',
    alt: 'A bright orange dot in a black sky, with two smaller dots close above it and many more around.',
    credit: '2MASS/UMass/IPAC-Caltech/NASA/NSF',
    page: 'https://skyview.gsfc.nasa.gov/current/cgi/runquery.pl?Position=289.0758,51.7574&Survey=2MASS-H&Size=0.1&Pixels=600&Return=GIF',
    terms: 'https://skyview.gsfc.nasa.gov/current/cgi/moreinfo.pl?survey=2MASS-H',
  },
  twice: {
    real: 'photo',
    note: 'The telescope that found it',
    alt: 'The Kepler space telescope stands in a big white room. It is much taller than the people in white suits around it.',
    credit: 'NASA/Troy Cryder',
    page: 'https://images.nasa.gov/details/KSC-2009-1432',
  },
}

const fact = (level: StarFact['level'], id: string, title: string, text: string, source: string): StarFact => ({ id: `kepler16-${id}`, title, level, text, source, checked: '2026-12-27', photo: PHOTOS[id] })

const [POST, WALL, STAIRS, CORNER]: PieceKind[] = ['post', 'wall', 'stairs', 'corner']

/**
 * With one star, he sees the shadows all the time. For two, clouds hide them until he is done, and later puddles are in the
 * way. For three, there are corners and pieces too many. `luck` keeps out the ones where the first idea works.
 */
const TOWERS: Tower[][] = [
  [
    { size: 3, tall: 2, kinds: [POST, POST], ways: 3, isTurned: false },
    { size: 3, tall: 2, kinds: [POST, WALL], ways: 3 },
    { size: 3, tall: 3, kinds: [POST, STAIRS], ways: 3 },
  ],
  [
    { size: 3, tall: 3, kinds: [WALL, STAIRS], ways: 2 },
    { size: 3, tall: 3, kinds: [POST, WALL, STAIRS], ways: 2 },
    { size: 3, tall: 3, kinds: [POST, WALL, STAIRS], taken: 2, ways: 2, luck: 0.5 },
    { size: 3, tall: 3, kinds: [POST, STAIRS, STAIRS], ways: 2, luck: 0.4 },
    { size: 4, tall: 3, kinds: [POST, WALL, STAIRS], taken: 3, ways: 2, luck: 0.3 },
  ],
  [
    { size: 3, tall: 3, kinds: [POST, WALL, STAIRS], extra: 1, ways: 2, luck: 0.3 },
    { size: 3, tall: 3, kinds: [POST, STAIRS, CORNER], ways: 2, luck: 0.3 },
    { size: 3, tall: 3, kinds: [POST, WALL, STAIRS, CORNER], ways: 2, luck: 0.2 },
    { size: 4, tall: 3, kinds: [POST, WALL, STAIRS], extra: 1, ways: 2, luck: 0.15 },
    { size: 4, tall: 3, kinds: [POST, WALL, STAIRS, CORNER], taken: 3, ways: 2, luck: 0.15 },
    { size: 4, tall: 3, kinds: [POST, WALL, STAIRS, STAIRS], taken: 3, ways: 2, luck: 0.15 },
    { size: 4, tall: 3, kinds: [POST, WALL, STAIRS, CORNER], taken: 3, extra: 1, ways: 2, luck: 0.15 },
  ],
]

/** Two suns, and one cold giant planet that goes around both. */
export const kepler16: Stop = {
  id: 'kepler16',
  name: 'Kepler-16',
  lightYears: 245,
  direction: { around: 82.8, up: 17.4 },
  requires: [starlight('trappist1').reward, starlight('cancri').reward],
  welcome: 'We made it! This is Kepler-16. Look, there are two suns! Everything here is real, but it is much farther apart than it looks. Tap each thing to find out what people know!',
  seenAll: 'You found out everything we showed you here! All of that is real. And nobody has ever seen a picture of this planet!',
  room: [10.6, 6.2],
  // The order says where each one starts. This way, neither is behind the big sun when he arrives.
  things: [
    {
      id: 'b',
      name: 'The small red sun',
      look: { kind: 'star', colors: ['#a5200c', '#ee5420', '#ffab63'] },
      at: { wide: [0, 0], tall: [0, 0] },
      size: 0.3,
      around: { id: 'a', far: 1.35, seconds: 13 },
      facts: [
        fact('known', 'b', 'The small red sun', 'This sun is small and red. You would need five of them to weigh as much as our Sun!', NASA),
        fact('known', 'hide', 'Suns that play peekaboo', 'The two suns go around each other in forty-one days. Seen from Earth, one goes right in front of the other. Then it gets a bit darker!', PAPER),
      ],
    },
    {
      id: 'planet',
      name: 'Kepler-16 b',
      look: { kind: 'unseen' },
      at: { wide: [0, 0], tall: [0, 0] },
      size: 0.42,
      around: { id: 'a', far: 2.35, seconds: 34 },
      facts: [
        fact('known', 'first', 'The first one!', 'This planet goes around two suns at once! It was the very first planet like that where people were sure.', NASA),
        fact('known', 'cold', 'Big and very cold', 'It is about as big as Saturn, and very cold. One time around both suns takes two hundred and twenty-nine days. That is one year here!', NASA),
        fact('known', 'shadows', 'Two shadows!', 'If you could stand on the ground somewhere here, you would have two shadows! A dark one from the big sun, and a fainter one from the small red sun.', TWO_SHADOWS),
        // Triaud and others, 2021, with a telescope in France. The first time was by the dips in the light, in 2011.
        fact('known', 'twice', 'Found two times', 'First, people saw the planet pass in front of its suns. Ten years later, other people saw it tug on the big sun, so that it wobbles a little. So it is really there!', 'https://arxiv.org/abs/2112.06584'),
        fact('think', 'half', 'What is inside?', 'Scientists think that about half of this planet could be rock, and the other half gas. But you could not stand on it. There is no ground, only clouds.', NASA),
      ],
    },
    {
      id: 'a',
      name: 'The big sun',
      look: { kind: 'star', colors: ['#e08a1e', '#ffc65a', '#fff0c0'] },
      at: { wide: [0, 0.1], tall: [0, 0.9] },
      size: 0.95,
      facts: [fact('known', 'a', 'The big sun', 'This is the bigger one of the two suns. But it is still a bit lighter than our own Sun!', NASA)],
    },
  ],
  imagined: {
    painted: 'The wobbly planet',
    paint: 'Nobody has a picture of this planet. So here is mine! I even gave it two moons. Tap it!',
    seenPlanets: 'That is my planet, captain! Now let’s go down to the big moon. Bring your shadow. Bring both!',
    ship: { wide: [3.6, 1.9], tall: [-1.4, 4.6] },
    planets: [
      {
        id: 'planet',
        look: 'pearl',
        wonders: [
          {
            id: 'wobble',
            title: 'A planet that wobbles',
            text: 'Whoa, look at it wobble! Two suns pull on it, first one and then the other. So it goes around like a spinning top!',
            // Kepler-413 b: its tilt could change by dozens of degrees in years.
            idea: fact('think', 'wobble', 'Could it be?', 'Scientists think that another planet with two suns could wobble a lot, like a spinning top. Its summers and winters might be all mixed up!', 'https://arxiv.org/abs/1401.7275'),
          },
          {
            id: 'fire',
            title: 'A moon full of volcanoes',
            text: 'The tiny moon is full of volcanoes! They puff and puff, and all that gas makes a golden cloud behind it, like a scarf.',
            // A cloud of sodium near WASP-49 b.
            idea: fact('think', 'fire', 'Could it be?', 'Scientists think that a moon with volcanoes could be flying around another giant planet. They found a big cloud there, and something has to make it. But nobody has seen that moon.', 'https://www.jpl.nasa.gov/news/does-distant-planet-host-volcanic-moon-like-jupiters-io/'),
          },
          {
            id: 'moon',
            title: 'A moon with two shadows',
            text: 'And here comes the big moon! Do you see the two dark spots on the clouds? Those are both its shadows, one for each sun!',
            idea: fact('think', 'moon', 'Could it be?', 'Scientists think that a moon as heavy as Earth could stay with this planet, and it might even be warm enough for water. But nobody has found a moon there.', MOON),
          },
        ],
      },
    ],
    // The planet has no ground, so he lands on its big moon.
    on: 'planet',
    visit: 'To the moon!',
    name: 'The moon with two suns',
    hello: 'Welcome to the big moon, captain! Two suns, so everything has two shadows. Even my nose! Tap around!',
    seenAll: 'The glimmers want to sleep in the shade, but there is not enough of it. Let’s build them some shadows!',
    things: [
      {
        id: 'suns',
        name: 'Two sunsets',
        real: fact('known', 'sunsets', 'Two sunsets', 'Here, two suns go down at the end of the day! If you could watch from somewhere near this planet, you would see one sunset, and then another one.', NASA),
        pretend: 'Watch this! There goes the big one, and the shadows get long. Now the little red one. Good night, suns! And see what glows in the dark!',
      },
      {
        id: 'tree',
        name: 'Pagoda trees',
        real: fact('think', 'black', 'Black plants?', 'Scientists think that plants under two suns could be black or gray. A black leaf drinks up all the light it can get. But nobody has ever found a plant out there.', BLACK_PLANTS),
        pretend: 'These are pagoda trees! They are black from top to bottom, and they have a roof for every sunny day. Shake, shake, shake!',
      },
      {
        id: 'glimmer',
        name: 'Glimmers',
        real: fact('think', 'warm', 'Would it be warm enough?', 'Scientists think that a big moon here could be warm enough for life, but only if it had thick air, like a blanket. So far, the only life we know about is on Earth.', MOON),
        pretend: 'Those are glimmers! They do not like the light, so they live on the shady side of the rocks. In the sun they snap shut. In the dark they open up and glow!',
      },
    ],
    call: 'Build shadows!',
    puzzle: {
      kind: 'shadows',
      levels: TOWERS,
      intro: 'The glimmers on these two walls need shade! One sun shines on each wall. Build something with two shadows, so that every glimmer is in the dark!',
      ...starlight('kepler16'),
      steps: [
        'You thought about two suns at once, and both shadows fit!',
        'The same thing can have a wide shadow from one side, and a thin one from the other. Try it at home with a flashlight and a book!',
        'And if you ever stand under two suns, look down. You will have two shadows, a dark one and a fainter one.',
      ],
      source: TWO_SHADOWS,
    },
    gift: 'And this is for you, captain! Starlight from two suns, all in one jar. Shake it, and it turns pink!',
  },
}
