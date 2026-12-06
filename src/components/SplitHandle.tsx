import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

interface SplitHandleProps {
  orientation: 'vertical' | 'horizontal';
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  label: string;
  step?: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function SplitHandle({
  orientation,
  value,
  min,
  max,
  onChange,
  label,
  step = 16,
}: SplitHandleProps) {
  const [dragging, setDragging] = useState(false);
  const handleRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const pointerIdRef = useRef<number | null>(null);
  const cleanupWindowRef = useRef<(() => void) | null>(null);
  const startRef = useRef({ position: 0, value });
  const latestRef = useRef({ orientation, min, max, onChange });
  latestRef.current = { orientation, min, max, onChange };

  const applyPosition = useCallback((clientX: number, clientY: number) => {
    if (!draggingRef.current) return;
    const { orientation: dir, min: minVal, max: maxVal, onChange: emit } = latestRef.current;
    if (dir === 'horizontal') {
      const delta = startRef.current.position - clientY;
      emit(clamp(Math.round(startRef.current.value + delta), minVal, maxVal));
      return;
    }
    const parent = handleRef.current?.parentElement;
    if (!parent) return;
    const width = parent.getBoundingClientRect().width;
    if (width <= 0) return;
    const delta = (clientX - startRef.current.position) / width;
    emit(clamp(Number((startRef.current.value + delta).toFixed(4)), minVal, maxVal));
  }, []);

  const stopDrag = useCallback((restoreInitial = false) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    cleanupWindowRef.current?.();
    cleanupWindowRef.current = null;
    const el = handleRef.current;
    const pointerId = pointerIdRef.current;
    pointerIdRef.current = null;
    if (el && pointerId !== null) {
      try {
        if (el.hasPointerCapture(pointerId)) {
          el.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore release failures when capture was unavailable.
      }
    }
    document.body.classList.remove('is-split-dragging');
    setDragging(false);
    if (restoreInitial) {
      const { min: minVal, max: maxVal, onChange: emit } = latestRef.current;
      emit(clamp(startRef.current.value, minVal, maxVal));
    }
  }, []);

  useEffect(
    () => () => {
      cleanupWindowRef.current?.();
      cleanupWindowRef.current = null;
      document.body.classList.remove('is-split-dragging');
    },
    [],
  );

  const attachWindowListeners = () => {
    cleanupWindowRef.current?.();
    const onWindowMove = (event: PointerEvent) => {
      applyPosition(event.clientX, event.clientY);
    };
    const onWindowUp = () => {
      stopDrag(false);
    };
    const onWindowCancel = () => {
      stopDrag(false);
    };
    const onWindowBlur = () => {
      stopDrag(false);
    };
    const onWindowKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        stopDrag(true);
      }
    };
    window.addEventListener('pointermove', onWindowMove);
    window.addEventListener('pointerup', onWindowUp);
    window.addEventListener('pointercancel', onWindowCancel);
    window.addEventListener('blur', onWindowBlur);
    window.addEventListener('keydown', onWindowKeyDown, true);
    cleanupWindowRef.current = () => {
      window.removeEventListener('pointermove', onWindowMove);
      window.removeEventListener('pointerup', onWindowUp);
      window.removeEventListener('pointercancel', onWindowCancel);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('keydown', onWindowKeyDown, true);
    };
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    draggingRef.current = true;
    pointerIdRef.current = event.pointerId;
    startRef.current = {
      position: orientation === 'horizontal' ? event.clientY : event.clientX,
      value,
    };
    attachWindowListeners();
    document.body.classList.add('is-split-dragging');
    setDragging(true);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Synthetic or headless pointer events may not support pointer capture.
    }
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    applyPosition(event.clientX, event.clientY);
  };

  const finish = () => {
    stopDrag(false);
  };

  return (
    <div
      ref={handleRef}
      className={`split-handle${orientation === 'horizontal' ? ' split-handle--horizontal' : ''}${
        dragging ? ' is-dragging' : ''
      }`}
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-orientation={orientation}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={Number(value.toFixed(3))}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finish}
      onPointerCancel={finish}
      onLostPointerCapture={finish}
      onDoubleClick={() => onChange(orientation === 'vertical' ? 0.5 : 190)}
      onKeyDown={(event) => {
        if (orientation === 'vertical') {
          if (event.key === 'ArrowLeft') {
            event.preventDefault();
            onChange(clamp(Number((value - 0.02).toFixed(4)), min, max));
          } else if (event.key === 'ArrowRight') {
            event.preventDefault();
            onChange(clamp(Number((value + 0.02).toFixed(4)), min, max));
          } else if (event.key === 'Home') {
            event.preventDefault();
            onChange(min);
          } else if (event.key === 'End') {
            event.preventDefault();
            onChange(max);
          }
          return;
        }
        if (event.key === 'ArrowUp') {
          event.preventDefault();
          onChange(clamp(value + step, min, max));
        } else if (event.key === 'ArrowDown') {
          event.preventDefault();
          onChange(clamp(value - step, min, max));
        } else if (event.key === 'Home') {
          event.preventDefault();
          onChange(min);
        } else if (event.key === 'End') {
          event.preventDefault();
          onChange(max);
        }
      }}
    />
  );
}
