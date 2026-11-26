# akinai 商い

Base de un ERP pequeño para gestionar clientes, productos y ventas, hecho con React 19, React Router 8, TypeScript y Vite.

> *Akinai* (商い) significa «comercio, negocio» en japonés.

> **Estado: fase 2 en curso.** Inicio y Clientes funcionan; Productos y Ventas todavía son marcadores de posición.

## Módulos

| Ruta | Módulo | Estado |
|---|---|---|
| `/` | Inicio | Listo (datos de ejemplo) |
| `/login` | Inicio de sesión | Estructura |
| `/clientes` | Clientes | Listo: listado, búsqueda, alta, edición y borrado |
| `/productos` | Productos | Estructura |
| `/ventas` | Ventas | Estructura |

Los clientes se guardan por ahora en el `localStorage` del navegador, detrás del puerto
`ClienteRepository`; al llegar el backend solo cambia el adaptador en `src/clientes/composition.ts`.

## Estilos

CSS puro con **CSS Modules** (integrado en Vite, sin dependencias):

- `src/index.css`: solo lo global (tema, variables, estilos base y las utilidades `reveal` y `visually-hidden`).
- `Componente.module.css` junto a cada componente, con clases en camelCase.
- `src/components/primitives.module.css`, `page.module.css` y `button.ts`: piezas compartidas (tarjeta, etiquetas, inputs, botones y layout de página).
- Para extender una pieza compartida use `composes` y no redefina sus propiedades: en desarrollo Vite
  vuelve a emitir la clase compuesta y el orden de la cascada no está garantizado. Si una variante
  necesita cambiar algo, la pieza base lo expone como variable (por ejemplo `--card-top`).

## Siguientes fases

- Formularios y listados de productos.
- Registro de ventas con cálculo de totales.
- Autenticación y persistencia de datos.

## Ejecutar

Requiere Node.js 22.22 o superior.

```bash
npm install
npm run dev        # servidor de desarrollo
npm run typecheck  # chequeo de tipos
npm run build      # chequeo de tipos + build de producción
npm test           # tests (Vitest)
```

## Autor

Santiago Otalvaro · [santiago-0t.github.io](https://santiago-0t.github.io/)
