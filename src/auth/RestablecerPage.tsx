import { useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import form from "../components/form.module.css";
import styles from "./Auth.module.css";
import { AuthLayout, MORPH } from "./AuthLayout.tsx";
import { BotonEnviar } from "./BotonEnviar.tsx";
import { sacudir, useExito } from "./movimiento.ts";
import { useAuth } from "./AuthProvider.tsx";
import { CampoClave } from "./CampoClave.tsx";
import { PASSWORD_MIN, validatePassword } from "./credenciales.ts";
import { NoDisponible } from "./NoDisponible.tsx";

/** Reached from the recovery email: the link signs the user in to set a new password. */
export function RestablecerPage() {
  const { estado, disponible, cambiarClave } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirmacion?: string; general?: string }>({});
  const [enviando, setEnviando] = useState(false);
  const { exito, celebrar } = useExito();
  const tarjeta = useRef<HTMLElement>(null);

  if (!disponible) {
    return <NoDisponible />;
  }
  if (estado.tipo !== "cuenta") {
    return (
      <AuthLayout titulo="Enlace no válido">
        <p>El enlace para restablecer la contraseña no es válido o ya venció.</p>
        <div className={styles.enlaces}>
          <Link to="/recuperar" state={MORPH}>Pedir un enlace nuevo</Link>
        </div>
      </AuthLayout>
    );
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const encontrados = {
      password: validatePassword(password),
      confirmacion: confirmacion === password ? undefined : "Las contraseñas no coinciden.",
    };
    if (encontrados.password || encontrados.confirmacion) {
      setErrors(encontrados);
      return;
    }
    setEnviando(true);
    const result = await cambiarClave(password);
    if (result.ok) {
      celebrar(() => void navigate("/dashboard", { replace: true }));
    } else {
      setErrors({ general: result.error });
      sacudir(tarjeta.current);
    }
    setEnviando(false);
  };

  return (
    <AuthLayout titulo="Nueva contraseña" lead={`Para ${estado.email}.`} tarjetaRef={tarjeta}>
      <form className={styles.formulario} noValidate onSubmit={handleSubmit}>
        {errors.general && (
          <p className={form.alert} role="alert">
            {errors.general}
          </p>
        )}
        <CampoClave
          id="cuenta-password"
          label="Nueva contraseña"
          autoComplete="new-password"
          value={password}
          onChange={(v) => { setPassword(v); setErrors({}); }}
          error={errors.password}
          hint={`Al menos ${PASSWORD_MIN} caracteres, con letras y números.`}
          medidor
        />
        <CampoClave
          id="cuenta-confirmacion"
          label="Repita la contraseña"
          autoComplete="new-password"
          value={confirmacion}
          onChange={(v) => { setConfirmacion(v); setErrors({}); }}
          error={errors.confirmacion}
        />
        <BotonEnviar texto="Guardar contraseña" textoEnviando="Guardando…" enviando={enviando} exito={exito} />
      </form>
    </AuthLayout>
  );
}
