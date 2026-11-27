import { useEffect, useRef, type ReactNode } from "react";
import { useBlocker, type Blocker } from "react-router";
import { buttonClass } from "./button.ts";
import { Dialog } from "./Dialog.tsx";
import primitives from "./primitives.module.css";
import styles from "./caja.module.css";

/**
 * Keeps unsaved work from being lost: while `active`, leaving the page (a link, Back)
 * is held for confirmation and reloading or closing the tab gets the browser's warning.
 * Call `allow()` right before navigating away after saving.
 */
export function useLeaveGuard(active: boolean) {
  const allowed = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      active && !allowed.current && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (!active) {
      return;
    }
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [active]);

  return {
    blocker,
    allow: () => {
      allowed.current = true;
    },
  };
}

type LeaveDialogProps = {
  blocker: Blocker;
  title: string;
  stayLabel: string;
  leaveLabel: string;
  children: ReactNode;
};

/** The confirmation shown while a navigation is held by useLeaveGuard. */
export function LeaveDialog({ blocker, title, stayLabel, leaveLabel, children }: LeaveDialogProps) {
  return (
    <Dialog open={blocker.state === "blocked"} title={title} onClose={() => blocker.reset?.()}>
      <div className={styles.confirmar}>
        <p>{children}</p>
        <div className={primitives.actions}>
          <button type="button" className={buttonClass()} autoFocus onClick={() => blocker.reset?.()}>
            {stayLabel}
          </button>
          <button
            type="button"
            className={buttonClass({ variant: "dangerSolid" })}
            onClick={() => blocker.proceed?.()}
          >
            {leaveLabel}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
