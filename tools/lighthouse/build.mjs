/** Builds the lighthouse demo for a private page: node tools/lighthouse/build.mjs <new folder> */
import { resolve } from 'node:path'
import { build } from 'vite'

const noVoices = {
  name: 'no-voices',
  enforce: 'pre',
  transform: (code, id) => (id.endsWith('narration/narrator.ts') ? code.replace(/const files = import\.meta\.glob.*\n/, 'const files: Record<string, string> = {}\n') : undefined),
}
await build({
  root: import.meta.dirname,
  base: './',
  logLevel: 'warn',
  plugins: [noVoices],
  build: { outDir: resolve(process.argv[2]), emptyOutDir: true, assetsDir: 'a', rollupOptions: { output: { assetFileNames: 'a/[name][extname]', entryFileNames: 'a/demo.js' } } },
})
