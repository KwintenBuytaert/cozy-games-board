// Fills the local Firebase with test accounts. Only ever talks to this computer.
// Pick one of these accounts in the sign-in window, or add a new one there.
const PROJECT = 'demo-cozy-games-board'
const AUTH = 'http://127.0.0.1:9099'
const FIRESTORE = 'http://127.0.0.1:8080'

const accounts = [
  { name: 'Ada Admin', email: 'ada@example.com', role: 'admin' },
  { name: 'Pip Player', email: 'pip@example.com', role: 'player' },
  { name: 'Wes Waiting', email: 'wes@example.com', role: 'pending' },
]

async function send(method, url, body) {
  const response = await fetch(url, {
    method,
    // 'owner' is the emulator's built-in way to skip the security rules.
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`${method} ${url}: ${response.status} ${await response.text()}`)
  return response.json()
}

for (const { name, email, role } of accounts) {
  const googleId = JSON.stringify({ sub: email, email, email_verified: true, name })
  const { localId } = await send(
    'POST',
    `${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=local`,
    {
      requestUri: 'http://localhost',
      returnSecureToken: true,
      postBody: new URLSearchParams({ id_token: googleId, providerId: 'google.com' }).toString(),
    },
  )
  await send(
    'PATCH',
    `${FIRESTORE}/v1/projects/${PROJECT}/databases/(default)/documents/members/${localId}`,
    {
      fields: {
        name: { stringValue: name },
        email: { stringValue: email },
        role: { stringValue: role },
        createdAt: { timestampValue: new Date().toISOString() },
      },
    },
  )
}

console.log(`Test accounts: ${accounts.map((account) => account.name).join(', ')}`)
