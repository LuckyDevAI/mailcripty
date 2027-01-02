import {describe,it,expect} from 'vitest';
import {importToCloud,importChunkSize,importHeader} from '../src/lib/mail-import-policy';
import {searchIndexEligible,SEARCH_INDEX_MAX_ENTRIES} from '../src/lib/search-index-policy';
const now=new Date('2027-01-02T00:00:00Z');
describe('Importazione SSD',()=>{
 it('tutto lo storico include anche date mancanti',()=>expect(importToCloud(null,'all',now)).toBe(true));
 it('modalità 12 mesi lascia sul SSD il messaggio vecchio',()=>{expect(importToCloud('2025-12-31','12',now)).toBe(false);expect(importToCloud('2026-01-02','12',now)).toBe(true);});
 it('modalità 24 mesi lascia sul SSD date mancanti o illeggibili',()=>{expect(importToCloud('2025-01-02','24',now)).toBe(true);expect(importToCloud(null,'24',now)).toBe(false);expect(importToCloud('not a date','24',now)).toBe(false);});
 it('100 MB sono 20 blocchi da 5 MB, non un limite di spazio totale',()=>{expect(importChunkSize(100*1048576,19)).toBe(5*1048576);expect(()=>importChunkSize(100*1048576+1,0)).toThrow();expect(()=>importChunkSize(1,1)).toThrow();});
 it('conserva cartella e data originale dalle intestazioni MIME',()=>{const m=importHeader(new TextEncoder().encode('From: Test <test@example.invalid>\r\nSubject: Primo\r\n secondo\r\nDate: Fri, 01 Jan 2021 12:00:00 +0000\r\n\r\nbody'),'Inbox/2021',true);expect(m.subject).toBe('Primo secondo');expect(m.date).toBe('2021-01-01T12:00:00.000Z');expect(m.folder).toBe('Inbox/2021');});
});
describe('Ricerca automatica',()=>{
 it('indicizza solo gli ultimi 24 mesi',()=>{expect(searchIndexEligible('2025-01-02',now)).toBe(true);expect(searchIndexEligible('2025-01-01',now)).toBe(false);expect(searchIndexEligible('broken',now)).toBe(false);});
});
