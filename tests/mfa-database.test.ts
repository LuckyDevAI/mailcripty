import { describe, expect, it } from 'vitest'

// Run against a temporary enrolled test account. Never put tokens in fixtures or output.
const url = process.env.MFA_TEST_URL
const key = process.env.MFA_TEST_KEY
const aal1 = process.env.MFA_TEST_AAL1
const aal2 = process.env.MFA_TEST_AAL2
const nonMfa = process.env.MFA_TEST_NON_MFA
const userId = process.env.MFA_TEST_USER_ID
const enabled = Boolean(url && key && aal1 && aal2 && userId)

async function request(path: string, token: string | undefined, body?: object) {
  if (!url || !key || !token) throw new Error('Missing isolated MFA test session')
  return fetch(`${url}/rest/v1/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { apikey: key, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
}

describe.skipIf(!enabled)('MFA obbligatorio sul database reale', () => {
  it('una sessione AAL1 non supera il controllo quando il fattore è verificato', async () => {
    const response = await request('rpc/is_mfa_session_verified', aal1, {})
    expect(response.status).toBe(200)
    expect(await response.json()).toBe(false)
  })
  it('una sessione AAL1 non può leggere il proprio profilo', async () => {
    const response = await request('profiles?select=id', aal1)
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual([])
  })
  it('una sessione AAL1 non può creare contatti', async () => {
    const response = await request('contacts', aal1, { user_id: userId, display_name: 'MFA blocked probe', address: 'mfa-probe@example.invalid' })
    expect(response.status).toBe(403)
  })
  it('il codice verificato concede il controllo AAL2', async () => {
    const response = await request('rpc/is_mfa_session_verified', aal2, {})
    expect(response.status).toBe(200)
    expect(await response.json()).toBe(true)
  })
  it('dopo il codice il proprietario può rileggere il proprio profilo', async () => {
    const response = await request('profiles?select=id', aal2)
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual([{ id: userId }])
  })
})

describe.skipIf(!url || !key || !nonMfa || !userId)('Account senza secondo fattore', () => {
  it('la sessione AAL1 resta autorizzata senza fattori verificati', async () => {
    const check = await request('rpc/is_mfa_session_verified', nonMfa, {})
    expect(check.status).toBe(200)
    expect(await check.json()).toBe(true)
    const profile = await request('profiles?select=id', nonMfa)
    expect(profile.status).toBe(200)
    expect(await profile.json()).toEqual([{ id: userId }])
  })
})