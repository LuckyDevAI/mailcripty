import { beforeEach, describe, expect, it, vi } from 'vitest';

const callerId = '083da989-e27f-482d-872e-41ef85e0fdf3';
const otherId = '746cb172-e401-44c4-9fee-f85d05faefb9';

const state = vi.hoisted(() => ({
  message: null as { id: string; sender_email: string; recipient_id: string | null } | null,
  previousReports: [] as { id: string }[],
  insertFails: false,
  isAdmin: true,
  userUpdates: [] as unknown[],
  adminInserts: [] as { table: string; row: unknown }[],
  adminUpserts: [] as { table: string; row: unknown }[],
  applied: [] as unknown[],
}));

// Catena minima: ogni metodo restituisce la catena, l'attesa restituisce `result`.
function chain(result: unknown, hooks: Record<string, (arg: unknown) => void> = {}) {
  const c: Record<string, unknown> = {};
  for (const name of ['select', 'eq', 'limit', 'update', 'insert', 'upsert', 'is']) {
    c[name] = (arg: unknown) => { hooks[name]?.(arg); return c; };
  }
  c['maybeSingle'] = async () => result;
  c['then'] = (resolve: (v: unknown) => unknown) => Promise.resolve(result).then(resolve);
  return c;
}

const supabase = {
  rpc: async () => ({ data: state.isAdmin }),
  from: (table: string) =>
    table === 'messages'
      ? chain({ data: state.message, error: null }, { update: (row) => state.userUpdates.push(row) })
      : chain({ data: null, error: null }),
};
const supabaseAdmin = {
  from: (table: string) => {
    let inserted = false;
    const c = chain(
      table === 'spam_feedback' ? { data: state.previousReports, error: null } : { data: null, error: null },
      {
        insert: (row) => { inserted = true; state.adminInserts.push({ table, row }); },
        upsert: (row) => state.adminUpserts.push({ table, row }),
      },
    );
    c['maybeSingle'] = async () => table === 'spam_feedback' && inserted
      ? { data: state.insertFails ? null : { id: 'f1' }, error: null }
      : { data: null, error: null };
    return c;
  },
};

vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => {
    let parse = (data: unknown) => data;
    const builder = {
      middleware: () => builder,
      inputValidator: (validator: typeof parse) => { parse = validator; return builder; },
      handler: (handler: (input: unknown) => unknown) =>
        ({ data }: { data: unknown }) => handler({ data: parse(data), context: { userId: callerId, supabase } }),
    };
    return builder;
  },
}));
vi.mock('../src/lib/active-account-middleware', () => ({ requireActiveAccount: {} }));
vi.mock('../src/integrations/supabase/client.server', () => ({ supabaseAdmin }));
vi.mock('../src/lib/spam-feedback.server', () => ({
  applyFeedback: async (p: unknown) => { state.applied.push(p); return { aiDone: true }; },
}));

import { reportSpam } from '../src/lib/spam.functions';
import { adminSetPlan } from '../src/lib/admin-users.functions';

const call = <T,>(fn: unknown, data: T) => (fn as (i: { data: T }) => Promise<unknown>)({ data });

beforeEach(() => {
  state.message = null;
  state.previousReports = [];
  state.insertFails = false;
  state.isAdmin = true;
  state.userUpdates = [];
  state.adminInserts = [];
  state.adminUpserts = [];
  state.applied = [];
});

describe('segnalazione spam', () => {
  it('rifiuta chi non ha ricevuto il messaggio e non tocca la reputazione', async () => {
    state.message = { id: 'm1', sender_email: 'a@example.com', recipient_id: otherId };
    await expect(call(reportSpam, { messageId: 'm1' })).rejects.toThrow('Messaggio non trovato');
    expect(state.applied).toEqual([]);
    expect(state.userUpdates).toEqual([]);
  });
  it('una segnalazione resta in attesa e non cambia il filtro degli altri', async () => {
    state.message = { id: 'm1', sender_email: 'a@example.com', recipient_id: callerId };
    await call(reportSpam, { messageId: 'm1' });
    expect(state.applied).toEqual([]);
    expect(state.adminInserts).toHaveLength(1);
    expect(state.adminInserts[0]!.row).toMatchObject({ review_status: 'pending' });
  });
  it('una segnalazione ripetuta dello stesso messaggio non conta di nuovo', async () => {
    state.message = { id: 'm1', sender_email: 'a@example.com', recipient_id: callerId };
    state.previousReports = [{ id: 'f1' }];
    await call(reportSpam, { messageId: 'm1' });
    expect(state.applied).toEqual([]);
    expect(state.adminInserts).toEqual([]);
  });
});

it('un inserimento rifiutato per duplicazione simultanea non insegna di nuovo', async () => {
  state.message = { id: 'm1', sender_email: 'a@example.com', recipient_id: callerId };
  state.insertFails = true;
  await call(reportSpam, { messageId: 'm1' });
  expect(state.applied).toEqual([]);
});

describe('piano assegnato dall’amministratore', () => {
  const expiresAt = '2027-12-31T00:00:00.000Z';
  it('non può assegnare a se stesso un piano a pagamento', async () => {
    await expect(call(adminSetPlan, { userId: callerId, tier: 'top', expiresAt })).rejects.toThrow('te stesso');
    expect(state.adminUpserts).toEqual([]);
  });
  it('può assegnarlo a un altro account', async () => {
    await call(adminSetPlan, { userId: otherId, tier: 'pro', expiresAt });
    expect(state.adminUpserts).toHaveLength(1);
  });
});
