import { useEffect, useState, useCallback } from 'react';
import type { SqlValue } from '@sqlite.org/sqlite-wasm';
import Editor from '@monaco-editor/react';
import { useDatabase } from '../providers/DatabaseProvider';

interface RowEditorPanelProps {
  tableName: string;
  columns: string[];
  row: SqlValue[];
  pkColumn: string;
  onClose: () => void;
  onSaved: () => void;
}

function isJson(value: SqlValue): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!(trimmed.startsWith('{') || trimmed.startsWith('['))) return false;
  try {
    JSON.parse(trimmed);
    return true;
  } catch {
    return false;
  }
}

function JsonField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const [jsonError, setJsonError] = useState<string | null>(null);

  function handleChange(v: string | undefined) {
    const next = v ?? '';
    onChange(next);
    try {
      JSON.parse(next);
      setJsonError(null);
    } catch (e) {
      setJsonError(e instanceof Error ? e.message : 'Invalid JSON');
    }
  }

  return (
    <div className="flex min-h-[160px] flex-1 flex-col gap-1">
      <label className="shrink-0 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
        {label}
        <span className="ml-1 rounded bg-indigo-100 px-1 py-0.5 text-[10px] font-medium text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
          JSON
        </span>
      </label>
      <div className="min-h-0 flex-1 overflow-hidden rounded-md border border-neutral-200 dark:border-neutral-700">
        <Editor
          height="100%"
          language="json"
          value={value}
          theme="vs-dark"
          onChange={handleChange}
          options={{
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            fontSize: 12,
            tabSize: 2,
            wordWrap: 'on',
            lineNumbers: 'off',
            folding: true,
            automaticLayout: true,
          }}
        />
      </div>
      {jsonError && (
        <p className="font-mono text-[11px] text-red-500 dark:text-red-400">{jsonError}</p>
      )}
    </div>
  );
}

function ScalarField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
        {label}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-neutral-200 bg-white px-3 py-1.5 font-mono text-sm text-neutral-800 focus:border-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
      />
    </div>
  );
}

export function RowEditorPanel({
  tableName,
  columns,
  row,
  pkColumn,
  onClose,
  onSaved,
}: RowEditorPanelProps) {
  const { updateRow, saveToFile } = useDatabase();

  // Work with string representations internally; convert back on save
  const [values, setValues] = useState<string[]>([]);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  // Re-initialise when the selected row changes
  useEffect(() => {
    setValues(
      row.map((v) => {
        if (v === null) return '';
        if (v instanceof Uint8Array || v instanceof Int8Array || v instanceof ArrayBuffer)
          return '[BLOB]';
        if (typeof v === 'string' && isJson(v)) {
          // Pretty-print JSON for the editor
          try {
            return JSON.stringify(JSON.parse(v), null, 2);
          } catch {
            return String(v);
          }
        }
        return String(v);
      }),
    );
    setSaveError(null);
    setSaved(false);
  }, [row, columns]);

  const handleChange = useCallback((index: number, newValue: string) => {
    setValues((prev) => {
      const next = [...prev];
      next[index] = newValue;
      return next;
    });
    setSaved(false);
  }, []);

  function handleSave() {
    setSaveError(null);
    setSaved(false);
    setSaving(true);
    try {
      // Coerce string values back to appropriate SQLite types
      const sqlValues: SqlValue[] = values.map((v, i) => {
        if (row[i] === null && v === '') return null;
        const original = row[i];
        // Keep numbers as numbers
        if (typeof original === 'number') {
          const n = Number(v);
          return isNaN(n) ? v : n;
        }
        if (typeof original === 'bigint') return BigInt(v);
        return v;
      });

      const pkIndex = columns.indexOf(pkColumn);
      const pkValue = sqlValues[pkIndex];

      updateRow(tableName, columns, sqlValues, pkColumn, pkValue);

      saveToFile()
        .then(() => {
          setSaved(true);
          onSaved();
        })
        .catch((err) => {
          setSaveError(err instanceof Error ? err.message : 'Failed to write to file');
        })
        .finally(() => setSaving(false));
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Save failed');
      setSaving(false);
    }
  }

  const pkIndex = columns.indexOf(pkColumn);

  return (
    <aside className="flex h-full w-full flex-col border-l border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-800">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-4 py-3 dark:border-neutral-700">
        <div className="flex flex-col">
          <span className="text-xs text-neutral-400 dark:text-neutral-500">Editing row in</span>
          <span className="font-mono text-sm font-semibold text-neutral-800 dark:text-neutral-100">
            {tableName}
          </span>
        </div>
        <button
          onClick={onClose}
          className="rounded p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 dark:hover:bg-neutral-700 dark:hover:text-neutral-300"
          aria-label="Close panel"
        >
          ✕
        </button>
      </div>

      {/* Fields */}
      <div className="flex-1 min-h-0 flex flex-col gap-5 overflow-y-auto px-4 py-4">
          {columns.map((col, i) => {
            const raw = row[i];
            const isBlob =
              raw instanceof Uint8Array ||
              raw instanceof Int8Array ||
              raw instanceof ArrayBuffer;

            if (isBlob) {
              return (
                <div key={col} className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                    {col}
                  </span>
                  <p className="rounded-md border border-neutral-200 px-3 py-2 font-mono text-sm text-neutral-400 dark:border-neutral-700 dark:text-neutral-500">
                    [BLOB — not editable]
                  </p>
                </div>
              );
            }

            if (isJson(raw)) {
              return (
                <JsonField
                  key={col}
                  label={col}
                  value={values[i] ?? ''}
                  onChange={(v) => handleChange(i, v)}
                />
              );
            }

            return (
              <ScalarField
                key={col}
                label={col}
                value={values[i] ?? ''}
                onChange={(v) => handleChange(i, v)}
              />
            );
          })}
      </div>

      {/* Footer */}
      <div className="shrink-0 border-t border-neutral-200 px-4 py-3 dark:border-neutral-700">
        {pkIndex === -1 && (
          <p className="mb-2 text-xs text-amber-500 dark:text-amber-400">
            ⚠ No primary key column detected — using first column for UPDATE.
          </p>
        )}
        {saveError && (
          <p className="mb-2 font-mono text-xs text-red-500 dark:text-red-400">{saveError}</p>
        )}
        {saved && (
          <p className="mb-2 text-xs text-green-600 dark:text-green-400">✓ Saved successfully</p>
        )}
        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full rounded-md bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          {saving ? 'Saving…' : 'Save Changes'}
        </button>
      </div>
    </aside>
  );
}
