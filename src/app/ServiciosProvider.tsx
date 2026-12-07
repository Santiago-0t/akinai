import { createContext, useContext, type ReactNode } from "react";
import type { Servicios } from "./servicios.ts";

const ServiciosContext = createContext<Servicios | null>(null);

/** Hands the pages the services for the current storage (demo or account). */
export function ServiciosProvider({ servicios, children }: { servicios: Servicios; children: ReactNode }) {
  return <ServiciosContext.Provider value={servicios}>{children}</ServiciosContext.Provider>;
}

export function useServicios(): Servicios {
  const servicios = useContext(ServiciosContext);
  if (!servicios) {
    throw new Error("useServicios must be used inside <ServiciosProvider>.");
  }
  return servicios;
}
