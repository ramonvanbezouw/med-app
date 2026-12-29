/**
 * A small promise wrapper around IndexedDB. Everything Smeerbeer stores lives here, on the device.
 * Apps on the same github.io address share storage, so the name must stay unique to Smeerbeer.
 */
import { Log, Med, Pack } from './models';

// The app was called Doosje before 0.25.0. Renaming the database would lose what is stored in it.
const DB_NAME = 'doosje';
const DB_VERSION = 1;

/** Steps from version n-1 to n, indexed by n. Add a step to change the structure. */
const UPGRADES: Record<number, (db: IDBDatabase) => void> = {
  1: (db) => {
    db.createObjectStore('meds', { keyPath: 'id' });
    db.createObjectStore('packs', { keyPath: 'id' });
    db.createObjectStore('logs', { keyPath: 'id' });
  },
};

export interface Tables {
  meds: Med;
  packs: Pack;
  logs: Log;
}
export type Table = keyof Tables;

export type Change = {
  [T in Table]: { table: T; put: Tables[T] } | { table: T; delete: string };
}[Table];

let opening: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  opening ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      for (let v = e.oldVersion + 1; v <= DB_VERSION; v++) UPGRADES[v]?.(req.result);
    };
    req.onsuccess = () => {
      const db = req.result;
      const forget = () => {
        db.close();
        opening = null;
      };
      // Let go when another tab upgrades the database or the browser closes it.
      db.onversionchange = forget;
      db.onclose = forget;
      resolve(db);
    };
    req.onerror = () => {
      opening = null;
      reject(req.error);
    };
  });
  return opening;
}

export async function readAll(): Promise<{ [T in Table]: Tables[T][] }> {
  const db = await open();
  const tx = db.transaction(['meds', 'packs', 'logs']);
  const all = <T extends Table>(table: T) =>
    new Promise<Tables[T][]>((resolve, reject) => {
      const req = tx.objectStore(table).getAll();
      req.onsuccess = () => resolve(req.result as Tables[T][]);
      req.onerror = () => reject(req.error);
    });
  const [meds, packs, logs] = await Promise.all([all('meds'), all('packs'), all('logs')]);
  return { meds, packs, logs };
}

/** Replaces the contents of every table in one transaction. */
export async function replaceAll(data: { [T in Table]: Tables[T][] }): Promise<void> {
  const db = await open();
  const tables: Table[] = ['meds', 'packs', 'logs'];
  const tx = db.transaction(tables, 'readwrite');
  for (const table of tables) {
    const store = tx.objectStore(table);
    store.clear();
    for (const row of data[table]) store.put(row);
  }
  return finished(tx);
}

/** Applies every change in one transaction: all of it is stored, or none. */
export async function write(changes: readonly Change[]): Promise<void> {
  if (!changes.length) return;
  const db = await open();
  const tx = db.transaction([...new Set(changes.map((c) => c.table))], 'readwrite');
  for (const c of changes) {
    if ('put' in c) tx.objectStore(c.table).put(c.put);
    else tx.objectStore(c.table).delete(c.delete);
  }
  return finished(tx);
}

function finished(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    tx.onerror = () => reject(tx.error);
  });
}
