import { CORES } from './furnaceCores'
import type { Photo } from './place'
import { starlight } from './starlight'
import type { StarFact, Stop } from './stops'

const NASA = 'https://science.nasa.gov/universe/what-is-betelgeuse-inside-the-strange-volatile-star/'
const HUBBLE = 'https://science.nasa.gov/missions/hubble/nasa-hubble-helps-detect-wake-of-betelgeuses-elusive-companion-star/'
const ESO = 'https://www.eso.org/public/news/eso2611/'

const ESO_TERMS = 'https://www.eso.org/public/outreach/copyright/'

/** For each fact with a real picture. The three from ESO are the only ones from there: see "Real photos" in DESIGN.md. */
const PHOTOS: Record<string, Photo> = {
  // Its colors are added too. The ring and the cross are drawn on.
  companion: {
    real: 'photo',
    note: 'Ring: big star removed',
    alt: 'A bright yellow dot with a white cross around it, among many blurry yellow spots. A white ring beside it shows where the big star was.',
    credit: 'ESO/M. Montargès et al.',
    page: 'https://www.eso.org/public/images/eso2611b/',
    terms: ESO_TERMS,
  },
  // This is gas around the star, so it looks bigger here than the star that the fact is about.
  size: {
    real: 'radio',
    note: 'Its hot gas. Colors added.',
    alt: 'A big, lumpy orange ball in a black sky, with a bright white spot on one side.',
    credit: 'ALMA (ESO/NAOJ/NRAO)/E. O’Gorman/P. Kervella',
    page: 'https://www.eso.org/public/images/potw1726a/',
    terms: ESO_TERMS,
  },
  burp: {
    real: 'photos',
    note: 'Same star. Colors added.',
    alt: 'The star in January 2019, round and bright, and in December 2019, when its lower half is much darker.',
    credit: 'ESO/M. Montargès et al.',
    page: 'https://www.eso.org/public/images/eso2003c/',
    terms: ESO_TERMS,
  },
  // Taken from the Space Shuttle. Turned so that Orion stands up, and blurred and brightened so that a phone shows the stars.
  // They are all where the star catalog says.
  far: {
    real: 'photo',
    note: 'Orange dot. Stars made bigger.',
    alt: 'The stars of Orion in a black sky. Betelgeuse is the orange one at the top left. Three blue stars stand in a row in the middle.',
    credit: 'NASA',
    page: 'https://images.nasa.gov/details/sts054-97-018',
  },
}

const fact = (level: StarFact['level'], id: string, title: string, text: string, source: string): StarFact => ({ id: `betelgeuse-${id}`, title, level, text, source, checked: '2026-12-28', photo: PHOTOS[id] })

