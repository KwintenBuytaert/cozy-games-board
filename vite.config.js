import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv } from 'vite'

const FIREBASE_VARIABLES = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
]

// Stops the build, and so the deploy, instead of publishing an app that can't sign in.
function requireFirebaseVariables(mode) {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const missing = FIREBASE_VARIABLES.filter((name) => !env[name])
  if (missing.length > 0) {
    throw new Error(
      `Missing Firebase settings: ${missing.join(', ')}. ` +
        'Set them in .env.local, or as repository variables on GitHub.',
    )
  }
}

// All files in public/, including those in subfolders, as URL paths.
function publicFiles() {
  return readdirSync('public', { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => `${entry.parentPath}/${entry.name}`.replaceAll('\\', '/').slice('public/'.length))
    .sort()
}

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

        const statics = publicFiles()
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

export default defineConfig(({ command, mode, isPreview }) => {
  if (command === 'build' && !isPreview) requireFirebaseVariables(mode)

  return {
    // Relative paths, so the app works under /cozy-games-board/ on GitHub Pages.
    base: './',
    build: {
      // Firebase is most of the bundle. It is cached offline after the first visit.
      chunkSizeWarningLimit: 1000,
      // The first versions with light-dark(). For older ones the build would replace it with
      // something that no longer follows `color-scheme` set from the page.
      cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5', 'ios17.5'],
    },
    plugins: [vue(), offlineServiceWorker()],
  }
})
