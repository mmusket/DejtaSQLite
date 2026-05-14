import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { type Database } from '@sqlite.org/sqlite-wasm';

interface FilePickerAcceptType {
  description?: string;
  accept: Record<string, string[]>;
}
interface FilePickerOptions {
  types?: FilePickerAcceptType[];
  multiple?: boolean;
}
interface WindowWithFilePicker extends Window {
  showOpenFilePicker(options?: FilePickerOptions): Promise<FileSystemFileHandle[]>;
}

// FileSystemFileHandle.requestPermission is not yet in the TS lib
interface FileSystemFileHandleWithPermission extends FileSystemFileHandle {
  requestPermission(descriptor: { mode: 'read' | 'readwrite' }): Promise<PermissionState>;
  queryPermission(descriptor: { mode: 'read' | 'readwrite' }): Promise<PermissionState>;
}
import { openDatabaseFromFile, closeDatabase, execQuery, exportDatabase } from '../lib/sqliteService';
import { loadHistory, upsertHistoryEntry, removeHistoryEntry } from '../lib/historyService';
import { saveFileHandle, loadFileHandle, deleteFileHandle } from '../lib/fileHandleStore';
import { type DbHistoryEntry, type QueryResult, type TableInfo } from '../types/db';
import type { SqlValue } from '@sqlite.org/sqlite-wasm';

// ─── Context shape ───────────────────────────────────────────────────────────

interface DatabaseContextValue {
  /** Currently open database, null when no file is loaded */
  db: Database | null;
  /** Display name of the currently open file */
  dbName: string | null;
  /** Whether a file is being loaded */
  loading: boolean;
  /** Last error message, null when everything is fine */
  error: string | null;
  /** Recently opened databases from localStorage */
  history: DbHistoryEntry[];
  /** Open a file using the browser File System Access API picker */
  openFile: () => Promise<void>;
  /** Re-open a file from history (user must pick the file again — browser security) */
  openFileById: (id: string) => Promise<void>;
  /** Remove an entry from history */
  removeFromHistory: (id: string) => void;
  /** Close the current database */
  closeDb: () => void;
  /** Run a SQL query against the open database */
  query: (sql: string) => QueryResult;
  /** List all user tables and views */
  getTables: () => TableInfo[];
  /**
   * Update a single row. Builds a parameterised UPDATE statement.
   * @param table  Table name
   * @param columns  All column names for the row
   * @param values   New values (in the same order as columns)
   * @param pkColumn Primary-key column name used for the WHERE clause
   * @param pkValue  Primary-key value of the row to update
   */
  updateRow: (
    table: string,
    columns: string[],
    values: SqlValue[],
    pkColumn: string,
    pkValue: SqlValue,
  ) => void;
  /** Serialize the in-memory DB and write it back to the original file */
  saveToFile: () => Promise<void>;
}

// ─── Context ─────────────────────────────────────────────────────────────────

const DatabaseContext = createContext<DatabaseContextValue | null>(null);

// ─── Provider ────────────────────────────────────────────────────────────────