export const betelgeuse: Stop = {
  id: 'betelgeuse',
  name: 'Betelgeuse',
  // Between the numbers people have found: 548 (arXiv 2006.09837), 650 (Hubble's page) and 700 (NASA's page).
  lightYears: 650,
  direction: { around: 199.8, up: -9 },
  requires: [starlight('kepler16').reward],
  welcome: 'We made it! This is Betelgeuse, and it is gigantic! Everything here is real. Tap each thing to find out what people know!',
  seenAll: 'You found out everything we showed you here! On a winter evening, look for a bright orange star. That is Betelgeuse, so wave at it!',
  room: [8.4, 5],
  things: [
    {
      id: 'companion',
      name: 'The little star',
      look: { kind: 'maybe' },
      at: { wide: [0, 0], tall: [0, 0] },
      size: 0.24,
      around: { id: 'star', far: 2.3, seconds: 30 },
      facts: [
        // Imaged in December 2024, published in July 2026. The team wants to see it once more, on the other side.
        fact('think', 'companion', 'Is somebody there?', 'Scientists think that a smaller star could be going around the big one. In a new picture they saw a little dot, right beside it! They want to look one more time, to be sure.', ESO),
        fact('think', 'wake', 'A trail in the gas', 'Scientists think that the little star might swim through the gas around the big one. It leaves a trail behind it, like a boat in the water!', HUBBLE),
      ],
    },
    {
      id: 'star',
      name: 'Betelgeuse',
      look: { kind: 'star', colors: ['#8a1a06', '#e2491a', '#ffa35c'] },
      at: { wide: [0, 0.05], tall: [0, 0.9] },
      size: 1.45,
      facts: [
        fact('known', 'size', 'One of the biggest!', 'This is one of the biggest stars that people know. More than four hundred million Suns would fit inside!', HUBBLE),
        fact('known', 'young', 'Young, but almost done', 'This star is about ten million years old. Our Sun is much older! But giant stars burn everything up much faster.', NASA),
        { ...fact('known', 'burp', 'A giant burp', 'A few years ago, this star burped! It threw out a big piece of itself, heavier than our Moon. The piece turned into dust, and for some months the star looked much darker.', NASA), flare: true },
        fact('known', 'far', 'How far away?', 'Nobody knows exactly how far away it is. The light that we see from Earth left here more than five hundred years ago!', 'https://arxiv.org/abs/2006.09837'),
        fact('think', 'end', 'When will it explode?', 'Scientists think that it could take about a hundred thousand years until this star explodes. But nobody knows exactly.', NASA),
      ],
    },
  ],
  imagined: {
    painted: 'Somebody was here',
    paint: 'Look, captain! Somebody built something, right beside the little star! Tap it!',
    seenPlanets: 'I knocked, and nobody answers. Come on, let’s go in and have a look!',
    ship: { wide: [-3.1, 1.8], tall: [-1.4, 4.6] },
    // Nobody has found a planet here. So the ship paints the little star, with a watching post beside it.
    planets: [
      {
        id: 'companion',
        look: 'post',
        wonders: [
          {
            id: 'gulp',
            title: 'A star that ate a star',
            text: 'The big star was very hungry once. So it ate another star! Gulp! And look, it still has to burp!',
            show: 'flare',
            idea: fact('think', 'gulp', 'Could it be?', 'Scientists think that Betelgeuse could have swallowed a smaller star long ago. Then the big one would spin faster, as if somebody had pushed a merry-go-round.', 'https://arxiv.org/abs/2005.04172'),
          },
          {
            id: 'straw',
            title: 'A straw for a star',
            text: 'See the golden thread? That is a straw! The watching post sips gas from the big star with it. Slurp!',
            idea: fact('think', 'straw', 'Could it be?', 'Scientists think that very clever builders could take gas out of a star, so that it lasts longer. But nobody knows how to do that yet.', 'https://arxiv.org/abs/2210.02338'),
          },
          {
            id: 'sail',
            title: 'Hanging on a sail',
            text: 'And it has no engine at all! It hangs on a giant golden sail. The starlight blows into it, and holds it up.',
            // A "statite", as Robert Forward called it.
            idea: fact('think', 'sail', 'Could it be?', 'Scientists think that something could hang in space on a huge, thin sail. Light pushes a tiny bit, and gravity pulls it back. But nobody has built one yet.', 'https://patents.google.com/patent/US5183225A/en'),
          },
        ],
      },
    ],
    on: 'companion',
    visit: 'Go inside!',
    name: 'The watching post',
    hello: 'Hello? Anybody home? No, they are all gone. But look at those chairs! Who sat in them? Tap around!',
    seenAll: 'Look what they left behind, captain! A box full of tiny stars. Come on, let’s squeeze one!',
    things: [
      {
        id: 'rings',
        name: 'How big is it?',
        // About 700 times as wide as the Sun reaches past Mars. The gas around it, in radio light, reaches past Jupiter: https://www.eso.org/public/images/potw1726a/
        real: fact('known', 'swallow', 'It would swallow Earth!', 'If this star took the place of our Sun, it would swallow Mercury, Venus, Earth and Mars! And its gas would reach about as far as Jupiter.', NASA),
        pretend: 'Somebody drew your planets on the star! Mercury, gulp! Venus, gulp! Earth, gulp! Mars, gulp! And Jupiter gets very warm toes. Our Sun is only the tiny dot in the middle!',
      },
      {
        id: 'later',
        name: 'The spinning rings',
        real: fact('known', 'still', 'It is still there!', 'One day this star will explode. But the real one is still there! And it is so far away that the explosion can’t hurt anybody on Earth.', 'https://earthsky.org/brightest-stars/betelgeuse-will-explode-someday/'),
        pretend: 'This is a later-machine! It shows what happens much, much later. Three, two, one... kaboom! Ooh, look at all the colors! And now backward again. Good as new!',
      },
      {
        id: 'twistle',
        name: 'Twistles',
        // Anchordoqui and Chudnovsky, 2020: long threads with beads on them, which copy themselves as DNA does.
        real: fact('think', 'alive', 'Alive in a star?', 'Scientists think that something could even be alive inside a star. Not like us, but made of long threads with beads on them! Nobody has ever found anything like that.', 'https://www.lehman.cuny.edu/news/2020/Intelligent-Life-in-Stars.php'),
        pretend: 'Twistles live in the star! They are all strings and beads, and they swim in fire as if it were a bathtub. Whee, look at them jump!',
      },
    ],
    call: 'Squeeze a star!',
    puzzle: {
      kind: 'furnace',
      levels: CORES,
      intro: 'This is a star furnace! Stars squeeze light things into heavier ones. Can you squeeze everything into one piece?',
      ...starlight('betelgeuse'),
      steps: [
        'You squeezed light things into heavier ones. Big stars really do that, deep inside!',
        'The last thing they make is iron. After that, a big star falls in, and then it explodes!',
        // https://science.nasa.gov/image-article/apod-2026-september-14-where-your-elements-came-from/
        'Much of the iron in your blood came from stars that exploded long ago. So a little bit of you was in a star once!',
      ],
      source: 'https://science.nasa.gov/universe/stars/',
    },
    gift: 'And this is for you, captain! Light from a giant star, all in one jar. Hold it tight, or it burps!',
  },
}
