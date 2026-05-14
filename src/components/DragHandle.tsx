interface DragHandleProps {
  onMouseDown: (e: React.MouseEvent) => void;
  orientation?: 'vertical';
}

export function DragHandle({ onMouseDown }: DragHandleProps) {
  return (
    <div
      onMouseDown={onMouseDown}
      className="group relative z-10 flex w-1 shrink-0 cursor-col-resize items-center justify-center bg-transparent hover:bg-indigo-500/30 active:bg-indigo-500/50"
      aria-hidden
    >
      {/* Wider invisible hit area */}
      <div className="absolute inset-y-0 -left-1 -right-1" />
    </div>
  );
}
