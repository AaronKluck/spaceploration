import type { StarFact, Stop } from './stops'

const HUBBLE = 'https://science.nasa.gov/missions/hubble/hubbles-best-image-of-alpha-centauri-a-and-b'
const ESO = 'https://www.eso.org/public/news/eso1629/'
const ARCHIVE = 'https://exoplanetarchive.ipac.caltech.edu/overview/Proxima%20Cen'
const WEBB = 'https://www.jpl.nasa.gov/news/nasas-webb-finds-new-evidence-for-planet-around-closest-solar-twin/'

const fact = (level: StarFact['level'], id: string, title: string, text: string, source: string): StarFact => ({ id: `alphaCentauri-${id}`, title, level, text, source, checked: '2026-12-26' })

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
      at: { wide: [-2.5, 2.2], tall: [1.3, 4.3] },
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
}
