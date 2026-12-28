// Builds the echo demo for a private page: node tools/echo/build.mjs <new folder>
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { build } from 'vite'

const root = resolve(import.meta.dirname, '../..')
const out = resolve(process.argv[2])
const voice = join(root, 'src/narration/voice')
const index = {}
const sounds = []
let size = 0
for (const name of readdirSync(voice).filter((one) => /^ship-echo-.*\.mp3$/.test(one))) {
  const sound = readFileSync(join(voice, name))
  sounds.push(sound)
  index[name.slice(0, -4)] = ['1.mp3', size, (size += sound.length)]
}
mkdirSync(join(out, 'voices'), { recursive: true })
writeFileSync(join(out, 'voices/1.mp3'), Buffer.concat(sounds))

/** The same changes as in tools/page/build.mjs, and no prize at the end. */
const forPage = {
  name: 'for-page',
  enforce: 'pre',
  resolveId: (id) => (id === 'virtual:voice-packs' ? `\0${id}` : undefined),
  load: (id) => (id === '\0virtual:voice-packs' ? `export default ${JSON.stringify(index)}` : undefined),
  transform(code, id) {
    if (id.endsWith('minigames/prize.ts')) {
      return `import { el } from '../core/dom'
        import { go } from '../core/router'
        export const givePrize = (ui) => ui.append(el('section', { class: 'panel reward' }, el('h2', {}, 'You and your echo did it!'), el('button', { class: 'big go', onclick: () => go({ name: 'puzzle' }) }, 'Again!')))`
    }
    if (!id.endsWith('narration/narrator.ts')) return
    return `import { PackedVoice, voices } from '/tools/page/voices.ts'\n${code}`
      .replace(/const files = import\.meta\.glob.*\n/, '')
      .replace(/const recordings = .*\n/, 'const recordings = voices\n')
      .replace('let playing: HTMLAudioElement | null', 'let playing: PackedVoice | null')
      .replace('new Audio(file)', 'new PackedVoice(file)')
  },
}
await build({
  root: import.meta.dirname, base: './', logLevel: 'warn', plugins: [forPage],
  resolve: { alias: { '/tools/page/voices.ts': join(root, 'tools/page/voices.ts') } },
  build: { outDir: out, emptyOutDir: false, assetsDir: 'a', rollupOptions: { output: { assetFileNames: 'a/[name][extname]', entryFileNames: 'a/demo.js' } } },
})
