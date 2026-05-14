import type { SqlValue } from '@sqlite.org/sqlite-wasm';
import type { QueryResult } from '../types/db';

function CellValue({ value }: { value: SqlValue }) {
  if (value === null) {
    return <span className="italic text-neutral-400 dark:text-neutral-500">NULL</span>;
  }
  if (value instanceof Uint8Array || value instanceof Int8Array || value instanceof ArrayBuffer) {
    return <span className="italic text-neutral-400 dark:text-neutral-500">[BLOB]</span>;
  }
  return <span className="truncate">{String(value)}</span>;
}

interface DataGridProps {
  result: QueryResult;
  onRowClick?: (row: SqlValue[], columns: string[]) => void;
  selectedRowIndex?: number | null;
}

export function DataGrid({ result, onRowClick, selectedRowIndex }: DataGridProps) {
  const { columns, rows } = result;

  if (rows.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-neutral-400 dark:text-neutral-500">
        No rows returned.
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto">
      <table className="w-full table-fixed border-collapse text-sm">
        <thead className="sticky top-0 z-10 bg-neutral-50 dark:bg-neutral-800">
          <tr>
            {columns.map((col) => (
              <th
                key={col}
                className="whitespace-nowrap border-b border-r border-neutral-200 px-3 py-2 text-left font-semibold text-neutral-600 last:border-r-0 dark:border-neutral-700 dark:text-neutral-300"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIdx) => (
            <tr
              key={rowIdx}
              onClick={() => onRowClick?.(row, columns)}
              className={`cursor-pointer border-b border-neutral-100 transition-colors last:border-b-0 dark:border-neutral-700/50 ${
                selectedRowIndex === rowIdx
                  ? 'bg-indigo-50 dark:bg-indigo-900/30'
                  : 'hover:bg-neutral-50 dark:hover:bg-neutral-700/30'
              }`}
            >
              {row.map((cell, cellIdx) => (
                <td
                  key={cellIdx}
                  className="w-48 max-w-48 border-r border-neutral-100 px-3 py-2 text-neutral-800 last:border-r-0 dark:border-neutral-700/50 dark:text-neutral-200"
                >
                  <div className="truncate">
                    <CellValue value={cell} />
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
