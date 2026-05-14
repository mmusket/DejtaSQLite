import { useDatabase } from '../providers/DatabaseProvider';
import type { TableInfo } from '../types/db';

interface DbSidebarProps {
  tables: TableInfo[];
  selectedTable: TableInfo | null;
  onSelectTable: (table: TableInfo) => void;
}

function TableListItem({
  table,
  isSelected,
  onClick,
}: {
  table: TableInfo;
  isSelected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-left text-sm transition-colors ${
        isSelected
          ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-200'
          : 'text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-700/50'
      }`}
    >
      <span className="text-xs opacity-50">{table.type === 'view' ? '👁' : '▦'}</span>
      <span className="truncate font-mono">{table.name}</span>
    </button>
  );
}

export function DbSidebar({ tables, selectedTable, onSelectTable }: DbSidebarProps) {
  const { dbName, closeDb } = useDatabase();

  const userTables = tables.filter((t) => t.type === 'table');
  const views = tables.filter((t) => t.type === 'view');

  return (
    <aside className="flex h-full w-full flex-col border-r border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-800">
      {/* App name */}
      <div className="shrink-0 border-b border-neutral-200 px-3 py-2 dark:border-neutral-700">
        <span className="text-xs font-bold tracking-wide text-indigo-600 dark:text-indigo-400">
          DejtaSQLite
        </span>
      </div>
      {/* DB header */}
      <div className="flex items-center gap-2 border-b border-neutral-200 px-3 py-3 dark:border-neutral-700">
        <span className="text-base">🗄</span>
        <span
          className="min-w-0 flex-1 truncate text-sm font-semibold text-neutral-800 dark:text-neutral-100"
          title={dbName ?? ''}
        >
          {dbName}
        </span>
        <button
          onClick={closeDb}
          title="Close database"
          className="rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 dark:hover:bg-neutral-700 dark:hover:text-neutral-300"
        >
          ✕
        </button>
      </div>

      {/* Scrollable list */}
      <nav className="flex-1 overflow-y-auto px-2 py-3">
        {userTables.length > 0 && (
          <section className="mb-4">
            <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
              Tables ({userTables.length})
            </p>
            <ul className="flex flex-col gap-0.5">
              {userTables.map((t) => (
                <li key={t.name}>
                  <TableListItem
                    table={t}
                    isSelected={selectedTable?.name === t.name}
                    onClick={() => onSelectTable(t)}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}

        {views.length > 0 && (
          <section>
            <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
              Views ({views.length})
            </p>
            <ul className="flex flex-col gap-0.5">
              {views.map((t) => (
                <li key={t.name}>
                  <TableListItem
                    table={t}
                    isSelected={selectedTable?.name === t.name}
                    onClick={() => onSelectTable(t)}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}

        {tables.length === 0 && (
          <p className="px-3 text-sm text-neutral-400 dark:text-neutral-500">No tables found.</p>
        )}
      </nav>
    </aside>
  );
}
