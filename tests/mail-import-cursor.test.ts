import {it,expect,vi} from 'vitest';
vi.mock('@tanstack/react-start',()=>({createServerFn:()=>({validate:undefined as unknown,middleware(){return this;},inputValidator(fn:unknown){this.validate=fn;return this;},handler(){return{validate:this.validate};}})}));
vi.mock('../src/lib/active-account-middleware',()=>({requireActiveAccount:{}}));
import {listMailImports} from '../src/lib/mail-import.functions';
it('la data PostgREST con offset viene accettata e normalizzata per la pagina successiva',()=>{
 const parsed=(listMailImports as unknown as {validate:(input:unknown)=>any}).validate({before:{date:'2027-01-02T15:00:00+00:00',id:'11111111-1111-4111-8111-111111111111'}});
 expect(parsed.before.date).toBe('2027-01-02T15:00:00.000Z');
});
