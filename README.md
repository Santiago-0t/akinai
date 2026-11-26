# akinai 商い

Base de un ERP pequeño para gestionar clientes, productos y ventas, hecho con React 19, React Router 8, TypeScript y Vite.

> *Akinai* (商い) significa «comercio, negocio» en japonés.

> **Estado: fase 2 en curso.** Inicio, Clientes y Productos funcionan; Ventas todavía es un marcador de posición.

## Módulos

| Ruta | Módulo | Estado |
|---|---|---|
| `/` | Inicio | Listo (datos de ejemplo) |
| `/login` | Inicio de sesión | Estructura |
| `/clientes` | Clientes | Listo: listado, búsqueda, alta, edición y borrado |
| `/productos` | Productos | Listo: catálogo, búsqueda, filtro de stock bajo, alta, edición y borrado |
| `/ventas` | Ventas | Estructura |

Clientes y productos se guardan por ahora en el `localStorage` del navegador, detrás de los puertos
`ClienteRepository` y `ProductoRepository`; al llegar el backend solo cambia el adaptador en el
`composition.ts` de cada módulo. Cada módulo (`src/clientes/`, `src/productos/`) se organiza en
`domain/`, `application/`, `infrastructure/` y `ui/`; lo común vive en `src/shared/`.

## Estilos

CSS puro con **CSS Modules** (integrado en Vite, sin dependencias):

- `src/index.css`: solo lo global (tema, variables, estilos base y las utilidades `reveal` y `visually-hidden`).
- `Componente.module.css` junto a cada componente, con clases en camelCase.
- `src/components/`: piezas compartidas (`primitives`, `page`, `form` y `table` `.module.css`, y `button.ts`).
- Para extender una pieza compartida use `composes` y no redefina sus propiedades: en desarrollo Vite
  vuelve a emitir la clase compuesta y el orden de la cascada no está garantizado. Si una variante
  necesita cambiar algo, la pieza base lo expone como variable (por ejemplo `--card-top`).

## Siguientes fases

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
