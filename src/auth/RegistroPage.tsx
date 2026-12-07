import { useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import form from "../components/form.module.css";
import styles from "./Auth.module.css";
import { AuthLayout, MORPH } from "./AuthLayout.tsx";
import { BotonEnviar } from "./BotonEnviar.tsx";
import { sacudir, useExito } from "./movimiento.ts";
import { useAuth } from "./AuthProvider.tsx";
import { CampoClave } from "./CampoClave.tsx";
import { CampoCorreo } from "./CampoCorreo.tsx";
import { PASSWORD_MIN, validateRegistro, type RegistroErrors } from "./credenciales.ts";
import { NoDisponible } from "./NoDisponible.tsx";

export function RegistroPage() {
  const { estado, disponible, registrar } = useAuth();
  const navigate = useNavigate();
  const [valores, setValores] = useState({ email: "", password: "", confirmacion: "" });
  const [errors, setErrors] = useState<RegistroErrors>({});
  const [enviando, setEnviando] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const { exito, celebrar } = useExito();
  const tarjeta = useRef<HTMLElement>(null);

  if (!disponible) {
    return <NoDisponible />;
  }
  if (estado.tipo === "cuenta" && !enviando && !exito) {
    return <Navigate to="/dashboard" replace />;
  }

  const set = (campo: keyof typeof valores) => (valor: string) => {
    setValores((actual) => ({ ...actual, [campo]: valor }));
    setErrors(({ [campo]: _x, general: _g, ...resto }) => resto);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const encontrados = validateRegistro(valores);
    if (Object.keys(encontrados).length > 0) {
      setErrors(encontrados);
      return;
    }
    setEnviando(true);
    const result = await registrar(valores.email, valores.password);
    if (!result.ok) {
      setErrors({ general: result.error });
      sacudir(tarjeta.current);
    } else if (result.confirmar) {
      setConfirmar(true);
    } else {
      celebrar(() => void navigate("/dashboard", { replace: true }));
    }
    setEnviando(false);
  };

  if (confirmar) {
    return (
      <AuthLayout titulo="Revise su correo">
        <p className={styles.exito} role="status">
          Le enviamos un enlace a <strong>{valores.email}</strong> para confirmar su cuenta. Ábralo y quedará dentro.
        </p>
        <div className={styles.enlaces}>
          <Link to="/login" state={MORPH}>Ya la confirmé: entrar</Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout titulo="Crear cuenta" lead="Guarde sus datos en la nube y úselos desde cualquier dispositivo." tarjetaRef={tarjeta}>
      <form className={styles.formulario} noValidate onSubmit={handleSubmit}>
        {errors.general && (
          <p className={form.alert} role="alert">
            {errors.general}
          </p>
        )}
        <CampoCorreo value={valores.email} onChange={set("email")} error={errors.email} />
        <CampoClave
          id="cuenta-password"
          label="Contraseña"
          autoComplete="new-password"
          value={valores.password}
          onChange={set("password")}
          error={errors.password}
          hint={`Al menos ${PASSWORD_MIN} caracteres, con letras y números.`}
          medidor
        />
        <CampoClave
          id="cuenta-confirmacion"
          label="Repita la contraseña"
          autoComplete="new-password"
          value={valores.confirmacion}
          onChange={set("confirmacion")}
          error={errors.confirmacion}
        />
        <BotonEnviar texto="Crear cuenta" textoEnviando="Creando la cuenta…" enviando={enviando} exito={exito} />
      </form>
      <div className={styles.enlaces}>
        <span>¿Ya tiene cuenta?</span>
        <Link to="/login" state={MORPH}>Entrar</Link>
      </div>
    </AuthLayout>
  );
}
