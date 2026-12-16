import { forwardRef, useCallback, useLayoutEffect, useRef, type ComponentProps } from "react";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { singleAttachment } from "@/lib/compose-attachment-preview";
import { ComposerAttachmentPreview } from "./ComposerAttachmentPreview";

type Props = ComponentProps<typeof Textarea> & { files: readonly File[] };

/** One shared text-field border; the local attachment follows the last text line. */
export const ComposerMessageField = forwardRef<HTMLTextAreaElement, Props>(
  ({ files, className, value, rows = 7, ...props }, forwardedRef) => {
    const textRef = useRef<HTMLTextAreaElement | null>(null);
    const heightBeforePreview = useRef<string | null>(null);
    const file = singleAttachment(files);
    const hasPreview = Boolean(file);
    const attachRef = useCallback((node: HTMLTextAreaElement | null) => {
      textRef.current = node;
      if (typeof forwardedRef === "function") forwardedRef(node);
      else if (forwardedRef) forwardedRef.current = node;
    }, [forwardedRef]);

    useLayoutEffect(() => {
      const textarea = textRef.current;
      if (!textarea) return;
      // Restore only when leaving preview sizing, never on ordinary text updates.
      if (!hasPreview) {
        if (heightBeforePreview.current !== null) {
          textarea.style.height = heightBeforePreview.current;
          heightBeforePreview.current = null;
        }
        return;
      }
      // Preserve the native/manual height across text updates and file replacement.
      if (heightBeforePreview.current === null) {
        heightBeforePreview.current = textarea.style.height;
      }
      const fitText = () => {
        textarea.style.height = "auto";
        textarea.style.height = `${textarea.scrollHeight}px`;
      };
      fitText();
      // Follow wrapping when the window, pane, or interface font changes.
      let width = textarea.getBoundingClientRect().width;
      const observer = new ResizeObserver(() => {
        const nextWidth = textarea.getBoundingClientRect().width;
        if (nextWidth !== width) {
          width = nextWidth;
          fitText();
        }
      });
      observer.observe(textarea);
      let active = true;
      void document.fonts.ready.then(() => { if (active) fitText(); });
      return () => { active = false; observer.disconnect(); };
    }, [hasPreview, value]);

    return (
      <div className="min-w-0 overflow-hidden rounded-md border-2 border-ring bg-surface-raised-lighter shadow-sm focus-within:ring-1 focus-within:ring-ring">
        <Textarea
          {...props}
          ref={attachRef}
          value={value}
          rows={hasPreview && rows < 30 ? 1 : rows}
          className={cn(
            "rounded-none border-0 bg-transparent shadow-none focus-visible:ring-0",
            hasPreview && "min-h-0 resize-none overflow-hidden",
            className,
          )}
        />
        {file && (
          <ComposerAttachmentPreview
            key={`${file.name}:${file.size}:${file.lastModified}`}
            file={file}
          />
        )}
      </div>
    );
  },
);
ComposerMessageField.displayName = "ComposerMessageField";