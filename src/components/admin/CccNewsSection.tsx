import { useServerFn } from '@tanstack/react-start'
import { useQuery } from '@tanstack/react-query'
import { getCccNews } from '@/lib/ccc-monitor.functions'
import { Button } from '@/components/ui/button'

export function CccNewsSection() {
  const load = useServerFn(getCccNews)
  const { data, isPending, isError, refetch, isFetching } = useQuery({ queryKey: ['admin', 'ccc-news'], queryFn: () => load() })
  return <section className="mt-8 panel p-5" aria-label="Novità CCC">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-lg font-semibold">Novità CCC · Chaos Computer Club</h2>
      <Button variant="secondary" size="sm" disabled={isFetching} onClick={() => void refetch()}>Aggiorna riepilogo CCC</Button>
    </div>
    <p className="mt-2 text-sm text-muted-foreground">Controllo automatico ogni giovedì alle 08:15 UTC (09:15 in Italia, 10:15 con ora legale), con qualche secondo di scarto. Nessuna email: le nuove notizie compaiono solo qui.</p>
    {isPending && <p className="mt-3" role="status">Carico le novità CCC…</p>}
    {isError && <p className="mt-3" role="alert">Riepilogo non disponibile. Riprova con Aggiorna riepilogo CCC.</p>}
    {data && <>
      <p className="mt-3 text-sm">Ultimo controllo riuscito: {data.state.last_checked_at ? new Date(data.state.last_checked_at).toLocaleString('it-IT', { timeZone: 'Europe/Rome' }) : 'in attesa del primo controllo'} · Nuove notizie nell’ultimo controllo: {data.state.last_new_count}</p>
      {data.state.last_error && <p className="mt-2 text-sm text-destructive" role="alert">{data.state.last_error}</p>}
      {!data.news.length && <p className="mt-3 text-sm text-muted-foreground">Nessuna nuova notizia dall’attivazione del monitoraggio. Le notizie già presenti sono escluse dal riepilogo.</p>}
      {data.news.length > 0 && <><p className="mt-2 text-xs text-muted-foreground">Ultime 50 novità dall’attivazione. Titoli e descrizioni originali del CCC.</p><ul className="mt-4 space-y-4">{data.news.map(item => <li key={item.url} className="min-w-0 border-t border-border pt-3">
        <a href={item.url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline break-words">{item.title}</a>
        {item.published_at && <p className="mt-1 text-xs text-muted-foreground">{new Date(item.published_at).toLocaleDateString('it-IT')}</p>}
        <p className="mt-1 text-sm break-words">{item.description}</p>
      </li>)}</ul></>}
    </>}
  </section>
}
