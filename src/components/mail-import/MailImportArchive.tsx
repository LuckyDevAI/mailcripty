import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { MailHtmlBody } from '@/components/mail/MailHtmlBody';
import { useMailImageSenders } from '@/hooks/useMailImageSenders';
import { useI18n } from '@/lib/i18n';
import { mailImportCopy } from '@/lib/mail-import-copy';
import { beginMailImport, completeMailImport, deleteMailImport, listMailImports, readMailImport, type ImportRow } from '@/lib/mail-import.functions';
import { desktopMailImport, importLocalMail, readCloudImport, readImportMetadata, readLocalImport, unescapeMbox, type LocalMail, type DesktopMailImport } from '@/lib/mail-import';
import type { ImportMetadata, ImportMode } from '@/lib/mail-import-policy';

type Preview = { id: string; subject: string; from: string; date: string | null; text: string; html: string; raw: Uint8Array<ArrayBuffer>; attachments: number };
export function MailImportArchive({ userId, publicKey, privateKey }: { userId: string; publicKey: string | null; privateKey: CryptoKey | null }) {
  const {lang}=useI18n(); const copy=mailImportCopy(lang);
  const begin=useServerFn(beginMailImport), complete=useServerFn(completeMailImport), list=useServerFn(listMailImports), read=useServerFn(readMailImport), remove=useServerFn(deleteMailImport);
  const client=useQueryClient();
  const [bridge,setBridge]=useState<DesktopMailImport|null>(null);
  const [selected,setSelected]=useState<{name:string;checkpoint:{completed:number;folders:Record<string,number>};checkpointAvailable:boolean}|null>(null);
  const [mode,setMode]=useState<ImportMode>('24'); const [consent,setConsent]=useState(false);
  const [running,setRunning]=useState(false), [working,setWorking]=useState(false), [notice,setNotice]=useState('');
  const [stats,setStats]=useState({cloud:0,local:0,duplicate:0});
  const [folders,setFolders]=useState<Record<string,number>>({});
  const [cursor,setCursor]=useState<{date:string;id:string}|undefined>();
  const [metadata,setMetadata]=useState<Record<string,ImportMetadata>>({});
  const [preview,setPreview]=useState<Preview|null>(null);
  const controller=useRef<AbortController|null>(null); const current=useRef<LocalMail|null>(null);
  const imagePreferences=useMailImageSenders(userId);
  const query=useQuery({queryKey:['mail-imports',userId,cursor],enabled:!!privateKey,queryFn:()=>list({data:cursor?{before:cursor}:{}}),retry:false});
  useEffect(()=>{setBridge(desktopMailImport());},[]);
  useEffect(()=>()=>{controller.current?.abort();void desktopMailImport()?.close().catch(()=>undefined);},[]);
  useEffect(()=>{
    if(!privateKey) {controller.current?.abort();setMetadata({});setPreview(null);return;}
    let active=true;
    void(async()=>{const result:Record<string,ImportMetadata>={};for(const row of query.data??[]){try{result[row.id]=await readImportMetadata(row,privateKey);}catch{result[row.id]={subject:'—',from:'—',folder:'—',date:null,mbox:false};}}if(active)setMetadata(result);})();
    return()=>{active=false;};
  },[query.data,privateKey]);
  const refresh=useCallback(async()=>{await client.invalidateQueries({queryKey:['mail-imports',userId]});await client.invalidateQueries({queryKey:['plan',userId]});},[client,userId]);
  const choose=async()=>{
    if(!bridge)return;
    setWorking(true);setNotice('');setPreview(null);current.current=null;
    try{const result=await bridge.choose(userId);setSelected(result);setStats({cloud:0,local:0,duplicate:0});setFolders({});setConsent(false);}catch{setNotice(copy.error);}finally{setWorking(false);}
  };
  const show=async(raw:Uint8Array<ArrayBuffer>,id:string,mbox:boolean)=>{
    const normalized=mbox?unescapeMbox(raw):raw;
    const {default:PostalMime}=await import('postal-mime');
    const mail=await PostalMime.parse(normalized);
    setPreview({id,subject:mail.subject??'—',from:mail.from?.address??'',date:mail.date??null,text:mail.text??'',html:mail.html??'',raw:normalized,attachments:mail.attachments.length});
  };
  const run=async()=>{
    if(!bridge||!privateKey||!publicKey||!selected||!consent||working)return;
    const abort=new AbortController();controller.current=abort;setRunning(true);setNotice('');setPreview(null);
    try{
      while(!abort.signal.aborted){
        const local=current.current??await bridge.next();current.current=local;
        if(!local){setNotice(copy.finished);break;}
        const outcome=await importLocalMail(bridge,local,mode,publicKey,privateKey,{begin:input=>begin({data:input}),complete:input=>complete({data:input})},abort.signal);
        await bridge.ack(local.hash);current.current=null;
        setStats(previous=>({...previous,[outcome]:previous[outcome]+1}));
        setFolders(previous=>({...previous,[local.folder]:(previous[local.folder]??0)+1}));
      }
    }catch(error){if(!abort.signal.aborted)setNotice(error instanceof Error?error.message:copy.error);}finally{setRunning(false);await refresh();}
  };
  const browse=async()=>{
    if(!bridge||!selected)return;
    const abort=new AbortController();controller.current=abort;setWorking(true);setNotice('');setPreview(null);
    try{
      const local=await bridge.browseNext();
      if(!local){setNotice(copy.finished);return;}
      const raw=await readLocalImport(bridge,local,abort.signal);await show(raw,local.hash,local.mbox);
    }catch{setNotice(copy.error);}finally{setWorking(false);}
  };
  const open=async(row:ImportRow)=>{
    if(!privateKey)return;
    const abort=new AbortController();controller.current=abort;setWorking(true);setNotice('');setPreview(null);
    try{const result=await read({data:{id:row.id}});const raw=await readCloudImport(row,privateKey,result.url,abort.signal);await show(raw,row.id,metadata[row.id]?.mbox??false);}catch{setNotice(copy.error);}finally{setWorking(false);}
  };
  const download=()=>{
    if(!preview)return;
    const url=URL.createObjectURL(new Blob([preview.raw],{type:'message/rfc822'}));
    const link=document.createElement('a');link.href=url;link.download='mailcripty-import.eml';link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
  };
  const discard=async(row:ImportRow)=>{
    if(!window.confirm(copy.confirmDelete))return;
    setWorking(true);try{await remove({data:{id:row.id}});if(preview?.id===row.id)setPreview(null);await refresh();}catch{setNotice(copy.error);}finally{setWorking(false);}
  };
  if(!privateKey)return <div className="space-y-2"><p>{copy.unlock}</p><Button asChild variant="outline"><Link to="/mailcripty">{copy.unlock}</Link></Button></div>;
  return <div className="space-y-5" data-testid="mail-import-archive">
    <p className="text-sm text-muted-foreground">{copy.intro}</p>
    <p className="text-sm text-muted-foreground">{copy.hybrid}</p>
    {!bridge&&<p className="text-sm text-muted-foreground">{copy.desktop}</p>}
    {bridge&&<section className="space-y-3 rounded-lg border border-border p-3">
      <Button variant="outline" disabled={running||working} onClick={()=>void choose()}>{copy.choose}</Button>
      {selected&&<>
        <p className="break-words text-sm">{selected.name} · {copy.checkpoint}: {selected.checkpoint.completed}</p>
        {!selected.checkpointAvailable&&<p className="text-sm text-muted-foreground">{copy.volatile}</p>}
        <label className="grid gap-1 text-sm">{copy.mode}<select aria-label={copy.mode} className="rounded-md border border-border bg-background p-2" value={mode} disabled={running||working} onChange={e=>setMode(e.target.value as ImportMode)}><option value="all">{copy.all}</option><option value="12">{copy.recent12}</option><option value="24">{copy.recent24}</option></select></label>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={consent} disabled={running||working} onChange={e=>setConsent(e.target.checked)} className="mt-1 shrink-0"/><span>{copy.consent}</span></label>
        <div className="flex flex-wrap gap-2">
          <Button disabled={!consent||running||working||!publicKey} onClick={()=>void run()}>{copy.start}</Button>
          <Button variant="outline" disabled={!running} onClick={()=>controller.current?.abort()}>{copy.pause}</Button>
          <Button variant="outline" disabled={running||working} onClick={()=>void browse()}>{preview?copy.next:copy.local}</Button>
          <Button variant="outline" disabled={running||working} onClick={()=>{void bridge.close();setSelected(null);setPreview(null);current.current=null;}}>{copy.close}</Button>
        </div>
        <p role="status" className="text-sm">{copy.stats}: {stats.cloud+stats.local+stats.duplicate} · {copy.uploaded}: {stats.cloud} · {copy.kept}: {stats.local} · {copy.duplicates}: {stats.duplicate}</p>
        {Object.entries(folders).map(([folder,count])=><p key={folder} className="break-words text-xs text-muted-foreground">{folder}: {count}</p>)}
      </>}
    </section>}
    {!!notice&&<p role="status" className="break-words text-sm">{notice}</p>}
    <section className="space-y-3">
      <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{copy.cloud}</h3><Button variant="outline" size="sm" disabled={working||running} onClick={()=>void refresh()}>{copy.refresh}</Button></div>
      {query.isPending&&<p role="status">…</p>}{query.isError&&<p role="alert">{copy.error}</p>}
      {query.data?.length===0&&<p className="text-sm text-muted-foreground">{copy.empty}</p>}
      {(query.data??[]).map(row=><div key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 rounded-md border border-border p-2">
        <div className="min-w-0 break-words text-sm"><p className="font-medium">{metadata[row.id]?.subject??'…'}</p><p className="text-xs text-muted-foreground">{metadata[row.id]?.from} · {metadata[row.id]?.folder} · {metadata[row.id]?.date}</p><p className="text-xs">{row.state==='ready'?copy.ready:copy.pending} · {(row.size_bytes/1048576).toFixed(2)} MB</p></div>
        <div className="flex flex-col gap-1"><Button size="sm" variant="outline" disabled={row.state!=='ready'||working||running} onClick={()=>void open(row)}>{copy.open}</Button><Button size="sm" variant="outline" disabled={working||running} onClick={()=>void discard(row)}>{copy.remove}</Button></div>
      </div>)}
      <div className="flex gap-2">{cursor&&<Button variant="outline" disabled={working||running} onClick={()=>setCursor(undefined)}>{copy.previous}</Button>}{query.data?.length===50&&<Button variant="outline" disabled={working||running} onClick={()=>{const last=query.data?.at(-1);if(last)setCursor({id:last.id,date:last.created_at});}}>{copy.more}</Button>}</div>
    </section>
    {preview&&<section className="space-y-3 rounded-lg border border-border p-3">
      <h3 className="break-words font-semibold">{preview.subject}</h3><p className="break-words text-sm text-muted-foreground">{preview.from} · {preview.date}</p>
      <MailHtmlBody key={preview.id} messageId={preview.id} userId={userId} sender={preview.from} text={preview.text} privateKey={privateKey} preferences={imagePreferences} originalHtml={preview.html} canLoadHtml={false}/>
      <p className="text-sm">{copy.attachments}: {preview.attachments}. {copy.attachmentInfo}</p><Button variant="outline" onClick={download}>{copy.downloaded}</Button>
    </section>}
  </div>;
}
