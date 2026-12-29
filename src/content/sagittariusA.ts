import { ECHO_LEVELS } from '../minigames/echoLevels'
import type { Photo } from './place'
import { starlight } from './starlight'
import type { StarFact, Stop } from './stops'

const NASA = 'https://science.nasa.gov/universe/black-holes/'
const ANATOMY = 'https://science.nasa.gov/universe/black-holes/anatomy/'
const PICTURE = 'https://www.eso.org/public/news/eso2208-eht-mw/'

/** For each fact with a real picture. */
const PHOTOS: Record<string, Photo> = {
  // Webb watched it for nine hours on April 7, 2024. It is only one tiny dot, and a brighter dot looks bigger to the camera.
  flash: {
    real: 'photos',
    note: '3 hours later. Colors added.',
    alt: 'The same black sky twice, with one small dot of light. In the second picture, the dot is much brighter.',
    credit: 'NASA, ESA, CSA, F. Yusef-Zadeh',
    page: 'https://science.nasa.gov/asset/webb/infrared-flickers-and-flares-from-sagittarius-a/',
  },
  // The black hole is in the brightest spot, right in the middle.
  heavy: {
    real: 'heat',
    note: 'Bright spot: the middle',
    alt: 'A wide band of glowing orange clouds, full of tiny stars. The brightest spot is in the middle.',
    credit: 'NASA/JPL-Caltech',
    page: 'https://science.nasa.gov/photojournal/the-milky-way-center-aglow-with-dust/',
  },
  // From ESO, which the user approved: see "Real photos" in DESIGN.md. It is an average of many pictures made from the same radio light.
  picture: {
    real: 'radio',
    note: 'Glowing gas. Colors added.',
    alt: 'A blurry orange ring with three brighter spots, around a dark middle. The dark middle is the shadow of the black hole.',
    credit: 'EHT Collaboration',
    page: 'https://www.eso.org/public/images/eso2208-eht-mwa/',
    terms: 'https://www.eso.org/public/outreach/copyright/',
  },
  // Infrared, with colors added. ESA wants the whole credit. weic2617e shows where the black hole is.
  tracks: {
    real: 'photo',
    note: 'Black hole hides in the middle',
    alt: 'Hundreds of bright stars between glowing red clouds. The black hole is in the middle, but there is nothing to see.',
    credit: 'ESA/Webb, NASA & CSA, F. Peißker, J. Lu, F. Yusef-Zadeh, N. B. Sabha, C. Chan',
    page: 'https://esawebb.org/images/weic2617f/',
    terms: 'https://esawebb.org/copyright/',
  },
}

const fact = (level: StarFact['level'], id: string, title: string, text: string, source: string): StarFact => ({ id: `sagittariusA-${id}`, title, level, text, source, checked: '2026-12-29', photo: PHOTOS[id] })

