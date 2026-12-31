import type { Photo } from './place'
import { starlight } from './starlight'
import type { Cover, StarFact, Stop } from './stops'

const HUBBLE = 'https://science.nasa.gov/missions/hubble/hubbles-best-image-of-alpha-centauri-a-and-b'
const ESO = 'https://www.eso.org/public/news/eso1629/'
const ARCHIVE = 'https://exoplanetarchive.ipac.caltech.edu/overview/Proxima%20Cen'
const WEBB = 'https://www.jpl.nasa.gov/news/nasas-webb-finds-new-evidence-for-planet-around-closest-solar-twin/'

const HUBBLE_TERMS = 'https://esahubble.org/copyright/'

/** One picture shows both of these stars. */
const bothStars = (side: 'left' | 'right'): Photo => ({
  real: 'photo',
  note: `The ${side} one. Colors added.`,
  alt: `Two bright white stars side by side, with long rays. This one is on the ${side}.`,
  credit: 'ESA/NASA',
  page: 'https://images.nasa.gov/details/GSFC_20171208_Archive_e000214',
  terms: HUBBLE_TERMS,
})

/** For each fact with a real picture. Nobody has photographed the planets of Proxima, or one of its flares. Webb's picture of the maybe-planet is only a blurry red ring. */
const PHOTOS: Record<string, Photo> = {
  a: bothStars('left'),
  b: bothStars('right'),
  proxima: {
    real: 'photo',
    note: 'Too bright here to look red',
    alt: 'A bright white star with four long rays, and many tiny stars far behind it.',
    credit: 'ESA/Hubble & NASA',
    page: 'https://esahubble.org/images/potw1343a/',
    terms: HUBBLE_TERMS,
  },
}

const fact = (level: StarFact['level'], id: string, title: string, text: string, source: string): StarFact => ({ id: `alphaCentauri-${id}`, title, level, text, source, checked: '2026-12-26', photo: PHOTOS[id] })

const [SMALL, BIG] = [{ wide: 4, tall: 4 }, { wide: 5, tall: 4 }]

/** One star is only about shapes. For two he turns them too, and later one is too many. For three, some plants need light. */
const SHIELDS: Cover[][] = [
  [
    { size: SMALL, pieces: 3, ways: 1 },
    { size: BIG, pieces: 4, ways: 1 },
    { size: BIG, pieces: 5, ways: 2 },
  ],
  // A plant shows where a clear square goes, so it helps, and comes when there are more pieces to think about.
  [
    { size: SMALL, pieces: 3, turning: true, ways: 2 },
    { size: SMALL, pieces: 3, turning: true, extra: 1, ways: 2 },
    { size: BIG, pieces: 4, turning: true, plants: 1, ways: 2 },
    { size: BIG, pieces: 4, turning: true, extra: 1, ways: 3 },
    { size: BIG, pieces: 5, turning: true, plants: 2, ways: 3 },
  ],
  [
    { size: SMALL, pieces: 3, flipping: true, ways: 2 },
    { size: SMALL, pieces: 3, flipping: true, extra: 1, ways: 2 },
    { size: BIG, pieces: 4, flipping: true, ways: 2 },
    { size: BIG, pieces: 4, flipping: true, extra: 1, ways: 2 },
    { size: BIG, pieces: 4, flipping: true, extra: 2, ways: 2 },
    { size: BIG, pieces: 5, flipping: true, ways: 5 },
    { size: BIG, pieces: 5, flipping: true, extra: 1, ways: 5 },
  ],
]

