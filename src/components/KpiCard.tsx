import type { Accent } from "../modules.ts";
import { useCountUp } from "../hooks/useCountUp.ts";
import { formatNumber } from "../shared/format.ts";
import { cx } from "./cx.ts";
import styles from "./KpiCard.module.css";
import { stagger } from "./motion.ts";

type KpiCardProps = {
  label: string;
  value: number;
  prefix?: string;
  trend: string;
  accent: Accent;
  order: number;
  /** Counting starts when true (the homepage waits for its intro). */
  ready?: boolean;
};

export function KpiCard({
  label,
  value,
  prefix = "",
  trend,
  accent,
  order,
  ready = true,
}: KpiCardProps) {
  const shown = useCountUp(ready ? value : 0, 1400, order * 90);

  return (
    <article
      className={cx(styles.kpi, "reveal")}
      data-accent={accent}
      data-spotlight
      style={stagger(order)}
    >
      <p className={styles.label}>{label}</p>
      <p className={styles.value} aria-label={`${prefix}${formatNumber(value)}`}>
        <span aria-hidden="true">
          {prefix}
          {formatNumber(shown)}
        </span>
      </p>
      <p className={styles.trend}>{trend}</p>
    </article>
  );
}
