/** Both the server guard and the browser use the database's caller-only check. */
export interface MfaSessionClient {
  rpc(name: 'is_mfa_session_verified'): PromiseLike<{ data: unknown; error: unknown }>
}

export async function isMfaSessionVerified(client: MfaSessionClient): Promise<boolean> {
  const { data, error } = await client.rpc('is_mfa_session_verified')
  if (error || typeof data !== 'boolean') throw new Error('Impossibile verificare il secondo fattore')
  return data
}

export async function assertMfaSession(client: MfaSessionClient): Promise<void> {
  if (!(await isMfaSessionVerified(client))) {
    throw new Error('MFA_REQUIRED: completa la verifica in due passaggi')
  }
}