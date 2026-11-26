import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cx } from "./cx.ts";
import styles from "./Dialog.module.css";

type DialogProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  /** For content with tables, such as a sale. */
  wide?: boolean;
  children: ReactNode;
};

/** Longest close transition in Dialog.module.css, plus a margin. */
const CLOSE_MS = 400;

/**
 * Native modal <dialog>: focus trapping, Escape and the backdrop come from the browser.
 * While it animates out, it keeps showing the last title and content it had open,
 * because callers usually stop passing children as soon as `open` turns false.
 */
export function Dialog({ open, title, onClose, wide = false, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [closing, setClosing] = useState(false);
  const last = useRef({ title, children });
  if (open) {
    last.current = { title, children };
  }

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      setClosing(false);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
      setClosing(true);
    }
  }, [open]);

  useEffect(() => {
    if (!closing) {
      return;
    }
    // Unmount the content after the exit animation so forms start fresh next time.
    const timer = setTimeout(() => setClosing(false), CLOSE_MS);
    return () => clearTimeout(timer);
  }, [closing]);

  const shown = open ? { title, children } : last.current;

  return (
    <dialog
      ref={ref}
      className={cx(styles.dialog, wide && styles.wide)}
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <h2 id={titleId} className={styles.title}>
        {shown.title}
      </h2>
      {(open || closing) && shown.children}
    </dialog>
  );
}
