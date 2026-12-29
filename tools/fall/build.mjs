// Builds the demo of the falling duck for a private page: node tools/fall/build.mjs <new folder>
import { resolve } from 'node:path'
import { build } from 'vite'

/** Its lines have no recordings yet, so none are packed, and the browser reads them. */
const noRecordings = {
  name: 'no-recordings',
  enforce: 'pre',
  transform: (code, id) => (id.endsWith('narration/narrator.ts') ? code.replace(/import\.meta\.glob.*\n/, '{}\n') : undefined),
}
await build({
  root: import.meta.dirname, base: './', logLevel: 'warn', plugins: [noRecordings],
  build: { outDir: resolve(process.argv[2]), chunkSizeWarningLimit: 1000, assetsDir: 'a', rollupOptions: { output: { assetFileNames: 'a/[name][extname]', entryFileNames: 'a/demo.js' } } },
})
