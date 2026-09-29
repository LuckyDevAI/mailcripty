import React from 'react'
import { splitLinks } from '@/lib/mail-links'

const linkStyle: React.CSSProperties = {
  color: '#0b3d91',
  textDecoration: 'underline',
  wordBreak: 'break-word' as const,
}

/**
 * Rende cliccabili, in un template email, sia i link https://... sia i domini
 * scritti a secco (es. mailcripty.com), senza eseguire alcun HTML del mittente.
 */
export function Linkified({ text }: { text: string }) {
  if (!text) return null
  return (
    <>
      {splitLinks(text).map((segment, i) =>
        segment.href ? (
          <a key={i} href={segment.href} style={linkStyle}>
            {segment.text}
          </a>
        ) : (
          <React.Fragment key={i}>{segment.text}</React.Fragment>
        ),
      )}
    </>
  )
}
