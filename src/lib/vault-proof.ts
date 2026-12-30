import { toast } from 'sonner'
import { beginVaultUnlock, completeVaultUnlock, endVaultUnlock } from '@/lib/vault-proof.functions'

async function attempt(privateKey: CryptoKey): Promise<boolean> {
  const { challenge } = await beginVaultUnlock()
  if (!challenge) return false
  const bytes = Uint8Array.from(atob(challenge), (c) => c.charCodeAt(0))
  const answer = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, privateKey, bytes))
  return (await completeVaultUnlock({ data: { answer } })).ok
}

/** Dimostra al server che la cassetta è aperta. Non lancia: la chiave locale resta valida. */
export async function proveVaultUnlock(privateKey: CryptoKey): Promise<boolean> {
  for (let i = 0; i < 2; i++) {
    try {
      if (await attempt(privateKey)) return true
    } catch (e) {
      console.warn('Prova di sblocco non riuscita', e)
    }
  }
  toast.error('Sblocco non confermato dal server', {
    description: 'Alcune email potrebbero non comparire. Controlla la connessione e ricarica la pagina.',
  })
  return false
}

/** Chiude lo sblocco anche sul server. */
export async function revokeVaultUnlock(): Promise<void> {
  try {
    await endVaultUnlock()
  } catch (e) {
    console.warn('Blocco sul server non riuscito', e)
  }
}
