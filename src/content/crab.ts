import crabDecks from './crabDecks.json'
import type { Photo } from './place'
import { starlight } from './starlight'
import type { LighthouseRules, StarFact, Stop } from './stops'

const HUBBLE = 'https://science.nasa.gov/missions/hubble/hubble-captures-the-beating-heart-of-the-crab-nebula'
const CLOUD = 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-1/'
/** Also for the lighthouse, and for the sugar cube. */
const NEUTRON_STARS = 'https://imagine.gsfc.nasa.gov/science/objects/neutron_stars1.html'
/** Something tugs on the Crab about every 568 days. If it is a planet, it has at least 3.2 times the mass of Earth. The authors want proof first. */
const TUG = 'https://arxiv.org/abs/astro-ph/0303582'
/** Also about the planets at another pulsar, in 1992: the first ones outside our solar system. */
const ASHES = 'https://www.jpl.nasa.gov/news/nasas-spitzer-finds-hints-of-planet-birth-around-dead-star/'
const FIND_THE_WAY = 'https://www.nasa.gov/universe/nasa-team-first-to-demonstrate-x-ray-navigation-in-space/'

/** For each fact with a real picture. Nobody has seen the planet, if there is one. */
const PHOTOS: Record<string, Photo> = {
  // The pulsar is exactly in the middle. The other bright star has nothing to do with it.
  left: {
    real: 'photo',
    note: 'Right star. Colors added.',
    alt: 'Two bright white stars close together, with glowing blue rings and wisps of orange gas around them. The pulsar is the right one, in the middle.',
    credit: 'NASA, ESA, J. Hester, M. Weisskopf',
    page: 'https://science.nasa.gov/asset/hubble/core-of-the-crab-nebula/',
  },
  gas: {
    real: 'photos',
    note: 'Colors added.',
    alt: 'A big round cloud in a black sky. Orange and green threads of gas are wrapped around a blue glow.',
    credit: 'NASA, ESA, J. Hester, A. Loll',
    page: 'https://images.nasa.gov/details/GSFC_20171208_Archive_e002159',
  },
  // Two of the ten pictures in Hubble's movie: September 6 and October 30, 2005.
  ripples: {
    real: 'photos',
    note: 'Same place, 8 weeks later',
    alt: 'The same place twice, in black and white. The stars stay where they are, but the bright ripples around the pulsar have moved.',
    credit: 'NASA, ESA, J. Hester',
    page: CLOUD,
  },
  // Infrared, and the whole picture is brightened. In a small telescope, the cloud is a faint gray smudge.
  telescope: {
    real: 'photo',
    note: 'From Earth, in invisible light',
    alt: 'A gray, fuzzy cloud in the middle of many small stars, in black and white.',
    credit: '2MASS/UMass/IPAC-Caltech/NASA/NSF',
    page: 'https://skyview.gsfc.nasa.gov/current/cgi/runquery.pl?Position=83.6331,22.0145&Survey=2MASS-J&Size=0.4&Pixels=600&Return=GIF',
    terms: 'https://skyview.gsfc.nasa.gov/current/cgi/moreinfo.pl?survey=2MASS-J',
  },
}

const fact = (level: StarFact['level'], id: string, title: string, text: string, source: string): StarFact => ({ id: `crab-${id}`, title, level, text, source, checked: '2026-12-28', photo: PHOTOS[id] })

/**
 * With one star, one beam turns, and he sees where it goes next. For two there are two beams, so one comes around twice as
 * often. For three he also needs the shade of walls that he pushes. `luck` keeps out the decks where he only has to look one step ahead.
 */
const DECKS: LighthouseRules['levels'] = [
  [
    { rings: 3, beams: 1, walls: 7, gaps: 3, steps: [5, 7], gentle: true },
    { rings: 3, beams: 1, walls: 7, gaps: 6, steps: [8, 11], gentle: true },
    { rings: 4, beams: 1, walls: 9, gaps: 9, steps: [10, 15], gentle: true },
  ],
  [
    { rings: 3, beams: 2, walls: 6, gaps: 4, steps: [6, 9], fair: 0.3, luck: 0.7 },
    { rings: 3, beams: 2, walls: 6, gaps: 6, steps: [8, 13], fair: 0.25, luck: 0.6 },
    { rings: 4, beams: 2, walls: 9, gaps: 8, steps: [10, 16], fair: 0.2, luck: 0.5 },
    { rings: 4, beams: 2, walls: 10, gaps: 10, steps: [12, 19], fair: 0.15, luck: 0.5 },
    { rings: 4, beams: 2, walls: 10, gaps: 10, steps: [13, 24], fair: 0.1, luck: 0.5 },
  ],
  // These have walls on wheels. It takes too long to find good ones while he plays, so tools/decks.mjs did it before.
  crabDecks,
]

