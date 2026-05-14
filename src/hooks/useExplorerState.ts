import { useState, useCallback, useEffect } from 'react';
import { useDatabase } from '../providers/DatabaseProvider';
import type { TableInfo, QueryResult } from '../types/db';

export interface ExplorerState {
  tables: TableInfo[];
  selectedTable: TableInfo | null;
  queryResult: QueryResult | null;
  queryError: string | null;
  pkColumn: string | null;
  selectTable: (table: TableInfo) => void;
  runQuery: (sql: string) => void;
  refreshCurrentTable: () => void;
}

export function useExplorerState(): ExplorerState {
  const { getTables, query } = useDatabase();

  const [tables, setTables] = useState<TableInfo[]>([]);
  const [selectedTable, setSelectedTable] = useState<TableInfo | null>(null);
  const [queryResult, setQueryResult] = useState<QueryResult | null>(null);
  const [queryError, setQueryError] = useState<string | null>(null);
  const [pkColumn, setPkColumn] = useState<string | null>(null);
  const [lastSql, setLastSql] = useState<string | null>(null);

  // Load tables whenever the hook mounts (db is already open at this point)
  useEffect(() => {
    setTables(getTables());
  }, [getTables]);

  const runQuery = useCallback(
    (sql: string) => {
      try {
        const result = query(sql);
        setQueryResult(result);
        setQueryError(null);
        setLastSql(sql);
      } catch (err) {
        setQueryError(err instanceof Error ? err.message : 'Query failed');
        setQueryResult(null);
      }
    },
    [query],
  );

  const detectPk = useCallback(
    (table: TableInfo): string | null => {
      try {
        const info = query(`PRAGMA table_info("${table.name}")`);
        // table_info columns: cid, name, type, notnull, dflt_value, pk
        const pkCol = info.rows.find((r) => Number(r[5]) === 1);
        return pkCol ? String(pkCol[1]) : (info.rows[0] ? String(info.rows[0][1]) : null);
      } catch {
        return null;
      }
    },
    [query],
  );

  const selectTable = useCallback(
    (table: TableInfo) => {
      setSelectedTable(table);
      const pk = detectPk(table);
      setPkColumn(pk);
      const sql = `SELECT * FROM "${table.name}" LIMIT 200`;
      runQuery(sql);
    },
    [runQuery, detectPk],
  );

  const refreshCurrentTable = useCallback(() => {
    if (lastSql) runQuery(lastSql);
  }, [lastSql, runQuery]);

  return { tables, selectedTable, queryResult, queryError, pkColumn, selectTable, runQuery, refreshCurrentTable };
}
