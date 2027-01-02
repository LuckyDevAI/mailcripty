import {it,expect,vi} from 'vitest';
vi.mock('@tanstack/react-router',()=>({createFileRoute:()=> (route:unknown)=>route}));
vi.mock('../src/integrations/supabase/cron-auth',()=>({authenticateCronRequest:async()=>new Response('Unauthorized',{status:401})}));
import {Route} from '../src/routes/api/public/import-cleanup';
it('la pulizia non è azionabile da un chiamante anonimo',async()=>{
 const handler=(Route as unknown as {server:{handlers:{POST:(arg:{request:Request})=>Promise<Response>}}}).server.handlers.POST;
 expect((await handler({request:new Request('https://mailcripty.com/api/public/import-cleanup',{method:'POST'})})).status).toBe(401);
});
