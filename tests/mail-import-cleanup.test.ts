import {it,expect,vi,beforeEach} from 'vitest';
const state=vi.hoisted(()=>({fail:false,deleted:0,xml:'',md5:'',aborts:0}));
vi.mock('../src/integrations/supabase/client.server',()=>({supabaseAdmin:{from:()=>{
 let pending=false,action='select';const chain:any={select:()=>chain,is:()=>chain,not:()=>{pending=true;return chain;},lte:()=>chain,order:()=>chain,limit:()=>chain,delete:()=>{action='delete';return chain;},update:()=>{action='update';return chain;},eq:()=>chain,in:()=>chain,then:(resolve:any)=>{if(action==='delete')state.deleted++;return Promise.resolve({data:action!=='select'?[]:pending?[]:[{id:'22222222-2222-4222-8222-222222222222',owner_id:'11111111-1111-4111-8111-111111111111',upload_id:null}],error:null}).then(resolve);}};return chain;
}}}));
vi.mock('../src/lib/hetzner-s3.server',()=>({s3Request:async(method:string,_key:string,xml:string,options:any)=>{if(method==='DELETE')state.aborts++;state.xml=xml;state.md5=options.contentMd5;if(state.fail)throw new Error('offline');return new Response('<DeleteResult/>');}}));
import {cleanupMailImports} from '../src/lib/mail-import-cleanup.server';
beforeEach(()=>{state.fail=false;state.deleted=0;});
it('elimina in batch e rimuove la coda solo dopo conferma di Hetzner',async()=>{expect(await cleanupMailImports()).toEqual({removed:1});expect(state.xml).toContain('11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222');expect(state.md5).toMatch(/^[A-Za-z0-9+/]+={0,2}$/);expect(state.deleted).toBe(1);});
it('conserva la coda quando Hetzner non risponde',async()=>{state.fail=true;expect(await cleanupMailImports()).toEqual({removed:0});expect(state.deleted).toBe(0);});
