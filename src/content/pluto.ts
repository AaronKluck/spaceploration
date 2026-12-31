import { BIG_DISH, FUSION_ENGINE, SLINGSHOT, type Place } from './place'

export const pluto: Place = {
  id: 'pluto',
  name: 'Pluto',
  need: 15.6,
  face: -30,
  // New Horizons really did swing around Jupiter.
  requires: [SLINGSHOT, FUSION_ENGINE],
  sun: 'dark',
  // https://science.nasa.gov/dwarf-planets/pluto/facts/
  welcome: 'Welcome to Pluto! It is a tiny, icy world, even smaller than our Moon. And it has a giant heart!',
  facts: [
    {
      id: 'pluto-heart',
      title: 'Pluto’s heart',
      lat: 6,
      lon: 183,
      level: 'known',
      text: 'This giant heart is really there! The left half is a field of soft ice, as big as Texas and Oklahoma together.',
      source: 'https://www.nasa.gov/solar-system/five-years-after-new-horizons-historic-flyby-here-are-10-cool-things-we-learned-about-pluto/',
      clue: {
        text: 'Pluto has a heart! Find the biggest, whitest shape of all.',
        sketch: 'M50 90L12 48a22 22 0 0 1 38 -26a22 22 0 0 1 38 26zM50 22V90',
        where: [{ lat: 9, lon: 183, size: 20 }],
      },
      photo: {
        real: 'photos',
        alt: 'The whole of Pluto with a giant, bright heart on it.',
        credit: 'NASA/Johns Hopkins APL/Southwest Research Institute',
        page: 'https://science.nasa.gov/photojournal/color-image-of-pluto/',
      },
    },
    {
      id: 'pluto-whale',
      title: 'The whale',
      lat: -8,
      lon: 118,
      level: 'think',
      text: 'Sunlight could have made this dark red stuff, out of gas in the air. And the white spots could be snow on top of mountains!',
      source: 'https://science.nasa.gov/photojournal/methane-snow-on-plutos-peaks',
      clue: {
        text: 'Find a dark red whale! It has a big head and a tail.',
        sketch: 'M4 30L22 45Q44 26 72 30Q96 35 96 51Q94 70 68 71Q42 71 22 56L4 72Q13 51 4 30zM82 46h1M52 42h1M62 56h1M44 54h1',
        where: [
          { lat: -5, lon: 78, size: 15 },
          { lat: -8, lon: 100, size: 16 },
          { lat: -9, lon: 126, size: 17 },
        ],
      },
      photo: {
        real: 'photos',
        note: 'A flat map of Pluto',
        alt: 'A map of Pluto with long, dark red ground, shaped like a whale, beside the bright heart.',
        credit: 'NASA/Johns Hopkins APL/Southwest Research Institute',
        page: 'https://science.nasa.gov/photojournal/pluto-color-map/',
      },
    },
    {
      id: 'pluto-volcanoes',
      title: 'Ice volcanoes',
      // Between the two of them, so it covers neither.
      lat: -46,
      lon: 158,
      level: 'think',
      text: 'These could be ice volcanoes! No hot lava came out, only super cold, soft ice. They are as big as the giant volcanoes in Hawaii!',
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8964750',
      clue: {
        text: 'Find two round mountains, side by side. Each one has a deep hole on top!',
        sketch: 'M2 80L20 42q8 7 17 0L54 80M44 58L58 26q10 8 20 0L98 80M2 80H98M20 42q8 -7 17 0M58 26q10 -8 20 0',
        where: [{ lat: -36, lon: 168, size: 17 }],
      },
      photo: {
        real: 'photos',
        note: 'This is one of the two',
        alt: 'A wide mountain on Pluto with a deep hole in the middle.',
        credit: 'NASA/Johns Hopkins APL/Southwest Research Institute',
        page: 'https://www.nasa.gov/image-article/plutos-wright-mons-color/',
      },
    },
    {
      id: 'pluto-blades',
      title: 'Ice blades',
      lat: 14,
      lon: -128,
      level: 'known',
      text: 'These stripes are rows of ice blades, as tall as skyscrapers in New York! You would not want to land on those.',
      source: 'https://www.nasa.gov/centers-and-facilities/ames/nasa-ames-astrogram-september-2017/',
      clue: {
        text: 'Find lots of stripes, right next to each other. They look like the teeth of a comb!',
        sketch: 'M12 92Q4 70 14 50T12 8M27 92Q19 70 29 50T27 8M42 92Q34 70 44 50T42 8M57 92Q49 70 59 50T57 8M72 92Q64 70 74 50T72 8M87 92Q79 70 89 50T87 8',
        where: [{ lat: 17, lon: -126, size: 17 }],
      },
      photo: {
        real: 'photo',
        note: 'Colors made stronger',
        alt: 'Lots of thin, sharp ridges of ice on Pluto, side by side.',
        credit: 'NASA/Johns Hopkins APL/Southwest Research Institute',
        page: 'https://science.nasa.gov/photojournal/snakeskin-terrain/',
      },
    },
    {
      id: 'pluto-charon',
      title: 'Charon',
      // In sight of the last thing he finds.
      lat: 46,
      lon: -146,
      level: 'known',
      // They always show each other the same face, and the heart is on the far side of Pluto from there.
      text: 'Pluto has a big moon named Charon, half as wide as Pluto! It always stays over the other side. So Charon never gets to see the heart!',
      source: 'https://science.nasa.gov/dwarf-planets/pluto/moons/charon/',
      photo: {
        real: 'photos',
        note: 'Really much farther apart',
        alt: 'Pluto and its gray moon Charon, which is half as wide and has a red top.',
        credit: 'NASA/Johns Hopkins APL/Southwest Research Institute',
        page: 'https://science.nasa.gov/photojournal/charon-and-pluto-strikingly-different-worlds/',
      },
    },
    {
      id: 'pluto-sky',
      title: 'Blue sky',
      lat: -22,
      lon: -128,
      level: 'known',
      text: 'Pluto has a tiny bit of air. When sunlight shines through it, it glows blue, like the sky at home!',
      source: 'https://www.nasa.gov/missions/new-horizons-finds-blue-skies-and-water-ice-on-pluto/',
      photo: {
        real: 'photo',
        alt: 'A thin blue ring of light around Pluto, where the sunlight shines through its air.',
        credit: 'NASA/Johns Hopkins APL/Southwest Research Institute',
        page: 'https://science.nasa.gov/photojournal/plutos-blue-sky/',
      },
    },
  ],
  world: {
    ground: '#e6d3b4',
    rock: '#8d6a52',
    layers: ['#f3e3c6', '#dcc09a', '#b98f6b', '#7a4f3a'],
    cave: '#160f26',
    sky: 'space',
  },
  puzzle: {
    kind: 'flyby',
    // https://science.nasa.gov/blogs/new-horizons/2016/04/22/pluto-flyby-the-story-of-a-lifetime/
    intro: 'A real robot named New Horizons flew past Pluto. It was much too fast to stop! So people planned every picture before it got there. Now you try!',
    levels: [
      [
        { stops: 5, turn: 360, wishes: ['charon', 'nix', 'hydra'], film: 3, gentle: true, ways: 3 },
        { stops: 6, turn: 75, wishes: ['charon', 'styx', 'nix', 'hydra'], film: 4, gentle: true, ways: 10 },
        { stops: 7, turn: 85, wishes: ['charon', 'styx', 'nix', 'kerberos', 'hydra'], film: 5, gentle: true, ways: 10 },
      ],
      // The heart is new. It only counts when it faces the robot. Many plans work, so he can fix one that does not.
      [
        { stops: 6, turn: 75, wishes: ['heart', 'charon', 'nix'], film: 3, luck: 0.5, ways: 5 },
        { stops: 6, turn: 75, wishes: ['heart', 'styx', 'kerberos', 'hydra'], film: 4, luck: 0.35, ways: 12 },
        { stops: 6, turn: 75, wishes: ['heart', 'charon', 'nix', 'kerberos'], film: 4, luck: 0.35, ways: 5 },
        { stops: 7, turn: 90, wishes: ['heart', 'charon', 'styx', 'nix', 'hydra'], film: 5, luck: 0.2, ways: 16 },
        { stops: 8, turn: 110, wishes: ['heart', 'charon', 'styx', 'nix', 'kerberos', 'hydra'], film: 6, luck: 0.15, ways: 20 },
      ],
      // Two moons in one picture are new.
      [
        { stops: 5, turn: 75, wishes: ['charon', 'nix', 'hydra'], film: 2, luck: 0.3, ways: 2 },
        { stops: 6, turn: 75, wishes: ['charon', 'styx', 'nix', 'hydra'], film: 3, luck: 0.2, ways: 2 },
        { stops: 6, turn: 75, wishes: ['heart', 'styx', 'nix', 'kerberos'], film: 3, luck: 0.15, ways: 2 },
        { stops: 7, turn: 75, wishes: ['charon', 'styx', 'nix', 'kerberos', 'hydra'], film: 4, luck: 0.12, ways: 2 },
        { stops: 7, turn: 75, wishes: ['heart', 'styx', 'nix', 'kerberos', 'hydra'], film: 4, luck: 0.1, ways: 2 },
        { stops: 7, turn: 75, wishes: ['charon', 'styx', 'nix', 'kerberos', 'hydra'], film: 3, luck: 0.08, ways: 2 },
        { stops: 8, turn: 75, wishes: ['heart', 'charon', 'styx', 'nix', 'kerberos', 'hydra'], film: 4, luck: 0.08, ways: 2 },
      ],
    ],
    reward: BIG_DISH,
    rewardName: 'Giant space dish',
    steps: [
      // https://www.nasa.gov/missions/nasas-new-horizons-plans-july-7-return-to-normal-science-operations/
      'You got every picture! Now the robot sends them home by radio. From Pluto, that takes more than four hours!',
      // https://science.nasa.gov/uncategorized/two-voyagers-taught-us-how-to-listen-to-space/
      'Out here, its radio is only a tiny whisper. So people listen with giant dishes, almost as big as a football field!',
      'Now you have a giant dish too! It can hear robots that are even farther away than Pluto. Find them on the real map!',
    ],
    source: 'https://spaceplace.nasa.gov/dsn-antennas/en/',
  },
  dig: {
    treasure: { name: 'icebergs', color: '#9fdcff', glow: '#2f7fc0', clue: '#b8e6ff' },
    twists: ['ooze'],
    icy: true,
    level: { boards: 2, treasures: 6, scans: 11, tricky: 2, spare: 3 },
    intro: 'Pluto’s heart is made of soft ice, and there could be icebergs in it! Let’s dig some up!',
    steps: [
      'You found icebergs! There are hills of hard ice in Pluto’s heart. They could be floating in the soft ice, like icebergs in the sea!',
      // "The N2 ice plains display no impact craters": https://arxiv.org/pdf/1903.05571
      'And the soft ice moves all the time, very, very slowly. So it closes every hole! That is why nobody has found a crater there.',
    ],
    source: 'https://science.nasa.gov/photojournal/plutos-mysterious-floating-hills/',
  },
}
