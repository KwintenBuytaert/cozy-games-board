import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { COLORS } from '../../src/theme.ts'

const css = readFileSync(new URL('../../src/app.css', import.meta.url), 'utf8')

/** The colors in the first block with this selector, as { name: [light, dark] }. */
function colorsOf(selector) {
  const start = css.indexOf(`${selector} {`)
  assert.notEqual(start, -1, `${selector} is missing in app.css`)
  const block = css.slice(start, css.indexOf('}', start))
  const colors = block.matchAll(/--([\w-]+): light-dark\((#[\da-f]{6}), (#[\da-f]{6})\)/g)
  return Object.fromEntries([...colors].map(([, name, light, dark]) => [name, [light, dark]]))
}

// The formulas of WCAG 2.
function luminance(hex) {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const part = parseInt(hex.slice(start, start + 2), 16) / 255
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function contrast(one, other) {
  const [dark, light] = [luminance(one), luminance(other)].sort((a, b) => a - b)
  return (light + 0.05) / (dark + 0.05)
}

const BEHIND = ['bg', 'surface', 'soft']
// [color, what is behind it, at least]. The border of a button counts when its fill is too close.
const PAIRS = [
  ['text', BEHIND, 7],
  ['muted', BEHIND, 4.5],
  ['accent', BEHIND, 4.5],
  ['error', BEHIND, 4.5],
  ['on-fill', ['fill'], 4.5],
  ['on-second', ['second'], 4.5],
  ['fill-edge', ['bg', 'surface'], 3],
  ['edge', BEHIND, 3],
  ['selected', BEHIND, 3],
]

for (const color of COLORS) {
  test(`${color} has enough contrast in light and dark`, () => {
    const colors = { ...colorsOf(':root'), ...colorsOf(`[data-color='${color}']`) }
    ;['light', 'dark'].forEach((mode, index) => {
      for (const [front, backs, least] of PAIRS) {
        for (const back of backs) {
          assert.ok(colors[front] && colors[back], `--${front} or --${back} is missing`)
          const ratio = contrast(colors[front][index], colors[back][index])
          assert.ok(
            ratio >= least,
            `${mode}: --${front} on --${back} is ${ratio.toFixed(2)}, not ${least}`,
          )
        }
      }
    })
  })
}