/** The giant black hole in the middle of our galaxy, and the last stop of the big trip. */
export const sagittariusA: Stop = {
  id: 'sagittariusA',
  name: 'Sagittarius A*',
  lightYears: 27_000,
  direction: { around: 0, up: 0 },
  requires: [starlight('crab').reward],
  welcome: 'We made it! This is Sagittarius A*, the giant black hole in the middle of our galaxy! Everything here is real, but not the real sizes. Tap each thing to find out what people know!',
  seenAll: 'You found out everything we showed you here! All of that is real. You know more about black holes now than most grown-ups!',
  room: [7.6, 4.4],
  things: [
    {
      id: 's2',
      name: 'The star S2',
      look: { kind: 'star', colors: ['#5f8fff', '#bcd6ff', '#ffffff'] },
      at: { wide: [0, 0], tall: [0, 0] },
      size: 0.13,
      around: { id: 'hole', far: 1.95, seconds: 16 },
      facts: [
        // More than 25 million kilometers per hour, so about 7,000 in a second. Around the Earth is 40,000.
        fact('known', 'race', 'The fastest race', 'This star is called S2. It races around the black hole once in sixteen years. When it comes close, it is so fast that it could fly around the whole Earth in six seconds!', 'https://www.eso.org/public/news/eso1825/'),
        fact('known', 'tracks', 'How did people find it?', 'For many years, people watched stars like this one. All of them fly around something very heavy that nobody could see. What could that be? A black hole!', PICTURE),
      ],
    },
    {
      id: 'planet',
      name: 'A planet here?',
      look: { kind: 'maybe' },
      at: { wide: [0, 0], tall: [0, 0] },
      size: 0.3,
      around: { id: 'hole', far: 2.5, seconds: 44 },
      facts: [
        // Two very young stars close together, called D9, were found near the black hole in 2024.
        fact('think', 'planet', 'Is there a planet?', 'Scientists think that there could be planets near the black hole, too. Nobody has found one yet. But they did find two baby stars there, dancing around each other!', 'https://www.eso.org/public/news/eso2418/'),
      ],
    },
    {
      id: 'hole',
      name: 'The black hole',
      look: { kind: 'star', colors: ['#8a1a06', '#ff9a2e', '#fff1b8'], model: 'blackHole' },
      at: { wide: [0, 0.1], tall: [0, 1] },
      size: 0.36,
      facts: [
        fact('known', 'heavy', 'The giant in the middle', 'This is a giant black hole. It weighs as much as four million Suns! It sits right in the middle of our galaxy.', PICTURE),
        fact('known', 'dark', 'Why is it so dark?', 'A black hole is a lot of stuff, squeezed into a very small place. It pulls so hard that not even light can get out again. That is why the ball in the middle is black!', NASA),
        fact('known', 'pull', 'It is no vacuum cleaner!', 'A black hole does not suck everything in! Only what comes very, very close can fall in. Farther away, stars just fly around it, as Earth flies around our Sun.', NASA),
        fact('known', 'picture', 'A real picture!', 'From Earth, this black hole looks as tiny as a doughnut on the Moon! So people pointed eight telescopes all over the world at it, together. And they got a real picture!', PICTURE),
        { ...fact('known', 'flash', 'It flashes!', 'The hot gas around it flickers all the time. And five or six times a day, there is a really big flash!', 'https://science.nasa.gov/missions/webb/webb-reveals-rapid-fire-light-show-from-milky-ways-central-black-hole/'), flare: true },
      ],
    },
  ],
  imagined: {
    painted: 'The golden station',
    paint: 'Look what I found, captain! A whole station, right beside the black hole! Somebody very clever built that. Tap it!',
    seenPlanets: 'I rang the bell three times, and nobody came. Let’s tiptoe in, captain!',
    ship: { wide: [-2.5, 1.45], tall: [-1.4, 4.6] },
    // Nobody has found a planet here. So the ship paints a station that somebody left behind.
    planets: [
      {
        id: 'planet',
        look: 'station',
        wonders: [
          {
            id: 'sun',
            title: 'A ring for a sun',
            text: 'There is no sun here! So whoever built this uses the glowing ring. Warm feet, all day long, and it never gets dark!',
            // He says himself that it is not likely: the gas would have to be much calmer than around any black hole we see.
            idea: fact('think', 'sun', 'Could it be?', 'Scientists think that the glowing gas around a very calm black hole could warm a planet, a bit like a sun. But everything would have to be just right, so there may be no planet like that.', 'https://www.technologyreview.com/2019/10/09/132702/could-a-habitable-planet-orbit-a-supermassive-black-hole/'),
          },
          {
            id: 'trash',
            title: 'Trash makes light',
            text: 'Watch this! They throw their trash at the black hole, whoosh! And the black hole gives them a big push of energy for it. That is how all the lamps shine!',
            show: 'flare',
            // Roger Penrose, 1969.
            idea: fact('think', 'trash', 'Could it be?', 'Scientists think that very clever builders could get energy from a black hole that spins. They drop something in, one half falls down, and the other half comes back faster. But nobody can do that yet.', 'https://www.gla.ac.uk/news/headline_727690_en.html'),
          },
          {
            id: 'sleep',
            title: 'Shh, they are sleeping!',
            text: 'Do you know why nobody is home? They all went to bed, far away from here! And they set the alarm clock for a billion billion years. Good night!',
            idea: fact('think', 'sleep', 'Could it be?', 'Scientists think that very old, clever beings might sleep until space is much colder, because their machines would work better then. Maybe that is why we have never met anybody!', 'https://arxiv.org/abs/1705.03394'),
          },
        ],
      },
    ],
    on: 'planet',
    visit: 'Tiptoe in!',
    name: 'The golden station',
    hello: 'Hello? Hello? Nobody home! But look at that view, captain! And don’t worry, the black hole can’t get us here. Tap around!',
    seenAll: 'See the walkways out there, with the crystal at the end? The gates only open if somebody helps you. Good thing you have an echo!',
    things: [
      {
        id: 'clock',
        name: 'Two clocks',
        // A six-hour round trip, against a crew that stays far away.
        real: fact('known', 'slow', 'Slow time', 'Close to a black hole, time really runs slower! If you flew close to one and back in six hours, you would come home thirty-six minutes younger than your friends.', 'https://science.nasa.gov/universe/black-holes/new-nasa-black-hole-visualization-takes-viewers-beyond-the-brink/'),
        pretend: 'They had two clocks! One is up here. The other one hangs on a long, long rope, close to the black hole. Down it goes, and look how slowly it ticks! Now it is late, forever!',
      },
      {
        id: 'lamp',
        name: 'The come-back lamp',
        real: fact('known', 'around', 'Light goes around', 'Light can fly around a black hole, sometimes more than once, before it gets away. That makes the thin, bright ring around the dark ball!', ANATOMY),
        pretend: 'Say cheese! The lamp flashes, and your light runs once around the black hole. And a bit later, there you are again, all in gold! That is your echo, captain!',
      },
      {
        id: 'glove',
        name: 'The big glove',
        real: fact('known', 'orbit', 'Round and round', 'From far away, a black hole pulls just like a star that is as heavy. So you could fly around it, round and round, and nothing bad would happen!', NASA),
        pretend: 'A glove with seven fingers! Who had a hand like that? They played catch with the black hole! You throw the ball, it flies all the way around, and... catch!',
      },
    ],
    call: 'Walk with your echo!',
    puzzle: {
      kind: 'echo',
      levels: ECHO_LEVELS,
      intro: 'See the shiny crystal? Walk to it, captain! Tap the tile next to you.',
      ...starlight('sagittariusA'),
      steps: [
        'You and your echo helped each other, and every gate opened!',
        'Light can take different ways around a black hole. So the same flash could come to us two times, the second one a bit later. Nobody has caught an echo like that yet, but people are looking!',
        'And from the middle of our galaxy, light takes twenty-seven thousand years to get home. You came a very, very long way!',
      ],
      source: 'https://arxiv.org/abs/2406.04176',
    },
    gift: 'And this is for you, captain! Light that ran all the way around a black hole, in one jar. Careful, it still wants to run in circles!',
  },
  finale: { surprise: 'One more surprise!', again: 'Drop the duck!' },
}
