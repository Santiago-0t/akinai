import { BrowserRouter, Routes, Route } from "react-router";
import { AppShell } from "./components/AppShell.tsx";
import Home from "./pages/Home.tsx";
import Login from "./pages/Login.tsx";
import Clientes from "./pages/Clientes.tsx";
import Productos from "./pages/Productos.tsx";
import Ventas from "./pages/Ventas.tsx";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<AppShell />}>
          <Route path="/" element={<Home />} />
          <Route path="/clientes" element={<Clientes />} />
          <Route path="/productos" element={<Productos />} />
          <Route path="/ventas" element={<Ventas />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
