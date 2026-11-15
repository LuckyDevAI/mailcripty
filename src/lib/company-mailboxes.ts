import type { MyMailbox, OrgSummary } from '@/lib/org.functions'

/** Partition the existing mailbox list without changing ownership, order or status. */
export function groupCompanyMailboxes(mailboxes: MyMailbox[], organizations: OrgSummary[]) {
  const domainOwners = new Map<string, { organizationId: string; domainId: string }>()
  const byOrganization = new Map<string, MyMailbox[]>()
  const byDomain = new Map<string, MyMailbox[]>()
  const unassigned: MyMailbox[] = []

  for (const organization of organizations) {
    byOrganization.set(organization.id, [])
    for (const domain of organization.domains) {
      domainOwners.set(domain.domain.trim().toLowerCase(), { organizationId: organization.id, domainId: domain.id })
      byDomain.set(domain.id, [])
    }
  }

  for (const mailbox of mailboxes) {
    const domain = mailbox.address.slice(mailbox.address.lastIndexOf('@') + 1).trim().toLowerCase()
    const owner = domainOwners.get(domain)
    const group = owner ? byOrganization.get(owner.organizationId) : undefined
    const domainGroup = owner ? byDomain.get(owner.domainId) : undefined
    if (group && domainGroup) {
      group.push(mailbox)
      domainGroup.push(mailbox)
    } else unassigned.push(mailbox)
  }

  return { byOrganization, byDomain, unassigned }
}