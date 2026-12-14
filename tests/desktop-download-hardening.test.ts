import { expect, it, vi } from 'vitest'
const s = vi.hoisted(() => ({ttl:0,published:false}))
vi.mock('@tanstack/react-router',()=>({createFileRoute:()=> (r:unknown)=>r}))
vi.mock('../src/integrations/supabase/client.server',()=>({supabaseAdmin:{
 from:()=>{const c={select:()=>c,eq:(_field:string,value:boolean)=>{s.published=value;return c},order:()=>c,limit:()=>c,maybeSingle:async()=>({data:{version:'1.0.3',notes:'',desktop_packages:[{platform:'win32',object_path:'pkg.zip',size_bytes:123,sha256:'hash',signature:'sig'}]}})};return c},
 storage:{from:()=>({createSignedUrl:async(_p:string,ttl:number)=>{s.ttl=ttl;return {data:{signedUrl:'https://example.invalid/signed'}}}})},
}}))
import { Route } from '../src/routes/api/public/desktop-version'
it('il manifest seleziona soltanto versioni pubblicate e limita i link a un’ora',async()=>{
 const route=Route as unknown as {server:{handlers:{GET:()=>Promise<Response>}}}
 const r=await route.server.handlers.GET()
 expect(s.published).toBe(true)
 expect(s.ttl).toBe(3600)
 expect(r.headers.get('cache-control')).toBe('no-store')
 expect((await r.json()).packages.win32.url).toBe('https://example.invalid/signed')
})
