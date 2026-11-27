import styles from "./Footer.module.css";

/** The developer's contact links, shown in the footer of every page. */
const CONTACTO = [
  {
    label: "Correo",
    href: "mailto:santig0talvaro@gmail.com",
    texto: "santig0talvaro@gmail.com",
    icono: <path d="M3 6h18v12H3zM3 7l9 6 9-6" />,
  },
  {
    label: "GitHub",
    href: "https://github.com/Santiago-0t",
    texto: "Santiago-0t",
    icono: (
      <path d="M9 19c-4 1.3-4-2-6-2.5M15 21v-3.4a3 3 0 0 0-.8-2.3c2.7-.3 5.5-1.3 5.5-6a4.7 4.7 0 0 0-1.3-3.2 4.3 4.3 0 0 0-.1-3.2s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6 0C6.5 2.6 5.5 2.9 5.5 2.9a4.3 4.3 0 0 0-.1 3.2A4.7 4.7 0 0 0 4.1 9.3c0 4.7 2.8 5.7 5.5 6a3 3 0 0 0-.8 2.3V21" />
    ),
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/santiago-otalvaro-539349403/",
    texto: "Santiago Otálvaro",
    icono: <path d="M4 9h3.5v11H4zM5.75 3.5a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8zM10 9h3.3v1.6c.5-.9 1.7-1.9 3.6-1.9 3.6 0 4.1 2.3 4.1 5.3V20h-3.5v-5.3c0-1.3 0-2.9-1.8-2.9s-2.1 1.4-2.1 2.8V20H10z" />,
  },
] as const;

/** Brand, credit and the developer's contact at the bottom of every page. */
export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.marca}>
        <p>
          <span className={styles.kanji} aria-hidden="true">
            商い
          </span>{" "}
          <strong>akinai</strong> · Tu negocio, en orden.
        </p>
        <p className={styles.credito}>
          © {new Date().getFullYear()} · Hecho por <strong>Santiago.0t</strong>
        </p>
      </div>
      <nav aria-label="Contacto del desarrollador">
        <ul className={styles.contacto}>
          {CONTACTO.map((item) => (
            <li key={item.label}>
              <a
                href={item.href}
                className={styles.enlace}
                {...(item.href.startsWith("http") && { target: "_blank", rel: "noreferrer" })}
                aria-label={`${item.label}: ${item.texto}`}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  {item.icono}
                </svg>
                <span>{item.texto}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}
