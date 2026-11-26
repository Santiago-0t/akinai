export type KeyValueStorage = Pick<Storage, "getItem" | "setItem">;

/**
 * Stores a collection of records with an `id` as one JSON array under a single key.
 * Corrupt or foreign data reads as an empty collection instead of crashing the app.
 */
export class LocalStorageRepository<T extends { id: string }> {
  private readonly key: string;
  private readonly storage: KeyValueStorage;

  constructor(key: string, storage: KeyValueStorage = window.localStorage) {
    this.key = key;
    this.storage = storage;
  }

  async findAll(): Promise<T[]> {
    return this.read();
  }

  async save(record: T): Promise<void> {
    const records = this.read();
    const index = records.findIndex((r) => r.id === record.id);
    if (index === -1) {
      records.push(record);
    } else {
      records[index] = record;
    }
    this.write(records);
  }

  async remove(id: string): Promise<void> {
    this.write(this.read().filter((r) => r.id !== id));
  }

  private read(): T[] {
    const raw = this.storage.getItem(this.key);
    if (!raw) {
      return [];
    }
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }

  private write(records: T[]): void {
    this.storage.setItem(this.key, JSON.stringify(records));
  }
}
