import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Every file in public/, as paths relative to it. */
function publicFiles(dir: string, root = dir): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    return statSync(full).isDirectory() ? publicFiles(full, root) : [relative(root, full).split('\\').join('/')]
  })
}

/**
 * Writes sw.js at build time with the exact list of built files, so the
 * installed app can play offline. No extra dependency needed.
 */
function offlineServiceWorker(): Plugin {
  return {
    name: 'gadgetshub-offline-sw',
    apply: 'build',
    generateBundle(_options, bundle) {
      const built = Object.keys(bundle).filter((f) => !f.endsWith('.map'))
      // index.html is emitted after this hook runs, so it is listed explicitly.
      const files = [...new Set([...built, ...publicFiles('public'), 'index.html'])].sort()
      const assets = ['./', ...files.map((f) => `./${f}`)]
      const version = createHash('sha256').update(files.join('\n')).digest('hex').slice(0, 12)
      const source = readFileSync('src/pwa/sw-source.js', 'utf8')
        .replaceAll('__VERSION__', version)
        .replaceAll('__ASSETS__', JSON.stringify(assets, null, 2))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // Relative paths: the same build works at localhost, on GitHub Pages
  // (naveenkool786.github.io/gadgetshub/) or any other folder.
  base: './',
  plugins: [react(), offlineServiceWorker()],
  build: {
    // Phaser alone is ~1.2 MB; it is isolated in the lazy-loaded puzzle chunk.
    chunkSizeWarningLimit: 1500,
  },
})
