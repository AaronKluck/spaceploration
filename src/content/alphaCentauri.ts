import { starlight } from './starlight'
import type { Cover, StarFact, Stop } from './stops'

const HUBBLE = 'https://science.nasa.gov/missions/hubble/hubbles-best-image-of-alpha-centauri-a-and-b'
const ESO = 'https://www.eso.org/public/news/eso1629/'
const ARCHIVE = 'https://exoplanetarchive.ipac.caltech.edu/overview/Proxima%20Cen'
const WEBB = 'https://www.jpl.nasa.gov/news/nasas-webb-finds-new-evidence-for-planet-around-closest-solar-twin/'

const fact = (level: StarFact['level'], id: string, title: string, text: string, source: string): StarFact => ({ id: `alphaCentauri-${id}`, title, level, text, source, checked: '2026-12-26' })

const [SMALL, BIG] = [{ wide: 4, tall: 4 }, { wide: 5, tall: 4 }]

/** One star is only about shapes. For two he turns them too, and later one is too many. For three, some plants need light. */
const SHIELDS: Cover[][] = [
  [
    { size: SMALL, pieces: 3, ways: 1 },
    { size: BIG, pieces: 4, ways: 1 },
    { size: BIG, pieces: 5, ways: 2 },
  ],
  [
    { size: SMALL, pieces: 3, turning: true, ways: 2 },
    { size: SMALL, pieces: 3, turning: true, extra: 1, ways: 2 },
    { size: BIG, pieces: 4, turning: true, ways: 3 },
    { size: BIG, pieces: 4, turning: true, extra: 1, ways: 3 },
    { size: BIG, pieces: 5, turning: true, ways: 4 },
  ],
  [
    { size: BIG, pieces: 4, plants: 1, ways: 1 },
    { size: SMALL, pieces: 3, turning: true, plants: 2, ways: 1 },
    { size: BIG, pieces: 4, turning: true, plants: 1, ways: 2 },
    { size: BIG, pieces: 4, turning: true, plants: 2, ways: 2 },
    { size: BIG, pieces: 4, turning: true, extra: 1, plants: 2, ways: 2 },
    { size: BIG, pieces: 5, turning: true, plants: 2, ways: 3 },
    { size: BIG, pieces: 5, turning: true, extra: 1, plants: 3, ways: 3 },
  ],
]

