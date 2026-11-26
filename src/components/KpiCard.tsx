import type { Accent } from "../modules.ts";
import { useCountUp } from "../hooks/useCountUp.ts";
import { stagger } from "./motion.ts";

const numberFormat = new Intl.NumberFormat("es-CO");

type KpiCardProps = {
  label: string;
  value: number;
  prefix?: string;
  trend: string;
  accent: Accent;
  order: number;
};

export function KpiCard({ label, value, prefix = "", trend, accent, order }: KpiCardProps) {
  const shown = useCountUp(value, 1400, order * 90);

  return (
    <article className="card kpi reveal" data-accent={accent} style={stagger(order)}>
      <p className="kpi__label">{label}</p>
      <p className="kpi__value" aria-label={`${prefix}${numberFormat.format(value)}`}>
        <span aria-hidden="true">
          {prefix}
          {numberFormat.format(shown)}
        </span>
      </p>
      <p className="kpi__trend">{trend}</p>
    </article>
  );
}
