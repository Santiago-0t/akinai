import { useCallback, useEffect, useState } from "react";
import type { ClienteService, SaveResult } from "../application/clienteService.ts";
import type { Cliente, ClienteInput } from "../domain/cliente.ts";

export function useClientes(service: ClienteService) {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setClientes(await service.list());
    setLoading(false);
  }, [service]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const afterSave = useCallback(
    async (result: SaveResult) => {
      if (result.ok) {
        await refresh();
      }
      return result;
    },
    [refresh],
  );

  const create = useCallback(
    async (input: ClienteInput) => afterSave(await service.create(input)),
    [service, afterSave],
  );

  const update = useCallback(
    async (id: string, input: ClienteInput) => afterSave(await service.update(id, input)),
    [service, afterSave],
  );

  const remove = useCallback(
    async (id: string) => {
      await service.remove(id);
      await refresh();
    },
    [service, refresh],
  );

  return { clientes, loading, create, update, remove };
}
