import { useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import form from "../components/form.module.css";
import styles from "./Auth.module.css";
import { AuthLayout, MORPH } from "./AuthLayout.tsx";
import { BotonEnviar } from "./BotonEnviar.tsx";
import { sacudir } from "./movimiento.ts";
import { useAuth } from "./AuthProvider.tsx";
import { CampoCorreo } from "./CampoCorreo.tsx";
import { validateEmail } from "./credenciales.ts";
import { NoDisponible } from "./NoDisponible.tsx";

export function RecuperarPage() {
  const { disponible, recuperar } = useAuth();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<{ email?: string; general?: string }>({});
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const tarjeta = useRef<HTMLElement>(null);

  if (!disponible) {
    return <NoDisponible />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const emailError = validateEmail(email);
    if (emailError) {
      setError({ email: emailError });
      return;
    }
    setEnviando(true);
    const result = await recuperar(email);
    setEnviando(false);
    if (result.ok) {
      setEnviado(true);
    } else {
      setError({ general: result.error });
      sacudir(tarjeta.current);
    }
  };

  return (
    <AuthLayout titulo="Recuperar contraseña" lead="Le enviaremos un enlace para elegir una nueva." tarjetaRef={tarjeta}>
      {enviado ? (
        // The same message whether or not the email has an account: nothing to learn from it.
        <p className={styles.exito} role="status">
          Si existe una cuenta con <strong>{email.trim()}</strong>, le enviamos un enlace para restablecer la
          contraseña. Revise también la carpeta de correo no deseado.
        </p>
      ) : (
        <form className={styles.formulario} noValidate onSubmit={handleSubmit}>
          {error.general && (
            <p className={form.alert} role="alert">
              {error.general}
            </p>
          )}
          <CampoCorreo value={email} onChange={(v) => { setEmail(v); setError({}); }} error={error.email} />
          <BotonEnviar texto="Enviar enlace" textoEnviando="Enviando…" enviando={enviando} exito={false} />
        </form>
      )}
      <div className={styles.enlaces}>
        <Link to="/login" state={MORPH}>Volver a entrar</Link>
      </div>
    </AuthLayout>
  );
}
