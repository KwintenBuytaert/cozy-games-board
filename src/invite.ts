/** The page of an invitation. The code is the secret part: everyone approved can know a session's ID. */
export function invitePath(sessionId: string, code: string) {
  return `/uitnodiging/${encodeURIComponent(sessionId)}/${encodeURIComponent(code)}`
}

/** The link to send to someone. `address` is that of any page of the app. */
export function inviteLink(address: string, sessionId: string, code: string) {
  const url = new URL(address)
  url.search = ''
  url.hash = invitePath(sessionId, code)
  return url.href
}
