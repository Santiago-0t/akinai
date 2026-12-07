import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { buttonClass } from "../components/button.ts";
import { cx } from "../components/cx.ts";
import form from "../components/form.module.css";
import styles from "./Auth.module.css";
import { AuthLayout } from "./AuthLayout.tsx";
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

  if (!disponible) {
    return <NoDisponible />;
  }
  if (estado.tipo === "cuenta" && !enviando) {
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
    setEnviando(false);
    if (result.ok) {
      void navigate(desde, { replace: true });
    } else {
      setErrors({ general: result.error });
    }
  };

  return (
    <AuthLayout titulo="Entrar" lead="Sus datos le esperan en su cuenta, en cualquier dispositivo.">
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
        <button type="submit" className={cx(buttonClass({ variant: "primary" }), styles.enviar)} disabled={enviando}>
          {enviando ? "Entrando…" : "Entrar"}
        </button>
      </form>
      <div className={styles.enlaces}>
        <Link to="/recuperar">¿Olvidó su contraseña?</Link>
        <Link to="/registro">Crear cuenta</Link>
      </div>
    </AuthLayout>
  );
}
