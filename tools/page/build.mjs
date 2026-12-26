/**
 * Builds the whole game for a private claude.ai page: node tools/page/build.mjs <new folder>
 * It is the same game, with a start menu, and with its recordings packed into fewer files.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { build } from 'vite'

const root = resolve(import.meta.dirname, '../..')
const out = resolve(process.argv[2])
const voice = join(root, 'src/narration/voice')
/** About how big each pack gets. Smaller ones start talking sooner on a phone, but make more files. */
const PACK_SIZE = 900_000

/** Lines about the same world are in the same pack, so it only loads once there. */
function packVoices() {
  const worlds = readdirSync(join(root, 'src/content')).map((name) => name.replace('.ts', ''))
  const worldOf = (id) => id.split('-').find((word) => worlds.includes(word)) ?? ''
  const ids = readdirSync(voice).filter((name) => name.endsWith('.mp3')).map((name) => name.slice(0, -4))
  ids.sort((a, b) => worldOf(a).localeCompare(worldOf(b)) || a.localeCompare(b))
  const index = {}
  const files = [[]]
  let size = 0
  for (const id of ids) {
    const sound = readFileSync(join(voice, `${id}.mp3`))
    if (size && size + sound.length > PACK_SIZE) {
      files.push([])
      size = 0
    }
    files.at(-1).push(sound)
    index[id] = [`${files.length}.mp3`, size, (size += sound.length)]
  }
  mkdirSync(join(out, 'voices'), { recursive: true })
  files.forEach((sounds, i) => writeFileSync(join(out, 'voices', `${i + 1}.mp3`), Buffer.concat(sounds)))
  return index
}

function swap(code, ...pairs) {
  for (const [from, to] of pairs) {
    if (!code.includes(from)) throw new Error(`The game changed, so this is not there anymore: ${from}`)
    code = code.replace(from, to)
  }
  return code
}

/** The few places where the page has to work differently from the game. */
const forPage = (index) => ({
  name: 'for-page',
  enforce: 'pre',
  resolveId: (id) => (id === 'virtual:voice-packs' ? `\0${id}` : undefined),
  load: (id) => (id === '\0virtual:voice-packs' ? `export default ${JSON.stringify(index)}` : undefined),
  transform(code, id) {
    if (id.endsWith('src/narration/narrator.ts')) {
      return swap(
        `import { PackedVoice, voices } from '/tools/page/voices.ts'\n${code}`,
        [/const files = import\.meta\.glob.*\n/.exec(code)?.[0] ?? 'const files', ''],
        [/const recordings = .*\n/.exec(code)?.[0] ?? 'const recordings', 'const recordings = voices\n'],
        ['let playing: HTMLAudioElement | null', 'let playing: PackedVoice | null'],
        ['new Audio(file)', 'new PackedVoice(file)'],
      )
    }
    if (id.endsWith('src/save/save.ts')) return swap(code, ['localStorage.setItem(KEY,', 'localStorage.setItem(globalThis.saveKey ?? KEY,'])
  },
  transformIndexHtml: {
    order: 'pre',
    handler: (html) =>
      swap(
        html,
        ['/src/main.ts', '/tools/page/start.ts'],
        [', viewport-fit=cover', ''],
        ['</title>', '</title>\n    <meta name="claude:search" content="A 3D space game for children. Build a rocket, fly to the planets and moons, land, solve puzzles and find real photos. Spoken aloud, with a start menu that can jump ahead to every world." />'],
      ),
  },
})

const index = packVoices()
await build({
  root,
  base: './',
  logLevel: 'warn',
  plugins: [forPage(index)],
  build: { outDir: out, emptyOutDir: false, assetsDir: 'a', rollupOptions: { output: { assetFileNames: 'a/[name][extname]', entryFileNames: 'a/game.js' } } },
})
