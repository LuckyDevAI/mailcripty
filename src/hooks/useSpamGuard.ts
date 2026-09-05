import { useCallback, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useServerFn } from '@tanstack/react-start'
import { getClientSpamRules } from '@/lib/spam-guard.functions'
import { createRateLimiter, evaluateOutgoing, type GuardResult } from '@/lib/spam-guard'

/**
 * Filtro antispam del compositore: regole aggiornabili dal database,
 * campo honeypot e limite di invii ravvicinati.
 */
export function useSpamGuard(options?: { maxSends?: number; windowMs?: number }) {
  const fetchRules = useServerFn(getClientSpamRules)
  const [honeypot, setHoneypot] = useState('')

  const { data } = useQuery({
    queryKey: ['spam-guard-rules'],
    queryFn: () => fetchRules(),
    staleTime: 15 * 60 * 1000,
    retry: false,
  })

  const limiter = useRef(
    createRateLimiter(options?.maxSends ?? 5, options?.windowMs ?? 60_000),
  ).current

  const evaluate = useCallback(
    (input: { to: string; subject: string; body: string }): GuardResult =>
      evaluateOutgoing({ ...input, honeypot, rules: data?.rules ?? [] }),
    [honeypot, data],
  )

  const honeypotProps = useMemo(
    () => ({
      name: 'company_website',
      value: honeypot,
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => setHoneypot(e.target.value),
      tabIndex: -1,
      autoComplete: 'off' as const,
      'aria-hidden': true,
      className: 'absolute left-[-9999px] size-0 opacity-0',
    }),
    [honeypot],
  )

  return {
    evaluate,
    honeypotProps,
    rulesCount: data?.rules.length ?? 0,
    checkRate: () => limiter.check(),
    recordSend: () => limiter.record(),
    reset: () => setHoneypot(''),
  }
}
