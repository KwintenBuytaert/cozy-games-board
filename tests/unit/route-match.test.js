import assert from 'node:assert/strict'
import { test } from 'node:test'
import { closestPath, findRoute, matchPath, parseHash } from '../../src/route-match.ts'

test('splits the hash in a path and a query', () => {
  assert.deepEqual(parseHash(''), { path: '/', query: {} })
  assert.deepEqual(parseHash('#/'), { path: '/', query: {} })
  assert.deepEqual(parseHash('#/spelers/'), { path: '/spelers', query: {} })
  assert.deepEqual(parseHash('#/klassement?spel=a%20b&op=winst'), {
    path: '/klassement',
    query: { spel: 'a b', op: 'winst' },
  })
  assert.deepEqual(parseHash('#/?zoek=wat?'), { path: '/', query: { zoek: 'wat?' } })
})

test('matches fixed paths', () => {
  assert.deepEqual(matchPath('/', '/'), {})
  assert.deepEqual(matchPath('/spelers', '/spelers'), {})
  assert.equal(matchPath('/spelers', '/spellen'), undefined)
  assert.equal(matchPath('/spelers', '/spelers/12'), undefined)
})

test('reads and decodes parameters', () => {
  assert.deepEqual(matchPath('/spelers/:id', '/spelers/12'), { id: '12' })
  assert.deepEqual(matchPath('/spelers/:id/bewerken', '/spelers/a%2Fb/bewerken'), { id: 'a/b' })
  assert.deepEqual(matchPath('/spelers/:id', '/spelers/Zo%C3%AB'), { id: 'Zoë' })
  assert.equal(matchPath('/spelers/:id', '/spelers/'), undefined)
  assert.equal(matchPath('/spelers/:id', '/spelers/%E0%'), undefined)
})

test('takes the first route that fits', () => {
  const routes = [{ path: '/' }, { path: '/spelers/nieuw' }, { path: '/spelers/:id' }]
  assert.equal(findRoute(routes, '/').route, routes[0])
  assert.equal(findRoute(routes, '/spelers/nieuw').route, routes[1])
  assert.deepEqual(findRoute(routes, '/spelers/12'), { route: routes[2], params: { id: '12' } })
  assert.equal(findRoute(routes, '/onbekend'), undefined)
})

test('finds the closest path above a page', () => {
  const paths = ['/', '/spelers', '/spelers/12']
  assert.equal(closestPath(paths, '/'), '/')
  assert.equal(closestPath(paths, '/spelers/3/bewerken'), '/spelers')
  assert.equal(closestPath(paths, '/spelers/12/bewerken'), '/spelers/12')
  assert.equal(closestPath(paths, '/spelers/123'), '/spelers')
  assert.equal(closestPath(paths, '/spellen'), undefined)
})
