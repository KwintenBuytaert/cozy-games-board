import { onScopeDispose } from 'vue'

/**
 * Keeps the height of the on-screen keyboard in the CSS variable --keyboard, because it covers the
 * bottom of the page instead of making it smaller. `.bottom-action` uses it to stay above it. Call it
 * while a page is set up; it stops together with that page.
 */
export function followKeyboard() {
  const view = window.visualViewport
  if (!view) return
  const root = document.documentElement

  function measure() {
    // Zooming in makes the visible part smaller too.
    const covered = view!.scale > 1 ? 0 : root.clientHeight - view!.height - view!.offsetTop
    root.style.setProperty('--keyboard', `${Math.max(0, Math.round(covered))}px`)
  }

  measure()
  view.addEventListener('resize', measure)
  view.addEventListener('scroll', measure)
  onScopeDispose(() => {
    view.removeEventListener('resize', measure)
    view.removeEventListener('scroll', measure)
    root.style.removeProperty('--keyboard')
  })
}
