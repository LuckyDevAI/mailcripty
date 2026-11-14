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
  it('mantiene distinta l’identità .com da quella .eu con lo stesso prefisso', async () => {
    const com = await request('rpc/mc_canon_address', { _addr: 'Admin.Dev.Ai@MailCripty.com' });
    const eu = await request('rpc/mc_canon_address', { _addr: 'Admin.Dev.Ai@MailCripty.eu' });
    expect(com.status).toBe(200);
    expect(eu.status).toBe(200);
    expect(await com.json()).toBe('admindevai@mailcripty.com');
    expect(await eu.json()).toBe('admindevai@mailcripty.eu');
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
});