import { useCallback, useEffect, useRef, useState } from 'react';

interface UseDragResizeOptions {
  initialSize: number;
  minSize: number;
  maxSize: number;
  direction: 'horizontal-right' | 'horizontal-left';
}

/**
 * Returns the current size (px) and a ref to attach to the drag handle element.
 * direction 'horizontal-right' = dragging increases size (right panel)
 * direction 'horizontal-left'  = dragging increases size when moving right (left panel)
 */
export function useDragResize({ initialSize, minSize, maxSize, direction }: UseDragResizeOptions) {
  const [size, setSize] = useState(initialSize);
  const dragging = useRef(false);
  const startX = useRef(0);
  const startSize = useRef(initialSize);

  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      dragging.current = true;
      startX.current = e.clientX;
      startSize.current = size;
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    },
    [size],
  );

  useEffect(() => {
    function onMouseMove(e: MouseEvent) {
      if (!dragging.current) return;
      const delta = e.clientX - startX.current;
      const next =
        direction === 'horizontal-right'
          ? startSize.current - delta // drag left → bigger right panel
          : startSize.current + delta; // drag right → bigger left panel
      setSize(Math.min(maxSize, Math.max(minSize, next)));
    }

    function onMouseUp() {
      if (!dragging.current) return;
      dragging.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [direction, minSize, maxSize]);

  return { size, onMouseDown };
}
