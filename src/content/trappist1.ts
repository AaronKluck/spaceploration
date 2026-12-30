import type { Photo } from './place'
import { starlight } from './starlight'
import type { DrumSong, StarFact, Stop } from './stops'

const ARCHIVE = 'https://exoplanetarchive.ipac.caltech.edu/overview/TRAPPIST-1'
const JPL = 'https://www.jpl.nasa.gov/news/nasa-telescope-reveals-largest-batch-of-earth-size-habitable-zone-planets-around-single-star/'
const WEBB = 'https://science.nasa.gov/mission/webb/science-overview/science-explainers/what-is-webb-revealing-about-the-trappist-1-system/'

/** For each fact with a real picture. Nobody has photographed the planets here. */
const PHOTOS: Record<string, Photo> = {
  // Three infrared pictures, put together with colors.
  star: {
    real: 'photo',
    note: 'The orange dot. Colors added.',
    alt: 'One orange dot in a black sky, with a few smaller yellow dots around it.',
    credit: '2MASS/UMass/IPAC-Caltech/NASA/NSF',
    page: 'https://skyview.gsfc.nasa.gov/current/cgi/runquery.pl?Position=346.6223,-5.0414&Survey=2MASS-H&Size=0.1&Pixels=600&Return=GIF',
    terms: 'https://skyview.gsfc.nasa.gov/current/cgi/moreinfo.pl?survey=2MASS-H',
  },
  c: {
    real: 'photo',
    note: 'The telescope, before it flew',
    alt: 'The Webb space telescope from above, with its giant golden mirror made of many six-sided pieces. People in white suits look tiny next to it.',
    credit: 'NASA/Goddard/Chris Gunn',
    page: 'https://images.nasa.gov/details/GSFC_20171208_Archive_e000368',
  },
}

const fact = (level: StarFact['level'], id: string, title: string, text: string, source: string): StarFact => ({ id: `trappist1-${id}`, title, level, text, source, checked: '2026-12-28', photo: PHOTOS[id] })

/**
 * One star: he sees at once what fits. First only a triangle, to see how dots and circles line up. Then two planets that
 * meet somewhere, and then one more that is not playing. Two stars: he has to think first, and flares hide some beats.
 * Three stars: one circle is only a spot on the star, and the band stops at the first wrong beat.
 */
export const SONGS: DrumSong[][] = [
  [
    { play: 1 },
    { play: 2, twice: true, gentle: true },
    { play: 2, extra: 1, twice: true, gentle: true },
  ],
  [
    { play: 2, extra: 1, twice: true, fair: 0.4 },
    { play: 3, fair: 0.35 },
    { play: 3, extra: 1, fair: 0.3 },
    { play: 3, hidden: 2, fair: 0.3, luck: 0.8 },
    { play: 3, extra: 1, hidden: 3, fair: 0.2, luck: 0.7 },
  ],
  [
    { play: 3, extra: 1, spot: true, luck: 0.5 },
    { play: 3, extra: 1, hidden: 3, luck: 0.34 },
    { play: 4, spot: true, hidden: 2, luck: 0.5 },
    { play: 3, extra: 1, spot: true, hidden: 3, luck: 0.34 },
    { play: 4, hidden: 4, luck: 0.34 },
    { play: 4, spot: true, hidden: 3, luck: 0.25 },
    { play: 3, extra: 1, spot: true, hidden: 4, luck: 0.2 },
  ],
]

/**
 * Seven planets around a tiny red star, all found because the star gets a bit darker when one passes in front. Seven are a
 * lot to tap, so nearly every one has only one fact and one painted wonder.
 */
