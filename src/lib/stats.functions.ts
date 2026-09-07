import { createServerFn } from '@tanstack/react-start'
import { requireActiveAccount } from '@/lib/active-account-middleware'

export type PlatformStats = {
  messages: {
    total: number
    inbound: number
    outbound: number
    encrypted: number
    plain: number
    spam: number
    unread: number
    deleted: number
    last30d: number
    last7d: number
    bytes: number
  }
  attachments: { count: number; bytes: number }
  users: { total: number; new30d: number }
  plans: Record<string, number>
  quotaBytes: number
  topSenders: { email: string; n: number }[]
  generatedAt: string
}

/** Statistiche complessive della piattaforma (solo amministratori). */
export const getPlatformStats = createServerFn({ method: 'GET' })
  .middleware([requireActiveAccount])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as unknown as { supabase: any; userId: string }

    const { data: isAdmin } = await supabase.rpc('has_role', {
      _user_id: userId,
      _role: 'admin',
    })
    if (!isAdmin) throw new Error('Accesso riservato agli amministratori')

    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { data, error } = await supabaseAdmin.rpc('admin_platform_stats' as never, {
      _requester: userId,
    } as never)
    if (error) throw new Error(error.message)
    return data as unknown as PlatformStats
  })
