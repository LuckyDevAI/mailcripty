import { describe, expect, it } from 'vitest';
import { resolveOwnedSender } from '../src/lib/sender-addresses.server';

function client(aliases: Array<{ address: string }> = [], active = true) {
  const rows: Record<string, unknown> = {
    profiles: { email: 'algeri.luca@mailcripty.com', mailcripty_address: 'algeri.luca@mailcripty.com' },
    user_aliases: active ? aliases : [], org_members: null,
  };
  return { from(table: string) {
    const chain = { select: () => chain, eq: () => chain, maybeSingle: async () => ({ data: rows[table], error: null }),
      then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data: rows[table], error: null }).then(resolve) };
    return chain;
  } } as unknown as Parameters<typeof resolveOwnedSender>[0];
}
describe('Mittenti gemelli autorizzati', () => {
  it('permette la variante europea del primario senza alterarne il prefisso', async () => {
    expect(await resolveOwnedSender(client(), 'owner', 'algeri.luca@mailcripty.eu')).toBe('algeri.luca@mailcripty.eu');
  });
  it('permette la variante europea di un solo alias attivo .com', async () => {
    expect(await resolveOwnedSender(client([{ address: 'segreteria@mailcripty.com' }]), 'owner', 'segreteria@mailcripty.eu')).toBe('segreteria@mailcripty.eu');
  });
  it('rifiuta alias disattivati anche sulla variante europea', async () => {
    await expect(resolveOwnedSender(client([{ address: 'segreteria@mailcripty.com' }], false), 'owner', 'segreteria@mailcripty.eu')).rejects.toThrow('Mittente non autorizzato');
  });
  it('rifiuta prefissi di altri account', async () => {
    await expect(resolveOwnedSender(client(), 'owner', 'other@mailcripty.eu')).rejects.toThrow('Mittente non autorizzato');
  });
});