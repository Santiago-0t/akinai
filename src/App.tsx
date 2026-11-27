import { BrowserRouter, Routes, Route } from "react-router";
import { AppShell } from "./components/AppShell.tsx";
import Home from "./pages/Home.tsx";
import Login from "./pages/Login.tsx";
import { ClientesPage } from "./clientes/ui/ClientesPage.tsx";
import { ProductosPage } from "./productos/ui/ProductosPage.tsx";
import { NuevaVentaPage } from "./ventas/ui/NuevaVentaPage.tsx";
import { VentasPage } from "./ventas/ui/VentasPage.tsx";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<AppShell />}>
          <Route path="/" element={<Home />} />
          <Route path="/clientes" element={<ClientesPage />} />
          <Route path="/productos" element={<ProductosPage />} />
          <Route path="/ventas" element={<VentasPage />} />
          <Route path="/ventas/nueva" element={<NuevaVentaPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
