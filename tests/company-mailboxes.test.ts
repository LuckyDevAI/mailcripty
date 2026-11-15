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
    ],
  },
]

function mailbox(address: string, isActive = true): MyMailbox {
  return { id: address, address, isActive, primary: false, lastActivity: null, useCount: 0 }
}

describe('Caselle sotto la rispettiva azienda', () => {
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