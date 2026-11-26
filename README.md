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
