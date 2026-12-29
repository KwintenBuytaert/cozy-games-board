import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// Writes sw.js at build time with the exact list of files to keep offline.
// The version is a hash of their contents, so each change triggers an update.
function offlineServiceWorker() {
  return {
    name: 'offline-service-worker',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const template = readFileSync('src/sw.js', 'utf8')
        const hash = createHash('sha256').update(template)

        const built = Object.values(bundle).filter((file) => !file.fileName.endsWith('.map'))
        for (const file of built) {
          hash.update(file.fileName).update(file.type === 'chunk' ? file.code : file.source)
        }

        const statics = readdirSync('public').filter((name) => !name.startsWith('.'))
        for (const name of statics) {
          hash.update(name).update(readFileSync(`public/${name}`))
        }

        const files = ['./', ...built.map((file) => file.fileName), ...statics].filter(
          (name) => name !== 'index.html',
        )
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: template
            .replace("'__VERSION__'", JSON.stringify(hash.digest('hex').slice(0, 12)))
            .replace("'__FILES__'", JSON.stringify(files)),
        })
      },
    },
  }
}

export default defineConfig({
  // Relative paths, so the app works under /cozy-games-board/ on GitHub Pages.
  base: './',
  plugins: [vue(),offlineServiceWorker()],
})
