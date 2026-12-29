import { useId } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { DEFAULT_CALENDAR_REMINDER_MINUTES } from "@/lib/mail-cron-rules";
import type { CalendarCopy } from "@/lib/i18n-calendar";

type Props = {
  value: number[];
  onChange: (value: number[]) => void;
  copy: CalendarCopy;
  disabled?: boolean;
};

export function CalendarReminderFields({ value, onChange, copy, disabled = false }: Props) {
  const id = useId();
  const options = [
    { minutes: DEFAULT_CALENDAR_REMINDER_MINUTES[0], label: copy.reminderThreeDays },
    { minutes: DEFAULT_CALENDAR_REMINDER_MINUTES[1], label: copy.reminderOneDay },
    { minutes: DEFAULT_CALENDAR_REMINDER_MINUTES[2], label: copy.reminderThreeHours },
  ];

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{copy.remindersEmail}</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {options.map((option) => {
          const inputId = `${id}-${option.minutes}`;
          const checked = value.includes(option.minutes);
          return (
            <label
              key={option.minutes}
              htmlFor={inputId}
              className="flex min-w-0 cursor-pointer items-center gap-2 rounded-md border border-border bg-surface px-2 py-2 text-xs"
            >
              <Checkbox
                id={inputId}
                checked={checked}
                disabled={disabled}
                onCheckedChange={(next) => {
                  onChange(next === true
                    ? [...value, option.minutes]
                    : value.filter((minutes) => minutes !== option.minutes));
                }}
              />
              <span className="min-w-0">{option.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
