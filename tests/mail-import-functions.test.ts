import {beforeEach,it,expect,vi} from 'vitest';
const state=vi.hoisted(()=>({owner:'11111111-1111-4111-8111-111111111111',visible:true,headSize:0,updates:0,deletedOwner:'',rpcCalls:0,completeXml:'',signatureSize:0}));
vi.mock('@tanstack/react-start',()=>({createServerFn:()=>({middleware(){return this;},inputValidator(){return this;},handler(fn:unknown){return fn;}})}));
vi.mock('../src/lib/active-account-middleware',()=>({requireActiveAccount:{}}));
const row=()=>({id:'22222222-2222-4222-8222-222222222222',owner_id:state.owner,source_hash:'a'.repeat(64),size_bytes:10,chunk_count:1,wrapped_key:'wrapped',nonce_prefix:'AAAAAAAAAAA=',encrypted_metadata:'encrypted',state:'pending',upload_id:'upload',created_at:'2027-01-02T00:00:00Z'});
const chain=()=>{
 const c:any={select:()=>c,eq:(field:string,value:string)=>{if(field==='owner_id')state.deletedOwner=value;return c;},single:async()=>({data:state.visible?row():null,error:state.visible?null:{}}),update:()=>{state.updates++;return c;},delete:()=>c,order:()=>c,limit:()=>c,or:()=>c,then:(resolve:any)=>Promise.resolve({data:state.visible?[row()]:[],error:null}).then(resolve)};return c;
};
vi.mock('../src/integrations/supabase/client.server',()=>({supabaseAdmin:{from:()=>chain(),rpc:async()=>{state.rpcCalls++;return{data:{...row(),is_new:false},error:null};}}}));
vi.mock('../src/lib/hetzner-s3.server',()=>({s3Request:async(method:string,_key:string,xml:string)=>{
 if(method==='HEAD'){if(!state.headSize)throw new Error('not found');return new Response(null,{headers:{'content-length':String(state.headSize)}});}
 state.completeXml=xml;return new Response('<CompleteMultipartUploadResult/>');
},s3PresignedUrl:(_m:string,_k:string,options:any)=>{state.signatureSize=options.contentLength??0;return'https://object.example.invalid/signed';}}));
import {beginMailImport,completeMailImport,readMailImport,deleteMailImport} from '../src/lib/mail-import.functions';
const call=(fn:unknown,data:unknown)=>(fn as any)({data,context:{userId:state.owner,supabase:{from:()=>chain()}}});
beforeEach(()=>{state.visible=true;state.headSize=0;state.updates=0;state.signatureSize=0;state.completeXml='';});
it('non firma un download di una riga non autorizzata',async()=>{state.visible=false;await expect(call(readMailImport,{id:row().id})).rejects.toThrow('non disponibile');expect(state.signatureSize).toBe(0);});
it('firma la dimensione esatta del blocco cifrato per la ripresa',async()=>{await call(beginMailImport,{hash:'a'.repeat(64),size:10,wrappedKey:'new',nonce:'new',metadata:'new'});expect(state.signatureSize).toBe(26);});
it('recupera una conferma perduta soltanto se HEAD conferma la dimensione',async()=>{state.headSize=26;const result=await call(beginMailImport,{hash:'a'.repeat(64),size:10,wrappedKey:'new',nonce:'new',metadata:'new'});expect(result.duplicate).toBe(true);expect(state.updates).toBe(1);});
it('non completa se il file cifrato ha una dimensione diversa',async()=>{state.headSize=25;await expect(call(completeMailImport,{id:row().id,parts:[{partNumber:1,etag:'"abcdef"'}]})).rejects.toThrow('Dimensione');expect(state.updates).toBe(0);});
it('richiede tutte le parti in ordine',async()=>{await expect(call(completeMailImport,{id:row().id,parts:[]})).rejects.toThrow('incompleto');});
it('elimina solo la copia del chiamante',async()=>{await call(deleteMailImport,{id:row().id});expect(state.deletedOwner).toBe(state.owner);});
