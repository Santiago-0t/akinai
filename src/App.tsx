import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { AppShell } from "./components/AppShell.tsx";
import Home from "./pages/Home.tsx";
import { InformesPage } from "./informes/ui/InformesPage.tsx";
import Login from "./pages/Login.tsx";
import { ClientesPage } from "./clientes/ui/ClientesPage.tsx";
import { ComprasPage } from "./compras/ui/ComprasPage.tsx";
import { NuevaCompraPage } from "./compras/ui/NuevaCompraPage.tsx";
import { ProductosPage } from "./productos/ui/ProductosPage.tsx";
import { NuevaVentaPage } from "./ventas/ui/NuevaVentaPage.tsx";
import { VentasPage } from "./ventas/ui/VentasPage.tsx";

/**
 * Data router (createBrowserRouter): needed for useBlocker, which keeps the sale
 * ticket from being lost by an accidental navigation.
 */
const router = createBrowserRouter([
  { path: "/login", element: <Login /> },
  {
    element: <AppShell />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/clientes", element: <ClientesPage /> },
      { path: "/productos", element: <ProductosPage /> },
      { path: "/ventas", element: <VentasPage /> },
      { path: "/ventas/nueva", element: <NuevaVentaPage /> },
      { path: "/compras", element: <ComprasPage /> },
      { path: "/compras/nueva", element: <NuevaCompraPage /> },
      { path: "/informes", element: <InformesPage /> },
    ],
  },
]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
