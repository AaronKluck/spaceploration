import { SLINGSHOT, type Sight } from './place'

/** An icy giant without ground, so he looks at it from above and then lands on one of its moons. */
export const uranus: Sight = {
  id: 'uranus',
  name: 'Uranus',
  need: 7,
  face: 200,
  requires: [SLINGSHOT],
  sun: 'dim',
  welcome: 'Welcome to Uranus! This planet lies on its side. There is no ground, but we can catch diamonds, or visit its moons!',
  facts: [],
  puzzle: {
    kind: 'roll',
    // https://www6.slac.stanford.edu/news/2022-09-02-diamond-rain-giant-icy-planets-could-be-more-common-previously-thought
    intro: 'Scientists think it could rain diamonds deep inside Uranus! No robot can go down there yet. So let’s imagine one, and catch some!',
    levels: [
      [
        { size: 5, turns: 3, walls: 4, diamonds: 1 },
        { size: 5, turns: 4, walls: 4, diamonds: 1, hot: 2 },
        { size: 5, turns: 5, walls: 4, diamonds: 2, hot: 2 },
      ],
    ],
    reward: 'lightSail',
    rewardName: 'Giant light sail',
    steps: [
      'Diamonds are made of carbon. And carbon can also make poles that are super light and strong!',
      'Long poles like that can hold up a giant, shiny sail, much thinner than paper.',
      'Sunlight pushes on the sail, very softly, so it needs no fuel. Small light sails have really flown in space!',
      'Out here, sunlight is super weak. So the sail opens close to the Sun, gets really fast, and then zooms all the way out!',
      'Nobody has built a giant one yet. It is only an idea so far!',
    ],
    source: 'https://www.nasa.gov/mission/acs3/',
  },
}
