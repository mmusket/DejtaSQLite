import { useState, useRef, useEffect } from 'react';
import type { SqlValue } from '@sqlite.org/sqlite-wasm';
import { DataGrid } from '../components/DataGrid';
import type { QueryResult, TableInfo } from '../types/db';

type ViewMode = 'table' | 'json';

interface TableViewProps {
  selectedTable: TableInfo | null;
  queryResult: QueryResult | null;
  queryError: string | null;
  onRunQuery: (sql: string) => void;
  onRowClick?: (row: SqlValue[], columns: string[]) => void;
  selectedRowIndex?: number | null;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  pkColumn?: string | null;
}

// ── JSON-mode helpers ────────────────────────────────────────────────────────

function isJsonValue(value: SqlValue): boolean {
  if (typeof value !== 'string') return false;
  const t = value.trim();
  if (!t.startsWith('{') && !t.startsWith('[')) return false;
  try { JSON.parse(t); return true; } catch { return false; }
}

function getIdColIndex(columns: string[], rows: SqlValue[][], pkColumn?: string | null): number {
  if (pkColumn) {
    const idx = columns.indexOf(pkColumn);
    if (idx !== -1) return idx;
  }
  // First column whose values are not JSON strings
  for (let i = 0; i < columns.length; i++) {
    if (!rows.some((r) => isJsonValue(r[i]))) return i;
  }
  return 0;
}

function JsonIdList({
  result,
  pkColumn,
  onRowClick,
  selectedRowIndex,
}: {
  result: QueryResult;
  pkColumn?: string | null;
  onRowClick?: (row: SqlValue[], columns: string[]) => void;
  selectedRowIndex?: number | null;
}) {
  const colIndex = getIdColIndex(result.columns, result.rows, pkColumn);
  const colName = result.columns[colIndex];

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="shrink-0 border-b border-neutral-200 bg-neutral-50 px-3 py-1.5 font-mono text-xs font-semibold text-neutral-500 dark:border-neutral-700 dark:bg-neutral-800/50 dark:text-neutral-400">
        {colName}
      </div>
      <ul className="flex-1 overflow-y-auto">
        {result.rows.map((row, i) => {
          const val = row[colIndex];
          const display = val === null ? '(null)' : String(val);
          const isSelected = selectedRowIndex === i;
          return (
            <li
              key={i}
              role="button"
              tabIndex={0}
              onClick={() => onRowClick?.(row, result.columns)}
              onKeyDown={(e) => e.key === 'Enter' && onRowClick?.(row, result.columns)}
              className={`cursor-pointer border-b border-neutral-100 px-3 py-2.5 font-mono text-sm transition-colors dark:border-neutral-700/50 ${
                isSelected
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300'
                  : 'text-neutral-800 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-700/40'
              }`}
            >
              {display}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function TableView({
  selectedTable,
  queryResult,
  queryError,
  onRunQuery,
  onRowClick,
  selectedRowIndex,
  viewMode,
  onViewModeChange,
  pkColumn,
}: TableViewProps) {
  const [sql, setSql] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea to fit content
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [sql]);

  function handleRunQuery(e: React.FormEvent) {
    e.preventDefault();
    if (sql.trim()) onRunQuery(sql.trim());
  }

  if (!selectedTable) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 text-neutral-400 dark:text-neutral-500">
        <span className="text-4xl">▦</span>
        <p className="text-sm">Select a table from the sidebar to get started.</p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Toolbar */}
      <div className="flex shrink-0 items-center gap-3 border-b border-neutral-200 bg-white px-4 py-2 dark:border-neutral-700 dark:bg-neutral-800">
        <h2 className="font-mono text-sm font-semibold text-neutral-800 dark:text-neutral-100">
          {selectedTable.name}
        </h2>
        <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs text-neutral-500 dark:bg-neutral-700 dark:text-neutral-400">
          {selectedTable.type}
        </span>

        {/* Spacer */}
        <div className="flex-1" />

        {/* View mode toggle */}
        <div className="flex items-center rounded-md border border-neutral-200 bg-neutral-50 p-0.5 dark:border-neutral-700 dark:bg-neutral-900">
          {(['table', 'json'] as ViewMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onViewModeChange(mode)}
              className={`rounded px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                viewMode === mode
                  ? 'bg-white text-neutral-800 shadow-sm dark:bg-neutral-700 dark:text-neutral-100'
                  : 'text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-200'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* SQL query bar */}
      <form
        onSubmit={handleRunQuery}
        className="flex shrink-0 items-start gap-2 border-b border-neutral-200 bg-neutral-50 px-4 py-2 dark:border-neutral-700 dark:bg-neutral-800/50"
      >
        <textarea
          ref={textareaRef}
          rows={1}
          value={sql}
          onChange={(e) => setSql(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              if (sql.trim()) onRunQuery(sql.trim());
            }
          }}
          placeholder={`SELECT * FROM "${selectedTable.name}" WHERE …`}
          spellCheck={false}
          className="flex-1 resize-none overflow-hidden rounded-md border border-neutral-200 bg-white px-3 py-1.5 font-mono text-sm text-neutral-800 placeholder-neutral-400 focus:border-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-400 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder-neutral-600"
        />
        <button
          type="submit"
          disabled={!sql.trim()}
          className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          Run
        </button>
        <button
          type="button"
          onClick={() => {
            setSql('');
            onRunQuery(`SELECT * FROM "${selectedTable.name}" LIMIT 200`);
          }}
          className="rounded-md px-3 py-1.5 text-sm text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-700"
        >
          Reset
        </button>
      </form>

      {/* Error */}
      {queryError && (
        <div
          role="alert"
          className="shrink-0 border-b border-red-200 bg-red-50 px-4 py-2 font-mono text-xs text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400"
        >
          {queryError}
        </div>
      )}

      {/* Row count */}
      {queryResult && !queryError && (
        <div className="shrink-0 border-b border-neutral-100 bg-neutral-50 px-4 py-1 text-xs text-neutral-400 dark:border-neutral-700/50 dark:bg-neutral-800/30 dark:text-neutral-500">
          {queryResult.rows.length} row{queryResult.rows.length !== 1 ? 's' : ''}
          {queryResult.rows.length === 200 ? ' (limit 200)' : ''}
        </div>
      )}

      {/* Grid / JSON list */}
      <div className="min-h-0 flex-1 overflow-hidden">
        {queryResult ? (
          viewMode === 'json' ? (
            <JsonIdList
              result={queryResult}
              pkColumn={pkColumn}
              onRowClick={onRowClick}
              selectedRowIndex={selectedRowIndex}
            />
          ) : (
            <DataGrid
              result={queryResult}
              onRowClick={onRowClick}
              selectedRowIndex={selectedRowIndex}
            />
          )
        ) : (
          !queryError && (
            <div className="flex h-full items-center justify-center text-sm text-neutral-400 dark:text-neutral-500">
              Run a query to see results.
            </div>
          )
        )}
      </div>
    </div>
  );
}
