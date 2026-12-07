import { Navigate, createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { AuthProvider } from "./auth/AuthProvider.tsx";
import { LoginPage } from "./auth/LoginPage.tsx";
import { RecuperarPage } from "./auth/RecuperarPage.tsx";
import { RegistroPage } from "./auth/RegistroPage.tsx";
import { RestablecerPage } from "./auth/RestablecerPage.tsx";
import { AppShell } from "./components/AppShell.tsx";
import Home from "./pages/Home.tsx";
import { DashboardPage } from "./informes/ui/DashboardPage.tsx";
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
  { path: "/login", element: <LoginPage /> },
  { path: "/registro", element: <RegistroPage /> },
  { path: "/recuperar", element: <RecuperarPage /> },
  { path: "/restablecer", element: <RestablecerPage /> },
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
      { path: "/dashboard", element: <DashboardPage /> },
      // The dashboard used to be called Informes.
      { path: "/informes", element: <Navigate to="/dashboard" replace /> },
    ],
  },
]);

/** AuthProvider decides the storage: this browser (demo mode) or the signed-in account. */
function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
}

export default App;
