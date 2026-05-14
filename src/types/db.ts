import type { SqlValue } from '@sqlite.org/sqlite-wasm';

export interface DbHistoryEntry {
  id: string;
  name: string;
  lastOpened: number; // timestamp ms
}

export interface TableInfo {
  name: string;
  type: 'table' | 'view';
  sql: string;
}

export interface QueryResult {
  columns: string[];
  rows: SqlValue[][];
}
