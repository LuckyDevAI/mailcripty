import { createServerFn } from '@tanstack/react-start'
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware'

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
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context
    const { data, error } = await supabase.rpc('admin_platform_stats' as never)
    if (error) throw new Error(error.message)
    return data as unknown as PlatformStats
  })
