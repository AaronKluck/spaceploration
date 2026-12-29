/**
 * Finds the lighthouse decks with walls on wheels, and stores them: node tools/decks.mjs
 * What makes a good one is in src/minigames/lighthouseFind.ts. It takes a few minutes.
 */
import { fork } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { createServer } from 'vite'

const OUT = 'src/content/crabDecks.json'
/** Decks of each kind. */
const COUNT = 20
const AT_ONCE = 3

const [, me, kind] = process.argv
const server = await createServer({ server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error' })
const { FIND, find } = await server.ssrLoadModule('/src/minigames/lighthouseFind.ts')
await server.close()

if (kind) process.send(Array.from({ length: COUNT }, () => find(FIND[kind])), () => process.exit())
else {
  const found = []
  // The hardest kinds take longest, so they go first.
  const todo = FIND.map((_, i) => i)
  const work = async () => {
    for (let i = todo.pop(); i !== undefined; i = todo.pop()) {
      found[i] = await new Promise((done, fail) => fork(me, [i]).once('message', done).once('error', fail))
      console.log(`deck ${i + 1}`)
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, work))
  writeFileSync(OUT, `[\n${found.map((decks) => `  [\n${decks.map((deck) => `    ${JSON.stringify(deck)}`).join(',\n')}\n  ]`).join(',\n')}\n]\n`)
}