export const trappist1: Stop = {
  id: 'trappist1',
  name: 'TRAPPIST-1',
  // Both directions come from the archive. The distance is 12.4 parsecs there.
  lightYears: 40.5,
  direction: { around: 69.7, up: -56.6 },
  requires: [starlight('alphaCentauri').reward],
  welcome: 'We made it! This star is called TRAPPIST-1. It is tiny, but it has seven planets, and every one of them is about as big as Earth! Tap each thing to find out more.',
  seenAll: 'You found out everything we showed you here! And nobody has ever seen these planets. People only saw their star get a little bit darker, again and again.',
  things: [
    {
      id: 'star',
      name: 'TRAPPIST-1',
      look: { kind: 'star', colors: ['#6e0f06', '#c93316', '#ff7f4a'] },
      at: { wide: [-5.7, 0.5], tall: [-1.35, 3.7] },
      size: 1,
      facts: [
        // About 12 percent as wide as the Sun.
        fact('known', 'star', 'A tiny red star', 'This red star is tiny! It is only a little bit bigger than Jupiter. And it is much cooler than our Sun.', WEBB),
        {
          ...fact('known', 'dips', 'The star that blinks', 'Every time a planet flies in front of this star, the star gets a tiny bit darker. That is how people found seven planets here!', JPL),
          drawing: { shows: 'dims', star: '#dd3a16', note: 'The real star dims much less', alt: 'A small planet goes past a red star. The star gets dimmer, and a line below it dips down and comes back up.' },
        },
      ],
    },
    {
      id: 'b',
      name: 'TRAPPIST-1 b',
      look: { kind: 'unseen' },
      at: { wide: [-3.75, -1.15], tall: [0.75, 3.2] },
      size: 0.42,
      // 1.51 days.
      facts: [fact('known', 'b', 'The fastest birthdays', 'This planet races around its star. A year there takes only a day and a half! You would have a birthday again before the cake is gone.', ARCHIVE)],
    },
    {
      id: 'c',
      name: 'TRAPPIST-1 c',
      look: { kind: 'unseen' },
      at: { wide: [-2.35, 1.1], tall: [-0.75, 1.75] },
      size: 0.41,
      // About 96 degrees Celsius by day. No warmth was found on its night side.
      facts: [fact('known', 'c', 'No blanket of air', 'A big space telescope felt how warm this planet is. By day it is nearly hot enough to boil water! But it has no thick air around it to keep it warm at night.', 'https://arxiv.org/abs/2509.02128')],
    },
    {
      id: 'd',
      name: 'TRAPPIST-1 d',
      look: { kind: 'unseen' },
      at: { wide: [-0.85, -1.1], tall: [1.55, 1.5] },
      size: 0.3,
      // 0.39 Earths.
      facts: [fact('known', 'd', 'Smaller than Earth', 'This is one of the little ones. It is smaller than Earth, and it weighs less than half as much.', ARCHIVE)],
    },
    {
      id: 'e',
      name: 'TRAPPIST-1 e',
      look: { kind: 'unseen' },
      at: { wide: [0.75, 1.15], tall: [-1.65, 0.1] },
      size: 0.36,
      facts: [
        fact('known', 'e', 'Not too hot, not too cold', 'This planet is just far enough from its star that it is not too hot, and not too cold. And it is almost as big as Earth!', WEBB),
        // Four looks fit bare rock and air equally well, and 15 more are planned or done. Found no result of those by the end of 2026.
        fact('think', 'air', 'Is there any air?', 'Scientists think that this planet could have air like ours, or maybe none at all. Nobody knows yet! They look at it again and again with a big space telescope to find out.', 'https://arxiv.org/abs/2509.05407'),
      ],
    },
    {
      id: 'f',
      name: 'TRAPPIST-1 f',
      look: { kind: 'unseen' },
      at: { wide: [2.35, -1.15], tall: [0.45, -0.15] },
      size: 0.4,
      // 1.045 times as wide, and 1.039 times as heavy.
      facts: [fact('known', 'f', 'Earth’s twin in size', 'This planet is almost exactly as big as Earth, and almost exactly as heavy, too!', ARCHIVE)],
    },
    {
      id: 'g',
      name: 'TRAPPIST-1 g',
      look: { kind: 'unseen' },
      at: { wide: [4.05, 1], tall: [-1, -1.75] },
      size: 0.43,
      // Its year is 1.34 times as long as that of f, so this is very nearly true.
      facts: [fact('known', 'g', 'Planets with a beat', 'While this planet goes around three times, the one before it goes around four times. All seven fit together like that, almost like the beats in a song!', 'https://arxiv.org/abs/1703.04166')],
    },
    {
      id: 'h',
      name: 'TRAPPIST-1 h',
      look: { kind: 'unseen' },
      at: { wide: [5.75, -0.75], tall: [1.35, -2.1] },
      size: 0.29,
      facts: [fact('known', 'h', 'Everybody is close', 'This is the planet farthest from its star. But even this one is much closer to its star than Mercury is to our Sun! So all seven are packed close together.', JPL)],
    },
  ],
  imagined: {
    painted: 'Imagined planets',
    paint: 'Seven planets! That took a lot of paint, captain. I still have some on my nose! Tap a planet!',
    seenPlanets: 'Those are all seven, captain! Now let’s visit the one with the dark forest! Bring your dancing boots!',
    ship: { wide: [-2.2, -2.8], tall: [-1.6, 5.2] },
    planets: [
      {
        id: 'b',
        look: 'cooker',
        wonders: [
          {
            id: 'cooker',
            title: 'A planet on the stove',
            text: 'This star is a giant magnet, and it spins and spins. That cooks the planet from the inside, like a pot on the stove! Look, the rock down there is melting!',
            idea: fact('think', 'cooker', 'Could it be?', 'Scientists think that a star like this one could warm up the planets close to it, deep inside. Some kitchen stoves work the same way! There might be melted rock down there.', 'https://arxiv.org/abs/1710.08761'),
          },
        ],
      },
      {
        id: 'c',
        look: 'shadow',
        wonders: [
          {
            id: 'shadow',
            title: 'The racing shadow',
            text: 'Whoosh! The planet next door races past, right in front of the sun. Its shadow runs over the ground, faster than a jet! And a few days later, whoosh, here it comes again!',
            idea: fact('think', 'shadow', 'Could it be?', 'Scientists think that the planets here pass in front of each other all the time. With a really big telescope, we might even see it from here!', 'https://arxiv.org/abs/1711.05739'),
          },
        ],
      },
      {
        id: 'd',
        look: 'flip',
        wonders: [
          {
            id: 'flip',
            title: 'Day and night trade places',
            text: 'One side is all desert, and the other side is all ice. They stay like that for years and years. And then, flop! The planet turns around. The ice melts, the desert freezes, and everybody has to unpack the other socks!',
            idea: fact('think', 'flip', 'Could it be?', 'Scientists think that a planet like this could keep one side to its star for a very long time, and then slowly start to turn. They tried it out in a computer.', 'https://arxiv.org/abs/2303.14546'),
          },
        ],
      },
      {
        id: 'e',
        look: 'forest',
        wonders: [
          {
            id: 'riders',
            title: 'Rocks with riders',
            text: 'When a big rock crashes here, little rocks fly off and land on the next planet. And tiny living things ride along! So the same critters live on all my planets. Hold on tight!',
            idea: fact('think', 'riders', 'Could it be?', 'Scientists think that rocks could fly from planet to planet much faster here than near our Sun, because the planets are so close. If anything tiny lived on one, it might ride along. But nobody has found life there.', 'https://arxiv.org/abs/1704.01411'),
          },
          {
            id: 'forest',
            title: 'A forest as dark as night',
            text: 'That dark ring is a forest! Its leaves drink every bit of light, even the kind that you can’t see. So they are black, and very, very shiny.',
            // The page has green, yellow and red plants, and light that we can't see. The black ones are ours.
            idea: fact('think', 'forest', 'Could it be?', 'Scientists think that plants near a red star might not be green. They could even live on a kind of light that our eyes can’t see!', 'https://www.nasa.gov/news-release/nasa-nasa-predicts-non-green-plants-on-other-planets/'),
          },
        ],
      },
      {
        id: 'f',
        look: 'lights',
        wonders: [
          {
            id: 'lights',
            title: 'Lights under the ice',
            text: 'This planet has a roof of ice, and a deep, dark ocean under it. See the lights? Something down there is glowing, and it swims in giant swirls. I think they are playing tag!',
            idea: fact('think', 'lights', 'Could it be?', 'Scientists think that there could be an ocean under the ice here, even though it is so far from its star. The planet stays warm inside! But nobody knows if anything swims in it.', 'https://arxiv.org/abs/2605.26694'),
          },
        ],
      },
      {
        id: 'g',
        look: 'bulge',
        wonders: [
          {
            id: 'bulge',
            title: 'The mountain of water',
            text: 'Here comes the planet next door! It pulls so hard that the whole ocean climbs up into a mountain. And the mountain runs all the way around the planet after it. Surf’s up, captain!',
            // A later study says that the star's own tides are stronger: https://arxiv.org/abs/1903.04501
            idea: fact('think', 'bulge', 'Could it be?', 'Scientists think that the planets here could tug on each other as they fly past, like our Moon tugs on our sea. This one might feel it the most!', 'https://arxiv.org/abs/1809.08166'),
          },
        ],
      },
      {
        id: 'h',
        look: 'airsnow',
        wonders: [
          {
            id: 'airsnow',
            title: 'It snows air!',
            text: 'It is so cold here that the air freezes, and falls down as snow! On the warm side it turns back into air, and blows around again. So a snowball here is made of nothing but frozen wind!',
            idea: fact('think', 'airsnow', 'Could it be?', 'Scientists think that some of the air on planets like this one could freeze. The whole planet might be covered with frozen air!', 'https://arxiv.org/abs/1707.06927'),
          },
        ],
      },
    ],
    on: 'e',
    visit: 'Visit the forest!',
    name: 'The dark forest',
    hello: 'Here we are, in the dark forest! Look up, captain! See all those worlds in the sky? Tap around!',
    seenAll: 'That is my whole forest, captain! But the band has lost its beat! Every drummer follows its own planet. Quick, let’s find out who passes the sun, and when!',
    things: [
      {
        id: 'sky',
        name: 'Worlds in the sky',
        // From planet e, d and f get up to 1.06 times as wide as our Moon. That is worked out from the archive's numbers.
        real: fact('known', 'sky', 'Bigger than our Moon', 'These planets are really close together. So if you stood on one of them, the next one would sometimes look bigger in the sky than our Moon!', JPL),
        pretend: 'So there are six whole worlds in my sky! Can you count them all? And when one of them flies in front of the sun, it gets dark, and everybody starts to drum!',
      },
      {
        id: 'dish',
        name: 'Dishleaves',
        real: fact('known', 'dish', 'Flowers that follow the Sun', 'On Earth, young sunflowers turn their heads to follow the Sun, from morning until evening. At night they turn back again, and wait for the next morning.', 'https://www.ucdavis.edu/news/sunflowers-move-clock'),
        pretend: 'But here the sun never moves! So my dishleaves all look the same way, for ever and ever. When a shadow comes, they fold up. And when the sun is back, plop, plop, plop, they open again!',
      },
      {
        id: 'band',
        name: 'The planet band',
        real: fact('known', 'band', 'Music made of planets', 'People turned these seven planets into real music! Every time a planet goes around, it plays a note. And when one passes the next one, there is a drum.', 'https://www.system-sounds.com/trappist-sounds/'),
        pretend: 'And here is my band! The drumbler drums on its own head. The boomsack goes boom. The clapperling claps with three heads. And the chimeling goes ting! Every one of them plays for its own planet.',
      },
    ],
    call: 'Help the band!',
    puzzle: {
      kind: 'drums',
      levels: SONGS,
      // From planet e only the three inner planets pass in front of the star. From out here, all of them do.
      intro: 'Let’s fly out a bit, captain! From here we can see all of them. Every time a planet flies in front of the sun, it gets dark, and its drummer plays. But who plays when?',
      ...starlight('trappist1'),
      steps: [
        'You found out which planets fly past, and when!',
        'That is really how people found these seven planets. They watched the star, and it got a tiny bit darker, again and again, like a beat!',
      ],
      source: JPL,
    },
    dig: {
      treasure: { name: 'ringing rocks', color: '#ffd05c', glow: '#a85d00', clue: '#ffe08f' },
      twists: ['slide'],
      level: { boards: 2, treasures: 4, scans: 12, tricky: 2, spare: 3 },
      world: { ground: '#4a2742', rock: '#6d3f5c', layers: ['#7a4766', '#643a5c', '#4f2f50', '#3a2440'], cave: '#140a18', sky: 'titan', haze: '#8a3f22' },
      intro: 'The band needs new bells! There are rocks down here that ring. But look out, this ground loves to dance!',
      steps: [
        'There really are rocks that ring! In a park in Pennsylvania, people tap them with hammers, and they sound like bells.',
        'But some of the rocks there only go thud. And nobody knows for sure why the others ring!',
      ],
      source: 'https://whyy.org/articles/ringing-rocks-park-intrigues-visitors-to-bucks-county-geological-marvel',
    },
    gift: 'And here is a jar of starlight for you, captain! A red one! Shake it, and it goes boom chicka boom!',
  },
}
