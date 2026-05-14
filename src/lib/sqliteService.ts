import sqlite3InitModule, { type Sqlite3Static, type Database, type SqlValue } from '@sqlite.org/sqlite-wasm';

let sqlite3: Sqlite3Static | null = null;

async function getSqlite3(): Promise<Sqlite3Static> {
  if (sqlite3) return sqlite3;
  sqlite3 = await sqlite3InitModule();
  return sqlite3;
}

export async function openDatabaseFromFile(file: File): Promise<Database> {
  const api = await getSqlite3();

  // Use the OPFS-backed VFS if available (persistent), fall back to in-memory
  const bytes = await file.arrayBuffer();
  const db = new api.oo1.DB();

  // Deserialize the file bytes into the in-memory db
  api.capi.sqlite3_deserialize(
    db.pointer!,
    'main',
    api.wasm.allocFromTypedArray(new Uint8Array(bytes)),
    bytes.byteLength,
    bytes.byteLength,
    api.capi.SQLITE_DESERIALIZE_FREEONCLOSE | api.capi.SQLITE_DESERIALIZE_RESIZEABLE,
  );

  return db;
}

export function exportDatabase(db: Database): Uint8Array {
  const api = sqlite3!;
  return api.capi.sqlite3_js_db_export(db.pointer!);
}

export function closeDatabase(db: Database): void {
  try {
    db.close();
  } catch {
    // already closed
  }
}

export function execQuery(db: Database, sql: string): { columns: string[]; rows: SqlValue[][] } {
  const columns: string[] = [];
  const rows: SqlValue[][] = [];

  db.exec({
    sql,
    columnNames: columns,
    resultRows: rows,
  });

  return { columns, rows };
}
