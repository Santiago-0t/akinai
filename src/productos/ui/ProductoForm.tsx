import { useId, useState, type FormEvent } from "react";
import { Select } from "../../components/Select.tsx";
import { buttonClass } from "../../components/button.ts";
import { cx } from "../../components/cx.ts";
import styles from "../../components/form.module.css";
import primitives from "../../components/primitives.module.css";
import { MoneyInput } from "../../components/MoneyInput.tsx";
import { NumberStepper } from "../../components/NumberStepper.tsx";
import { restrictInput } from "../../components/restrictInput.ts";
import { CHARSETS, type Charset } from "../../shared/charset.ts";
import type { SaveProductoResult } from "../application/productoService.ts";
import {
  DESCRIPCION_MAX,
  TARIFAS_IVA,
  UNIDADES,
  type ProductoErrors,
  type ProductoField,
  type ProductoInput,
  type Unidad,
} from "../domain/producto.ts";

/** Characters each field accepts; fields not listed (descripción) take free text. */
const FIELD_CHARSETS: Partial<Record<ProductoField, Charset>> = {
  codigo: CHARSETS.codigo,
  nombre: CHARSETS.nombre,
  categoria: CHARSETS.categoria,
};

type ProductoFormProps = {
  initial: ProductoInput;
  categorias: readonly string[];
  submitLabel: string;
  /** Stock is typed only when creating; afterwards it changes through inventory movements. */
  stockEditable?: boolean;
  onSubmit: (input: ProductoInput) => Promise<SaveProductoResult>;
  onCancel: () => void;
};

export function ProductoForm({
  initial,
  categorias,
  submitLabel,
  stockEditable = true,
  onSubmit,
  onCancel,
}: ProductoFormProps) {
  const [values, setValues] = useState<ProductoInput>(initial);
  const [errors, setErrors] = useState<ProductoErrors>({});
  const [saving, setSaving] = useState(false);
  const categoriasId = useId();

  const set = <F extends ProductoField>(field: F, value: ProductoInput[F]) => {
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

  const field = (name: ProductoField) => ({
    id: `producto-${name}`,
    name,
    className: primitives.input,
    value: values[name],
    ...(FIELD_CHARSETS[name]
      ? restrictInput(FIELD_CHARSETS[name], (value) => set(name, value))
      : { onChange: (e: { target: { value: string } }) => set(name, e.target.value) }),
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `producto-${name}-error` : undefined,
  });

  const describedBy = (name: ProductoField) => ({
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `producto-${name}-error` : undefined,
  });

  const error = (name: ProductoField) =>
    errors[name] && (
      <p id={`producto-${name}-error`} className={styles.error}>
        {errors[name]}
      </p>
    );

  const required = <span className={styles.required}>*</span>;

  return (
    <form className={styles.form} noValidate onSubmit={handleSubmit}>
      {errors.general && (
        <p className={styles.alert} role="alert">
          {errors.general}
        </p>
      )}

      <div className={styles.field}>
        <label htmlFor="producto-codigo">Código {required}</label>
        <input {...field("codigo")} autoFocus autoComplete="off" />
        {error("codigo")}
      </div>

      <div className={styles.field}>
        <label htmlFor="producto-categoria">Categoría</label>
        <input {...field("categoria")} list={categoriasId} autoComplete="off" />
        <datalist id={categoriasId}>
          {categorias.map((categoria) => (
            <option key={categoria} value={categoria} />
          ))}
        </datalist>
        {error("categoria")}
      </div>

      <div className={cx(styles.field, styles.wide)}>
        <label htmlFor="producto-nombre">Nombre {required}</label>
        <input {...field("nombre")} autoComplete="off" />
        {error("nombre")}
      </div>

      <div className={styles.field}>
        <label htmlFor="producto-precio">Precio (pesos) {required}</label>
        <MoneyInput
          id="producto-precio"
          name="precio"
          value={values.precio}
          onChange={(value) => set("precio", value)}
          placeholder="12.500"
          {...describedBy("precio")}
        />
        {error("precio")}
      </div>

      <div className={styles.field}>
        <label htmlFor="producto-tarifaIva">IVA incluido en el precio</label>
        <Select
          id="producto-tarifaIva"
          name="tarifaIva"
          value={String(values.tarifaIva)}
          options={TARIFAS_IVA.map((tarifa) => ({ value: String(tarifa.id), label: tarifa.label }))}
          onChange={(tarifa) => set("tarifaIva", Number(tarifa) as ProductoInput["tarifaIva"])}
          {...describedBy("tarifaIva")}
        />
        {error("tarifaIva")}
      </div>

      <div className={styles.field}>
        <label htmlFor="producto-unidad">Unidad de venta</label>
        <Select<Unidad>
          id="producto-unidad"
          name="unidad"
          value={values.unidad}
          options={UNIDADES.map((unidad) => ({ value: unidad.id, label: unidad.label }))}
          onChange={(unidad) => set("unidad", unidad)}
        />
      </div>

      {stockEditable ? (
        <div className={styles.field}>
          <label htmlFor="producto-stock">Stock inicial</label>
          <NumberStepper
            id="producto-stock"
            name="stock"
            label="stock inicial"
            value={values.stock}
            onChange={(value) => set("stock", value)}
            {...describedBy("stock")}
          />
          {error("stock")}
        </div>
      ) : (
        <div className={styles.field}>
          <label htmlFor="producto-stock">Stock</label>
          <input
            id="producto-stock"
            className={primitives.input}
            value={`${values.stock || "0"} ${values.unidad}`}
            readOnly
            aria-describedby="producto-stock-hint"
          />
          <p id="producto-stock-hint" className={styles.hint}>
            Cámbielo con Registrar entrada o Ajustar stock, en Inventario.
          </p>
        </div>
      )}

      <div className={styles.field}>
        <label htmlFor="producto-stockMinimo">Stock mínimo</label>
        <NumberStepper
          id="producto-stockMinimo"
          name="stockMinimo"
          label="stock mínimo"
          value={values.stockMinimo}
          onChange={(value) => set("stockMinimo", value)}
          {...describedBy("stockMinimo")}
        />
        {error("stockMinimo")}
      </div>

      <div className={cx(styles.field, styles.wide)}>
        <label htmlFor="producto-descripcion">Descripción</label>
        <textarea {...field("descripcion")} rows={3} maxLength={DESCRIPCION_MAX} />
        {error("descripcion")}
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
