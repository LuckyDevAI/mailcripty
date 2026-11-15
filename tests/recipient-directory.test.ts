import { beforeEach, describe, expect, it, vi } from 'vitest';

const { rpc, activeAccount, callerId } = vi.hoisted(() => ({
  rpc: vi.fn(),
  activeAccount: { name: 'requireActiveAccount' },
  callerId: '083da989-e27f-482d-872e-41ef85e0fdf3',
}));

// Exercise the real handler while replacing only the transport and database.
vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => {
    let parse = (data: unknown) => data;
    let middleware: unknown[] = [];
    const builder = {
      middleware: (value: unknown[]) => { middleware = value; return builder; },
      inputValidator: (validator: typeof parse) => { parse = validator; return builder; },
      handler: (handler: (input: unknown) => unknown) => Object.assign(
        ({ data }: { data: unknown }) => handler({ data: parse(data), context: { userId: callerId } }),
        { middleware },
      ),
    };
    return builder;
  },
}));
vi.mock('../src/lib/active-account-middleware', () => ({ requireActiveAccount: activeAccount }));
vi.mock('../src/integrations/supabase/client.server', () => ({ supabaseAdmin: { rpc } }));

import { lookupRecipientAddress } from '../src/lib/directory.functions';

const publicKey = JSON.stringify({ kty: 'RSA', n: 'test-public-modulus', e: 'AQAB' });

beforeEach(() => rpc.mockReset());

describe('destinatari interni, incluso il proprio account', () => {
  it.each([
    ['indirizzo principale', 'admin.dev.ai@mailcripty.com'],
    ['alias personale', 'algeriluca@mailcripty.com'],
    ['alias gemello europeo', 'algeriluca@mailcripty.eu'],
    ['indirizzo principale europeo', 'admin.dev.ai@mailcripty.eu'],
    ['alias aziendale', 'admin.dev.ai@apprentice.technology'],
  ])('restituisce la chiave interna per il proprio %s', async (_label, address) => {
    rpc.mockResolvedValue({ data: [{ id: callerId, email: 'private-login@example.com', public_key_jwk: publicKey }], error: null });
    const result = await lookupRecipientAddress({ data: { address } });
    expect(result.recipient).toEqual({ id: callerId, email: address, public_key_jwk: publicKey });
    expect(rpc).toHaveBeenCalledWith('lookup_recipient', { _address: address });
  });

  it('mantiene il controllo di account attivo sullo stesso endpoint', () => {
    expect((lookupRecipientAddress as unknown as { middleware: unknown[] }).middleware).toEqual([activeAccount]);
  });

  it('mantiene interna la consegna a un altro account con chiave', async () => {
    rpc.mockResolvedValue({ data: [{ id: 'other-user', email: 'private-login@example.com', public_key_jwk: publicKey }], error: null });
    expect(await lookupRecipientAddress({ data: { address: 'other@mailcripty.eu' } })).toEqual({
      recipient: { id: 'other-user', email: 'other@mailcripty.eu', public_key_jwk: publicKey },
    });
  });

  it('non inventa una chiave per un indirizzo non registrato', async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    expect(await lookupRecipientAddress({ data: { address: 'external@example.com' } })).toEqual({ recipient: null });
  });

  it('non cifra con una chiave mancante', async () => {
    rpc.mockResolvedValue({ data: [{ id: callerId, public_key_jwk: null }], error: null });
    expect(await lookupRecipientAddress({ data: { address: 'algeriluca@mailcripty.com' } })).toEqual({ recipient: null });
  });

  it('non scambia un errore della directory per un destinatario esterno', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'Unavailable' } });
    await expect(lookupRecipientAddress({ data: { address: 'algeriluca@mailcripty.com' } })).rejects.toThrow('Ricerca destinatario non riuscita');
  });
});