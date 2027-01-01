import { Archive, CalendarPlus, ChevronLeft, ChevronRight, Mail, MailOpen, ShieldCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MessageActionsMenu } from "./MessageActionsMenu";
import { MailTranslateButton } from "./MailTranslate";

type Props = {
  received: boolean;
  deleted: boolean;
  read: boolean;
  archived: boolean;
  spam: boolean;
  snoozedUntil: string | null;
  canRead: boolean;
  hasPrevious: boolean;
  hasNext: boolean;
  onRead: (read: boolean) => void;
  onCalendar: () => void;
  onSnooze: (iso: string | null) => void;
  onDelete: () => void;
  onArchive: () => void;
  onNotSpam: () => void;
  onPrevious: () => void;
  onNext: () => void;
};

const buttonClass = "gap-1 px-1.5 text-xs text-muted-foreground hover:text-primary disabled:opacity-40 [&_svg]:size-3.5";
const rowClass = "flex min-w-0 flex-wrap items-center gap-x-0.5 gap-y-1 [&_button]:shrink-0 [&_button]:whitespace-nowrap [&_button]:px-1.5";

/** Shared by clear, decrypted and still-locked mail readers. */
export function MailReadingActions(props: Props) {
  return (
    <div data-testid="message-actions-row" className="min-w-0 space-y-1">
      <div data-testid="message-actions-primary" className={rowClass}>
        {props.received && !props.deleted && <>
          <Button type="button" size="sm" variant="ghost" aria-label="Già letta" title="Segna già letta" disabled={props.read} onClick={() => props.onRead(true)} className={buttonClass}><MailOpen />Già letta</Button>
          <Button type="button" size="sm" variant="ghost" aria-label="Da leggere" title="Segna da leggere" disabled={!props.read} onClick={() => props.onRead(false)} className={buttonClass}><Mail />Da leggere</Button>
        </>}
        <Button type="button" size="sm" variant="ghost" aria-label="Aggiungi al calendario" title={props.canRead ? "Aggiungi al mio calendario MailCripty" : "Decifra prima il messaggio"} onClick={props.onCalendar} className={buttonClass}><CalendarPlus />Calendario</Button>
        {props.received && !props.deleted && <MessageActionsMenu mode="snooze" isRead={props.read} snoozedUntil={props.snoozedUntil} onSetRead={props.onRead} onSnooze={props.onSnooze} />}
        {!props.deleted && <Button type="button" size="sm" variant="ghost" aria-label="Sposta nel cestino" title="Sposta nel cestino" onClick={props.onDelete} className={`${buttonClass} hover:text-destructive`}><Trash2 />Cestina</Button>}
      </div>
      <div data-testid="message-actions-secondary" className={rowClass}>
        <Button type="button" size="sm" variant="ghost" aria-label="Precedente" disabled={!props.hasPrevious} onClick={props.onPrevious} className={buttonClass}><ChevronLeft />Precedente</Button>
        <Button type="button" size="sm" variant="ghost" aria-label="Prossima" disabled={!props.hasNext} onClick={props.onNext} className={buttonClass}><ChevronRight />Prossima</Button>
        <MailTranslateButton />
        {!props.deleted && <Button type="button" size="sm" variant="ghost" title={props.archived ? "Togli dall'archivio" : "Archivia e segna come letta"} onClick={props.onArchive} className={buttonClass}><Archive />{props.archived ? "Disarchivia" : "Archivia"}</Button>}
        {!props.deleted && props.spam && props.received && <Button type="button" size="sm" variant="outline" onClick={props.onNotSpam} title="Riporta il messaggio nella posta normale" className={`${buttonClass} text-primary`}><ShieldCheck />Non è spam</Button>}
      </div>
    </div>
  );
}