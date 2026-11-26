import styles from "./Button.module.css";
import { cx } from "./cx.ts";

type ButtonVariant = "default" | "primary" | "danger" | "dangerSolid";
type ButtonSize = "normal" | "small";

/** Class names for anything that looks like a button: <button>, <Link> or <a>. */
export function buttonClass({
  variant = "default",
  size = "normal",
}: { variant?: ButtonVariant; size?: ButtonSize } = {}): string {
  return cx(styles.button, variant !== "default" && styles[variant], size === "small" && styles.small);
}
