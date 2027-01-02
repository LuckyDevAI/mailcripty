import { createFileRoute } from '@tanstack/react-router';
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth';
export const Route=createFileRoute('/api/public/import-cleanup')({server:{handlers:{POST:async({request})=>{
  const failure=await authenticateCronRequest(request);
  if(failure) return failure;
  const {cleanupMailImports}=await import('@/lib/mail-import-cleanup.server');
  try {return Response.json(await cleanupMailImports());} catch{return Response.json({ok:false},{status:503});}
}}}});
