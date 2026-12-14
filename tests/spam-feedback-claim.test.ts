import { beforeEach, expect, it, vi } from 'vitest'
const s=vi.hoisted(()=>({claimed:false,error:false,changes:0}))
vi.mock('../src/integrations/supabase/client.server',()=>({supabaseAdmin:{
 rpc:async()=>({data:s.claimed,error:s.error?new Error('unavailable'):null}),
 from:()=>{const c={select:()=>c,eq:()=>c,maybeSingle:async()=>({data:null}),insert:async()=>{s.changes++;return {data:null}},update:()=>{s.changes++;return c}};return c},
}}))
vi.mock('../src/lib/spam.server',()=>({domainOf:()=>'',tokenize:()=>[],embedText:vi.fn(),AiBlockedError:class extends Error{},pauseJob:vi.fn()}))
import { applyFeedback } from '../src/lib/spam-feedback.server'
beforeEach(()=>{s.claimed=false;s.error=false;s.changes=0})
const call=()=>applyFeedback({feedbackId:'11111111-1111-4111-8111-111111111111',messageId:null,senderEmail:'sender@example.com',verdict:'spam'})
it('non modifica la reputazione quando la segnalazione è già stata prenotata',async()=>{await call();expect(s.changes).toBe(0)})
it('non modifica la reputazione se non può verificare la prenotazione',async()=>{s.error=true;await call();expect(s.changes).toBe(0)})
it('una segnalazione valida prenotata permette un solo aggiornamento del mittente',async()=>{s.claimed=true;await call();expect(s.changes).toBe(1)})
