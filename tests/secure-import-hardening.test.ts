import { beforeEach, expect, it, vi } from 'vitest'
const s = vi.hoisted(() => ({
 userId: '11111111-1111-4111-8111-111111111111', owner: '11111111-1111-4111-8111-111111111111',
 claimed: false, lostRace: false, count: 1,
 inserted: [] as Array<Record<string, unknown>>,
}))
vi.mock('@tanstack/react-start', () => ({
 createServerFn: () => {
  let parse = (d: unknown) => d
  const b = {
   middleware: () => b,
   inputValidator: (p: typeof parse) => { parse=p; return b },
   handler: (h: (v: unknown) => unknown) => ({data}: {data: unknown}) => h({ data: parse(data), context: { userId: s.userId } }),
  }; return b
 },
}))
vi.mock('../src/lib/active-account-middleware', () => ({requireActiveAccount: {}}))
vi.mock('../src/integrations/supabase/client.server', () => ({supabaseAdmin: {
 rpc: async () => ({data: s.owner, error:null}),
 from: (table: string) => {
  let op = 'read'
  const result = () => {
   if (table==='profiles') return {data:{email:'importer@mailcripty.com',mailcripty_address:'importer@mailcripty.com'}}
   if (table==='account_moderation') return {data:null}
   if (table==='secure_messages') return {count:s.count,error:null}
   if (table==='secure_threads') {
    if (op==='update') { if(s.lostRace) return {data:[],error:null}; s.claimed=true; return {data:[{id:'t1'}],error:null} }
    return {data:{id:'t1', sender_id:'22222222-2222-4222-8222-222222222222',sender_address:'sender@mailcripty.com',recipient_email:'importer@mailcripty.com',guest_user_id:s.claimed?s.userId:null,otp_hash:'b'.repeat(64),expires_at:'2099-01-01'}}
   }
   return {error:null}
  }
  const c = {
   select: () => c, eq: () => c, is: () => c,
   update: () => {op='update';return c},
   insert: (rows: Array<Record<string,unknown>>) => {s.inserted.push(...rows);return c},
   maybeSingle: async () => result(),
   then: (resolve: (v: unknown) => unknown) => Promise.resolve(result()).then(resolve),
  };return c
 },
}}))
import { importSecureThreadToInbox } from '../src/lib/secure-share.functions'
const call = () => (importSecureThreadToInbox as unknown as (i: unknown) => Promise<unknown>)({data:{tokenHash:'a'.repeat(64),otpHash:'b'.repeat(64),messages:[{iv:'iv',ciphertext:'unverifiable-content',encryptedAesKey:'key'}]}})
beforeEach(() => {s.owner=s.userId;s.claimed=false;s.lostRace=false;s.count=1;s.inserted=[]})
it('una copia ricifrata dal destinatario non viene attribuita all’account originale', async () => {
 await expect(call()).resolves.toEqual({ok:true,imported:1})
 expect(s.inserted[0]).toMatchObject({sender_id:null,sender_email:'importer@mailcripty.com',recipient_id:s.userId,external_address:'sender@mailcripty.com'})
})
it('rifiuta chi non possiede l’indirizzo destinatario', async () => {
 s.owner='another-owner'
 await expect(call()).resolves.toEqual({ok:false,imported:0})
 expect(s.inserted).toEqual([])
})
it('non importa una seconda volta la stessa conversazione', async () => {
 await call(); await expect(call()).resolves.toEqual({ok:false,imported:0})
 expect(s.inserted).toHaveLength(1)
})
it('una prenotazione simultanea persa non crea copie', async () => {
 s.lostRace=true
 await expect(call()).resolves.toEqual({ok:false,imported:0})
 expect(s.inserted).toEqual([])
})
it('rifiuta messaggi aggiunti a una cassetta vuota', async () => {
 s.count=0
 await expect(call()).resolves.toEqual({ok:false,imported:0})
 expect(s.inserted).toEqual([])
})
