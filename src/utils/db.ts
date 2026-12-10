import Dexie, { type Table } from "dexie";

interface QueryCacheEntry {
  key: string;
  data: unknown;
  updatedAt: number;
}

export interface PendingMutation {
  id: string;
  endpoint: string;
  method: "POST" | "PUT" | "PATCH" | "DELETE";
  payload: unknown;
  queryKeysToInvalidate: string[][];
  createdAt: number;
  retries: number;
  status: "pending" | "failed";
}

const DB_NAME = "emara-offline";
// Name used before the rename to emara. Devices that still have it get their data
// copied over once (see moveLegacyData) so queued offline sales are not lost.
const LEGACY_DB_NAME = "pharmacare-offline";

const SCHEMA = {
  queryCache: "key, updatedAt",
  pendingMutations: "id, createdAt, status",
};

class EmaraDB extends Dexie {
  queryCache!: Table<QueryCacheEntry, string>;
  pendingMutations!: Table<PendingMutation, string>;

  constructor(name: string = DB_NAME) {
    super(name);
    this.version(1).stores(SCHEMA);
  }
}

async function moveLegacyData(target: EmaraDB): Promise<void> {
  try {
    if (!(await Dexie.exists(LEGACY_DB_NAME))) return;
    const legacy = new EmaraDB(LEGACY_DB_NAME);
    const [mutations, cache] = await Promise.all([
      legacy.pendingMutations.toArray(),
      legacy.queryCache.toArray(),
    ]);
    await target.transaction("rw", target.pendingMutations, target.queryCache, async () => {
      await target.pendingMutations.bulkPut(mutations);
      await target.queryCache.bulkPut(cache);
    });
    legacy.close();
    await Dexie.delete(LEGACY_DB_NAME);
  } catch (error) {
    // Keep the legacy database so nothing is lost; the copy is retried on next load.
    console.error("[offline-db] moving data from the old database failed", error);
  }
}

export const db = new EmaraDB();
// Runs before any other query on `db` is served.
db.on("ready", () => moveLegacyData(db));