/** The nearest stars after the Sun: two like our Sun, and a small red one with the nearest planets. */
export const alphaCentauri: Stop = {
  id: 'alphaCentauri',
  name: 'Alpha Centauri',
  // Proxima, where he looks around the most. Both directions come from the archive.
  lightYears: 4.2,
  direction: { around: 313.9, up: -1.9 },
  welcome: 'We made it! This is Alpha Centauri. It is not just one star. It has three! Everything here is real, but really it is much, much farther apart. Tap each thing to find out what people know!',
  seenAll: 'You found out everything we showed you here! All of that is real. People learned it from very far away, with telescopes.',
  things: [
    {
      id: 'a',
      name: 'Alpha Centauri A',
      look: { kind: 'star', colors: ['#f2a93b', '#ffdc7a', '#fff6d2'] },
      at: { wide: [-4.6, 0.9], tall: [-1.3, 3.5] },
      size: 1.25,
      // Same type as the Sun, and slightly bigger.
      facts: [fact('known', 'a', 'A star like our Sun', 'This star is a lot like our Sun, only a little bit bigger!', HUBBLE)],
    },
    {
      id: 'b',
      name: 'Alpha Centauri B',
      look: { kind: 'star', colors: ['#d9701c', '#f9a640', '#ffd98c'] },
      at: { wide: [-1.5, -1.3], tall: [1.45, 1.6] },
      size: 1,
      facts: [fact('known', 'b', 'Two stars that dance', 'This star is a little smaller than our Sun. It and the bigger star dance around each other. One time around takes eighty years!', HUBBLE)],
    },
    {
      id: 'maybe',
      name: 'Maybe a planet?',
      look: { kind: 'maybe' },
      at: { wide: [-1.8, 1.5], tall: [1.3, 4.3] },
      size: 0.42,
      // Seen in August 2024, and not in February or April 2025. Found no news from 2026.
      facts: [fact('think', 'maybe', 'Is something there?', 'Scientists think there might be a giant planet here. A big space telescope saw something once. Then they looked two more times, and it was gone! Is it real? Nobody is sure yet.', WEBB)],
    },
    {
      id: 'proxima',
      name: 'Proxima',
      look: { kind: 'star', colors: ['#8f1408', '#dd3a16', '#ff8a4a'] },
      at: { wide: [3.9, 0.1], tall: [0, -2.4] },
      size: 0.62,
      facts: [
        // Too faint for the bare eye: also on that page.
        fact('known', 'proxima', 'Our nearest neighbor', 'This little red star is called Proxima. No other star is so close to our Sun! But it is so dim that you can only see it with a telescope.', ESO),
        { ...fact('known', 'flares', 'It has big flares!', 'Whoosh! Sometimes Proxima has a flare. That is a giant burst of light and heat. One flare was over in seconds, but it was one of the strongest ever seen from there!', 'https://arxiv.org/abs/2104.09519'), flare: true },
      ],
    },
    {
      id: 'd',
      name: 'Proxima d',
      look: { kind: 'unseen' },
      at: { wide: [0, 0], tall: [0, 0] },
      size: 0.2,
      around: { id: 'proxima', far: 1.25, seconds: 10 },
      facts: [fact('known', 'd', 'A tiny neighbor', 'This is a real planet, and a small one! Four of them together would weigh about as much as Earth. A year here is only five days long.', ARCHIVE)],
    },
    {
      id: 'b-planet',
      name: 'Proxima b',
      look: { kind: 'unseen' },
      at: { wide: [0, 0], tall: [0, 0] },
      size: 0.32,
      around: { id: 'proxima', far: 2.15, seconds: 22 },
      facts: [
        fact('known', 'b-planet', 'As heavy as Earth', 'This is a real planet, about as heavy as Earth! A year here is only eleven days long, so you would have a birthday every eleven days.', ARCHIVE),
        fact('known', 'wobble', 'Why is it gray?', 'Nobody has ever seen this planet, so we don’t know its colors. People found it because it tugs on its star, and that makes the star wobble a tiny bit.', ESO),
        fact('think', 'facing', 'Always day, always night', 'Scientists think that one side of this planet could always face its star. Then it would be day there forever, and always night on the other side!', ESO),
      ],
    },
  ],
  imagined: {
    painted: 'Painted planets',
    paint: 'Nobody has ever seen these planets. So let’s imagine! I painted them all by myself, and everything I tell you about them is made up. Tap a planet!',
    seenPlanets: 'You met all my planets, captain! Now come down and see my garden! Somebody there needs your help.',
    ship: { wide: [4.6, 2.9], tall: [-1.5, 0.75] },
    planets: [
      {
        // The telescope saw it once, and then not again.
        id: 'maybe',
        look: 'bubbles',
        puffs: ['#ffffff', '#ff9ad5', '#7fe6e4', '#c3a0ff'],
        tells: [
          { id: 'peekaboo', title: 'Peekaboo', text: 'I call this one Peekaboo! It loves to play hide-and-seek. When a telescope looks, it holds its breath and hides!' },
          { id: 'bath', title: 'Bubble bath clouds', text: 'All its clouds are bubble bath! Fly through them once, and you are squeaky clean. Even behind your ears!' },
        ],
      },
      {
        // The closest one to its star.
        id: 'd',
        look: 'toast',
        puffs: ['#ffffff', '#fff0e4', '#ffd9a0', '#ff5a78'],
        tells: [
          { id: 'toasty', title: 'Toasty', text: 'This little one is Toasty! It sits so close to its star that the whole planet is toast. And the rivers are strawberry jam!' },
          { id: 'marshmallows', title: 'Marshmallow volcanoes', text: 'Its volcanoes shoot out marshmallows! They are warm and gooey when they land. Quick, captain, open your mouth!' },
        ],
      },
      {
        // One side could always face its star.
        id: 'b-planet',
        look: 'gardens',
        puffs: ['#e02b4c', '#ff9ad5', '#ffc24a', '#9fdcff'],
        tells: [
          { id: 'sides', title: 'Snoozle Land', text: 'This is my favorite! The day side is a sandbox as big as an ocean. The night side is one giant ice rink. And in between are my gardens!' },
          { id: 'glow', title: 'Glow mushrooms', text: 'See the lights on the night side? Those are glow mushrooms! They hum a lullaby, so nobody there is afraid of the dark.' },
        ],
      },
    ],
    on: 'b-planet',
    visit: 'See the garden!',
    name: 'A garden on Proxima b',
    hello: 'Here we are, on my Proxima b! I made this whole garden up, and everything inside the pink edge, too. Tap around!',
    seenAll: 'That is my whole garden, captain! But the snoozles still need a shield. Will you help them, before the next flare comes?',
    things: [
      {
        id: 'sunset',
        name: 'A sun that never sets',
        // Whether one side always faces the star is not proven, so everything that follows from it is a maybe, too.
        real: fact('think', 'sunset', 'A sun that never sets', 'Scientists think that one side of this planet could always face its star. Then, on the edge between day and night, it would be sunset all the time!', ESO),
        pretend: 'So I put my garden right there! It is always bedtime here, and nobody ever has to get up. Hee hee!',
      },
      {
        id: 'puffletop',
        name: 'Puffletops',
        real: fact('think', 'plants', 'Not green?', 'Scientists think that plants near other stars might not be green. Maybe they would be yellow, or even red! But nobody has ever found one.', 'https://www.nasa.gov/news-release/nasa-nasa-predicts-non-green-plants-on-other-planets/'),
        pretend: 'So I made up puffletops! They are red and fluffy, and when you tickle them, they go poof!',
      },
      {
        id: 'snoozle',
        name: 'Snoozles',
        // An estimate by the team that watched it for 40 hours.
        real: fact('think', 'hiding', 'Flares, day after day', 'Scientists think that big flares could hit this planet at least once a day! If anything lived here, it might need a good place to hide.', 'https://www.colorado.edu/today/2021/04/21/proxima-flare'),
        pretend: 'So I made up snoozles! They are fuzzy, they nap all day, and they giggle in their sleep. But they don’t have a shield yet!',
      },
    ],
    call: 'Build a shield!',
    puzzle: {
      kind: 'shelter',
      levels: SHIELDS,
      // The warp ship says this one, because the garden is made up.
      intro: 'Uh-oh! A big flare is coming, and the snoozles have no shield! Drag the pieces into the frame, and don’t leave any holes!',
      ...starlight('alphaCentauri'),
      steps: [
        'You closed every hole, so the flare could not get in!',
        'Our Sun has flares, too. Here on Earth, the air above us helps to keep us safe. So does a giant magnet inside our planet!',
        'So when people look for life near other stars, they also look for something that could keep it safe.',
      ],
      source: 'https://science.nasa.gov/sun/solar-storms-and-flares/',
    },
    gift: 'And this is for you, captain! A jar of starlight! I made it up, but doesn’t it glow nicely?',
    cards: [
      { id: 'flares', question: 'Does the little red star really have big flares?', isReal: true, answer: 'That is real! People have seen its flares with telescopes.' },
      // https://science.nasa.gov/exoplanets/can-we-find-life/
      { id: 'snoozles', question: 'Do snoozles really live there?', isReal: false, answer: 'Snoozles are made up! So far, the only life we know about is here on Earth. But people are looking!' },
      { id: 'planet', question: 'Is there really a planet called Proxima b?', isReal: true, answer: 'That planet is real! But nobody knows yet what it looks like there.' },
    ],
  },
}
