import { webcrypto } from 'node:crypto';
import { beforeEach,afterEach,it,expect,vi } from 'vitest';
import { importLocalMail, readCloudImport, readImportMetadata } from '../src/lib/mail-import';
import type {ImportRow} from '../src/lib/mail-import.functions';
beforeEach(()=>{vi.stubGlobal('window',{crypto:webcrypto});});afterEach(()=>vi.unstubAllGlobals());
it('importa MIME cifrato, ricostruisce allegati originali e riprende senza duplicati',async()=>{
 const keys=await webcrypto.subtle.generateKey({name:'RSA-OAEP',modulusLength:2048,publicExponent:Uint8Array.of(1,0,1),hash:'SHA-256'},true,['encrypt','decrypt']);
 const publicKey=JSON.stringify(await webcrypto.subtle.exportKey('jwk',keys.publicKey));
 const raw=Buffer.from('Subject: Test\r\nFrom: original@example.invalid\r\nDate: Fri, 01 Jan 2027 12:00:00 +0000\r\nContent-Type: multipart/mixed; boundary="x"\r\n\r\n--x\r\nContent-Type: text/plain\r\n\r\nPrivate body\r\n--x\r\nContent-Type: application/octet-stream\r\nContent-Transfer-Encoding: base64\r\n\r\nSGVsbG8=\r\n--x--\r\n');
 const local={hash:'a'.repeat(64),length:raw.length,folder:'Inbox',name:'test.eml',mbox:false};
 const bridge={read:async(_:string,offset:number,length:number)=>raw.subarray(offset,offset+length).toString('base64')} as any;
 let row:ImportRow|undefined,stored:Uint8Array|undefined,completed=0;
 const rpc={begin:async(input:any)=>{
   if(row?.state==='ready')return{row,duplicate:true,uploads:[]};
   row={id:'11111111-1111-4111-8111-111111111111',source_hash:input.hash,size_bytes:input.size,chunk_count:1,wrapped_key:input.wrappedKey,nonce_prefix:input.nonce,encrypted_metadata:input.metadata,state:'pending',created_at:'2027-01-02T00:00:00Z'};
   expect(JSON.stringify(row)).not.toContain('Private body');expect(JSON.stringify(row)).not.toContain('original@example');
   return{row,duplicate:false,uploads:[{url:'https://object.example.invalid/part',partNumber:1}]};
 },complete:async()=>{row!.state='ready';completed++;}};
 vi.stubGlobal('fetch',vi.fn(async(_:unknown,options:any)=>{
   if(options.method==='PUT'){stored=options.body;return new Response(null,{headers:{etag:'"abcdef"'}});}
   return new Response(stored,{status:206,headers:{'content-range':`bytes 0-${stored!.length-1}/${stored!.length}`}});
 }));
 expect(await importLocalMail(bridge,local,'all',publicKey,keys.privateKey,rpc,new AbortController().signal)).toBe('cloud');
 expect(await readImportMetadata(row!,keys.privateKey)).toMatchObject({folder:'Inbox',subject:'Test',from:'original@example.invalid'});
 const recovered=await readCloudImport(row!,keys.privateKey,'https://object.example.invalid/download',new AbortController().signal);
 expect(Buffer.from(recovered).equals(raw)).toBe(true);
 expect(await importLocalMail(bridge,local,'all',publicKey,keys.privateKey,rpc,new AbortController().signal)).toBe('duplicate');expect(completed).toBe(1);
 stored![0]^=1;await expect(readCloudImport(row!,keys.privateKey,'https://object.example.invalid/download',new AbortController().signal)).rejects.toThrow();
});
it('la modalità ibrida non invia nulla per messaggi vecchi',async()=>{
 const raw=Buffer.from('Date: Fri, 01 Jan 2021 12:00:00 +0000\n\nOld mail');
 const rpc={begin:vi.fn(),complete:vi.fn()};
 const result=await importLocalMail({read:async()=>raw.toString('base64')} as any,{hash:'a'.repeat(64),length:raw.length,folder:'2021',name:'old.eml',mbox:false},'24','unused',{} as CryptoKey,rpc,new AbortController().signal);
 expect(result).toBe('local');expect(rpc.begin).not.toHaveBeenCalled();
});
it('dopo un errore sul secondo blocco riprende con la stessa chiave senza cambiare il primo blocco',async()=>{
 const keys=await webcrypto.subtle.generateKey({name:'RSA-OAEP',modulusLength:2048,publicExponent:Uint8Array.of(1,0,1),hash:'SHA-256'},true,['encrypt','decrypt']);
 const publicKey=JSON.stringify(await webcrypto.subtle.exportKey('jwk',keys.publicKey));
 const header=Buffer.from('Subject: Resume\r\nDate: Fri, 01 Jan 2027 12:00:00 +0000\r\n\r\n');
 const raw=Buffer.alloc(5*1048576+100,65);header.copy(raw);
 const local={hash:'c'.repeat(64),length:raw.length,folder:'Inbox',name:'resume.eml',mbox:false};
 const bridge={read:async(_:string,offset:number,length:number)=>raw.subarray(offset,offset+length).toString('base64')} as any;
 let row:ImportRow|undefined,attempt=0,first:Uint8Array|undefined;
 const parts:Uint8Array[]=[];
 const rpc={begin:async(input:any)=>{
  row??={id:'33333333-3333-4333-8333-333333333333',source_hash:input.hash,size_bytes:input.size,chunk_count:2,wrapped_key:input.wrappedKey,nonce_prefix:input.nonce,encrypted_metadata:input.metadata,state:'pending',created_at:'2027-01-02T00:00:00Z'};
  return{row,duplicate:false,uploads:[{url:'https://object.example.invalid/1',partNumber:1},{url:'https://object.example.invalid/2',partNumber:2}]};
 },complete:async()=>{row!.state='ready';}};
 vi.stubGlobal('fetch',vi.fn(async(url:string,options:any)=>{
  const index=url.endsWith('/1')?0:1;
  if(index===0){attempt++;if(first)expect(Buffer.from(options.body).equals(Buffer.from(first))).toBe(true);else first=new Uint8Array(options.body);}
  if(index===1&&attempt===1)return new Response(null,{status:503});
  parts[index]=new Uint8Array(options.body);return new Response(null,{headers:{etag:'"abcdef"'}});
 }));
 await expect(importLocalMail(bridge,local,'all',publicKey,keys.privateKey,rpc,new AbortController().signal)).rejects.toThrow('interrotto');
 expect(await importLocalMail(bridge,local,'all',publicKey,keys.privateKey,rpc,new AbortController().signal)).toBe('cloud');
 const merged=Buffer.concat(parts.map(p=>Buffer.from(p)));
 vi.stubGlobal('fetch',vi.fn(async(_:unknown,options:any)=>{
  const [start,end]=String(options.headers.Range).slice(6).split('-').map(Number);
  return new Response(merged.subarray(start!,end!+1),{status:206,headers:{'content-range':`bytes ${start}-${end}/${merged.length}`}});
 }));
 const recovered=await readCloudImport(row!,keys.privateKey,'https://object.example.invalid/download',new AbortController().signal);
 expect(Buffer.from(recovered).equals(raw)).toBe(true);
});
