import { useEffect, useMemo, useState } from "react";
import { CalendarPlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { CalendarReminderFields } from "@/components/calendar/CalendarReminderFields";
import { extractEmailEvent } from "@/lib/email-event";
import { calendarCopy, formatCalendarReminder } from "@/lib/i18n-calendar";
import { useI18n } from "@/lib/i18n";
import {
  DEFAULT_CALENDAR_REMINDER_MINUTES,
  normalizeCalendarReminderOffsets,
} from "@/lib/mail-cron-rules";

type Props = {
  userId: string | null;
  message: { id: string; subject: string; body: string } | null;
  onClose: () => void;
};

function localInputValue(iso: string): string {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export function EmailToCalendarDialog({ userId, message, onClose }: Props) {
  const { lang } = useI18n();
  const copy = calendarCopy(lang);
  const messageId = message?.id;
  const messageSubject = message?.subject ?? "";
  const messageBody = message?.body ?? "";
  const suggestion = useMemo(() => messageId
    ? extractEmailEvent({ subject: messageSubject, body: messageBody, lang })
    : null, [messageId, messageSubject, messageBody, lang]);
  const [title, setTitle] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [reminders, setReminders] = useState<number[]>([...DEFAULT_CALENDAR_REMINDER_MINUTES]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!messageId) return;
    setTitle(suggestion?.title ?? messageSubject);
    setStartsAt(suggestion ? localInputValue(suggestion.startsAt) : "");
    setLocation(suggestion?.location ?? "");
    setDescription(suggestion?.description ?? messageBody);
    setReminders([...DEFAULT_CALENDAR_REMINDER_MINUTES]);
  }, [messageId, messageSubject, messageBody, suggestion]);

  const handleSave = async () => {
    if (!userId || title.trim().length < 2 || !startsAt) {
      toast.error(copy.missingFields);
      return;
    }
    const start = new Date(startsAt);
    if (Number.isNaN(start.getTime())) {
      toast.error(copy.missingFields);
      return;
    }
    const offsets = normalizeCalendarReminderOffsets(reminders);
    setSaving(true);
    const { error } = await supabase.from("calendar_events").insert({
      user_id: userId,
      title: title.trim(),
      description: description.trim() || null,
      location: location.trim() || null,
      starts_at: start.toISOString(),
      reminder_minutes: null,
      reminder_offsets_minutes: offsets.length > 0 ? offsets : null,
    });
    setSaving(false);
    if (error) {
      toast.error(copy.createError, { description: error.message });
      return;
    }
    const summary = offsets.length > 0
      ? offsets.map((minutes) => formatCalendarReminder(minutes, copy)).join(", ")
      : copy.noReminders;
    toast.success(copy.emailEventCreated, {
      description: copy.remindersSelected.replace("{reminders}", summary),
    });
    onClose();
  };

  return (
    <Dialog open={message !== null} onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg" data-testid="email-calendar-dialog">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarPlus className="size-5 text-primary" /> {copy.emailEventTitle}
          </DialogTitle>
          <DialogDescription>{copy.emailEventDescription}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {!suggestion && <p className="rounded-md border border-gold bg-gold/10 p-3 text-sm">{copy.emailEventNoDate}</p>}
          {suggestion && !suggestion.timeFound && (
            <p className="rounded-md border border-gold bg-gold/10 p-3 text-sm">{copy.emailEventCheckTime}</p>
          )}
          <div className="space-y-2">
            <Label htmlFor="email-event-title">{copy.eventTitle}</Label>
            <Input id="email-event-title" value={title} onChange={(event) => setTitle(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email-event-start">{copy.start}</Label>
            <Input
              id="email-event-start"
              type="datetime-local"
              value={startsAt}
              onChange={(event) => setStartsAt(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email-event-location">{copy.location}</Label>
            <Input id="email-event-location" value={location} onChange={(event) => setLocation(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email-event-description">{copy.notes}</Label>
            <Textarea
              id="email-event-description"
              rows={4}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
          <CalendarReminderFields value={reminders} onChange={setReminders} copy={copy} disabled={saving} />
          <p className="text-xs text-muted-foreground">{copy.privacyNote}</p>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="secondary" disabled={saving} onClick={onClose}>{copy.cancel}</Button>
          <Button disabled={saving || !userId} onClick={() => void handleSave()}>
            {saving ? <Loader2 className="size-4 animate-spin" /> : <CalendarPlus className="size-4" />}
            {copy.emailEventSave}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
