/** Looks for good stations for the echo puzzle, and writes them to src/minigames/echoStations.ts. Takes about a minute. */
import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from 'esbuild'

/** How many for every place in a run, and the most seconds to look for them. */
const MANY = 24
const SECONDS = 75
/** How many searches run at the same time. */
const CREW = 7

const dir = mkdtempSync(join(tmpdir(), 'echo-'))
const find = join(dir, 'find.mjs')
await build({
  stdin: {
    contents: `
      import { tryDeal } from './echoDeal'
      import { ECHO_LEVELS } from './echoLevels'
      import { pack } from './echoShelf'
      const [star, place] = process.argv.slice(2).map(Number)
      const end = performance.now() + ${SECONDS * 1000}
      const all = new Set()
      while (all.size < ${MANY} && performance.now() < end) {
        const made = tryDeal(ECHO_LEVELS[star][place], Math.random)
        if (made) all.add(pack(made))
      }
      console.log(JSON.stringify({ all: [...all], counts: ECHO_LEVELS.map((one) => one.length) }))`,
    resolveDir: 'src/minigames',
    loader: 'ts',
  },
  // The stations it writes itself are not needed to find new ones.
  plugins: [{ name: 'empty', setup: (one) => one.onLoad({ filter: /echoStations\.ts$/ }, () => ({ contents: 'export const ECHO_STATIONS = []', loader: 'ts' })) }],
  bundle: true, platform: 'node', format: 'esm', outfile: find,
})

const search = (star, place) => new Promise((done, fail) => {
  const child = spawn(process.execPath, [find, star, place], { stdio: ['ignore', 'pipe', 'inherit'] })
  let text = ''
  child.stdout.on('data', (part) => (text += part))
  child.on('close', (code) => (code ? fail(new Error(`station ${star + 1}/${place + 1} stopped with ${code}`)) : done(JSON.parse(text))))
})

const { counts } = await search(0, 0)
// The slow ones first, so that nobody waits for them in the end.
const jobs = counts.flatMap((many, star) => Array.from({ length: many }, (_, place) => [star, place])).reverse()
const found = counts.map((many) => Array(many))
await Promise.all(Array.from({ length: CREW }, async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const [star, place] = job
    const { all } = await search(star, place)
    found[star][place] = all
    console.log(`${star + 1} star, station ${place + 1}: ${all.length}`)
  }
}))
if (found.flat().some((all) => all.length < 8)) throw new Error('Too few stations were found, so nothing was written.')
const list = found.map((star) => `  [\n${star.map((all) => `    [\n${all.map((one) => `      '${one}',\n`).join('')}    ],\n`).join('')}  ],\n`).join('')
writeFileSync('src/minigames/echoStations.ts', `/** Made by \`npm run echo-stations\`. For every star, and every place in its run: stations to pick from. */\nexport const ECHO_STATIONS: string[][][] = [\n${list}]\n`)
