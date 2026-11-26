import { useState, type FormEvent } from "react";
import { Autocomplete, type Suggestions } from "../../components/Autocomplete.tsx";
import { Select } from "../../components/Select.tsx";
import { buttonClass } from "../../components/button.ts";
import { restrictInput } from "../../components/restrictInput.ts";
import { CHARSETS, sanitize } from "../../shared/charset.ts";
import { cx } from "../../components/cx.ts";
import primitives from "../../components/primitives.module.css";
import type { SaveResult } from "../application/clienteService.ts";
import {
  DOCUMENTO_RULES,
  NOTAS_MAX,
  TIPOS_DOCUMENTO,
  type ClienteErrors,
  type ClienteField,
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

type ClienteFormProps = {
  initial: ClienteInput;
  submitLabel: string;
  onSubmit: (input: ClienteInput) => Promise<SaveResult>;
  onCancel: () => void;
};

export function ClienteForm({ initial, submitLabel, onSubmit, onCancel }: ClienteFormProps) {
  const [values, setValues] = useState<ClienteInput>(initial);
  const [errors, setErrors] = useState<ClienteErrors>({});
  const [saving, setSaving] = useState(false);

  const set = (field: ClienteField, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors(({ [field]: _cleared, ...rest }) => rest);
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

  const field = (name: ClienteField) => ({
    id: `cliente-${name}`,
    name,
    className: primitives.input,
    value: values[name],
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `cliente-${name}-error` : undefined,
  });

  const error = (name: ClienteField) =>
    errors[name] && (
      <p id={`cliente-${name}-error`} className={styles.error}>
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
        <label htmlFor="cliente-nombre">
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
        <label htmlFor="cliente-tipoDocumento">Tipo de documento</label>
        <Select<TipoDocumento>
          id="cliente-tipoDocumento"
          name="tipoDocumento"
          value={values.tipoDocumento}
          options={TIPOS_DOCUMENTO.map((tipo) => ({ value: tipo.id, label: tipo.label }))}
          onChange={changeTipo}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor="cliente-numeroDocumento">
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

      <div className={styles.field}>
        <label htmlFor="cliente-email">Email</label>
        <input
          {...field("email")}
          type="email"
          autoComplete="email"
          {...restrictInput(CHARSETS.email, (value) => set("email", value))}
        />
        {error("email")}
      </div>

      <div className={styles.field}>
        <label htmlFor="cliente-telefono">Teléfono</label>
        <input
          {...field("telefono")}
          type="tel"
          autoComplete="tel"
          {...restrictInput(CHARSETS.telefono, (value) => set("telefono", value))}
        />
        {error("telefono")}
      </div>

      <div className={cx(styles.field, styles.wide)}>
        <label htmlFor="cliente-ciudad">Ciudad</label>
        <Autocomplete
          id="cliente-ciudad"
          name="ciudad"
          value={values.ciudad}
          onChange={(value) => set("ciudad", value)}
          loadSuggestions={loadCiudades}
          charset={CHARSETS.ciudad}
          placeholder="Escriba para buscar, por ejemplo Medellín"
          aria-invalid={errors.ciudad ? true : undefined}
          aria-describedby={errors.ciudad ? "cliente-ciudad-error" : undefined}
        />
        {error("ciudad")}
      </div>

      <div className={cx(styles.field, styles.wide)}>
        <label htmlFor="cliente-notas">Notas</label>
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
