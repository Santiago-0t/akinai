# akinai 商い

Base de un ERP pequeño para gestionar clientes, productos y ventas, hecho con React 19, React Router 8, TypeScript y Vite.

> *Akinai* (商い) significa «comercio, negocio» en japonés.

> **Estado:** Dashboard, Clientes, Productos, Ventas y Compras funcionan, en modo demo o con una cuenta en Supabase.

## Módulos

| Ruta | Módulo | Estado |
|---|---|---|
| `/` | Presentación | Qué es akinai y cómo funciona; se abre desde el logo «akinai» |
| `/login`, `/registro` | Cuentas | Listo: entrar, crear cuenta, recuperar y restablecer la contraseña (`/recuperar`, `/restablecer`) |
| `/clientes` | Clientes | Listo: listado, búsqueda, alta, edición y borrado |
| `/productos` | Productos | Listo: catálogo, búsqueda, filtro de stock bajo, alta, edición, borrado e historial de inventario |
| `/compras` | Compras | Listo: compras a proveedores con costo promedio, historial, búsqueda y anulación; proveedores |
| `/dashboard` | Dashboard | Listo: ventas, utilidad, IVA y compras por periodo; ventas por día, IVA por tarifa, por producto y por cliente (antes `/informes`, que redirige aquí) |
| `/ventas` | Ventas | Listo: registro con descuentos e IVA, descuento de stock, historial, búsqueda y anulación |

Cada colección (clientes, proveedores, productos, ventas, compras y movimientos) se guarda detrás de un puerto
(`ClienteRepository`, `ProductoRepository`…). Un único punto de composición, `src/app/servicios.ts`, arma todos los
servicios sobre un conjunto de repositorios y `ServiciosProvider` se los entrega a las páginas (`useServicios()`): en
modo demo son los de `localStorage`; con una cuenta, los de Supabase. Cada módulo (`src/clientes/`, `src/productos/`,
`src/proveedores/`, `src/compras/`, `src/inventario/`, `src/ventas/`) se organiza en `domain/`, `application/`,
`infrastructure/` y `ui/`; lo común vive en `src/shared/`.

Las ventas se registran en su propia página, **`/ventas/nueva`**, pensada como caja: el catálogo en
tarjetas a la izquierda (tocar una agrega una unidad; buscar y pulsar Enter agrega la primera coincidencia) y el
ticket a la derecha. En escritorio la página ocupa justo la ventana: solo se desplazan el catálogo y las líneas
del ticket, mientras el cliente, los totales y el botón de registrar quedan siempre a la vista. En el teléfono el
ticket es un panel inferior que se abre desde una barra con las unidades y el total. Si hay productos en el
ticket, salir de la página pide confirmación (`useBlocker`, por eso la app usa `createBrowserRouter`) y recargar o
cerrar la pestaña muestra el aviso del navegador.

Los **proveedores** viven en la pestaña *Proveedores* de Compras (`src/proveedores/`, clave
`akinai.proveedores`). Comparten con los clientes las reglas de nombre, documento, email, teléfono y ciudad
(`validateProveedor` reutiliza `validateCliente`) y el formulario (`TerceroForm`), y añaden la persona de contacto.

Una **compra** (`/compras/nueva`, con el mismo diseño de caja que la venta) registra el proveedor, su número de
factura y, por producto, la cantidad y el costo unitario con IVA incluido. Suma el stock con un movimiento de
inventario y recalcula el **costo promedio ponderado** del producto: 10 und a $1.000 + 10 und a $1.400 → $1.200
(si no había stock o el costo era desconocido, el de la compra pasa a ser el costo). Con el costo, la tabla de
productos muestra el **margen** sobre el precio. Una compra se anula solo si su stock sigue disponible: las
unidades salen y el costo vuelve al que tenía antes de la compra (cada línea lo guarda), salvo que una compra
posterior ya lo haya cambiado; en ese caso se conserva el actual.

El **dashboard** (primer enlace de la barra; cálculos en `src/informes/`) se calcula en el navegador a partir de ventas y compras, para hoy, esta
semana (desde el lunes), este mes, el mes anterior o un rango de fechas: total vendido, número de ventas y ticket
promedio, utilidad y margen, IVA generado y compras del periodo; un gráfico de ventas por día, el IVA por tarifa
(base gravable, IVA y total, para la declaración) y las ventas por producto y por cliente. La utilidad usa el costo
que cada línea de venta guarda al venderse (`costoUnitario`); las líneas vendidas sin costo conocido no cuentan para
el margen, y las ventas anteriores a las tarifas de IVA se informan aparte, sin desglose.

