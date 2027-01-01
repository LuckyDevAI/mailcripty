import { describe, expect, it } from 'vitest';
import { mailNeighbours } from '@/lib/mail-navigation';

describe('Navigazione email nella lista visibile', () => {
  const visible = [{ id: 'c' }, { id: 'a' }, { id: 'b' }];
  it('Precedente segue l’ordine visualizzato', () => {
    expect(mailNeighbours(visible, 'a').previous?.id).toBe('c');
  });
  it('Prossima segue l’ordine visualizzato', () => {
    expect(mailNeighbours(visible, 'a').next?.id).toBe('b');
  });
  it('ai bordi non torna al capo opposto', () => {
    expect(mailNeighbours(visible, 'c').previous).toBeNull();
    expect(mailNeighbours(visible, 'b').next).toBeNull();
  });
  it('non naviga fuori dai risultati filtrati o da un messaggio assente', () => {
    expect(mailNeighbours([visible[1]!], 'a')).toEqual({ previous: null, next: null });
    expect(mailNeighbours(visible, 'missing')).toEqual({ previous: null, next: null });
    expect(mailNeighbours([], 'a')).toEqual({ previous: null, next: null });
  });
});