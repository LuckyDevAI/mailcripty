import type { MyMailbox, OrgSummary } from '@/lib/org.functions'

/** Partition the existing mailbox list without changing ownership, order or status. */
export function groupCompanyMailboxes(mailboxes: MyMailbox[], organizations: OrgSummary[]) {
  const domainOwners = new Map<string, string>()
  const byOrganization = new Map<string, MyMailbox[]>()
  const unassigned: MyMailbox[] = []

  for (const organization of organizations) {
    byOrganization.set(organization.id, [])
    for (const domain of organization.domains) {
      domainOwners.set(domain.domain.trim().toLowerCase(), organization.id)
    }
  }

  for (const mailbox of mailboxes) {
    const domain = mailbox.address.slice(mailbox.address.lastIndexOf('@') + 1).trim().toLowerCase()
    const organizationId = domainOwners.get(domain)
    const group = organizationId ? byOrganization.get(organizationId) : undefined
    if (group) group.push(mailbox)
    else unassigned.push(mailbox)
  }

  return { byOrganization, unassigned }
}