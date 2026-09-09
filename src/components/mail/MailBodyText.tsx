import { Fragment } from "react";

const URL_RE = /(https?:\/\/[^\s<>()"']+)/g;

/** Mostra il testo dell'email rendendo cliccabili i link. */
export function MailBodyText({ text, className }: { text: string; className?: string }) {
  const parts = text.split(URL_RE);
  return (
    <p className={className}>
      {parts.map((part, i) =>
        URL_RE.test(part) && i % 2 === 1 ? (
          <a
            key={i}
            href={part}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="break-all font-semibold text-gold underline underline-offset-2 hover:opacity-80"
          >
            {part}
          </a>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </p>
  );
}