Las ventas no se borran: se **anulan**, quedan en el historial y devuelven su stock. Cada venta guarda
una copia del nombre y el precio de sus productos, así que editar el catálogo no altera el historial.

Cada producto tiene su **tarifa de IVA** (19 %, 5 % o exento) y su precio ya la incluye: es lo que paga el
cliente. Los productos guardados antes de existir la tarifa se leen con 19 %. En la venta cada línea admite un
**descuento** en porcentaje, y la venta muestra subtotal, descuento, total y el IVA que el total ya incluye por
tarifa (base = total ÷ (1 + tarifa), redondeado una vez por tarifa). Las ventas anteriores a este cambio se
siguen mostrando tal como se cobraron, sin desglose de IVA.

El **inventario** guarda cada cambio de stock como un movimiento (`src/inventario/`, clave
`akinai.movimientos`): el stock inicial al crear el producto, las ventas, las anulaciones y dos acciones
manuales del botón *Inventario* de cada producto, **Registrar entrada** (suma unidades) y **Ajustar stock**
(fija lo contado), ambas con motivo obligatorio. El stock ya no se edita en el formulario del producto: solo se
indica al crearlo. Todos los cambios pasan por `moverStock`, que actualiza el producto y registra el movimiento.

Desde el detalle de una venta, **Imprimir comprobante** abre el diálogo de impresión del navegador (imprimir o
guardar como PDF) con un comprobante numerado: cliente y documento, líneas, descuentos, total y la discriminación
del IVA incluido. Se arma con `@media print` sin librerías (`src/ventas/ui/Comprobante.tsx` y las reglas de
impresión de `src/index.css`). No es una factura electrónica DIAN.

Los formularios solo aceptan los caracteres válidos de cada campo (precios con dígitos y punto de miles,
documentos según su tipo, nombres con letras, números y `. , - & ' ( )`…). La regla vive en un solo lugar,
`src/shared/charset.ts`: los formularios la usan para bloquear lo que se escribe o pega, y el dominio para
validar los datos lleguen por donde lleguen.

Campos especiales: la **ciudad** se autocompleta con los 1.122 municipios de la DIVIPOLA del DANE
(`src/shared/data/municipiosColombia.ts`, se descarga al enfocar el campo; para actualizarla:
`node scripts/generate-municipios.mjs`), el **precio** se escribe con formato de pesos colombianos y el
**stock** usa botones − / + (o las flechas del teclado), con el 0 solo como texto de ejemplo.
Los desplegables usan un componente propio (`Select`) en lugar del `<select>` nativo: el navegador dibuja la
lista nativa fuera del control de la página y en algunos sistemas (Linux/Wayland) puede quedar fuera de la
pantalla; el propio se abre hacia arriba si no cabe y nunca lo recorta el diálogo. Con un diálogo abierto, la
página de fondo no se desplaza.

La portada explica el flujo de trabajo en un **carrusel** de cuatro pasos (`src/pages/PasosCarrusel.tsx`: desplazamiento nativo
con anclaje, flechas, puntos, teclado y sin avance automático). Todas las páginas, salvo las de caja, terminan en un
**footer** con la marca y el contacto del desarrollador (`src/components/Footer.tsx`).

En pantallas de hasta 720 px la cabecera se reduce a una barra con el logo y un botón ☰ que abre una barra
lateral con los módulos y el selector de tema (`src/components/MobileNav.tsx`).

## Estilos

CSS puro con **CSS Modules** (integrado en Vite, sin dependencias):

- `src/index.css`: solo lo global (tema, variables, estilos base y las utilidades `reveal` y `visually-hidden`).
- `Componente.module.css` junto a cada componente, con clases en camelCase.
- `src/components/`: piezas compartidas (`primitives`, `page`, `form` y `table` `.module.css`, y `button.ts`).
- Para extender una pieza compartida use `composes` y no redefina sus propiedades: en desarrollo Vite
  vuelve a emitir la clase compuesta y el orden de la cascada no está garantizado. Si una variante
  necesita cambiar algo, la pieza base lo expone como variable (por ejemplo `--card-top`).
- **Tema claro/oscuro**: cada color de `src/theme/theme.css` se define con `light-dark(claro, oscuro)`. Por
  defecto sigue al sistema operativo; el selector de la cabecera lo fuerza con `data-theme` en `<html>` y lo
  guarda en `localStorage` (`akinai.theme`). Un script en `index.html` lo aplica antes de pintar, sin parpadeo.
  El oscuro es la paleta Sakura original; el claro es una variante propia que cumple contraste WCAG AA.

