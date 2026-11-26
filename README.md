# akinai 商い

Base de un ERP pequeño para gestionar clientes, productos y ventas, hecho con React 19, React Router 8, TypeScript y Vite.

> *Akinai* (商い) significa «comercio, negocio» en japonés.

> **Estado: fase 1.** Está lista la estructura del proyecto y el enrutamiento entre módulos; las pantallas todavía son marcadores de posición.

## Módulos

| Ruta | Módulo | Estado |
|---|---|---|
| `/` | Inicio de sesión | Estructura |
| `/clientes` | Clientes | Estructura |
| `/productos` | Productos | Estructura |
| `/ventas` | Ventas | Estructura |

## Siguientes fases

- Formularios y listados de clientes y productos.
- Registro de ventas con cálculo de totales.
- Autenticación y persistencia de datos.

## Ejecutar

Requiere Node.js 22.22 o superior.

```bash
npm install
npm run dev        # servidor de desarrollo
npm run typecheck  # chequeo de tipos
npm run build      # chequeo de tipos + build de producción
```

## Autor

Santiago Otalvaro · [santiago-0t.github.io](https://santiago-0t.github.io/)
