export async function postAccountAction(action, credentials) {
  const tokenResponse = await fetch('/api/auth/token', { cache: 'no-store' })
  if (!tokenResponse.ok) {
    throw new Error('Could not start a secure account request.')
  }

  // Get a request token for the identity in the browser's current session.
  const { requestToken } = await tokenResponse.json()
  const headers = { 'X-CSRF-TOKEN': requestToken }
  if (credentials) {
    headers['Content-Type'] = 'application/json'
  }

  return fetch(`/api/auth/${action}`, {
    method: 'POST',
    headers,
    body: credentials ? JSON.stringify(credentials) : undefined
  })
}
