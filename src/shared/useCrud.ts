import { useCallback, useEffect, useState } from "react";

/** The application-service shape every module exposes (clientes, productos, ...). */
export type CrudService<T, Input, Result extends { ok: boolean }> = {
  list(): Promise<T[]>;
  create(input: Input): Promise<Result>;
  update(id: string, input: Input): Promise<Result>;
  remove(id: string): Promise<void>;
};

/** Loads a collection and keeps it fresh after every successful change. */
export function useCrud<T, Input, Result extends { ok: boolean }>(
  service: CrudService<T, Input, Result>,
) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setItems(await service.list());
    setLoading(false);
  }, [service]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const afterSave = useCallback(
    async (result: Result) => {
      if (result.ok) {
        await refresh();
      }
      return result;
    },
    [refresh],
  );

  const create = useCallback(
    async (input: Input) => afterSave(await service.create(input)),
    [service, afterSave],
  );

  const update = useCallback(
    async (id: string, input: Input) => afterSave(await service.update(id, input)),
    [service, afterSave],
  );

  const remove = useCallback(
    async (id: string) => {
      await service.remove(id);
      await refresh();
    },
    [service, refresh],
  );

  return { items, loading, create, update, remove, refresh };
}
