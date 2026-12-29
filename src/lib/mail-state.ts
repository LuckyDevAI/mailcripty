/**
 * Un'email interna è una sola riga condivisa tra chi invia e chi riceve.
 * Le colonne storiche sono lo stato del destinatario, quelle `sender_*` del mittente:
 * qui si sceglie il lato giusto, così nessuno tocca la copia dell'altro.
 */
type Parties = { sender_id: string | null; recipient_id: string | null };
export type MailState = {
  deleted_at: string | null;
  archived_at: string | null;
  folder_id: string | null;
  is_starred: boolean;
};
type SenderState = {
  sender_deleted_at: string | null;
  sender_archived_at: string | null;
  sender_folder_id: string | null;
  sender_is_starred: boolean;
};

const usesSenderState = (row: Parties, userId: string | null) =>
  !!userId && row.sender_id === userId && !!row.recipient_id && row.recipient_id !== userId;

/** Mostra a ciascuno il proprio cestino, archivio, cartella e stella. */
export function withOwnMailState<T extends Parties & MailState & SenderState>(row: T, userId: string | null): T {
  if (!usesSenderState(row, userId)) return row;
  return {
    ...row,
    deleted_at: row.sender_deleted_at,
    archived_at: row.sender_archived_at,
    folder_id: row.sender_folder_id,
    is_starred: row.sender_is_starred,
    snoozed_until: null,
  };
}

/** Traduce una modifica nelle colonne che appartengono a chi la fa. */
export function ownMailStatePatch(row: Parties, userId: string | null, patch: Partial<MailState>): Partial<MailState & SenderState> {
  if (!usesSenderState(row, userId)) return patch;
  return Object.fromEntries(Object.entries(patch).map(([key, value]) => [`sender_${key}`, value]));
}
