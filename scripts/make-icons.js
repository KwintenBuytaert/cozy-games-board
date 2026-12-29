// Makes the app icons for phones from `public/icon.svg`: `node scripts/make-icons.js`
// Draws them with the Chrome on this computer. Set CHROME to its path if it isn't found.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SIZES = [180, 192, 512]
const BACKGROUND = '#e6dcfa' // iPhones fill transparency with black, and Android cuts out a shape

const chrome = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((path) => path && existsSync(path))
if (!chrome) throw new Error('Chrome not found. Set CHROME to its path.')

const publicFile = (name) => fileURLToPath(new URL(`../public/${name}`, import.meta.url))
const logo = readFileSync(publicFile('icon.svg')).toString('base64')

// At 80% the whole fan stays inside the circle that Android never cuts off. The fan sits a bit high
// in its drawing, so the top margin is larger to center it.
const page = `<!doctype html>
  <body style="margin: 0; background: ${BACKGROUND}">
  <img src="data:image/svg+xml;base64,${logo}" style="display: block; width: 80%; margin: 15.2% 10% 0">`

const profile = mkdtempSync(join(tmpdir(), 'cozy-icons-')) // so an open Chrome isn't in the way
try {
  for (const size of SIZES) {
    const file = publicFile(`icon-${size}.png`)
    execFileSync(
      chrome,
      [
        '--headless',
        '--hide-scrollbars',
        `--user-data-dir=${profile}`,
        // Twice the size at half the scale, because Chrome draws nothing in a very small window.
        `--window-size=${size * 2},${size * 2}`,
        '--force-device-scale-factor=0.5',
        `--screenshot=${file}`,
        `data:text/html;base64,${Buffer.from(page).toString('base64')}`,
      ],
      { stdio: 'ignore' },
    )
    console.log(`icon-${size}.png: ${statSync(file).size} bytes`)
  }
} finally {
  rmSync(profile, { recursive: true, force: true })
}
