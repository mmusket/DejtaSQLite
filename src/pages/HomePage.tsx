import { useDatabase } from '../providers/DatabaseProvider';
import { type DbHistoryEntry } from '../types/db';

function formatDate(timestamp: number): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(timestamp));
}

function HistoryItem({
  entry,
  onOpen,
  onRemove,
}: {
  entry: DbHistoryEntry;
  onOpen: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <li className="flex items-center gap-3 rounded-lg border border-neutral-200 bg-white px-4 py-3 shadow-sm dark:border-neutral-700 dark:bg-neutral-800">
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium text-neutral-900 dark:text-neutral-100">
          {entry.name}
        </span>
        <span className="text-xs text-neutral-500 dark:text-neutral-400">
          Last opened: {formatDate(entry.lastOpened)}
        </span>
      </div>
      <button
        onClick={() => onOpen(entry.id)}
        className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        Open
      </button>
      <button
        onClick={() => onRemove(entry.id)}
        aria-label="Remove from history"
        className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 dark:hover:bg-neutral-700 dark:hover:text-neutral-300"
      >
        ✕
      </button>
    </li>
  );
}

export function HomePage() {
  const { loading, error, history, openFile, openFileById, removeFromHistory } = useDatabase();

  return (
    <div className="flex min-h-screen flex-col items-center bg-neutral-50 px-4 py-16 dark:bg-neutral-900">
      {/* Hero */}
      <div className="mb-12 text-center">
        <h1 className="mb-2 text-4xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
          SQLite Browser
        </h1>
        <p className="text-neutral-500 dark:text-neutral-400">
          Open a local SQLite file directly in your browser — no server required.
        </p>
      </div>

      {/* Open button */}
      <button
        onClick={openFile}
        disabled={loading}
        className="mb-4 flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-lg font-semibold text-white shadow-md hover:bg-indigo-700 disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
      >
        {loading ? (
          <>
            <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            Loading…
          </>
        ) : (
          <>
            <span aria-hidden>📂</span> Open Database File
          </>
        )}
      </button>

      <p className="mb-10 text-sm text-neutral-400">Supports .db · .sqlite · .sqlite3 · .s3db</p>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="mb-6 w-full max-w-lg rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-700 dark:bg-red-900/30 dark:text-red-400"
        >
          {error}
        </div>
      )}

      {/* History */}
      {history.length > 0 && (
        <section className="w-full max-w-lg">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
            Recent Databases
          </h2>
          <ul className="flex flex-col gap-2">
            {history.map((entry) => (
              <HistoryItem
                key={entry.id}
                entry={entry}
                onOpen={openFileById}
                onRemove={removeFromHistory}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
