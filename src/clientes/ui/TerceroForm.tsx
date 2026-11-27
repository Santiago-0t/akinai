import { useState, type FormEvent, type ReactNode } from "react";
import { Autocomplete, type Suggestions } from "../../components/Autocomplete.tsx";
import { Select } from "../../components/Select.tsx";
import { buttonClass } from "../../components/button.ts";
import { restrictInput } from "../../components/restrictInput.ts";
import { CHARSETS, sanitize } from "../../shared/charset.ts";
import { cx } from "../../components/cx.ts";
import primitives from "../../components/primitives.module.css";
import {
  DOCUMENTO_RULES,
  NOTAS_MAX,
  TIPOS_DOCUMENTO,
  type ClienteInput,
  type TipoDocumento,
} from "../domain/cliente.ts";
import styles from "../../components/form.module.css";

/** The 1,122 DIVIPOLA municipalities load on first focus, in their own chunk. */
const loadCiudades = (): Promise<Suggestions> =>
  import("../../shared/data/municipiosColombia.ts").then((data) => ({
    all: data.CIUDADES,
    initial: data.CAPITALES,
  }));

type Errors<T> = Partial<Record<keyof T | "general", string>>;

/** Helpers a caller uses to render its own extra fields with the same look and wiring. */
export type ExtraFields<T> = {
  values: T;
  set: (field: keyof T & string, value: string) => void;
  field: (name: keyof T & string) => {
    id: string;
    name: string;
    className: string;
    value: string;
    "aria-invalid"?: boolean;
    "aria-describedby"?: string;
  };
  error: (name: keyof T & string) => ReactNode;
};

type TerceroFormProps<T extends ClienteInput> = {
  initial: T;
  /** Prefix of the field ids: "cliente" gives cliente-nombre, cliente-email… */
  idPrefix: string;
  submitLabel: string;
  onSubmit: (input: T) => Promise<{ ok: true } | { ok: false; errors: Errors<T> }>;
  onCancel: () => void;
  /** Fields of this kind of third party only (a supplier's contact person), after the document. */
  extra?: (helpers: ExtraFields<T>) => ReactNode;
};

/**
 * Form for a third party (tercero): a client, or a supplier with its extra fields.
 * Name, document, email, phone, city and notes follow the client domain's rules.
 */
export function TerceroForm<T extends ClienteInput>({
  initial,
  idPrefix,
  submitLabel,
  onSubmit,
  onCancel,
  extra,
}: TerceroFormProps<T>) {
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<Errors<T>>({});
  const [saving, setSaving] = useState(false);

  const set = (field: keyof T & string, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  // Switching the document type cleans the number already typed with the new rules.
  const changeTipo = (tipo: TipoDocumento) => {
    set("tipoDocumento", tipo);
    set("numeroDocumento", sanitize(DOCUMENTO_RULES[tipo].charset, values.numeroDocumento));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // currentTarget is null once the handler awaits, so keep the form now.
    const form = event.currentTarget;
    setSaving(true);
    const result = await onSubmit(values);
    setSaving(false);
    if (!result.ok) {
      setErrors(result.errors);
      const firstInvalid = Object.keys(result.errors).find((key) => key !== "general");
      if (firstInvalid) {
        form.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      }
    }
  };

  const field = (name: keyof T & string) => ({
    id: `${idPrefix}-${name}`,
    name,
    className: primitives.input,
    value: String(values[name] ?? ""),
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${idPrefix}-${name}-error` : undefined,
  });

  const error = (name: keyof T & string) =>
    errors[name] && (
      <p id={`${idPrefix}-${name}-error`} className={styles.error}>
        {errors[name]}
      </p>
    );

  return (
    <form className={styles.form} noValidate onSubmit={handleSubmit}>
      {errors.general && (
        <p className={styles.alert} role="alert">
          {errors.general}
        </p>
      )}

      <div className={cx(styles.field, styles.wide)}>
        <label htmlFor={`${idPrefix}-nombre`}>
          Nombre o razón social <span className={styles.required}>*</span>
        </label>
        <input
          {...field("nombre")}
          autoFocus
          autoComplete="organization"
          {...restrictInput(CHARSETS.nombre, (value) => set("nombre", value))}
        />
        {error("nombre")}
      </div>

      <div className={styles.field}>
        <label htmlFor={`${idPrefix}-tipoDocumento`}>Tipo de documento</label>
        <Select<TipoDocumento>
          id={`${idPrefix}-tipoDocumento`}
          name="tipoDocumento"
          value={values.tipoDocumento}
          options={TIPOS_DOCUMENTO.map((tipo) => ({ value: tipo.id, label: tipo.label }))}
          onChange={changeTipo}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor={`${idPrefix}-numeroDocumento`}>
          Número de documento <span className={styles.required}>*</span>
        </label>
        <input
          {...field("numeroDocumento")}
          inputMode="text"
          {...restrictInput(DOCUMENTO_RULES[values.tipoDocumento].charset, (value) =>
            set("numeroDocumento", value),
          )}
        />
        {error("numeroDocumento")}
      </div>

      {extra?.({ values, set, field, error })}

      <div className={styles.field}>
        <label htmlFor={`${idPrefix}-email`}>Email</label>
        <input
          {...field("email")}
          type="email"
          autoComplete="email"
          {...restrictInput(CHARSETS.email, (value) => set("email", value))}
        />
        {error("email")}
      </div>

      <div className={styles.field}>
        <label htmlFor={`${idPrefix}-telefono`}>Teléfono</label>
        <input
          {...field("telefono")}
          type="tel"
          autoComplete="tel"
          {...restrictInput(CHARSETS.telefono, (value) => set("telefono", value))}
        />
        {error("telefono")}
      </div>

      <div className={cx(styles.field, styles.wide)}>
        <label htmlFor={`${idPrefix}-ciudad`}>Ciudad</label>
        <Autocomplete
          id={`${idPrefix}-ciudad`}
          name="ciudad"
          value={values.ciudad}
          onChange={(value) => set("ciudad", value)}
          loadSuggestions={loadCiudades}
          charset={CHARSETS.ciudad}
          placeholder="Escriba para buscar, por ejemplo Medellín"
          aria-invalid={errors.ciudad ? true : undefined}
          aria-describedby={errors.ciudad ? `${idPrefix}-ciudad-error` : undefined}
        />
        {error("ciudad")}
      </div>

      <div className={cx(styles.field, styles.wide)}>
        <label htmlFor={`${idPrefix}-notas`}>Notas</label>
        <textarea
          {...field("notas")}
          rows={3}
          maxLength={NOTAS_MAX}
          onChange={(e) => set("notas", e.target.value)}
        />
        {error("notas")}
      </div>

      <div className={styles.actions}>
        <button type="button" className={buttonClass()} onClick={onCancel}>
          Cancelar
        </button>
        <button type="submit" className={buttonClass({ variant: "primary" })} disabled={saving}>
          {saving ? "Guardando…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