/** The nearest stars after the Sun: two like our Sun, and a small red one with the nearest planets. */
export const alphaCentauri: Stop = {
  id: 'alphaCentauri',
  name: 'Alpha Centauri',
  // Proxima, where he looks around the most. Both directions come from the archive.
  lightYears: 4.2,
  direction: { around: 313.9, up: -1.9 },
  welcome: 'We made it! This is Alpha Centauri. It is not just one star. It has three! Everything here is real, but it is all much, much farther apart than it looks. Tap each thing to find out what people know!',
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
        {
          ...fact('known', 'wobble', 'Why is it gray?', 'Nobody has ever seen this planet, so we don’t know its colors. People found it because it tugs on its star, and that makes the star wobble a tiny bit.', ESO),
          drawing: { shows: 'wobbles', star: '#dd3a16', note: 'The real wobble is tiny', alt: 'A gray planet goes around a red star, and the star wobbles around in a small circle.' },
        },
        fact('think', 'facing', 'Always day, always night', 'Scientists think that one side of this planet could always face its star. Then it would be day there forever, and always night on the other side!', ESO),
      ],
    },
  ],
  imagined: {
    painted: 'Imagined planets',
    paint: 'Nobody has ever seen these planets. So let’s imagine! I painted them all by myself. Tap a planet!',
    seenPlanets: 'Those are all my planets, captain! Now let’s land on the eyeball one!',
    ship: { wide: [4.6, 2.9], tall: [-1.5, 0.75] },
    planets: [
      {
        id: 'maybe',
        look: 'balloons',
        wonders: [
          {
            id: 'balloons',
            title: 'Living balloons',
            text: 'There is no ground here, only clouds! So the animals float around like giant balloons. Each one is as big as a town! I painted them even bigger, so that you can see them.',
            // Carl Sagan and Edwin Salpeter, 1976. "Perhaps kilometers across" is in
            // https://www.iflscience.com/sinkers-floaters-and-hunters-carl-sagan-once-proposed-there-could-be-gigantic-life-on-jupiter-stretching-kilometers-across-84821
            idea: fact('think', 'balloons', 'Could it be?', 'Scientists think that animals like that could float in the clouds of Jupiter! Two of them worked it all out. But they did not really expect to find any.', 'https://ntrs.nasa.gov/citations/19770038871'),
          },
          {
            id: 'moonmoon',
            title: 'A moon with a moon',
            text: 'See the blue moon? It has its own tiny moon! That is the moon of a moon. I call it a moonmoon. Moonmoon, moonmoon, moonmoon!',
            idea: fact('think', 'moonmoon', 'Could it be?', 'Scientists think that a big moon could have its own little moon, if it is far enough away from its planet. Even our Moon could have had one! But nobody has ever found one.', 'https://arxiv.org/abs/1810.03304'),
          },
        ],
      },
      {
        id: 'd',
        look: 'magnet',
        wonders: [
          {
            id: 'iron',
            title: 'A giant cannonball',
            text: 'This whole planet is made of iron, like a giant cannonball! If you knock on it, it goes bong!',
            // GJ 367 b, which goes around another small red star in eight hours.
            idea: fact('think', 'iron', 'Could it be?', 'Scientists think that a small planet near another red star could be mostly iron. What this one is made of, nobody knows yet.', 'https://www.dlr.de/en/latest/news/2021/04/20211202_an-eight-hour-year'),
          },
          {
            id: 'tail',
            title: 'A planet with a tail',
            text: 'The star blows and blows, and tiny bits of the planet fly away. They make a long, glowing tail, like a comet has!',
            idea: fact('think', 'tail', 'Could it be?', 'Scientists think that the wind from a star could blow a tail out of a planet like this. Our own Mercury has a tail!', 'https://science.nasa.gov/photojournal/exploring-mercurys-tail/'),
          },
          {
            id: 'zap',
            title: 'It zaps its star!',
            text: 'Zap! This planet is a giant magnet, and it zaps its own star! That makes the star so grumpy that it shoots a flare right back.',
            show: 'zap',
            // Flares of Proxima that seem to keep time with this planet. The first planet caught at it: https://arxiv.org/abs/2507.00791
            idea: fact('think', 'zap', 'Could it be?', 'Scientists think that this one could really be true! They watched the flares of this star, and this little planet seems to set some of them off.', 'https://arxiv.org/abs/2605.22925'),
          },
        ],
      },
      {
        id: 'b-planet',
        look: 'eyeball',
        wonders: [
          {
            id: 'eyeball',
            title: 'A planet like an eyeball',
            text: 'There is a round ocean on the day side, and ice all around it. So the planet looks like a giant eyeball, and it stares at its star all day long!',
            // Also https://www.astronomy.com/science/the-strange-case-of-eyeball-planets/
            idea: fact('think', 'eyeball', 'Could it be?', 'Scientists think there could be an ocean, if this planet has air and water. They built planets like this one inside a computer to find out.', 'https://arxiv.org/abs/1709.02051'),
          },
          {
            id: 'aurora',
            title: 'Green lights at night',
            text: 'Green lights dance over the dark side! They are like the northern lights on Earth, but much, much brighter.',
            idea: fact('think', 'aurora', 'Could it be?', 'Scientists think that lights like that could be a hundred times stronger here. But only if this planet has air, and a giant magnet inside, like Earth.', 'https://arxiv.org/abs/1609.09075'),
          },
          {
            id: 'glow',
            title: 'Something that glows',
            text: 'Something lives in the water, and it glows when a flare comes. Look! The whole edge of the ocean lights up!',
            show: 'flare',
            idea: fact('think', 'glow', 'Could it be?', 'Scientists think that life near a star with flares might glow to keep itself safe. Some corals here on Earth do that, too! But nobody has found life out there.', 'https://news.cornell.edu/node/312791'),
          },
        ],
      },
    ],
    on: 'b-planet',
    visit: 'Visit the eye!',
    name: 'The eyeball planet',
    hello: 'Here we are, on the eyeball planet! I made up everything inside the pink edge. This is where the ocean ends and the ice begins. Tap around!',
    seenAll: 'That is my whole shore, captain! But the shell walkers still need a shield. Will you help them, before the next flare comes?',
    things: [
      {
        id: 'sunset',
        name: 'A sun that never sets',
        // Whether one side always faces the star is not proven, so everything that follows from it is a maybe, too.
        real: fact('think', 'sunset', 'A sun that never sets', 'Scientists think that one side of this planet could always face its star. Then, on the edge between day and night, it would be sunset all the time!', ESO),
        pretend: 'So we landed right there! It is always bedtime here, and nobody ever has to get up. Hee hee!',
      },
      {
        id: 'puffletop',
        name: 'Puffletops',
        real: fact('think', 'plants', 'Not green?', 'Scientists think that plants near other stars might not be green. Maybe they would be yellow, or even red! But nobody has ever found one.', 'https://www.nasa.gov/news-release/nasa-nasa-predicts-non-green-plants-on-other-planets/'),
        pretend: 'So I made up puffletops! They are red and fluffy, and they grow right out of the ice. When you tickle them, they go poof!',
      },
      {
        id: 'walker',
        name: 'Shell walkers',
        // An estimate by the team that watched it for 40 hours.
        real: fact('think', 'hiding', 'Flares, day after day', 'Scientists think that big flares could hit this planet at least once a day! If anything lived here, it might need a good place to hide.', 'https://www.colorado.edu/today/2021/04/21/proxima-flare'),
        pretend: 'So I made up shell walkers! They have three long legs, and eyes all the way around. When a flare comes, they drop down and hide. But a big flare is too strong for their shells!',
      },
    ],
    call: 'Build a shield!',
    puzzle: {
      kind: 'shelter',
      levels: SHIELDS,
      // The warp ship says this one, because the shore is made up.
      intro: 'Uh-oh! A big flare is coming, and the shell walkers need a shield! Drag the pieces into the frame, and don’t leave any holes!',
      ...starlight('alphaCentauri'),
      steps: [
        'You closed every hole, so the flare could not get in!',
        'Our Sun has flares, too. Here on Earth, the air above us helps to keep us safe. So does a giant magnet inside our planet!',
        'So when people look for life near other stars, they also look for something that could keep it safe.',
      ],
      source: 'https://science.nasa.gov/sun/solar-storms-and-flares/',
    },
    dig: {
      treasure: { name: 'glow bulbs', color: '#ff5f7e', glow: '#b3123f', clue: '#ff9db0' },
      twists: ['burrow'],
      icy: true,
      level: { boards: 2, treasures: 5, scans: 12, tricky: 2, spare: 3 },
      world: { ground: '#cfe4ee', rock: '#7d6a86', layers: ['#d5e8f0', '#a9b9d2', '#84809f', '#5e4d6f'], cave: '#1c0f24', sky: 'mars', haze: '#e3a27c' },
      intro: 'Do you know where puffletops come from, captain? From glow bulbs, deep down in the ice! Let’s dig some up!',
      steps: [
        'On Earth, there are little animals that dig, too! Naked mole-rats dig their tunnels with their teeth.',
        'Their lips close behind their front teeth. So they can dig all day, and never get a mouth full of dirt!',
      ],
      source: 'https://nationalzoo.si.edu/animals/naked-mole-rat',
    },
    gift: 'And this is for you, captain! A jar of starlight! I made it up, but doesn’t it glow nicely?',
    cards: [
      { id: 'flares', question: 'Does the little red star really have big flares?', isReal: true, answer: 'That is real! People have seen its flares with telescopes.' },
      // https://science.nasa.gov/exoplanets/can-we-find-life/
      { id: 'walkers', question: 'Do shell walkers really live there?', isReal: false, answer: 'Shell walkers are made up! So far, the only life we know about is here on Earth. But people are looking!' },
      { id: 'planet', question: 'Is there really a planet called Proxima b?', isReal: true, answer: 'That planet is real! But nobody knows yet what it looks like there.' },
    ],
  },
}
