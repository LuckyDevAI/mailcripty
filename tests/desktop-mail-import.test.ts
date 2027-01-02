import {createRequire} from 'node:module';
import {mkdtemp,writeFile,mkdir,symlink,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterEach,it,expect} from 'vitest';
const require=createRequire(import.meta.url);
const {descriptors,identify,readRange,trustedSender}=require('../electron/mail-import.cjs');
let root='';
afterEach(async()=>{if(root)await rm(root,{recursive:true,force:true});root='';});
it('legge EML/MBOX uno alla volta, conserva range e non segue symlink',async()=>{
 root=await mkdtemp(join(tmpdir(),'mail-import-'));await mkdir(join(root,'Inbox'));
 await writeFile(join(root,'Inbox','one.eml'),'Subject: One\r\n\r\nA');
 await writeFile(join(root,'Inbox','two.mbox'),'From a@example.invalid Fri Jan 01 12:00:00 2021\nSubject: Two\n\n>From not-a-separator\nFrom b@example.invalid Sat Jan 02 12:00:00 2021\nSubject: Three\n\nB\n');
 await symlink(join(root,'Inbox'),join(root,'link'));
 const items=[];for await(const descriptor of descriptors(root))items.push(descriptor);
 expect(items).toHaveLength(3);
 const mbox=items.filter(x=>x.mbox);expect(mbox).toHaveLength(2);
 const first=mbox[0];expect(first).toBeDefined();
 const hash=await identify(root,first);expect(hash).toMatch(/^[a-f0-9]{64}$/);
 const bytes=await readRange(root,first,0,first.length);expect(bytes.toString()).toContain('>From not-a-separator');expect(bytes.toString()).not.toContain('Subject: Three');
 await expect(readRange(root,first,0,6*1048576)).rejects.toThrow();
 await writeFile(join(root,first.relative),'changed');await expect(readRange(root,first,0,first.length)).rejects.toThrow('cambiato');
});
it('rifiuta un MBOX non riconosciuto anziché perderlo silenziosamente',async()=>{
 root=await mkdtemp(join(tmpdir(),'mail-import-'));await writeFile(join(root,'bad.mbox'),'Subject: bad\n\nbody');
 await expect((async()=>{for await(const _ of descriptors(root)){} })()).rejects.toThrow('non riconosciuto');
});
it('accetta IPC soltanto dalla finestra principale e origine autorizzata',()=>{
 const frame={url:'https://mailcripty.com/dashboard'},contents={mainFrame:frame};
 expect(trustedSender({sender:contents,senderFrame:frame},contents,'https://mailcripty.com')).toBe(true);
 expect(trustedSender({sender:contents,senderFrame:{url:'https://evil.invalid'}},contents,'https://mailcripty.com')).toBe(false);
 frame.url='https://evil.invalid';expect(trustedSender({sender:contents,senderFrame:frame},contents,'https://mailcripty.com')).toBe(false);
});
it('consultare lo storico non fa avanzare il messaggio importato in pausa',async()=>{
 root=await mkdtemp(join(tmpdir(),'mail-import-'));await writeFile(join(root,'one.eml'),'Subject: One\n\nOne');await writeFile(join(root,'two.eml'),'Subject: Two\n\nTwo');
 const handlers:Record<string,(event:any,data?:any)=>Promise<any>>={};
 const frame={url:'https://mailcripty.com/dashboard'},contents={mainFrame:frame};const event={sender:contents,senderFrame:frame};
 const {installMailImport}=require('../electron/mail-import.cjs');
 installMailImport({ipcMain:{handle:(name:string,fn:any)=>handlers[name]=fn},dialog:{showOpenDialog:async()=>({canceled:false,filePaths:[root]})},safeStorage:{isEncryptionAvailable:()=>true,getSelectedStorageBackend:()=> 'basic_text'},app:{getPath:()=>root,on:()=>{}},getWindow:()=>({webContents:contents}),origin:'https://mailcripty.com'});
 const selected=await handlers['mail-import:choose']!(event,{ownerId:'11111111-1111-4111-8111-111111111111'});expect(selected.checkpointAvailable).toBe(false);
 const pending=await handlers['mail-import:next']!(event);
 await handlers['mail-import:browse-next']!(event);await handlers['mail-import:browse-next']!(event);
 const resumed=await handlers['mail-import:next']!(event);expect(resumed.hash).toBe(pending.hash);
 const checkpoint=await handlers['mail-import:ack']!(event,{hash:pending.hash});expect(checkpoint.completed).toBe(1);
 const next=await handlers['mail-import:next']!(event);expect(next.hash).not.toBe(pending.hash);
 await handlers['mail-import:close']!(event);
});