/** What is left of a star that blew up, in the middle of its glowing cloud. */
export const crab: Stop = {
  id: 'crab',
  name: 'The Crab pulsar',
  lightYears: 6500,
  direction: { around: 184.6, up: -5.8 },
  requires: [starlight('betelgeuse').reward],
  welcome: 'Wow, we are inside a cloud! A star blew up here, and this is what is left. The little star in the middle is a pulsar. It really spins so fast that you couldn’t see it turn, so we show it much, much slower. Tap each thing!',
  seenAll: 'You found out everything we showed you here! And all of it started with one star that blew up.',
  room: [10.6, 6.4],
  sky: 'crab',
  things: [
    {
      id: 'pulsar',
      name: 'The pulsar',
      look: { kind: 'star', colors: ['#7fb8ff', '#cfe6ff', '#ffffff'], model: 'pulsar' },
      at: { wide: [0.2, -0.2], tall: [0, 0.4] },
      size: 0.42,
      facts: [
        fact('known', 'left', 'What is left of a star', 'A big star blew up, and this is the middle of it! It weighs about as much as our Sun, but it is only a few miles wide. That is as small as a city!', HUBBLE),
        fact('known', 'spin', 'Thirty times in one second!', 'This pulsar spins thirty times every second! We show it very, very slowly here. The real one is much too fast for our eyes.', HUBBLE),
        fact('known', 'lighthouse', 'Like a lighthouse', 'Two beams shine out of the pulsar. Each time it spins, a beam sweeps over Earth. So from far away it seems to blink, just like a lighthouse!', NEUTRON_STARS),
        fact('known', 'sugar', 'The heaviest sugar cube', 'Everything in a pulsar is squeezed together very hard. A piece as small as a sugar cube would weigh as much as a mountain!', NEUTRON_STARS),
      ],
    },
    {
      id: 'cloud',
      name: 'The Crab Nebula',
      look: { kind: 'star', colors: ['#7a1c10', '#e0632a', '#7fd8c0'], model: 'cloud' },
      at: { wide: [-3.7, 1.25], tall: [-1.15, 4.3] },
      size: 0.85,
      facts: [
        fact('known', 'gas', 'A star turned inside out', 'All this glowing gas used to be inside the star! When the star blew up, the gas flew out in every direction. Now it is a cloud called the Crab Nebula.', CLOUD),
        fact('known', 'day', 'A star in the daytime', 'People in China saw this star blow up almost a thousand years ago. It was so bright that they could see it even in the daytime, for almost a month!', CLOUD),
        fact('known', 'telescope', 'You can see it, too!', 'You can see this cloud from Earth! You only need a small telescope and a dark night. The best time to look is January.', CLOUD),
        fact('think', 'ripples', 'Bright ripples', 'Scientists think that a wind blows out of the pulsar and crashes into the gas. That could make the bright ripples that you see here. They race away half as fast as light!', HUBBLE),
      ],
    },
    {
      id: 'planet',
      name: 'Maybe a planet',
      look: { kind: 'maybe' },
      at: { wide: [0, 0], tall: [0, 0] },
      size: 0.4,
      around: { id: 'pulsar', far: 2.45, seconds: 38 },
      facts: [
        fact('think', 'tug', 'Is somebody tugging?', 'Scientists think that a planet could be here, because something seems to tug on the pulsar a little. It would be more than three times as heavy as Earth. But nobody has seen it!', TUG),
        fact('think', 'first', 'Maybe not!', 'Scientists think that there might be no planet here after all. But at another pulsar, people really did find some. Those were the very first planets ever found at another star!', ASHES),
      ],
    },
  ],
  imagined: {
    painted: 'Diamond moon',
    paint: 'Nobody has ever seen this planet. So here is mine! It has a moon that sparkles. Tap it!',
    seenPlanets: 'That is my planet, captain! And now, off to the old station. Quick, before the beam comes around!',
    ship: { wide: [3.7, 1.9], tall: [1.35, 4.9] },
    planets: [
      {
        id: 'planet',
        look: 'diamond',
        wonders: [
          {
            id: 'blanket',
            title: 'The thickest air of all',
            text: 'This planet is wrapped in air like a big, fat blanket! The beam crashes into it and makes it warm. Way down at the bottom, it is as dark as the deepest sea.',
            idea: fact('think', 'blanket', 'Could it be?', 'Scientists think that a planet at a pulsar could stay warm, if its air were a million times thicker than ours. Then the air would catch the dangerous light. But nobody has found air like that.', 'https://www.cam.ac.uk/research/news/habitable-planets-could-exist-around-pulsars'),
          },
          {
            id: 'moon',
            title: 'A diamond as big as a moon',
            text: 'And that moon is one gigantic diamond! When the light hits it, it throws rainbows all over the clouds.',
            idea: fact('think', 'diamond', 'Could it be?', 'Scientists think that a planet at another pulsar could be like one huge diamond! It is squeezed so hard that a lot of it should be crystal. But nobody has been there to look.', 'https://www.mpg.de/4406441/diamond-planet'),
          },
          {
            id: 'station',
            title: 'Somebody was here',
            text: 'Look, there is something round behind the planet! It is an old station. Somebody built it a long, long time ago, and then they left.',
            idea: fact('think', 'way', 'Could it be?', 'Scientists think that spaceships could find their way with pulsars one day. Each one blinks in its own way, so you can tell which one it is. That is why somebody might like to stop here!', FIND_THE_WAY),
          },
        ],
      },
    ],
    on: 'planet',
    visit: 'To the station!',
    name: 'The old station',
    hello: 'Hello? Anybody home? No, they left long ago! But somebody small lives here now. Hold on tight when the beam comes by. Tap around!',
    seenAll: 'One flumbrella wants to go home to the other side! But the way goes right around the pulsar. Let’s help it across, from shade to shade!',
    things: [
      {
        id: 'compass',
        name: 'The star compass',
        real: fact('known', 'compass', 'Finding the way with pulsars', 'In 2017, people tried something new on the space station. They watched four blinking pulsars to find out where the station was. And it worked!', FIND_THE_WAY),
        pretend: 'This is their old compass! Every little light on it is a pulsar, and each one blinks in its own way. It still works! Look, this line goes all the way to your house!',
      },
      {
        id: 'fungus',
        name: 'Beamcaps',
        real: fact('think', 'fungus', 'Black mushrooms', 'Scientists think that some black molds on Earth might eat dangerous rays, like the ones in this beam! That could give them energy. In a lab, they even grew faster.', 'https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0000457'),
        pretend: 'These are beamcaps! Everybody else hides from the beam, but they love it. Here it comes. Open wide! Mmm, breakfast!',
      },
      {
        id: 'crosser',
        name: 'Flumbrellas',
        real: fact('known', 'bears', 'Tough little animals', 'Can an animal live out in space, with no air? That is very hard! But on Earth there are tiny animals called water bears. Some of them flew through open space for twelve days, and a lot of them lived!', 'https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/Research/Tiny_animals_survive_exposure_to_space'),
        pretend: 'Those are flumbrellas! They bring their own shade. When the beam comes, they fold up all around, and nobody is home. When it is gone, pop! Out they come!',
      },
    ],
    call: 'Cross the deck!',
    puzzle: {
      kind: 'lighthouse',
      levels: DECKS,
      intro: 'See the bright beam? It turns one step every time we move. Get the flumbrella to the green door, and don’t let the beam catch it!',
      ...starlight('crab'),
      steps: [
        'You looked at where the beam is, and at where it goes next. So you always knew when to hide!',
        'A lighthouse works like that, too. The light is always on, but you only see it when it turns to you. Try it at home with a flashlight, and turn around slowly!',
        'The real beams go around thirty times every second. Nobody could hop that fast!',
      ],
      source: NEUTRON_STARS,
    },
    gift: 'And this is for you, captain! Starlight from the fastest spinner of our whole trip. Careful, it makes the jar wobble!',
  },
}
