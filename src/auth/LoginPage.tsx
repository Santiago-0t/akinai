import { useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import form from "../components/form.module.css";
import styles from "./Auth.module.css";
import { AuthLayout, MORPH } from "./AuthLayout.tsx";
import { BotonEnviar } from "./BotonEnviar.tsx";
import { sacudir, useExito } from "./movimiento.ts";
import { useAuth } from "./AuthProvider.tsx";
import { CampoClave } from "./CampoClave.tsx";
import { CampoCorreo } from "./CampoCorreo.tsx";
import { validateEmail } from "./credenciales.ts";
import { NoDisponible } from "./NoDisponible.tsx";

export type LoginState = { desde?: string } | null;

export function LoginPage() {
  const { estado, disponible, entrar } = useAuth();
  const navigate = useNavigate();
  const desde = (useLocation().state as LoginState)?.desde ?? "/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string; general?: string }>({});
  const [enviando, setEnviando] = useState(false);
  const { exito, celebrar } = useExito();
  const tarjeta = useRef<HTMLElement>(null);

  if (!disponible) {
    return <NoDisponible />;
  }
  if (estado.tipo === "cuenta" && !enviando && !exito) {
    return <Navigate to={desde} replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const encontrados = { email: validateEmail(email), password: password ? undefined : "Escriba su contraseña." };
    if (encontrados.email || encontrados.password) {
      setErrors(encontrados);
      return;
    }
    setEnviando(true);
    const result = await entrar(email, password);
    if (result.ok) {
      celebrar(() => void navigate(desde, { replace: true }));
    } else {
      setErrors({ general: result.error });
      sacudir(tarjeta.current);
    }
    setEnviando(false);
  };

  return (
    <AuthLayout titulo="Entrar" lead="Sus datos le esperan en su cuenta, en cualquier dispositivo." tarjetaRef={tarjeta}>
      <form className={styles.formulario} noValidate onSubmit={handleSubmit}>
        {errors.general && (
          <p className={form.alert} role="alert">
            {errors.general}
          </p>
        )}
        <CampoCorreo value={email} onChange={(v) => { setEmail(v); setErrors({}); }} error={errors.email} />
        <CampoClave
          id="cuenta-password"
          label="Contraseña"
          autoComplete="current-password"
          value={password}
          onChange={(v) => { setPassword(v); setErrors({}); }}
          error={errors.password}
        />
        <BotonEnviar texto="Entrar" textoEnviando="Entrando…" enviando={enviando} exito={exito} />
      </form>
      <div className={styles.enlaces}>
        <Link to="/recuperar" state={MORPH}>¿Olvidó su contraseña?</Link>
        <Link to="/registro" state={MORPH}>Crear cuenta</Link>
      </div>
    </AuthLayout>
  );
}