## Siguientes fases

- Autenticación y persistencia de datos.

## Ejecutar

Requiere Node.js 22.22 o superior.

```bash
npm install
npm run dev        # servidor de desarrollo
npm run typecheck  # chequeo de tipos
npm run build      # chequeo de tipos + build de producción
npm test           # tests (Vitest)
npm run test:e2e   # pruebas de navegador (Playwright)
```

### Pruebas de navegador

`e2e/` contiene las pruebas de Playwright, en escritorio y en un teléfono emulado (los archivos `*.mobile.spec.ts`).
Levantan su propio servidor de desarrollo en el puerto 5199. Usan el Brave del sistema si existe en
`/usr/bin/brave`; otro navegador se indica con `PW_CHROMIUM_PATH`, y en CI basta `npx playwright install chromium`.
Para probar un despliegue sin servidor de desarrollo: `E2E_BASE_URL=http://localhost:8088 npm run test:e2e`.

### Cuentas y modo demo

Sin cuenta, akinai funciona en **modo demo**: los datos se guardan solo en ese navegador y un aviso lo recuerda. Con
una cuenta (`/registro`, `/login`), los datos viven en Supabase y siguen al usuario a cualquier dispositivo; al salir
se vuelve al modo demo, cuyos datos quedan intactos. `src/auth/AuthProvider.tsx` escucha la sesión y entrega a las
páginas los servicios del navegador o los de Supabase. La contraseña exige al menos 8 caracteres con letras (a–z) y números
(la misma regla en el formulario y en `supabase/config.jsonc`), y la recuperación responde igual exista o no la
cuenta, para no revelar qué correos están registrados.

Al entrar a una cuenta **vacía** con datos del modo demo en el navegador, akinai ofrece pasarlos a la cuenta
(`src/app/importar.ts`). Cortar y repetir no duplica nada (los registros se escriben por id y los movimientos solo si
faltan) y elegir «Ahora no» se recuerda en ese navegador. Al terminar, ofrece borrar la copia del modo demo del
navegador, para que quien lo use después (un computador compartido) no la encuentre; también se puede conservar.

La app lee `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` (ver `.env.example`); sin ellas solo ofrece el modo
demo. La clave publicable puede ir en el frontend: la protección real es la seguridad por fila de la base de datos.
Para desarrollar, `npm run db:env` escribe ambas en `.env.local` a partir del Supabase local, y las pruebas de
navegador de cuentas leen los correos de recuperación desde Mailpit (`http://127.0.0.1:54324`).

### Base de datos (Supabase local)

Las cuentas de usuario y sus datos viven en Supabase (PostgreSQL). Para desarrollar y probar se usa un Supabase
local sobre Docker, sin cuenta en la nube:

```bash
npm run db:start   # levanta Supabase local (la primera vez descarga sus imágenes)
npm run db:reset   # recrea la base local aplicando supabase/migrations
npm run db:env     # escribe .env.local con la URL y la clave del Supabase local
npm run test:db    # pruebas de seguridad por fila (RLS) con dos usuarios reales
npm run db:stop
```

El esquema está en `supabase/migrations/`. Cada fila lleva el `user_id` de su dueño (lo completa la base) y la
seguridad por fila (RLS) deja que cada usuario lea y cambie solo lo suyo: las ventas y las compras no se borran y,
una vez registradas, solo pueden anularse (un trigger rechaza cualquier otro cambio, venga de donde venga), los
movimientos de inventario no se modifican ni se borran y un visitante sin sesión no tiene permisos.

### Con Docker

```bash
docker compose up -d --build   # http://localhost:8088 (solo modo demo)
npm run docker:cuentas         # igual, con cuentas: usa la URL y la clave de .env.local
docker compose down
```

Sin variables de Supabase, la imagen solo ofrece el modo demo. `npm run docker:cuentas` la construye con
`VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` de `.env.local` (con el Supabase local: `npm run db:start` y
`npm run db:env`); para un proyecto en la nube, basta con poner sus valores en ese archivo o en el entorno.

El `Dockerfile` compila la app con Node y la sirve con nginx (`nginx.conf`), que devuelve `index.html` para las
rutas del cliente (`/ventas/nueva`, `/dashboard`…) y guarda en caché un año los archivos de `assets/`, que llevan
un hash en el nombre.

## Autor

Santiago Otalvaro · [santiago-0t.github.io](https://santiago-0t.github.io/)

## Licencia

[MIT](LICENSE): gratis y de uso libre, también para modificarlo o usarlo en un negocio.
