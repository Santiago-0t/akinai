import { useState } from "react";
import form from "../components/form.module.css";
import primitives from "../components/primitives.module.css";
import styles from "./CampoClave.module.css";

type CampoClaveProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  autoComplete: "current-password" | "new-password";
  hint?: string;
};

/** Password field with a show/hide toggle and its error below. */
export function CampoClave({ id, label, value, onChange, error, autoComplete, hint }: CampoClaveProps) {
  const [visible, setVisible] = useState(false);
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={form.field}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.envoltura}>
        <input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          className={primitives.input}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
        />
        <button
          type="button"
          className={styles.ver}
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
          aria-pressed={visible}
        >
          {visible ? "Ocultar" : "Ver"}
        </button>
      </div>
      {hint && !error && (
        <p id={`${id}-hint`} className={form.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className={form.error}>
          {error}
        </p>
      )}
    </div>
  );
}
