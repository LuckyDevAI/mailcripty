import { describe, expect, it } from 'vitest'
import { groupCompanyMailboxes } from '../src/lib/company-mailboxes'
import type { MyMailbox, OrgSummary } from '../src/lib/org.functions'

const organizations: OrgSummary[] = [
  {
    id: 'apprentice', name: 'apprentice.technology', status: 'active', myRole: 'org_admin', members: [],
    domains: [{ id: 'apprentice-domain', domain: 'apprentice.technology', status: 'active', verified_at: null }],
  },
  {
    id: 'fastiseasy', name: 'Fastiseasy', status: 'active', myRole: 'org_admin', members: [],
    domains: [
      { id: 'fastiseasy-domain', domain: 'fastiseasy.com', status: 'active', verified_at: null },
      { id: 'fastiseasy-second', domain: 'fastiseasy.eu', status: 'suspended', verified_at: null },
      { id: 'toptickets-domain', domain: 'toptickets.store', status: 'active', verified_at: null },
      { id: 'evertwin-domain', domain: 'evertwin.ai', status: 'active', verified_at: null },
    ],
  },
]

function mailbox(address: string, isActive = true): MyMailbox {
  return { id: address, address, isActive, primary: false, lastActivity: null, useCount: 0 }
}

describe('Caselle sotto la rispettiva azienda', () => {
  it('separa le 1, 4 e 4 caselle dei tre domini Fastiseasy e le 10 di Apprentice', () => {
    const fastiseasy = [mailbox('info@fastiseasy.com', false)]
    const toptickets = ['admin.dev.ai', 'support', 'info', 'amministrazione'].map(prefix => mailbox(`${prefix}@toptickets.store`))
    const evertwin = ['amministra', 'admin.dev.ai', 'info', 'support'].map(prefix => mailbox(`${prefix}@evertwin.ai`))
    const apprentice = ['algeri1010', 'amministra', 'manager010', 'manager030', 'admin.dev.ai', 'info', 'support', 'social', 'user102030', 'algeri5050'].map(prefix => mailbox(`${prefix}@apprentice.technology`))
    const personal = mailbox('admin.dev.ai@mailcripty.com')
    const groups = groupCompanyMailboxes([...toptickets, ...apprentice, ...evertwin, ...fastiseasy, personal], organizations)

    expect(groups.byDomain.get('fastiseasy-domain')).toEqual(fastiseasy)
    expect(groups.byDomain.get('toptickets-domain')).toEqual(toptickets)
    expect(groups.byDomain.get('evertwin-domain')).toEqual(evertwin)
    expect(groups.byDomain.get('apprentice-domain')).toEqual(apprentice)
    expect(groups.byOrganization.get('fastiseasy')).toHaveLength(9)
    expect(groups.byOrganization.get('apprentice')).toHaveLength(10)
    expect(groups.byDomain.get('fastiseasy-domain')?.[0]?.isActive).toBe(false)
    expect([...groups.byDomain.values()].flat()).toHaveLength(19)
    expect(groups.unassigned).toEqual([personal])
  })

  it('mantiene un gruppo vuoto per un dominio senza caselle', () => {
    const groups = groupCompanyMailboxes([mailbox('info@fastiseasy.com')], organizations)
    expect(groups.byDomain.has('fastiseasy-second')).toBe(true)
    expect(groups.byDomain.get('fastiseasy-second')).toEqual([])
  })

  it('associa il dominio esatto ignorando maiuscole e conserva ordine e stato', () => {
    const boxes = [mailbox('support@FASTISEASY.EU', false), mailbox('info@fastiseasy.eu')]
    const groups = groupCompanyMailboxes([...boxes, mailbox('info@sub.fastiseasy.eu')], organizations)
    expect(groups.byDomain.get('fastiseasy-second')).toEqual(boxes)
    expect(groups.byDomain.get('fastiseasy-domain')).toEqual([])
    expect(groups.unassigned.map(box => box.address)).toEqual(['info@sub.fastiseasy.eu'])
  })

  it('separa gli indirizzi Apprentice dagli indirizzi Fastiseasy', () => {
    const groups = groupCompanyMailboxes([
      mailbox('info@apprentice.technology'), mailbox('luca@fastiseasy.com'), mailbox('support@apprentice.technology'),
    ], organizations)
    expect(groups.byOrganization.get('apprentice')?.map(box => box.address)).toEqual([
      'info@apprentice.technology', 'support@apprentice.technology',
    ])
    expect(groups.byOrganization.get('fastiseasy')?.map(box => box.address)).toEqual(['luca@fastiseasy.com'])
    expect(groups.unassigned).toEqual([])
  })

  it('mantiene personali entrambe le identità MailCripty, anche con un nome simile all’azienda', () => {
    const personal = [mailbox('apprentice.technology@mailcripty.com'), mailbox('apprentice.technology@mailcripty.eu')]
    const groups = groupCompanyMailboxes(personal, organizations)
    expect(groups.unassigned).toEqual(personal)
    expect(groups.byOrganization.get('apprentice')).toEqual([])
  })

  it('include tutti i domini della stessa azienda e conserva le caselle disattivate', () => {
    const boxes = [mailbox('support@fastiseasy.eu', false), mailbox('info@FASTISEASY.COM')]
    expect(groupCompanyMailboxes(boxes, organizations).byOrganization.get('fastiseasy')).toEqual(boxes)
  })

  it('non perde né duplica indirizzi sconosciuti o domini simili', () => {
    const boxes = [mailbox('info@other.it'), mailbox('info@sub.fastiseasy.com'), mailbox('info@notfastiseasy.com')]
    const groups = groupCompanyMailboxes(boxes, organizations)
    expect(groups.unassigned).toEqual(boxes)
    expect([...groups.byOrganization.values()].flat()).toEqual([])
  })
})