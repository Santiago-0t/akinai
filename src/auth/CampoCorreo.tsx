import form from "../components/form.module.css";
import primitives from "../components/primitives.module.css";

/** Email field with its error below. */
export function CampoCorreo({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <div className={form.field}>
      <label htmlFor="cuenta-email">Correo</label>
      <input
        id="cuenta-email"
        name="email"
        type="email"
        className={primitives.input}
        autoComplete="email"
        autoFocus
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "cuenta-email-error" : undefined}
      />
      {error && (
        <p id="cuenta-email-error" className={form.error}>
          {error}
        </p>
      )}
    </div>
  );
}
