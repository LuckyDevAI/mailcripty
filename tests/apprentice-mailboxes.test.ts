import { describe, expect, it } from 'vitest'

const url = process.env.APPRENTICE_TEST_URL
const key = process.env.APPRENTICE_TEST_KEY
const token = process.env.APPRENTICE_TEST_TOKEN
const prefixes = ['algeri1010', 'amministra', 'manager010', 'manager030', 'admin.dev.ai', 'info', 'support', 'social', 'user102030', 'algeri5050']

async function readRows(table: string, query: string): Promise<Array<Record<string, unknown>>> {
  if (!url || !key || !token) throw new Error('Sessione di verifica Apprentice mancante')
  const response = await fetch(`${url}/rest/v1/${table}?${query}`, {
    headers: { apikey: key, Authorization: `Bearer ${token}` },
  })
  expect(response.status).toBe(200)
  return response.json()
}

describe.skipIf(!url || !key || !token)('Indirizzi Apprentice nella cassetta del proprietario', () => {
  it.each(prefixes)('%s appartiene alla cassetta admin.dev.ai ed è attivo', async (prefix) => {
    const profiles = await readRows('profiles', 'select=id&email=eq.admin.dev.ai%40mailcripty.com')
    expect(profiles).toHaveLength(1)
    const address = `${prefix}@apprentice.technology`
    const aliases = await readRows('user_aliases', `select=address,user_id,is_active,org_domain_id&address=eq.${encodeURIComponent(address)}`)
    expect(aliases).toHaveLength(1)
    expect(aliases[0]?.address).toBe(address)
    expect(aliases[0]?.user_id).toBe(profiles[0]?.id)
    expect(aliases[0]?.is_active).toBe(true)
    const domains = await readRows('org_domains', 'select=id,status&domain=eq.apprentice.technology')
    expect(domains).toHaveLength(1)
    expect(domains[0]?.status).toBe('active')
    expect(aliases[0]?.org_domain_id).toBe(domains[0]?.id)
  })

  it('esistono esattamente i dieci prefissi richiesti, senza luca', async () => {
    const aliases = await readRows('user_aliases', 'select=address&address=like.*%40apprentice.technology')
    expect(aliases.map((a) => a.address).sort()).toEqual(prefixes.map((p) => `${p}@apprentice.technology`).sort())
    const members = await readRows('org_members', 'select=address&address=eq.luca%40apprentice.technology')
    expect(members).toHaveLength(0)
  })

  it('apprentice.technology e Fastiseasy rimangono aziende separate', async () => {
    const organizations = await readRows('organizations', 'select=id,name&name=in.(apprentice.technology,Fastiseasy)')
    expect(organizations).toHaveLength(2)
    const apprentice = organizations.find((o) => o.name === 'apprentice.technology')
    const fastiseasy = organizations.find((o) => o.name === 'Fastiseasy')
    expect(apprentice?.id).toBeTypeOf('string')
    expect(fastiseasy?.id).toBeTypeOf('string')
    expect(apprentice?.id).not.toBe(fastiseasy?.id)
  })
})