export function DatabaseProvider({ children }: { children: ReactNode }) {
  const dbRef = useRef<Database | null>(null);
  const [dbName, setDbName] = useState<string | null>(null);
  const currentFileIdRef = useRef<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<DbHistoryEntry[]>(() => loadHistory());

  // Close the active db when the component unmounts
  useEffect(() => {
    return () => {
      if (dbRef.current) closeDatabase(dbRef.current);
    };
  }, []);

  const closeDb = useCallback(() => {
    if (dbRef.current) {
      closeDatabase(dbRef.current);
      dbRef.current = null;
    }
    setDbName(null);
    setError(null);
  }, []);

  const loadFile = useCallback(async (file: File, historyId?: string) => {
    setLoading(true);
    setError(null);

    // Close any previously open db
    if (dbRef.current) {
      closeDatabase(dbRef.current);
      dbRef.current = null;
    }

    try {
      const db = await openDatabaseFromFile(file);
      dbRef.current = db;
      setDbName(file.name);

      // Track the file ID so saveToFile knows which handle to write to
      const id = historyId ?? crypto.randomUUID();
      currentFileIdRef.current = id;

      // Persist to history
      const entry: DbHistoryEntry = {
        id,
        name: file.name,
        lastOpened: Date.now(),
      };
      setHistory(upsertHistoryEntry(entry));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to open database';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const openFile = useCallback(async () => {
    // File System Access API — modern browsers only
    if (!('showOpenFilePicker' in window)) {
      setError('File System Access API is not supported in this browser.');
      return;
    }

    try {
      const [fileHandle] = await (window as WindowWithFilePicker).showOpenFilePicker({
        types: [
          {
            description: 'SQLite Database',
            accept: { 'application/octet-stream': ['.db', '.sqlite', '.sqlite3', '.s3db'] },
          },
        ],
        multiple: false,
      });
      const file = await fileHandle.getFile();
      const id = crypto.randomUUID();
      await saveFileHandle(id, fileHandle);
      await loadFile(file, id);
    } catch (err: unknown) {
      // User cancelled the picker — not a real error
      if (err instanceof DOMException && err.name === 'AbortError') return;
      const message = err instanceof Error ? err.message : 'Failed to open file';
      setError(message);
    }
  }, [loadFile]);

  const openFileById = useCallback(
    async (id: string) => {
      try {
        // Try to use the stored handle first — no picker needed
        const stored = await loadFileHandle(id);
        if (stored) {
          const handle = stored as FileSystemFileHandleWithPermission;
          // Re-request permission if needed (required after page reload)
          const permission = await handle.queryPermission({ mode: 'read' });
          if (permission !== 'granted') {
            const result = await handle.requestPermission({ mode: 'read' });
            if (result !== 'granted') {
              setError('Permission to read the file was denied.');
              return;
            }
          }
          const file = await handle.getFile();
          await loadFile(file, id);
          return;
        }
      } catch {
        // Handle no longer valid — fall through to picker
      }

      // Fallback: show the picker (e.g. handle was cleared or browser restarted)
      if (!('showOpenFilePicker' in window)) {
        setError('File System Access API is not supported in this browser.');
        return;
      }
      try {
        const [fileHandle] = await (window as WindowWithFilePicker).showOpenFilePicker({
          types: [
            {
              description: 'SQLite Database',
              accept: { 'application/octet-stream': ['.db', '.sqlite', '.sqlite3', '.s3db'] },
            },
          ],
          multiple: false,
        });
        await saveFileHandle(id, fileHandle);
        const file = await fileHandle.getFile();
        await loadFile(file, id);
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const message = err instanceof Error ? err.message : 'Failed to open file';
        setError(message);
      }
    },
    [loadFile],
  );

  const removeFromHistory = useCallback((id: string) => {
    setHistory(removeHistoryEntry(id));
    deleteFileHandle(id).catch(() => {});
  }, []);

  const query = useCallback((sql: string): QueryResult => {
    if (!dbRef.current) throw new Error('No database is open');
    return execQuery(dbRef.current, sql);
  }, []);

  const updateRow = useCallback(
    (table: string, columns: string[], values: SqlValue[], pkColumn: string, pkValue: SqlValue) => {
      if (!dbRef.current) throw new Error('No database is open');
      const setClauses = columns.map((col) => `"${col}" = ?`).join(', ');
      const sql = `UPDATE "${table}" SET ${setClauses} WHERE "${pkColumn}" = ?`;
      dbRef.current.exec({ sql, bind: [...values, pkValue] });
    },
    [],
  );

  const saveToFile = useCallback(async () => {
    if (!dbRef.current) throw new Error('No database is open');
    const id = currentFileIdRef.current;
    if (!id) throw new Error('No file handle associated with this database');

    const handle = await loadFileHandle(id);
    if (!handle) throw new Error('File handle not found — please re-open the file');

    // Request write permission
    const writable = handle as FileSystemFileHandleWithPermission;
    const permission = await writable.queryPermission({ mode: 'readwrite' });
    if (permission !== 'granted') {
      const result = await writable.requestPermission({ mode: 'readwrite' });
      if (result !== 'granted') throw new Error('Write permission denied');
    }

    const bytes = exportDatabase(dbRef.current);
    // Copy into a plain ArrayBuffer — the wasm export may use a SharedArrayBuffer
    // which is not accepted by FileSystemWritableFileStream.write()
    const safeBytes = new Uint8Array(bytes);
    const stream = await handle.createWritable();
    await stream.write(safeBytes.buffer.slice(safeBytes.byteOffset, safeBytes.byteOffset + safeBytes.byteLength));
    await stream.close();
  }, []);

  const getTables = useCallback((): TableInfo[] => {
    if (!dbRef.current) return [];
    const result = execQuery(
      dbRef.current,
      `SELECT name, type, sql FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' ORDER BY type, name`,
    );
    return result.rows.map((row) => ({
      name: row[0] as string,
      type: row[1] as 'table' | 'view',
      sql: row[2] as string,
    }));
  }, []);

  const value: DatabaseContextValue = {
    db: dbRef.current,
    dbName,
    loading,
    error,
    history,
    openFile,
    openFileById,
    removeFromHistory,
    closeDb,
    query,
    getTables,
    updateRow,
    saveToFile,
  };

  return <DatabaseContext.Provider value={value}>{children}</DatabaseContext.Provider>;
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useDatabase(): DatabaseContextValue {
  const ctx = useContext(DatabaseContext);
  if (!ctx) throw new Error('useDatabase must be used within a <DatabaseProvider>');
  return ctx;
}
