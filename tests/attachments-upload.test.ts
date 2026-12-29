import { beforeEach, describe, expect, it, vi } from 'vitest'
const OWNER = vi.hoisted(() => '44444444-4444-4444-8444-444444444444')
const state = vi.hoisted(() => ({ user: '11111111-1111-4111-8111-111111111111', message: {sender_id:'11111111-1111-4111-8111-111111111111' as string | null,recipient_id:null as string|null,status:'sent',thread_id:'33333333-3333-4333-8333-333333333333',sender_email:'sender@example.test',recipient_email:'alias@example.test',created_at:'2026-12-22T14:00:00Z'}, peers:[] as {id:string;recipient_id:string}[], managers:[] as string[], count:0, insert:vi.fn(), s3:vi.fn(), middleware:{} }))
vi.mock('@tanstack/react-start', () => ({
 createServerFn: () => {
  let parse = (v: unknown) => v
  const chain = {
   middleware(m: unknown[]) { expect(m).toContain(state.middleware); return chain },
   inputValidator(v: typeof parse) { parse = v; return chain },
   handler(h: (v: unknown) => unknown) {
    return ({ data }: { data: unknown }) => h({ data: parse(data), context: { userId: state.user, supabase: {} } })
   },
  }
  return chain
 },
}))
vi.mock('../src/lib/active-account-middleware',()=>({requireActiveAccount:state.middleware}))
vi.mock('../src/lib/shared-aliases.server',()=>({sharedAliasGroup:async()=>state.managers.length?{ownerId:OWNER,managerIds:state.managers}:null}))
vi.mock('../src/lib/hetzner-s3.server',()=>({s3Request:state.s3}))
vi.mock('../src/integrations/supabase/client.server', () => ({ supabaseAdmin: {
 from(table: string) {
  const query = {
   select: () => query, eq: () => query, is: () => query,
   single: async () => ({ data: state.message, error: null }),
   then: (resolve: (v: unknown) => unknown) => Promise.resolve({count:state.count,data:state.peers,error:null}).then(resolve),
   insert: state.insert,
  }
  return query
 },
} }))
import {uploadS3Attachment} from '../src/lib/attachments.functions'
function form(filename='test.txt',recipientId:string|null=null){const f=new FormData();f.set('file',new Blob([new Uint8Array(32)]));f.set('metadata',JSON.stringify({messageId:'22222222-2222-4222-8222-222222222222',recipientId,filename,mime:'text/plain',iv:'synthetic',keyForRecipient:recipientId?'alias-key':null,keyForSender:'synthetic'}));return f}
beforeEach(()=>{state.message={sender_id:state.user,recipient_id:null,status:'sent',thread_id:'33333333-3333-4333-8333-333333333333',sender_email:'sender@example.test',recipient_email:'alias@example.test',created_at:'2026-12-22T14:00:00Z'};state.peers=[];state.managers=[];state.count=0;state.insert.mockReset().mockResolvedValue({error:null});state.s3.mockReset().mockResolvedValue(new Response())})
describe('authorized S3 upload',()=>{
 it('derives owner and actual encrypted size on the server',async()=>{await uploadS3Attachment({data:form()});expect(state.insert.mock.calls[0]?.[0]).toMatchObject([{owner_id:state.user,size_bytes:32}]);expect(state.s3.mock.calls[0]?.[0]).toBe('PUT')})
 it('rejects another sender before uploading',async()=>{state.message.sender_id='other';await expect(uploadS3Attachment({data:form()})).rejects.toThrow();expect(state.s3).not.toHaveBeenCalled()})
 it('rejects a forged recipient before uploading',async()=>{state.message.recipient_id='other';await expect(uploadS3Attachment({data:form()})).rejects.toThrow();expect(state.s3).not.toHaveBeenCalled()})
 it('removes the new object when metadata insertion fails',async()=>{state.insert.mockResolvedValue({error:{message:'failed'}});await expect(uploadS3Attachment({data:form()})).rejects.toThrow();expect(state.s3.mock.calls.map(c=>c[0])).toEqual(['PUT','DELETE'])})
 it('creates peer copies on the server, owned by their reader and not by the sender',async()=>{state.message.recipient_id=OWNER;state.managers=['m1'];state.peers=[{id:'p1',recipient_id:'m1'},{id:'p2',recipient_id:'revoked'}];expect(await uploadS3Attachment({data:form('a.txt',OWNER)})).toEqual({error:null});const rows=state.insert.mock.calls[0]?.[0];expect(rows).toMatchObject([{owner_id:state.user,recipient_id:OWNER,key_for_sender:'synthetic'},{message_id:'p1',owner_id:'m1',recipient_id:'m1',key_for_sender:'alias-key',key_for_recipient:'alias-key'}]);expect(rows).toHaveLength(2);expect(state.s3).toHaveBeenCalledTimes(2)})
 it('adds no copies for an ordinary recipient',async()=>{state.message.recipient_id=OWNER;state.peers=[{id:'p1',recipient_id:'m1'}];await uploadS3Attachment({data:form('a.txt',OWNER)});expect(state.insert.mock.calls[0]?.[0]).toHaveLength(1)})
 it('rejects uploads aimed directly at a peer copy',async()=>{state.message.sender_id=null;await expect(uploadS3Attachment({data:form()})).rejects.toThrow();expect(state.s3).not.toHaveBeenCalled()})
 it('rejects attachment count overflow',async()=>{state.count=10;await expect(uploadS3Attachment({data:form()})).rejects.toThrow();expect(state.s3).not.toHaveBeenCalled()})
 it('rejects a blocked file type before uploading',async()=>{await expect((async()=>uploadS3Attachment({data:form('setup.exe')}))()).rejects.toThrow();expect(state.s3).not.toHaveBeenCalled()})
})
