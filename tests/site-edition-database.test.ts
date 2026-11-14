import { describe, expect, it } from 'vitest';

const url = process.env['EDITION_TEST_URL'];
const key = process.env['EDITION_TEST_KEY'];
const token = process.env['EDITION_TEST_TOKEN'];
const userId = process.env['EDITION_TEST_USER_ID'];

async function request(path: string, body?: object) {
  if (!url || !key || !token) throw new Error('Sessione di verifica mancante');
  return fetch(`${url}/rest/v1/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { apikey: key, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

describe.skipIf(!url || !key || !token || !userId)('Edizioni sul database condiviso', () => {
  it('condivide l’identità .com/.eu con lo stesso prefisso', async () => {
    const com = await request('rpc/mc_canon_address', { _addr: 'Admin.Dev.Ai@MailCripty.com' });
    const eu = await request('rpc/mc_canon_address', { _addr: 'Admin.Dev.Ai@MailCripty.eu' });
    expect(com.status).toBe(200);
    expect(eu.status).toBe(200);
    expect(await com.json()).toBe('admindevai@mailcripty.com');
    expect(await eu.json()).toBe('admindevai@mailcripty.com');
  });
  it('non modifica i punti negli indirizzi aziendali', async () => {
    const response = await request('rpc/mc_canon_address', { _addr: 'Admin.Dev.Ai@Apprentice.Technology' });
    expect(response.status).toBe(200);
    expect(await response.json()).toBe('admin.dev.ai@apprentice.technology');
  });
  it('non espone la verifica privilegiata dei nomi direttamente al browser', async () => {
    const response = await request('rpc/check_mail_handle_available', { _handle: 'probe20261114', _domain: 'mailcripty.eu' });
    expect(response.status).toBe(403);
  });
  it('lo stesso account conserva il proprio profilo nel database condiviso', async () => {
    const response = await request(`profiles?select=id,email&id=eq.${userId}`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([{ id: userId, email: 'admin.dev.ai@mailcripty.com' }]);
  });
  it('rifiuta un alias con il prefisso principale già riservato su .com', async () => {
    const response = await request('user_aliases', { user_id: userId, address: 'admin.dev.ai@mailcripty.eu' });
    expect(response.status).toBe(400);
    expect((await response.json()).message).toMatch(/in uso/);
  });
  it('un alias gemello occupa una sola riga e il secondo dominio non occupa un altro slot', async () => {
    const handle = `twintest${Date.now()}`;
    const path = `user_aliases?select=id&user_id=eq.${userId}`;
    const before = await request(path);
    const previous = await before.json() as Array<{ id: string }>;
    const address = `${handle}@mailcripty.eu`;
    try {
      const created = await request('user_aliases', { user_id: userId, address });
      expect(created.status).toBe(201);
      const current = await request(path);
      expect((await current.json()).length).toBe(previous.length + 1);
      const duplicate = await request('user_aliases', { user_id: userId, address: `${handle}@mailcripty.com` });
      expect(duplicate.status).toBe(400);
      const count = await request(path);
      expect((await count.json()).length).toBe(previous.length + 1);
    } finally {
      if (url && key && token) {
        const cleanup = await fetch(`${url}/rest/v1/user_aliases?address=eq.${address}&user_id=eq.${userId}`, {
          method: 'DELETE', headers: { apikey: key, Authorization: `Bearer ${token}` },
        });
        expect(cleanup.status).toBe(204);
      }
    }
  });
});