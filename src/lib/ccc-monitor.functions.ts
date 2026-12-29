import { createServerFn } from '@tanstack/react-start'
import { requireActiveAccount } from './active-account-middleware'

export const getCccNews = createServerFn({ method: 'GET' })
  .middleware([requireActiveAccount])
  .handler(async ({ context }) => {
    const { data: admin, error: roleError } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' })
    if (roleError || !admin) throw new Error('Accesso riservato agli amministratori')
    const [state, news] = await Promise.all([
      context.supabase.from('ccc_monitor_state').select('last_checked_at, last_new_count, last_error, initialized_at').eq('id', true).single(),
      context.supabase.from('ccc_news').select('url, title, description, published_at, discovered_at').eq('is_new', true).order('discovered_at', { ascending: false }).order('url').limit(50),
    ])
    if (state.error || news.error) throw new Error('Riepilogo CCC non disponibile')
    return { state: state.data, news: news.data ?? [] }
  })
