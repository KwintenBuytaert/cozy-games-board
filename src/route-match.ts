/** Splits a URL hash such as '#/spelers/12?sorteer=naam'. */
export function parseHash(hash: string) {
  const [path, query = ''] = hash.replace(/^#/, '').split(/\?(.*)/s)
  return {
    path: path.replace(/\/+$/, '') || '/',
    query: Object.fromEntries(new URLSearchParams(query)) as Record<string, string>,
  }
}

/** The parameters if the path fits a pattern such as '/spelers/:id', otherwise undefined. */
export function matchPath(pattern: string, path: string) {
  const expected = pattern.split('/')
  const actual = path.split('/')
  if (expected.length !== actual.length) return undefined

  const params: Record<string, string> = {}
  for (const [index, part] of expected.entries()) {
    if (part.startsWith(':')) {
      const value = decode(actual[index])
      if (!value) return undefined
      params[part.slice(1)] = value
    } else if (part !== actual[index]) {
      return undefined
    }
  }
  return params
}

/** The first route that fits, so '/spelers/nieuw' has to come before '/spelers/:id'. */
export function findRoute<T extends { path: string }>(routes: T[], path: string) {
  for (const route of routes) {
    const params = matchPath(route.path, path)
    if (params) return { route, params }
  }
  return undefined
}

/** The path itself or the nearest one above it: '/spelers' for '/spelers/12'. */
export function closestPath(paths: string[], path: string): string | undefined {
  return paths
    .filter((candidate) => path === candidate || path.startsWith(`${candidate}/`))
    .sort((a, b) => b.length - a.length)[0]
}

function decode(part: string) {
  try {
    return decodeURIComponent(part)
  } catch {
    return '' // A broken address, such as '%E0%'.
  }
}
