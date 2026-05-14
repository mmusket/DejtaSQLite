import type { DbHistoryEntry } from '../types/db';

const HISTORY_KEY = 'sqlite-browser:history';
const MAX_HISTORY = 20;

export function loadHistory(): DbHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as DbHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function upsertHistoryEntry(entry: DbHistoryEntry): DbHistoryEntry[] {
  const history = loadHistory().filter((h) => h.id !== entry.id);
  const updated = [{ ...entry, lastOpened: Date.now() }, ...history].slice(0, MAX_HISTORY);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  return updated;
}

export function removeHistoryEntry(id: string): DbHistoryEntry[] {
  const updated = loadHistory().filter((h) => h.id !== id);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  return updated;
}
