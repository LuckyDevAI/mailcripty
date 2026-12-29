import { describe, expect, it } from 'vitest'
import { ownMailStatePatch, withOwnMailState } from '@/lib/mail-state'

const row = {
  sender_id: 'anna', recipient_id: 'bruno',
  deleted_at: null, archived_at: null, folder_id: 'cartella-bruno', is_starred: true,
  sender_deleted_at: '2026-12-29T10:00:00Z', sender_archived_at: null, sender_folder_id: null, sender_is_starred: false,
}

describe('Stato separato tra mittente e destinatario', () => {
  it('il cestino del mittente non si vede dal destinatario', () => {
    expect(withOwnMailState(row, 'anna').deleted_at).toBe('2026-12-29T10:00:00Z')
    expect(withOwnMailState(row, 'bruno').deleted_at).toBeNull()
  })
  it('cartella e stella del destinatario non si vedono dal mittente', () => {
    expect(withOwnMailState(row, 'anna')).toMatchObject({ folder_id: null, is_starred: false })
    expect(withOwnMailState(row, 'bruno')).toMatchObject({ folder_id: 'cartella-bruno', is_starred: true })
  })
  it('ognuno modifica solo le proprie colonne', () => {
    expect(ownMailStatePatch(row, 'anna', { deleted_at: 'x' })).toEqual({ sender_deleted_at: 'x' })
    expect(ownMailStatePatch(row, 'bruno', { deleted_at: 'x' })).toEqual({ deleted_at: 'x' })
  })
  it('posta esterna e messaggi a se stessi usano lo stato unico', () => {
    expect(ownMailStatePatch({ sender_id: 'anna', recipient_id: null }, 'anna', { archived_at: 'x' })).toEqual({ archived_at: 'x' })
    expect(ownMailStatePatch({ sender_id: 'anna', recipient_id: 'anna' }, 'anna', { archived_at: 'x' })).toEqual({ archived_at: 'x' })
  })
})
