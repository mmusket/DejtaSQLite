import { useState } from 'react';
import type { SqlValue } from '@sqlite.org/sqlite-wasm';
import { DbSidebar } from '../components/DbSidebar';
import { TableView } from './TableView';
import { RowEditorPanel } from '../components/RowEditorPanel';
import { DragHandle } from '../components/DragHandle';
import { useExplorerState } from '../hooks/useExplorerState';
import { useDragResize } from '../hooks/useDragResize';

type ViewMode = 'table' | 'json';

interface SelectedRow {
  row: SqlValue[];
  columns: string[];
  index: number;
}

export function ExplorerPage() {
  const { tables, selectedTable, queryResult, queryError, pkColumn, selectTable, runQuery, refreshCurrentTable } =
    useExplorerState();

  const [selectedRow, setSelectedRow] = useState<SelectedRow | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('table');

  const sidebar = useDragResize({ initialSize: 240, minSize: 160, maxSize: 480, direction: 'horizontal-left' });
  const editor = useDragResize({ initialSize: 384, minSize: 280, maxSize: 720, direction: 'horizontal-right' });
  const jsonList = useDragResize({ initialSize: 288, minSize: 160, maxSize: 600, direction: 'horizontal-left' });

  function handleRowClick(row: SqlValue[], columns: string[], index: number) {
    setSelectedRow((prev) => (prev?.index === index ? null : { row, columns, index }));
  }

  function handlePanelClose() {
    setSelectedRow(null);
  }

  function handleSaved() {
    refreshCurrentTable();
  }

  function handleViewModeChange(mode: ViewMode) {
    setViewMode(mode);
    // Close editor when switching modes so the layout doesn't look broken
    setSelectedRow(null);
  }

  const effectivePk = pkColumn ?? selectedRow?.columns[0] ?? null;

  // In JSON mode the ID list is narrow; the editor fills the rest
  const jsonModeEditorOpen = viewMode === 'json' && selectedRow != null && selectedTable != null && effectivePk != null;

  return (
    <div className="flex h-screen overflow-hidden bg-neutral-50 dark:bg-neutral-900">
      {/* Left: DB / table list */}
      <div style={{ width: sidebar.size }} className="flex shrink-0">
        <DbSidebar tables={tables} selectedTable={selectedTable} onSelectTable={selectTable} />
      </div>

      <DragHandle onMouseDown={sidebar.onMouseDown} />

      {/* Middle: table data — resizable narrow list in JSON+editor mode */}
      <main
        style={jsonModeEditorOpen ? { width: jsonList.size } : undefined}
        className={`flex flex-col overflow-hidden ${
          jsonModeEditorOpen ? 'shrink-0' : 'min-w-0 flex-1'
        }`}
      >
        <TableView
          selectedTable={selectedTable}
          queryResult={queryResult}
          queryError={queryError}
          onRunQuery={runQuery}
          selectedRowIndex={selectedRow?.index ?? null}
          viewMode={viewMode}
          onViewModeChange={handleViewModeChange}
          pkColumn={pkColumn}
          onRowClick={(row, cols) => {
            const idx = queryResult?.rows.indexOf(row) ?? -1;
            handleRowClick(row, cols, idx);
          }}
        />
      </main>

      {/* Right: row editor */}
      {selectedRow && selectedTable && effectivePk && (
        <>
          <DragHandle onMouseDown={viewMode === 'json' ? jsonList.onMouseDown : editor.onMouseDown} />
          <div
            style={viewMode === 'table' ? { width: editor.size } : undefined}
            className={`flex ${viewMode === 'json' ? 'min-w-0 flex-1' : 'shrink-0'}`}
          >
            <RowEditorPanel
              tableName={selectedTable.name}
              columns={selectedRow.columns}
              row={selectedRow.row}
              pkColumn={effectivePk}
              onClose={handlePanelClose}
              onSaved={handleSaved}
            />
          </div>
        </>
      )}
    </div>
  );
}

