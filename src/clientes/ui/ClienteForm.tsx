import { useState, type FormEvent } from "react";
import type { SaveResult } from "../application/clienteService.ts";
import {
  NOTAS_MAX,
  TIPOS_DOCUMENTO,
  type ClienteErrors,
  type ClienteField,
  type ClienteInput,
  type TipoDocumento,
} from "../domain/cliente.ts";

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
    value: values[name],
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `cliente-${name}-error` : undefined,
  });

  const error = (name: ClienteField) =>
    errors[name] && (
      <p id={`cliente-${name}-error`} className="field__error">
        {errors[name]}
      </p>
    );

  return (
    <form className="form" noValidate onSubmit={handleSubmit}>
      {errors.general && (
        <p className="form__alert" role="alert">
          {errors.general}
        </p>
      )}

      <div className="field field--wide">
        <label htmlFor="cliente-nombre">
          Nombre o razón social <span className="field__required">*</span>
        </label>
        <input
          {...field("nombre")}
          autoFocus
          autoComplete="organization"
          onChange={(e) => set("nombre", e.target.value)}
        />
        {error("nombre")}
      </div>

      <div className="field">
        <label htmlFor="cliente-tipoDocumento">Tipo de documento</label>
        <select
          {...field("tipoDocumento")}
          onChange={(e) => set("tipoDocumento", e.target.value as TipoDocumento)}
        >
          {TIPOS_DOCUMENTO.map((tipo) => (
            <option key={tipo.id} value={tipo.id}>
              {tipo.label}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="cliente-numeroDocumento">
          Número de documento <span className="field__required">*</span>
        </label>
        <input
          {...field("numeroDocumento")}
          inputMode="text"
          onChange={(e) => set("numeroDocumento", e.target.value)}
        />
        {error("numeroDocumento")}
      </div>

      <div className="field">
        <label htmlFor="cliente-email">Email</label>
        <input
          {...field("email")}
          type="email"
          autoComplete="email"
          onChange={(e) => set("email", e.target.value)}
        />
        {error("email")}
      </div>

      <div className="field">
        <label htmlFor="cliente-telefono">Teléfono</label>
        <input
          {...field("telefono")}
          type="tel"
          autoComplete="tel"
          onChange={(e) => set("telefono", e.target.value)}
        />
        {error("telefono")}
      </div>

      <div className="field field--wide">
        <label htmlFor="cliente-ciudad">Ciudad</label>
        <input
          {...field("ciudad")}
          autoComplete="address-level2"
          onChange={(e) => set("ciudad", e.target.value)}
        />
      </div>

      <div className="field field--wide">
        <label htmlFor="cliente-notas">Notas</label>
        <textarea
          {...field("notas")}
          rows={3}
          maxLength={NOTAS_MAX}
          onChange={(e) => set("notas", e.target.value)}
        />
        {error("notas")}
      </div>

      <div className="form__actions">
        <button type="button" className="button" onClick={onCancel}>
          Cancelar
        </button>
        <button type="submit" className="button button--primary" disabled={saving}>
          {saving ? "Guardando…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
