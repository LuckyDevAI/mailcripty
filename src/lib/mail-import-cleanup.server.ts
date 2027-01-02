import {createHash} from 'node:crypto';
/** Five bulk requests + ten aborts at most; no unbounded object listing or in-memory mail data. */
export async function cleanupMailImports(): Promise<{ removed: number }> {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { s3Request } = await import('./hetzner-s3.server');
  const due=new Date().toISOString();
  const [{data:ready,error},{data:pending,error:pendingError}]=await Promise.all([
    supabaseAdmin.from('mail_import_cleanup').select('*').is('upload_id',null).lte('not_before',due).order('not_before').limit(1000),
    supabaseAdmin.from('mail_import_cleanup').select('*').not('upload_id','is',null).lte('not_before',due).order('not_before').limit(10),
  ]);
  if(error||pendingError) throw new Error('Pulizia non disponibile');
  const rows=[...(ready??[])];
  for(const row of pending??[]) {
    try{await s3Request('DELETE',`${row.owner_id}/${row.id}`,undefined,{query:{uploadId:row.upload_id!}});rows.push(row);}
    catch{await supabaseAdmin.from('mail_import_cleanup').update({attempts:row.attempts+1,not_before:new Date(Date.now()+3600000).toISOString(),last_attempt_at:due}).eq('id',row.id);}
  }
  let removed=0;
  for(let offset=0;offset<rows.length;offset+=200) {
    const batch=rows.slice(offset,offset+200);
    const xml=`<Delete xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><Quiet>true</Quiet>${batch.map(row=>`<Object><Key>${row.owner_id}/${row.id}</Key></Object>`).join('')}</Delete>`;
    try{
      const result=await s3Request('POST','',xml,{bucketOperation:true,query:{delete:''},contentType:'application/xml',contentMd5:createHash('md5').update(xml).digest('base64')});
      if((await result.text()).includes('<Error>')) throw new Error('Pulizia incompleta');
      const {error:deleteError}=await supabaseAdmin.from('mail_import_cleanup').delete().in('id',batch.map(row=>row.id));
      if(deleteError) throw deleteError;
      removed+=batch.length;
    }catch{await supabaseAdmin.from('mail_import_cleanup').update({not_before:new Date(Date.now()+3600000).toISOString(),last_attempt_at:due}).in('id',batch.map(row=>row.id));}
  }
  return {removed};
}
